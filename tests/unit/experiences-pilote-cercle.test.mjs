import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chargerSchemasExperiences } from "../../scripts/lib/experiences-structure.mjs";
import { creerLecteurSources, preparerSources } from "../../scripts/lib/experiences-sources.mjs";

const root = new URL("../../", import.meta.url);
const lire = async p => JSON.parse(await readFile(new URL(p, root), "utf8"));
const inventaire = await lire("docs/experiences/inventaire-pilote-cercle-autonome-s6.json");
const objets = await Promise.all(inventaire.definitions.map(r => lire("experiences/objets/pilote/" + r.id + ".json")));
const index = new Map(objets.map(o => [o.id, o]));
const lecteur = creerLecteurSources(fileURLToPath(root));

test("pilote cercle : vingt candidats cohérents avec les sources exactes et les schémas", async () => {
  const schemas = await chargerSchemasExperiences();
  assert.equal(objets.length, 20);
  assert.equal(index.size, 20);
  assert.equal(objets.filter(o => o.type === "exercise").length, 10);
  assert.equal(objets.filter(o => o.type === "explanation").length, 8);
  for (const o of objets) {
    assert.equal(schemas.get(o.type)(o), true, JSON.stringify(schemas.get(o.type).errors));
    assert.equal(o.status, "review");
    assert.equal(o.version, 1);
    assert.equal(o.review, undefined);
    assert.equal(o.accessibility.review, undefined);
    assert.deepEqual(o.sourceClosure, inventaire.sourceClosure);
    assert.equal(o.provenance.migration.revision, inventaire.sourceRevision);
    const issues = [], entree = { objet: o };
    await preparerSources(entree, lecteur, (_e, rule) => issues.push(rule));
    assert.deepEqual(issues, [], o.id);
    assert.match(entree.signature, /^[a-f0-9]{64}$/);
  }
  const fermeture = await lecteur.fermeture(inventaire.sourceClosure);
  assert.equal(fermeture.sourceRevision, inventaire.preparedRevision);
  assert.notEqual(inventaire.preparedRevision, inventaire.sourceRevision);
});

test("pilote cercle : ordre réel des huit leçons, explications et contrôles propres conservés", async () => {
  const lecons = await lecteur.source({ path: "src/pedagogy/lessons.js", anchor: "export:LESSONS", format: "module-data" }, inventaire.sourceClosure);
  const etapes = inventaire.units.filter(u => u.explanation);
  assert.deepEqual(etapes.map(u => u.sourceAnchor), lecons.map(l => l.experienceId));
  const guide = objets.find(o => o.type === "guided-activity");
  assert.deepEqual(guide.components, etapes.flatMap(u => [u.explanation, u.exercise]));
  for (let i = 0; i < lecons.length; i++) {
    const ex = index.get(etapes[i].exercise.id), explication = index.get(etapes[i].explanation.id);
    assert.equal(ex.objective, lecons[i].task);
    assert.equal(explication.label, lecons[i].title);
    assert.equal(ex.task.expected.anchor, lecons[i].experienceId + ":check");
    assert.equal(ex.task.parameters.anchor, lecons[i].experienceId);
    assert.equal(etapes[i].legacyEventId, null);
    assert.equal(etapes[i].legacyStorageId, null);
  }
});

test("pilote cercle : deux générateurs distincts, aucun clone de tour ni agrégat converti en tentative", () => {
  const generes = objets.filter(o => ["circle-placement", "circle-value-quiz"].includes(o.task?.prepared.id));
  assert.equal(generes.length, 2);
  assert.deepEqual(new Set(generes.map(o => o.task.prepared.id)), new Set(["circle-placement", "circle-value-quiz"]));
  const quiz = objets.find(o => o.type === "quiz");
  const exerciceQuiz = generes.find(o => o.task.format === "qcm");
  assert.deepEqual(quiz.components, [{ id: exerciceQuiz.id, version: 1 }]);
  for (const o of generes) assert.deepEqual(o.task.parameters, o.task.prompt);
  assert.deepEqual(inventaire.units.filter(u => u.excludedAggregateKey).map(u => u.excludedAggregateKey).sort(), ["trigolab.best.place", "trigolab.best.quiz"]);
  const interdits = new Set(["studentAnswer", "obtainedScore", "learnerId", "attempts", "progression", "target", "correct", "options"]);
  function verifier(v) {
    if (v === null || typeof v !== "object") return;
    for (const [k, enfant] of Object.entries(v)) { assert.ok(!interdits.has(k), k); verifier(enfant); }
  }
  objets.forEach(verifier);
});
