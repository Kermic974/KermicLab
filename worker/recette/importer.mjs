// Importe dans Git une version du Worker de préproduction de Dot (lecture seule), pour construire la recette de référence.
//
//   node worker/recette/importer.mjs <module ou multipart téléchargé> --version <id Cloudflare> [--empreinte <sha256 annoncée>]
//
// Le module déployé se compose de trois parties de code et d'une carte de ressources (gzip + base64) :
//   generated/application.js.fragment  application groupée et minifiée, construite depuis le dépôt (jusqu'à « var K2={ »)
//   generated/colle.js.fragment        colle minifiée : métadonnées, hôte attendu, IA simulée, point d'entrée (jusqu'à l'export)
//   recette.js                         code de recette lisible : comptes fictifs, API de recette, raccordement de Lia
//   ressources/…                       ressources propres à la recette ; celles identiques au site construit (dist/) sont référencées ;
//                                      les images et polices sont rangées telles quelles (binaire: true dans le manifeste)
// L'hôte de la préproduction et l'adresse du propriétaire sont remplacés par des marqueurs, réinjectés par construire.mjs.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

export const MARQUEUR_HOTE = "__HOTE_RECETTE__";
export const MARQUEUR_PROPRIETAIRE = "__PROPRIETAIRE_RECETTE__";
const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = join(ICI, "../..");
const ENTREE = /"(\/[^"\s]{1,200})":\["([^"]{1,80})","([A-Za-z0-9+/=]{20,})"\]/g;

export const sha256 = (donnees) => createHash("sha256").update(donnees).digest("hex");
/** Types servis tels quels : versionnés en binaire, sans substitution des marqueurs. */
export const BINAIRES = /^(image\/(jpeg|png|webp|gif|avif)|font\/[a-z0-9-]+)$/;
/** Vrai si le contenu est un texte UTF-8 qui se relit à l'identique. */
export const estTexte = (contenu) => { const t = contenu.toString("utf8"); return !t.includes("\uFFFD") && Buffer.from(t, "utf8").equals(contenu); };

export function lireModule(brut) {
  const texte = Buffer.isBuffer(brut) ? brut.toString("utf8") : brut;
  if (!texte.startsWith("--")) return texte;
  return texte.slice(texte.indexOf("\r\n\r\n") + 4, texte.lastIndexOf("\r\n--"));
}

/** Découpe le module : application, carte des ressources, colle, code de recette. */
export function decouper(module) {
  const debutCarte = module.indexOf("var K2={");
  const finCarte = module.indexOf("},Y2={");
  const exportDefaut = "export{LEe as default};";
  const finColle = module.indexOf(exportDefaut);
  if (debutCarte < 0 || finCarte < debutCarte || finColle < finCarte || module.indexOf(exportDefaut, finColle + 1) >= 0) {
    throw new Error("Structure du module inattendue : carte K2, colle ou export introuvables.");
  }
  const a = debutCarte + "var K2={".length, p = finColle + exportDefaut.length;
  const carte = module.slice(a, finCarte);
  const ressources = [];
  let fin = 0;
  for (const e of carte.matchAll(ENTREE)) {
    const separateur = carte.slice(fin, e.index);
    if (separateur !== (ressources.length ? "," : "")) throw new Error(`Carte des ressources inattendue avant ${e[1]}`);
    ressources.push({ chemin: e[1], type: e[2], contenu: gunzipSync(Buffer.from(e[3], "base64")) });
    fin = e.index + e[0].length;
  }
  if (fin !== carte.length) throw new Error("Fin de la carte des ressources inattendue.");
  return { application: module.slice(0, a), colle: module.slice(finCarte, p), recette: module.slice(p), ressources };
}

/** Chemin servi acceptable : segments simples, ni « .. », ni « . », ni caractère de contrôle ou antislash. */
const CHEMIN_SERVI = /^\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]*$/;

/** Chemin de rangement d'une ressource : un chemin servi sans extension devient <chemin>/index.html. */
export function rangement(chemin) {
  if (typeof chemin !== "string" || !CHEMIN_SERVI.test(chemin) || chemin.split("/").some((s) => s === "." || s === ".."))
    throw new Error(`Chemin de ressource refusé : ${JSON.stringify(String(chemin).slice(0, 120))}`);
  const nom = chemin.split("/").pop();
  return "ressources/" + chemin.replace(/^\//, "") + (/\.[a-z0-9]{1,6}$/i.test(nom) ? "" : "/index.html");
}

function indexerDist() {
  const index = new Map();
  const dist = join(RACINE, "dist");
  const parcourir = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) parcourir(p); else if (e.isFile()) { const h = sha256(readFileSync(p)); if (!index.has(h)) index.set(h, relative(RACINE, p)); } } };
  try { parcourir(dist); } catch { throw new Error("Lancer d'abord npm run build : dist/ sert à reconnaître les ressources issues du dépôt."); }
  return index;
}

export function importer(module, { version, empreinte }) {
  const empreinteModule = sha256(Buffer.from(module, "utf8"));
  if (empreinte && empreinte !== empreinteModule) throw new Error(`Empreinte ${empreinteModule} différente de l'empreinte annoncée ${empreinte}`);
  const parties = decouper(module);
  const hote = (parties.colle.match(/var V8="([a-z0-9.-]+)"/) || [])[1];
  const proprietaire = (parties.colle.match(/\?\.email\?\.toLowerCase\(\)!=="([^"]+)"/) || [])[1];
  if (!hote || !proprietaire) throw new Error("Hôte attendu ou propriétaire introuvable dans la colle.");
  const masquer = (t) => t.split(hote).join(MARQUEUR_HOTE).split(proprietaire).join(MARQUEUR_PROPRIETAIRE);
  const dist = indexerDist();

  rmSync(join(ICI, "ressources"), { recursive: true, force: true });
  mkdirSync(join(ICI, "generated"), { recursive: true });
  const ecrire = (fichier, contenu) => {
    const cible = resolve(ICI, fichier);
    if (!cible.startsWith(resolve(ICI) + sep)) throw new Error(`Écriture hors de worker/recette refusée : ${fichier}`);
    mkdirSync(dirname(cible), { recursive: true }); writeFileSync(cible, contenu); return { fichier, sha256: sha256(contenu) };
  };
  const manifeste = {
    source: { version, empreinte: empreinteModule, commitBase: (parties.colle.match(/commit:"([0-9a-f]{40})"/) || [])[1] || null, importeLe: new Date().toISOString().slice(0, 10) },
    marqueurs: { hote: MARQUEUR_HOTE, proprietaire: MARQUEUR_PROPRIETAIRE },
    parties: {
      application: ecrire("generated/application.js.fragment", masquer(parties.application)),
      colle: ecrire("generated/colle.js.fragment", masquer(parties.colle)),
      recette: ecrire("recette.js", masquer(parties.recette)),
    },
    ressources: parties.ressources.map(({ chemin, type, contenu }) => {
      const origine = dist.get(sha256(contenu));
      if (origine && !contenu.includes(hote)) return { chemin, type, depot: origine, sha256: sha256(contenu) };
      if (estTexte(contenu)) return { chemin, type, ...ecrire(rangement(chemin), Buffer.from(masquer(contenu.toString("utf8")), "utf8")) };
      // Image ou police : versionnée telle quelle, sans marqueurs ; elle ne doit donc contenir ni l'hôte ni le propriétaire.
      if (BINAIRES.test(type) && !contenu.includes(hote) && !contenu.includes(proprietaire)) return { chemin, type, binaire: true, ...ecrire(rangement(chemin), contenu) };
      throw new Error(`Ressource non textuelle non prévue : ${chemin} (${type})`);
    }),
  };
  const restes = JSON.stringify(manifeste) + [parties.application, parties.colle, parties.recette].map(masquer).join("");
  if (restes.includes(hote) || restes.includes(proprietaire)) throw new Error("Hôte ou propriétaire encore présents après masquage.");
  writeFileSync(join(ICI, "manifeste.json"), JSON.stringify(manifeste, null, 1) + "\n");
  return manifeste;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const option = (nom) => { const i = args.indexOf(nom); return i >= 0 ? args[i + 1] : undefined; };
  const fichier = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
  const version = option("--version");
  if (!fichier || !version) throw new Error("Usage : node worker/recette/importer.mjs <module ou multipart> --version <id> [--empreinte <sha256>]");
  const m = importer(lireModule(readFileSync(fichier)), { version, empreinte: option("--empreinte") });
  const propres = m.ressources.filter((r) => r.fichier).length;
  console.log(JSON.stringify({ version: m.source.version, empreinte: m.source.empreinte, ressources: m.ressources.length, propres, depot: m.ressources.length - propres }));
}
