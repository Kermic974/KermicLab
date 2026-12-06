import test from "node:test";
import assert from "node:assert/strict";
import { construireIndexExperiences, empreinteDefinitionExperience, serialiserIndexExperiences } from "../../scripts/lib/experiences-export.mjs";

const cible = { id: "notion.maths.test", type: "notion", status: "review", version: 1 };
const revision = "a".repeat(40), ref = o => ({ id: o.id, version: o.version });
const cle = o => o.id + "@" + o.version;
const objet = (nom = "a", extra = {}) => ({
  id: "experience.maths." + nom, version: 1, type: "explanation", status: "review",
  label: "Ressource " + nom, description: "Fixture synthétique de publication", objective: "Lire la ressource", targets: [cible.id],
  sources: [{ path: "catalogue/test/contenu.json", anchor: "source-" + nom, format: "catalogue-json" }],
  provenance: { type: "legacy-v0", references: [{ path: "docs/fixture.md", anchor: "migration" }],
    migration: { slug: "test", revision, sourcePaths: ["catalogue/test/contenu.json"] } }, ...extra
});
function contexte(...objets) {
  const experiences = new Map(objets.map(o => [o.id, { objet: structuredClone(o), signature: "sources contrôlées " + o.id }]));
  const autorisations = new Map(objets.map(o => [cle(o), {
    kind: "legacy-review", definitionSha256: empreinteDefinitionExperience(o), sourceSignature: experiences.get(o.id).signature,
    sourceRevision: revision, entry: { kind: "fiche", id: "test" }, allowedTargets: [cible.id], sourcePaths: ["catalogue/test/contenu.json"]
  }]));
  return { references: objets.map(ref), experiences, cibles: new Map([[cible.id, structuredClone(cible)]]), autorisations, fermetures: new Map() };
}

test("export S6 : sélection explicite, octets déterministes et copie indépendante, familles absentes à zéro", () => {
  const a = objet("a"), b = objet("b"), x = contexte(b, a), y = contexte(a, b);
  const avant = structuredClone(x);
  const index = construireIndexExperiences(x);
  assert.equal(serialiserIndexExperiences(index), serialiserIndexExperiences(construireIndexExperiences(y)));
  assert.deepEqual(index.experiences.map(o => o.id), [a.id, b.id]);
  assert.equal(Object.keys(index.families).length, 11);
  assert.equal(index.families.explanation, 2); assert.equal(index.families.exercise, 0);
  assert.equal(index.experiences[0].status, "review");
  index.experiences[0].targets.push("mutation");
  assert.deepEqual(x, avant);
  assert.equal(construireIndexExperiences({ ...x, references: [] }).experiences.length, 0);
});

test("export S6 : aucune résolution latest, référence obsolète, ambiguë ou enrichie", () => {
  for (const changer of [
    x => { x.references[0].version = 2; },
    x => { delete x.references[0].version; },
    x => { x.references[0].version = "latest"; },
    x => { x.references[0].fallback = true; },
    x => { x.references.push(structuredClone(x.references[0])); },
    x => { x.experiences.clear(); }
  ]) { const x = contexte(objet()); changer(x); assert.throws(() => construireIndexExperiences(x), /Publication S6/); }
});

test("export S6 : draft et deprecated refusés même munis d'une autorisation", () => {
  for (const status of ["draft", "deprecated"]) assert.throws(() => construireIndexExperiences(contexte(objet("a", { status }))), /statut/);
});

test("export S6 : une dérogation ne suit ni une édition ni une nouvelle empreinte de source", () => {
  for (const changer of [
    x => x.autorisations.clear(),
    x => { x.experiences.values().next().value.objet.objective = "Objectif édité"; },
    x => { x.experiences.values().next().value.signature = "source modifiée"; },
    x => { x.experiences.values().next().value.signature = ""; },
    x => { x.autorisations.values().next().value.kind = "proposed"; },
    x => { x.autorisations.values().next().value.sourceRevision = "b".repeat(40); },
    x => { x.autorisations.values().next().value.entry.id = "autre"; },
    x => { x.autorisations.values().next().value.allowedTargets = []; },
    x => { x.autorisations.values().next().value.sourcePaths = []; }
  ]) { const x = contexte(objet()); changer(x); assert.throws(() => construireIndexExperiences(x), /Publication S6/); }
});

test("export S6 : fermeture proposée, archivée ou d'une autre version refusée", () => {
  const o = objet("a", { sourceClosure: { id: "fixture-runtime", version: 1 } }), x = contexte(o);
  const f = { reference: { ...o.sourceClosure }, lifecycle: "current", adoption: { status: "adopted" } };
  x.fermetures.set("fixture-runtime@1", f);
  assert.equal(construireIndexExperiences(x).experiences.length, 1);
  for (const changer of [
    y => y.fermetures.clear(),
    y => { y.fermetures.get("fixture-runtime@1").adoption.status = "proposed"; },
    y => { y.fermetures.get("fixture-runtime@1").lifecycle = "archived"; },
    y => { y.fermetures.get("fixture-runtime@1").reference.version = 2; }
  ]) { const y = structuredClone(x); changer(y); assert.throws(() => construireIndexExperiences(y), /fermeture/); }
});

test("export S6 : une composition exige la publication explicite de chaque révision enfant", () => {
  const a = objet(), parent = objet("parcours", { type: "guided-activity", components: [ref(a)] }), x = contexte(parent, a);
  assert.equal(construireIndexExperiences(x).experiences.length, 2);
  x.references = [ref(parent)];
  assert.throws(() => construireIndexExperiences(x), /dépendance non publiée/);
  const ancien = contexte({ ...parent, components: [{ ...ref(a), version: 2 }] }, a);
  assert.throws(() => construireIndexExperiences(ancien), /dépendance non publiée/);
});

test("export S6 : une variante n'exporte pas implicitement sa base", () => {
  const a = objet(), v = objet("variante", { variantOf: ref(a), priority: 1, applicability: { navigation: "keyboard" } }), x = contexte(v, a);
  assert.equal(construireIndexExperiences(x).experiences.length, 2);
  x.references = [ref(v)];
  assert.throws(() => construireIndexExperiences(x), /dépendance non publiée/);
});

test("export S6 : définition validée exige preuves contrôlées et cibles validées", () => {
  const o = objet("a", { status: "validated", provenance: { type: "editorial", references: [{ path: "docs/fixture.md", anchor: "revue" }] } });
  const x = contexte(o), entree = x.experiences.get(o.id);
  x.autorisations.clear(); x.cibles.get(cible.id).status = "validated";
  assert.throws(() => construireIndexExperiences(x), /preuves/);
  entree.revueValide = true; entree.accessibiliteValide = true;
  assert.equal(construireIndexExperiences(x).experiences.length, 1);
  x.cibles.get(cible.id).status = "review";
  assert.throws(() => construireIndexExperiences(x), /cible non validée/);
});

test("export S6 : les cibles draft, dépréciées, inconnues ou non pédagogiques restent refusées", () => {
  for (const changer of [
    x => x.cibles.clear(),
    x => { x.cibles.get(cible.id).status = "draft"; },
    x => { x.cibles.get(cible.id).status = "deprecated"; },
    x => { x.cibles.get(cible.id).type = "stage"; }
  ]) { const x = contexte(objet()); changer(x); assert.throws(() => construireIndexExperiences(x), /cible non publiable/); }
});

test("export S6 : champs individuels et chemins privés ne sortent pas dans l'index", () => {
  for (const changer of [
    o => { o.learnerState = { answer: "saisie synthétique" }; },
    o => { o.sources[0].path = "worker/secret.json"; },
    o => { o.sources[0].path = "catalogue/../worker/secret.json"; },
    o => { o.sources[0].path = "catalogue-prive/test/contenu.json"; }
  ]) { const o = objet(); changer(o); assert.throws(() => construireIndexExperiences(contexte(o)), /canonique invalide/); }
});
