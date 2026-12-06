import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, readFile, readdir, realpath } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { lireMetaHtml } from "./lib/catalogue.mjs";
import { jourValide } from "../web/evaluation-journal.js";

const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", windowsHide: true }).trim();
const parNom = (a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
const lireJson = async path => JSON.parse(await readFile(path, "utf8"));

async function revisionPropre(dossier) {
  assert.equal(await realpath(git(dossier, "rev-parse", "--show-toplevel")), dossier, "Racine du dépôt attendue.");
  assert.equal(git(dossier, "status", "--porcelain", "--untracked-files=all"), "", "Checkout propre requis.");
  const revision = git(dossier, "rev-parse", "HEAD");
  assert.match(revision, /^[0-9a-f]{40}$/);
  return revision;
}

async function empreinteFichier(path, stat = null) {
  const avant = stat ?? await lstat(path);
  assert.ok(avant.isFile() && !avant.isSymbolicLink(), "Fichier régulier requis : " + path);
  const hash = createHash("sha256");
  for await (const bloc of createReadStream(path)) hash.update(bloc);
  const apres = await lstat(path);
  assert.ok(apres.isFile() && avant.size === apres.size && avant.mtimeMs === apres.mtimeMs && avant.ino === apres.ino,
    "Fichier modifié pendant le relevé : " + path);
  return { octets: avant.size, sha256: hash.digest("hex") };
}

async function empreinteSite(dossier) {
  const hash = createHash("sha256");
  let fichiers = 0, octets = 0;
  async function parcourir(prefixe) {
    const entrees = await readdir(join(dossier, prefixe), { withFileTypes: true });
    for (const e of entrees.sort(parNom)) {
      const relatif = prefixe + e.name;
      if (e.isDirectory()) await parcourir(relatif + "/");
      else {
        assert.ok(e.isFile(), "Artefact spécial ou lien dans le site : " + relatif);
        const fichier = await empreinteFichier(join(dossier, relatif));
        hash.update(JSON.stringify([relatif, fichier.octets, fichier.sha256]) + "\n");
        fichiers++;
        octets += fichier.octets;
      }
    }
  }
  await parcourir("");
  return { fichiers, octets, sha256Arbre: hash.digest("hex") };
}

export async function releverBuildRecette({ cwd, origine, jour, worker }) {
  const url = new URL(origine);
  assert.ok(url.protocol === "https:" && url.origin === origine && jourValide(jour), "Origine HTTPS et jour de recette exacts requis.");
  const depot = await realpath(cwd), dossier = join(depot, "dist");
  assert.equal(await realpath(dossier), dossier, "Répertoire de build réel requis.");
  const application = await revisionPropre(depot);
  const catalogue = join(depot, "catalogue-prive");
  const cataloguePresent = await lstat(catalogue).catch(e => { if (e.code === "ENOENT") return null; throw e; });
  let cataloguePrive = null;
  if (cataloguePresent) {
    assert.ok(cataloguePresent.isDirectory() && await realpath(catalogue) === catalogue, "Checkout du catalogue privé requis.");
    cataloguePrive = await revisionPropre(catalogue);
  }
  const config = await lireJson(join(dossier, "config.json"));
  assert.equal(config.apiUrl, "", "API de même origine requise.");
  assert.equal(config.origineRecette, origine);
  assert.equal(config.mesureGoogle, "", "Mesure désactivée en recette.");
  assert.equal(config.testRolesTemporaire, false, "Sélecteur de rôles désactivé en recette.");
  const headers = await readFile(join(dossier, "_headers"), "utf8");
  assert.match(headers, /\/recette-s7\/\*\s+! Content-Security-Policy\s+Content-Security-Policy: frame-ancestors 'self'/);
  const pilotage = join(dossier, "recette-s7");
  const fiches = await readdir(pilotage, { withFileTypes: true });
  assert.ok(fiches.length > 0, "Fiches de recette absentes.");
  const routes = Object.entries(config.routesRecetteS7);
  assert.equal(routes.length, fiches.length, "Une route par copie de recette est requise.");
  for (const f of fiches.sort(parNom)) {
    assert.ok(f.isDirectory() && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.name), "Répertoire de fiche inattendu.");
    const fichier = join(pilotage, f.name, "index.html");
    const html = await readFile(fichier, "utf8");
    const meta = lireMetaHtml(html);
    const donnees = JSON.parse(html.match(/id="kermiclab-recette-s7">([\s\S]*?)<\/script>/)?.[1] ?? "null");
    assert.equal(meta.parentOrigin, origine);
    assert.equal(meta.id, f.name);
    assert.equal(donnees?.jour, jour);
    assert.deepEqual(donnees.versionPage, { id: meta.id, version: meta.version, langue: meta.langue });
    const correspondances = routes.filter(([, entree]) => entree.id === meta.id);
    assert.equal(correspondances.length, 1, "Route de recette absente ou ambiguë : " + meta.id);
    const [[route, entree]] = correspondances;
    assert.equal(entree.version, meta.version);
    assert.ok(["/maquettes/" + meta.id, "/labs/" + meta.id + "/", "/labs/experiences/" + meta.id + "/"].includes(route),
      "Route inattendue : " + route);
  }
  const versionNode = process.version;
  const [site, programmeWorker, verrouNode, verrouWorker] = await Promise.all([
    empreinteSite(dossier), empreinteFichier(resolve(depot, worker)),
    empreinteFichier(join(depot, "package-lock.json")), empreinteFichier(join(depot, "worker/package-lock.json"))
  ]);
  assert.equal(await revisionPropre(depot), application, "Le SHA a changé pendant le relevé.");
  if (cataloguePrive) assert.equal(await revisionPropre(catalogue), cataloguePrive, "Le catalogue privé a changé pendant le relevé.");
  const releve = { formatVersion: 1, checkout: { application, cataloguePrive }, recette: { origine, jour, fiches: fiches.length },
    outils: { node: versionNode, verrouNode: verrouNode.sha256, verrouWorker: verrouWorker.sha256 },
    artefactsLocaux: { site, worker: programmeWorker } };
  const empreinte = createHash("sha256").update(JSON.stringify(releve)).digest("hex");
  return { ...releve, messageDeploiement: `Recette S7 ${empreinte}` };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values } = parseArgs({ options: { origine: { type: "string" }, jour: { type: "string" }, worker: { type: "string" } } });
  assert.ok(values.origine && values.jour && values.worker,
    "Usage : node scripts/relever-build-recette-s7-s10.mjs --origine=https://recette.example.invalid --jour=AAAA-MM-JJ --worker=<fichier>");
  console.log(JSON.stringify(await releverBuildRecette({ cwd: process.cwd(), ...values }), null, 2));
}
