import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { appliquerCsp, preparerHtmlMaquette } from "../../scripts/lib/catalogue.mjs";
import { FICHIER_CATALOGUE_WORKER, serialiserCatalogueWorker, verifierArtefactsServisS6 } from "../../scripts/lib/experiences-artefacts-servis.mjs";
import { publierHtmlLabo } from "../../scripts/lib/labs-publication.mjs";
import { appliquerMetadonnees } from "../../scripts/lib/seo.mjs";

const sha = texte => createHash("sha256").update(texte).digest("hex");
const solaire = { kind: "lab", id: "systeme-solaire" }, trigo = { kind: "fiche", id: "trigo-cercle" };
const fiche = { id: trigo.id, version: "1.1.1", langues: ["fr"] };
const page = (id, version) => `<!doctype html><html lang="fr"><head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'none'">
<script type="application/json" id="kermiclab-meta">${JSON.stringify({ id, version, langue: "fr" })}</script>
</head><body><p>Texte source de ${id}.</p></body></html>`;

test("artefacts S6 : maquette du Worker, cercle et solaire liés au rendu exact et à leur source", async t => {
  const parent = await realpath(tmpdir()), racine = await mkdtemp(join(parent, "kermiclab-artefacts-s6-"));
  t.after(() => {
    assert.equal(dirname(racine), parent);
    assert.ok(basename(racine).startsWith("kermiclab-artefacts-s6-"));
    return rm(racine, { recursive: true, force: true });
  });
  async function ecrire(path, texte) {
    const fichier = join(racine, path);
    await mkdir(dirname(fichier), { recursive: true });
    await writeFile(fichier, texte);
  }
  const cheminMaquette = "catalogue/trigo-cercle/page.html", cheminSolaire = "Sample/lab/systeme-solaire.html";
  const htmlMaquette = page(fiche.id, fiche.version), htmlCercle = page("cercle", "1.4.1"), htmlSolaire = page(solaire.id, "1.0.1");
  await Promise.all([ecrire(cheminMaquette, htmlMaquette), ecrire("index.html", htmlCercle), ecrire(cheminSolaire, htmlSolaire)]);
  const git = (...args) => execFileSync("git", ["-c", "core.autocrlf=false", "-c", "user.name=Fixture",
    "-c", "user.email=fixture@example.invalid", ...args], { cwd: racine, encoding: "utf8", stdio: "pipe" }).trim();
  git("init", "-q");
  git("add", "index.html");
  git("commit", "-qm", "cercle archive de test");
  const sourceRevision = git("rev-parse", "HEAD");
  const fermetures = new Map([["circle-runtime@1", { lifecycle: "current", sourceRevision }]]);
  const sources = [{ fichier: join(racine, cheminMaquette), html: htmlMaquette }];
  const routeMaquette = "/maquettes/trigo-cercle?lang=fr";
  const worker = preparerHtmlMaquette(htmlMaquette, fiche);
  const ecrireWorker = html => ecrire(FICHIER_CATALOGUE_WORKER, serialiserCatalogueWorker({ index: { maquettes: [fiche] },
    pages: { [fiche.id]: { fr: html } } }));
  await ecrireWorker(worker);
  const rendre = (html, cercle, route) => appliquerMetadonnees(publierHtmlLabo(appliquerCsp(html, { styles: cercle }), { cercle }), route);
  const statiques = [
    { ...solaire, path: cheminSolaire, texte: htmlSolaire, html: rendre(htmlSolaire, false, "/labs/systeme-solaire/"), route: "/labs/systeme-solaire/" },
    { kind: "lab", id: "cercle", path: "index.html", texte: htmlCercle, html: rendre(htmlCercle, true, "/cercle/"), route: "/cercle/", rattachementHistorique: trigo }
  ];
  const releve = { entrees: [{ ...trigo, construit: { version: fiche.version, routes: [{ langue: "fr", route: routeMaquette, sha256LF: sha(worker) }] } }] };
  for (const { id, kind, path, texte, html, route, rattachementHistorique } of statiques) {
    const fichier = "dist" + route + "index.html";
    await ecrire(fichier, html);
    releve.entrees.push({ id, kind, construit: { rattachementHistorique,
      sources: [{ path, sha256LF: sha(texte) }], routes: [{ route, fichier, sha256LF: sha(html) }] } });
  }
  const verifier = (selection = [trigo, solaire]) => verifierArtefactsServisS6({ racine, selection, fermetures, sources, releve });
  const preuves = await verifier();
  assert.deepEqual(preuves.map(p => p.route), [routeMaquette, "/cercle/", "/labs/systeme-solaire/"]);
  assert.deepEqual(preuves[1].rattachement, trigo);
  assert.deepEqual(preuves[1].source, { path: "index.html", sha256LF: sha(htmlCercle) });
  assert.notEqual(preuves[1].sha256LF, preuves[1].source.sha256LF);
  await assert.rejects(verifier([trigo, { kind: "lab", id: "cercle" }]), /labo sélectionné sans preuve de rendu : cercle/);

  const alerter = texte => texte.replace("</body>", "<p>Altération du livrable</p></body>");
  const routeWorkerReleve = releve.entrees[0].construit.routes[0];
  await ecrireWorker(alerter(worker));
  routeWorkerReleve.sha256LF = sha(alerter(worker));
  await assert.rejects(verifier(), /sortie différente.*\/maquettes\/trigo-cercle/);
  await ecrireWorker(worker);
  routeWorkerReleve.sha256LF = sha(worker);
  for (const attendu of statiques) {
    const observe = releve.entrees.find(e => e.id === attendu.id).construit.routes[0];
    await ecrire(observe.fichier, alerter(attendu.html));
    observe.sha256LF = sha(alerter(attendu.html));
    await assert.rejects(verifier(), new RegExp("sortie différente.*" + observe.route));
    await ecrire(observe.fichier, attendu.html);
    observe.sha256LF = sha(attendu.html);
  }
  const cercle = releve.entrees.find(e => e.id === "cercle").construit;
  const ajoute = alerter(htmlCercle);
  await ecrire("index.html", ajoute);
  await ecrire(cercle.routes[0].fichier, rendre(ajoute, true, "/cercle/"));
  cercle.sources[0].sha256LF = sha(ajoute);
  cercle.routes[0].sha256LF = sha(rendre(ajoute, true, "/cercle/"));
  await assert.rejects(verifier(), /source du cercle différente du livrable Git/);
});
