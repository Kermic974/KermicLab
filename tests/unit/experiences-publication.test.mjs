import test from "node:test";
import assert from "node:assert/strict";
import { controlerPublicationExperiences } from "../../scripts/lib/experiences-publication.mjs";

const revision = "a".repeat(40), doc = { path: "docs/fixture.md", anchor: "publication" };
const source = { path: "catalogue/test/contenu.json", anchor: "source", format: "catalogue-json" };
const cible = { id: "notion.maths.test", type: "notion", status: "review", version: 1 };
function contexte() {
  const objet = { id: "experience.maths.test", version: 1, type: "explanation", status: "review", label: "Ressource", description: "Fixture synthétique", objective: "Comprendre", targets: [cible.id], sources: [source],
    provenance: { type: "legacy-v0", references: [doc], migration: { slug: "test", revision, sourcePaths: [source.path] } } };
  return {
    manifeste: { formatVersion: 1, sourceRevision: revision, adoption: { status: "adopted", source: doc, revision },
      entries: [{ kind: "fiche", id: "test", units: [{ experience: { id: objet.id, version: 1 }, mode: "legacy-review", justification: doc }], exclusions: [] }] },
    perimetre: { formatVersion: 1, specificationVersion: "1.0.1", sourceRevision: revision,
      entries: [{ kind: "fiche", id: "test", discipline: "maths", version: "1.0.0", sources: [{ path: source.path, sha256LF: "b".repeat(64) }], allowedTargets: [cible.id] }] },
    experiences: new Map([[objet.id, { objet, signature: "empreinte de source synthétique" }]]), cibles: new Map([[cible.id, cible]]), fermetures: new Map(),
    rapportCorpus: { verdict: "WARNING", errors: 0, warnings: 1, objects: 1, issues: [{ severity: "WARNING" }] },
    verifierDocument: async () => true, verifierCompatibilite: async () => true, verifierCouverture: async () => true
  };
}

test("publication S6 : preuves explicites avant sélection, sans promotion de review", async () => {
  const x = contexte(), appels = [];
  x.verifierDocument = async (ref, rev) => { appels.push([ref, rev]); return true; };
  x.verifierCompatibilite = async ({ objet, entreeHistorique, fermeture }) => {
    assert.equal(objet.provenance.migration.slug, entreeHistorique.id); assert.equal(fermeture, null); return true;
  };
  x.verifierCouverture = async ({ entrees, perimetre, experiences, revisionInventaires }) => {
    assert.equal(entrees[0].id, perimetre.entries[0].id); assert.equal(experiences.size, 1);
    assert.equal(revisionInventaires, revision);
    return true;
  };
  const index = await controlerPublicationExperiences(x);
  assert.equal(index.experiences.length, 1); assert.equal(index.experiences[0].status, "review");
  assert.deepEqual(appels, [[doc, revision], [doc, revision]]);
});

test("publication S6 : un manifeste vide reste soumis au contrôle de couverture du lot", async () => {
  const x = contexte();
  x.manifeste.entries = [];
  x.verifierCouverture = async ({ entrees }) => { assert.deepEqual(entrees, []); return false; };
  await assert.rejects(controlerPublicationExperiences(x), /couverture réelle/);
});

test("publication S6 : aucun contrôle de preuve absent ou non concluant n'est un PASS", async () => {
  for (const nom of ["verifierDocument", "verifierCompatibilite", "verifierCouverture"]) {
    for (const valeur of [undefined, async () => undefined, async () => false]) {
      const x = contexte(); x[nom] = valeur;
      await assert.rejects(controlerPublicationExperiences(x), /Manifeste S6/);
    }
  }
});

test("publication S6 : corpus en erreur, snapshot incomplet ou proposition refusés", async () => {
  for (const changer of [
    x => { x.rapportCorpus.verdict = "ERROR"; },
    x => { x.rapportCorpus.errors = 1; },
    x => { x.rapportCorpus.issues.push({ severity: "ERROR" }); },
    x => { x.rapportCorpus.objects = 0; },
    x => { x.manifeste.adoption = { status: "proposed", source: doc }; },
    x => { x.manifeste.sourceRevision = "c".repeat(40); }
  ]) { const x = contexte(); changer(x); await assert.rejects(controlerPublicationExperiences(x), /Manifeste S6/); }
});

test("publication S6 : entrée et unité en double ne deviennent pas deux publications", async () => {
  for (const changer of [
    x => { x.manifeste.entries.push({ ...structuredClone(x.manifeste.entries[0]), exclusions: [{ source: { ...source, anchor: "navigation" }, reason: "Navigation", review: { source: doc, revision } }] }); },
    x => { x.manifeste.entries[0].units.push({ ...structuredClone(x.manifeste.entries[0].units[0]), justification: { ...doc, anchor: "autre-justification" } }); }
  ]) { const x = contexte(); changer(x); await assert.rejects(controlerPublicationExperiences(x), /double|plusieurs fois/); }
});

test("publication S6 : statut, mode, version et annexe doivent correspondre réellement", async () => {
  for (const changer of [
    x => { x.manifeste.entries[0].units[0].mode = "validated"; },
    x => { x.manifeste.entries[0].units[0].experience.version = 2; },
    x => { x.perimetre.entries[0].id = "autre"; },
    x => { x.perimetre.entries[0].allowedTargets = ["notion.maths.autre"]; },
    x => { x.perimetre.entries[0].sources[0].path = "catalogue/autre/contenu.json"; }
  ]) { const x = contexte(); changer(x); await assert.rejects(controlerPublicationExperiences(x), /S6/); }
});

test("publication S6 : exclusion d'une source publiée et exclusions sémantiquement dupliquées refusées", async () => {
  const exclusion = { source, reason: "Motif synthétique", review: { source: doc, revision } };
  const x = contexte(); x.manifeste.entries[0].exclusions.push(exclusion);
  await assert.rejects(controlerPublicationExperiences(x), /déjà publiée/);
  const y = contexte(); y.manifeste.entries[0].exclusions = [
    { ...exclusion, source: { ...source, anchor: "navigation" } },
    { ...exclusion, source: { ...source, anchor: "navigation" }, reason: "Autre motif" }
  ];
  await assert.rejects(controlerPublicationExperiences(y), /dupliquée/);
});

test("publication S6 : revue d'exclusion archivée et inventaire complet restent obligatoires", async () => {
  const x = contexte(), preuveExclusion = "c".repeat(40);
  x.manifeste.entries[0].exclusions.push({ source: { ...source, anchor: "navigation" }, reason: "Navigation", review: { source: doc, revision: preuveExclusion } });
  x.verifierDocument = async (_ref, rev) => rev !== preuveExclusion;
  await assert.rejects(controlerPublicationExperiences(x), /revue d'exclusion/);
  x.verifierDocument = async () => true;
  x.verifierCouverture = async () => false;
  await assert.rejects(controlerPublicationExperiences(x), /couverture réelle/);
});

test("publication S6 : un champ non canonique est refusé avant les contrôles de source", async () => {
  const x = contexte(); let appele = false;
  x.experiences.values().next().value.objet.learnerState = { answer: "fixture synthétique" };
  x.verifierCompatibilite = async () => { appele = true; return true; };
  await assert.rejects(controlerPublicationExperiences(x), /définition invalide/);
  assert.equal(appele, false);
});
