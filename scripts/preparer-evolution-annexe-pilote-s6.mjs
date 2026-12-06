import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { lireFrontMatter, lireMetaHtml } from "./lib/catalogue.mjs";
import { conserverSourcePublication } from "./lib/experiences-publication-conservation.mjs";
import { empreinteDefinitionExperience } from "./lib/experiences-export.mjs";
import { creerLecteurPreuvesPublication, fichierEvolutionAnnexePilote } from "./lib/experiences-publication-preuves.mjs";
import { creerLecteurSources, preparerSources } from "./lib/experiences-sources.mjs";
import { lireCorpusRevision } from "./lib/referentiel-historique.mjs";

const REVISIONS = {
  annexe: "6f121846a91f8629616a7e64f7860d19fcc7442a",
  reference: "fe32052bb5c3c8d8a164c3c4f42f71b377e93150",
  piloteAvant: "50ca21946c36f04db428cb88d84e0f574127ba5b",
  piloteApres: "1ff5e8fd5d745ceadfa3037296b3c1b904ca77bb"
};
const ENTREES = [
  { kind: "fiche", id: "adn-et-division-cellulaire", pullRequest: 461, unites: 15 },
  { kind: "fiche", id: "pythagore", pullRequest: 461, unites: 23 },
  { kind: "lab", id: "systeme-solaire", pullRequest: 495, unites: 46 }
];
const parTexte = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const sha256LF = texte => createHash("sha256").update(texte.replace(/\r\n/g, "\n")).digest("hex");

async function calculerSignature(objet, lecteur) {
  const entree = { objet };
  await preparerSources(entree, lecteur, (_entree, regle, message) => {
    throw new Error(`${objet.id} : ${regle} ${message}`);
  });
  assert.match(entree.signature, /^[0-9a-f]{64}$/);
  return entree.signature;
}

function choisirUnites(corpus, id) {
  return [...corpus.values()].filter(o => o.provenance?.migration?.slug === id &&
    o.provenance.migration.revision === REVISIONS.annexe && !o.sourceClosure && o.status === "review")
    .sort((a, b) => parTexte(a.id, b.id));
}

export async function releverEvolutionAnnexePilote(cwd, { annexeFigee, lecteurCourant } = {}) {
  const annexe = annexeFigee ?? JSON.parse(await readFile(resolve(cwd, "experiences/perimetre-migration-v1.json"), "utf8"));
  assert.equal(annexe.sourceRevision, REVISIONS.annexe);
  const preuves = creerLecteurPreuvesPublication(cwd, REVISIONS.piloteApres);
  const anciennesPreuves = creerLecteurPreuvesPublication(cwd, REVISIONS.piloteAvant);
  const [ancien, nouveau] = await Promise.all([
    lireCorpusRevision(cwd, REVISIONS.piloteAvant, "experiences/objets"),
    lireCorpusRevision(cwd, REVISIONS.piloteApres, "experiences/objets")
  ]);
  const ancienLecteur = creerLecteurSources(cwd, REVISIONS.piloteAvant);
  const nouveauLecteur = creerLecteurSources(cwd, REVISIONS.piloteApres);
  const entries = [];
  for (const { kind, id, pullRequest, unites } of ENTREES) {
    const historiques = annexe.entries.filter(e => e.id === id && e.kind === kind);
    assert.equal(historiques.length, 1, id + " dans l’annexe");
    const [historique] = historiques;
    const metaPath = kind === "fiche" ? `catalogue/${id}/fiche.md` : `Sample/lab/${id}.html`;
    const lireMeta = kind === "fiche" ? lireFrontMatter : lireMetaHtml;
    const fichiers = [];
    let versionReference;
    for (const { path, sha256LF: archiveSha256LF } of historique.sources) {
      const [archive, reference, pilote, courant] = await Promise.all([
        anciennesPreuves.lireSourceArchive(path, REVISIONS.annexe),
        preuves.lireSourceArchive(path, REVISIONS.reference),
        preuves.lireSourceArchive(path, REVISIONS.piloteApres),
        (lecteurCourant ?? preuves).lireSourceCourante(path)
      ]);
      assert.equal(sha256LF(archive), archiveSha256LF, "Archive différente de l’annexe : " + path);
      assert.ok(await conserverSourcePublication(path, reference, pilote), "Écart hors rapprochement : " + path);
      assert.equal(sha256LF(courant), sha256LF(pilote), "Source courante différente du pilote relevé : " + path);
      if (path === metaPath) {
        assert.equal(lireMeta(archive).version, historique.version);
        const meta = lireMeta(reference);
        assert.equal(meta.id, id);
        versionReference = meta.version;
        assert.equal(lireMeta(pilote).version, versionReference);
      }
      fichiers.push({ path, archiveSha256LF, referenceSha256LF: sha256LF(reference), piloteSha256LF: sha256LF(pilote) });
    }
    assert.ok(versionReference, "Version de référence absente : " + id);
    assert.ok(fichiers.some(f => f.archiveSha256LF !== f.referenceSha256LF), "Évolution absente : " + id);
    const avant = choisirUnites(ancien, id), apres = choisirUnites(nouveau, id);
    assert.equal(apres.length, unites, "Inventaire incomplet : " + id);
    assert.deepEqual(avant.map(o => o.id), apres.map(o => o.id));
    const impact = [];
    for (const [i, o] of apres.entries()) {
      const precedent = avant[i];
      const [signatureAvant, signatureApres] = await Promise.all([
        calculerSignature(precedent, ancienLecteur), calculerSignature(o, nouveauLecteur)
      ]);
      const definitionAvant = empreinteDefinitionExperience(precedent), definitionApres = empreinteDefinitionExperience(o);
      const etat = definitionAvant === definitionApres && signatureAvant === signatureApres ? "inchangee" :
        signatureAvant === signatureApres ? "composition-revisee" : "sources-revisees";
      if (etat === "inchangee") assert.equal(o.version, precedent.version);
      else assert.equal(o.version, precedent.version + 1, "Révision manquante : " + o.id);
      assert.deepEqual(o.targets, precedent.targets, "Cibles modifiées : " + o.id);
      impact.push({ id: o.id, etat, avant: { version: precedent.version, definition: definitionAvant, source: signatureAvant },
        apres: { version: o.version, definition: definitionApres, source: signatureApres } });
    }
    entries.push({ kind, id, pullRequest, versionAnnexe: historique.version, versionReference, fichiers, impact });
  }
  return { formatVersion: 1, status: "proposed", revisions: REVISIONS, entries };
}

export function verifierPropositionEvolutionAnnexe(proposition, releve) {
  assert.equal(proposition?.status, "proposed", "L’évolution de l’annexe doit rester proposée.");
  assert.deepEqual(proposition, releve, "Preuves, références ou périmètre différents du rapprochement vérifié.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [, , commande, ...surplus] = process.argv;
  assert.ok(["--write", "--check"].includes(commande) && !surplus.length,
    "Usage : node scripts/preparer-evolution-annexe-pilote-s6.mjs --check|--write");
  const releve = await releverEvolutionAnnexePilote(process.cwd());
  if (commande === "--write") await writeFile(fichierEvolutionAnnexePilote, JSON.stringify(releve, null, 2) + "\n", { flag: "wx" });
  else verifierPropositionEvolutionAnnexe(JSON.parse(await readFile(fichierEvolutionAnnexePilote, "utf8")), releve);
  const impact = releve.entries.flatMap(e => e.impact);
  const stables = impact.filter(e => e.etat === "inchangee").length;
  console.log(`Évolution proposée : ${releve.entries.length} entrées, ${stables} unités inchangées et ${impact.length - stables} révisées.`);
}
