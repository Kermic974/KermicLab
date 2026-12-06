import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { creerVerificateurCouverturePilote } from "../../scripts/lib/experiences-publication-couverture.mjs";
import { cheminsPublication, controlerPublicationDepot } from "../../scripts/lib/experiences-publication-depot.mjs";
import { creerLecteurPreuvesPublication } from "../../scripts/lib/experiences-publication-preuves.mjs";
import { creerFermeturesDepot } from "../../scripts/lib/experiences-fermetures-depot.mjs";
import { creerLecteurSources, preparerSources } from "../../scripts/lib/experiences-sources.mjs";

const racine = new URL("../../", import.meta.url), cwd = fileURLToPath(racine);
const lire = async path => JSON.parse(await readFile(new URL(path, racine), "utf8"));
const dossier = "experiences/objets/pilote/";
const lecteurs = creerLecteurPreuvesPublication(cwd);
const verifier = creerVerificateurCouverturePilote({ lecteur: lecteurs });
const perimetre = await lire("experiences/perimetre-migration-v1.json");
const chemins = (await readdir(new URL(dossier, racine))).filter(n => n.endsWith(".json")).map(n => dossier + n);
const experiences = new Map((await Promise.all(chemins.map(async location => {
  const objet = await lire(location);
  return [objet.id, { objet, location }];
}))));
const fermetures = new Map((await creerFermeturesDepot(cwd).verifierToutes((ref, revision) => creerLecteurSources(cwd, revision).document(ref)))
  .map(f => [f.reference.id + "@" + f.reference.version, f]));
const revisionInventaires = await lecteurs.instantane();

// Reconstruit une sélection technique de test depuis les définitions
// indépendamment des inventaires. Aucune adoption ni dérogation n'est créée.
function contexte() {
  const entrees = new Map();
  for (const { objet } of experiences.values()) {
    const id = objet.provenance.migration.slug, e = perimetre.entries.find(e => e.id === id);
    assert.ok(e);
    if (!entrees.has(id)) entrees.set(id, { kind: e.kind, id, units: [], exclusions: [] });
    entrees.get(id).units.push({ experience: { id: objet.id, version: objet.version } });
  }
  return { entrees: [...entrees.values()], perimetre, experiences, fermetures, revisionInventaires };
}

test("couverture S6 : les six inventaires recoupent 314 unités, dix fiches et le lab solaire", async () => {
  const x = contexte();
  assert.equal(x.entrees.filter(e => e.kind === "fiche").length, 10);
  assert.equal(x.entrees.find(e => e.kind === "lab").units.length, 46);
  const cercle = x.entrees.find(e => e.id === "trigo-cercle");
  assert.equal(cercle.units.length, 44);
  assert.equal(cercle.units.filter(u => u.experience.id.includes(".cercle-autonome-")).length, 26);
  assert.equal(x.entrees.reduce((n, e) => n + e.units.length, 0), 314);
  assert.equal(await verifier(x), true);
  assert.equal(await verifier({ ...x, entrees: x.entrees.reverse().map(e => ({ ...e, units: [...e.units].reverse() })) }), true);
});

test("publication S6 : le vrai manifeste proposé couvre le pilote avant tout export", async () => {
  const manifeste = await lire(cheminsPublication.manifeste);
  const proposition = { ...manifeste, adoption: { status: "proposed", source: manifeste.adoption.source } };
  const corpus = new Map([...experiences].map(([id, entree]) => [id, { ...entree }]));
  const lecteur = creerLecteurSources(cwd);
  const issues = [];
  for (const entree of corpus.values()) {
    await preparerSources(entree, lecteur, ({ location }, rule, message, severity = "ERROR") =>
      issues.push({ location, rule, message, severity }));
  }
  assert.deepEqual(issues.filter(i => i.severity === "ERROR"), []);
  const rapportCorpus = { verdict: issues.length ? "WARNING" : "PASS", errors: 0, objects: corpus.size, issues };
  const controler = manifeste => controlerPublicationDepot(cwd, { manifeste, experiences: corpus, fermetures, rapportCorpus });
  assert.equal(await controler(proposition), null);
  const sansLabo = { ...proposition, entries: proposition.entries.filter(e => e.id !== "systeme-solaire") };
  await assert.rejects(controler(sansLabo), /entrée inventoriée absente du manifeste : lab:systeme-solaire/);
  const sansUnite = structuredClone(proposition);
  sansUnite.entries.find(e => e.id === "systeme-solaire").units.pop();
  await assert.rejects(controler(sansUnite), /unité inventoriée absente du manifeste/);
});

test("couverture S6 : unité manquante, fiche entière manquante et manifeste vide refusés", async () => {
  const x = contexte();
  x.entrees[0].units.pop();
  await assert.rejects(verifier(x), /unité inventoriée absente/);
  const y = contexte();
  y.entrees = y.entrees.filter(e => e.id !== "systeme-solaire");
  await assert.rejects(verifier(y), /entrée inventoriée absente.*lab:systeme-solaire/);
  await assert.rejects(verifier({ ...y, entrees: [] }), /entrée inventoriée absente/);
});

test("couverture S6 : unité inventée, déplacée, dupliquée ou de version périmée refusée", async () => {
  for (const [modifier, erreur] of [
    [es => { es[0].units[0].experience.id = "experience.maths.inventee"; }, /unité absente de l'inventaire/],
    [es => { [es[0].units[0], es[1].units[0]] = [es[1].units[0], es[0].units[0]]; }, /mauvaise entrée/],
    [es => { es[0].units.push(es[0].units[0]); }, /unité dupliquée/],
    [es => { es[0].units[0].experience.version++; }, /version du manifeste obsolète/],
    [es => { es[0].kind = "lab"; }, /entrée inconnue/],
    [es => { es.push(es[0]); }, /entrée inconnue ou dupliquée/]
  ]) {
    const x = contexte();
    modifier(x.entrees);
    await assert.rejects(verifier(x), erreur);
  }
});

test("couverture S6 : une exclusion même documentée en apparence ne remplace pas une unité", async () => {
  for (const anchor of ["self-test", "reste-de-la-page"]) {
    const x = contexte(), e = x.entrees.find(e => e.id === "echecs");
    e.exclusions.push({ source: { path: "catalogue/echecs/page.html", anchor, format: "html" },
      reason: "Motif synthétique", review: { source: { path: "docs/fixture.md", anchor: "revue" }, revision: revisionInventaires } });
    await assert.rejects(verifier(x), /exclusion unitaire non attestée/);
  }
});

test("couverture S6 : le corpus courant confirme l'identité, les versions et les sources des inventaires", async () => {
  for (const [modifier, erreur] of [
    [m => m.delete(m.keys().next().value), /définition du pilote absente/],
    [m => { m.values().next().value.objet.version++; }, /définition du pilote absente ou obsolète/],
    [m => { m.values().next().value.objet.provenance.migration.slug = "fractions"; }, /rattachement canonique incompatible/],
    [m => { m.values().next().value.objet.sources[0].anchor = "synthese-inventee"; }, /contenu différent de l'inventaire/],
    [m => { m.set("experience.maths.inventee", { location: dossier + "experience.maths.inventee.json" }); }, /définition canonique hors inventaire/]
  ]) {
    const x = contexte();
    x.experiences = structuredClone(x.experiences);
    modifier(x.experiences);
    await assert.rejects(verifier(x), erreur);
  }
});

test("couverture S6 : les inventaires sont figés, bornés et liés aux fermetures préparées", async () => {
  const x = contexte(), path = "docs/experiences/inventaire-pilote-json-s6.json";
  await assert.rejects(verifier({ ...x, revisionInventaires: "HEAD" }), /révision exacte/);
  const divergent = creerVerificateurCouverturePilote({ lecteur: { async lireInventairePilote(p, r) {
    const texte = await lecteurs.lireInventairePilote(p, r);
    return p === path && !r ? texte + "\n" : texte;
  } } });
  await assert.rejects(divergent(x), /inventaire courant différent/);
  await assert.rejects(lecteurs.lireInventairePilote("docs/experiences/inventaire-s6.json"), /hors des inventaires/);
  const autre = new Map(x.fermetures);
  const cercle = autre.get("circle-runtime@1");
  autre.set("circle-runtime@1", { ...cercle, sourceRevision: revisionInventaires });
  await assert.rejects(verifier({ ...x, fermetures: autre }), /fermeture préparée incompatible/);
});
