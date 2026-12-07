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

test("pilote cercle : vingt-six candidats cohérents avec les sources exactes et les schémas", async () => {
  const schemas = await chargerSchemasExperiences();
  assert.equal(objets.length, 26);
  assert.equal(index.size, 26);
  assert.equal(objets.filter(o => o.type === "exercise").length, 10);
  assert.equal(objets.filter(o => o.type === "explanation").length, 11);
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

test("pilote cercle : modèle, commandes et méthodes gardent leurs sources et limites effectives", async () => {
  const visual = objets.find(o => o.type === "visualization"), manipulation = objets.find(o => o.type === "manipulation"), lab = objets.find(o => o.type === "lab");
  assert.equal(visual.sources[0].anchor, "export:compute");
  assert.equal(manipulation.actions.anchor, "export:bind");
  assert.equal(manipulation.constraints.anchor, "export:resolveAngle");
  assert.deepEqual(manipulation.components, [{ id: visual.id, version: 1 }]);
  assert.equal(lab.parameters.anchor, "export:store");
  assert.equal(lab.limits.anchor, "export:resolveAngle");
  assert.ok(lab.components.some(r => index.get(r.id)?.type === "guided-activity"));
  const methodes = objets.filter(o => o.id.includes("-methode-"));
  assert.equal(methodes.length, 3);
  for (const o of methodes) {
    const definition = await lecteur.source(o.sources[0], inventaire.sourceClosure);
    assert.equal(definition.label, o.label);
    assert.deepEqual(definition.supportedModes, ["explore", "learn", "compare"]);
    assert.equal(typeof definition.solve, "object");
    assert.equal(definition.solve.preparedExpression.kind, "FunctionExpression");
  }
  const initialisation = await lecteur.source(lab.parameters, inventaire.sourceClosure);
  assert.equal(initialisation.preparedExpression.kind, "CallExpression", "La référence décrit l'initialisation préparée ; elle ne lit pas un store apprenant.");
  const fermeture = await lecteur.fermeture(inventaire.sourceClosure);
  for (const o of objets) for (const p of o.provenance.migration.sourcePaths) assert.ok(fermeture.paths.includes(p));
  assert.equal(inventaire.assemblyEvidence, "docs/experiences/assemblage-cercle-s6.proposition.json");
  assert.ok(inventaire.remaining.some(r => r.includes("équivalence accessible")));
});

test("pilote cercle : un chemin de provenance hors fermeture ne devient pas une source autorisée", async () => {
  const lab = structuredClone(objets.find(o => o.type === "lab"));
  lab.provenance.migration.sourcePaths.push("src/ui/prive.js");
  const issues = [];
  await preparerSources({ objet: lab }, lecteur, (_e, rule) => issues.push(rule));
  assert.ok(issues.includes("S6-PROVENANCE"));
  delete lab.sourceClosure;
  const sansContexte = [];
  await preparerSources({ objet: lab }, lecteur, (_e, rule) => sansContexte.push(rule));
  assert.ok(sansContexte.includes("S6-SOURCE"));
  assert.ok(sansContexte.includes("S6-PROVENANCE"));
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
