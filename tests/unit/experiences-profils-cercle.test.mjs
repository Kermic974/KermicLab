import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { creerLecteurSources } from "../../scripts/lib/experiences-sources.mjs";
import { validerProfilCercleV1 } from "../../scripts/lib/experiences-profils-cercle-v1.mjs";
import { preparerSources } from "../../scripts/lib/experiences-sources.mjs";
import { chargerSchemasExperiences } from "../../scripts/lib/experiences-structure.mjs";

const lecteur = creerLecteurSources(fileURLToPath(new URL("../../", import.meta.url)));
const ref = (path, anchor) => ({ path, anchor, format: "module-data" });
const prepared = id => ({ id, version: 1, sourceClosure: { id: "circle-runtime", version: 1 } });
function lecon(id = "unite") {
  const parameters = ref("src/pedagogy/lessons.js", "cercle-lecon-" + id);
  return { format: "action", prepared: prepared("circle-lesson"), parameters,
    prompt: { ...parameters, anchor: parameters.anchor + ":task" },
    expected: { ...parameters, anchor: parameters.anchor + ":check" },
    actions: ref("src/ui/input.js", "export:bind") };
}
function jeu(quiz) {
  const generateur = ref("src/pedagogy/challenges.js", "export:" + (quiz ? "quizQuestion" : "placeQuestion"));
  const task = { format: quiz ? "qcm" : "action", prepared: prepared(quiz ? "circle-value-quiz" : "circle-placement"),
    prompt: generateur, parameters: generateur, expected: ref("src/ui/play.js", "function:" + (quiz ? "answerQuiz" : "validatePlace")) };
  if (quiz) task.feedback = [ref("src/pedagogy/challenges.js", "export:quizExplanation")];
  else task.actions = ref("src/ui/input.js", "export:bind");
  return task;
}

test("profils cercle : huit leçons réelles, placement et QCM générés sans occurrence inventée", async () => {
  const tasks = ["unite", "cosinus", "sinus", "identite-pythagore", "quadrants", "symetries", "tangente", "radians"].map(lecon).concat([jeu(false), jeu(true)]);
  for (const task of tasks) {
    const preuve = await validerProfilCercleV1(task, lecteur);
    assert.equal(preuve.id, task.prepared.id);
    assert.equal(preuve.adoptionStatus, "proposed");
    assert.match(preuve.closureSignature, /^[a-f0-9]{64}$/);
    assert.deepEqual(Object.keys(preuve).sort(), ["id", "version", "sourceClosure", "closureSignature", "adoptionStatus"].sort());
  }
});

test("profils cercle : un contrôle nommé ne peut remplacer celui de sa leçon ou de son jeu", async () => {
  const croisee = lecon(); croisee.expected = lecon("sinus").expected;
  await assert.rejects(validerProfilCercleV1(croisee, lecteur));
  const autre = jeu(false); autre.expected = ref("src/ui/play.js", "function:loadBest");
  await assert.rejects(validerProfilCercleV1(autre, lecteur));
  const fixe = jeu(true); fixe.parameters = lecon().parameters;
  await assert.rejects(validerProfilCercleV1(fixe, lecteur));
  const sansExplication = jeu(true); delete sansExplication.feedback;
  await assert.rejects(validerProfilCercleV1(sansExplication, lecteur));
});

test("profils cercle : absence de repli pour les versions, fonctions et données d'occurrence", async () => {
  const mutations = [
    t => { t.prepared.version = 2; },
    t => { t.prepared.sourceClosure.version = 2; },
    t => { t.prepared.callback = "checkTask"; },
    t => { t.target = 90; },
    t => { t.studentAnswer = 90; },
    t => { delete t.parameters; },
    t => { t.hints = [t.prompt]; },
    t => { t.parameters = ref("src/pedagogy/lessons.js", "cercle-lecon-future"); }
  ];
  for (const modifier of mutations) {
    const task = lecon(); modifier(task);
    await assert.rejects(validerProfilCercleV1(task, lecteur));
  }
  const archive = { ...lecteur, fermeture: async r => ({ ...await lecteur.fermeture(r), lifecycle: "archived" }) };
  await assert.rejects(validerProfilCercleV1(lecon(), archive));
});

test("profils cercle : refuse une unité enrichie d'état ou une option non comprise", async () => {
  for (const modification of [u => { u.progression = 1; }, u => { u.opts = { showTan: "true" }; }, u => { u.opts = { arbitraryCode: "f()" }; }, u => { u.check = () => true; }]) {
    const lecteurModifie = { ...lecteur, source: async (r, c) => {
      const v = await lecteur.source(r, c);
      if (r.anchor === "cercle-lecon-unite") { const copie = structuredClone(v); modification(copie); return copie; }
      return v;
    } };
    await assert.rejects(validerProfilCercleV1(lecon(), lecteurModifie));
  }
});

function definition(task) {
  return { id: "experience.mathematiques.fixture-cercle-prepare", type: "exercise", version: 1, status: "review",
    label: "Fixture du cercle", description: "Définition synthétique sans revue humaine.", objective: "Manipuler le cercle.",
    targets: ["notion.mathematiques.trigo-cercle"],
    provenance: { type: "editorial", references: [{ path: "docs/referentiel/normes/S6-v1.0.2.md", anchor: "S6.4-P" }] },
    sources: [task.parameters], sourceClosure: { ...task.prepared.sourceClosure }, task };
}

test("profils cercle : raccordement aux schémas et au contrôle de sources, sans changer les tâches littérales", async () => {
  const schema = (await chargerSchemasExperiences()).get("exercise");
  for (const task of [lecon(), jeu(false), jeu(true)]) {
    const objet = definition(task);
    assert.equal(schema(objet), true, JSON.stringify(schema.errors));
    const issues = [], e = { objet };
    await preparerSources(e, lecteur, (_e, rule) => issues.push(rule));
    assert.deepEqual(issues, []);
    assert.match(e.signature, /^[a-f0-9]{64}$/);
  }
  const litteral = definition(jeu(true));
  delete litteral.task.prepared;
  assert.equal(schema(litteral), false, "Le QCM littéral continue d'interdire parameters.");
  const sansParametres = definition(jeu(true)); delete sansParametres.task.parameters;
  assert.equal(schema(sansParametres), false);
  const champLibre = definition(jeu(true)); champLibre.task.prepared.rng = 42;
  assert.equal(schema(champLibre), false);
});

test("profils cercle : fermeture absente/divergente et adoption insuffisante restent bloquantes", async () => {
  for (const modifier of [o => { delete o.sourceClosure; }, o => { o.sourceClosure.version = 2; }, o => { o.task.prepared.sourceClosure.version = 2; }]) {
    const objet = definition(lecon()); modifier(objet);
    const issues = [];
    await preparerSources({ objet }, lecteur, (_e, rule) => issues.push(rule));
    assert.ok(issues.includes("S6-ANSWER"));
  }
  const objet = definition(lecon()); objet.status = "validated";
  const issues = [];
  await preparerSources({ objet }, lecteur, (_e, rule) => issues.push(rule));
  assert.ok(issues.includes("S6-EVIDENCE-VALIDATED"), "Le profil résolu ne vaut pas adoption.");
});
