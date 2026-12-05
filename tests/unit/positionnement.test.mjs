// Tests de positionnement (web/positionnement.js, ADR 0048) : données locales, ciblage, moteur en étapes, classement.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as p from "../../web/positionnement.js";

const banque = {
  v: 1,
  notions: {
    a: { titre: "A", matiere: "mathematiques", rang: 1, classes: ["CM1"], prerequis: [], exercices: ["app-1", "app-2"] },
    b: { titre: "B", matiere: "mathematiques", rang: 2, classes: ["6e"], prerequis: ["a"], exercices: ["app-1", "app-2", "defi-1"] },
    c: { titre: "C", matiere: "mathematiques", rang: 3, classes: ["4e"], prerequis: ["b"], exercices: ["app-1"] },
    d: { titre: "D", matiere: "svt", rang: 3, classes: ["4e"], prerequis: [], exercices: [] },
    e: { titre: "E", matiere: "svt", rang: 4, prerequis: ["d"], exercices: ["app-1", "app-2"] }
  },
  disciplines: { geo: { nom: "Géométrie", notions: ["b", "c"] }, bio: { nom: "Biologie", notions: ["d", "e"] } },
  metiers: { infirmier: { nom: "Infirmier", disciplines: ["bio"] } }
};

test("exercices du catalogue : QCM et réponses numériques valides, références app-N et defi-N", () => {
  const contenu = { application: { exercices: [
    { type: "qcm", question: "Q", choix: ["a", "b"], bonne: 1 }, { type: "nombre", question: "N", reponse: 3 },
    { type: "qcm", question: "Mauvais", choix: ["a"], bonne: 0 }] }, situation: { etapes: [{ type: "nombre", question: "S", reponse: 1, tolerance: 0.1 }] } };
  assert.deepEqual(p.exercicesPositionnement(contenu), ["app-1", "app-2", "defi-1"]);
  assert.equal(p.exerciceParRef(contenu, "app-2").reponse, 3);
  assert.equal(p.exerciceParRef(contenu, "app-3"), null);
  assert.equal(p.exerciceParRef(contenu, "ia-1"), null);
});

test("données locales : normalisation bornée, aucun texte libre, consentement versionné", () => {
  const brut = {
    consentement: { version: "autre", date: "2026-11-30", synchro: true },
    tests: [{ id: "t1", cree: "2026-11-30", duree: "court", notions: ["a", "<b>"], cible: { matieres: ["mathematiques"], classes: ["4e", "X"] },
      items: [{ notion: "a", exercice: "app-1", source: "catalogue", juste: true, reponse: "texte libre" }, { notion: "a", exercice: "../x", source: "catalogue", juste: true }] }],
    plans: [{ id: "p1", cree: "2026-11-30", duree: "court", sessions: [] }]
  };
  const e = p.normaliser(brut);
  assert.deepEqual(e.consentement, { version: null, date: null, synchro: false }, "version inconnue : pas de consentement");
  assert.deepEqual(e.tests[0].notions, ["a"]);
  assert.deepEqual(e.tests[0].cible.classes, ["4e"]);
  assert.deepEqual(e.tests[0].items, [{ notion: "a", exercice: "app-1", source: "catalogue", juste: true }], "la saisie n'est jamais gardée");
  assert.deepEqual(e.plans, [], "plan sans session écarté");
  assert.equal(p.doitSynchroniser(e), false);
  const ok = p.consentir(e, { synchro: true, jour: "2026-11-30" });
  assert.deepEqual(ok.consentement, { version: p.VERSION_CGU, date: "2026-11-30", synchro: true });
  assert.equal(p.doitSynchroniser(ok), true);
  assert.equal(p.doitSynchroniser(p.retirerSynchro(ok)), false);
  let lourd = p.etatInitial();
  for (let i = 0; i < 30; i += 1) lourd = p.enregistrerTest(lourd, p.creerTest({ id: `t${i}`, jour: "2026-11-30", cible: {}, duree: "court", notions: ["a"] }));
  assert.equal(lourd.tests.length, p.MAX_TESTS);
});

test("ciblage : union des matières, disciplines et métiers ; classes en filtre ; jeux exclus ; ordre par niveau", () => {
  assert.deepEqual(p.notionsDeCible(banque, { matieres: ["mathematiques"] }), ["a", "b", "c"]);
  assert.deepEqual(p.notionsDeCible(banque, { metiers: ["infirmier"] }), ["d", "e"]);
  assert.deepEqual(p.notionsDeCible(banque, { disciplines: ["geo"], metiers: ["infirmier"] }), ["b", "c", "d", "e"]);
  assert.deepEqual(p.notionsDeCible(banque, { matieres: ["mathematiques", "svt"], classes: ["4e"] }), ["c", "d"]);
  assert.deepEqual(p.notionsDeCible(banque, { classes: ["6e"] }), ["b"], "classes seules : toutes les notions de ces classes");
  assert.deepEqual(p.notionsDeCible(banque, {}), []);
});

test("plan : une session si la cible tient dans la durée, sinon des sessions par matière", () => {
  const seul = p.planifier(banque, { matieres: ["mathematiques"] }, "court", { id: "p1", jour: "2026-11-30" });
  assert.deepEqual(seul.plan.sessions.map((s) => s.notions), [["a", "b", "c"]]);
  const petit = { ...banque, notions: Object.fromEntries(Object.entries(banque.notions)) };
  const plan = p.planifier(petit, { matieres: ["mathematiques", "svt"] }, "court", { id: "p2", jour: "2026-11-30" });
  assert.equal(p.notionsParSession("court"), 6);
  assert.equal(plan.plan.sessions.length, 1, "5 notions tiennent dans une session courte");
  const grand = { notions: Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`n${i}`, { matiere: i < 9 ? "mathematiques" : "svt", rang: i, exercices: ["app-1"] }])) };
  const multi = p.planifier(grand, { matieres: ["mathematiques", "svt"] }, "court", { id: "p3", jour: "2026-11-30" });
  assert.deepEqual(multi.plan.sessions.map((s) => [s.titre, s.notions.length]), [["mathematiques", 6], ["mathematiques", 3], ["svt", 5]]);
  assert.equal(multi.ecartees, 0);
});

test("moteur : balayage du milieu, descente vers les prérequis, consolidation, budget, déterminisme", () => {
  let t = p.creerTest({ id: "t", jour: "2026-11-30", cible: { matieres: ["mathematiques"] }, duree: "court", notions: ["b", "c"] });
  assert.deepEqual(p.ordreBalayage(["a", "b", "c", "d", "e"]), ["c", "d", "b", "e", "a"]);
  const q1 = p.prochaine(t, banque);
  assert.equal(q1.etape, "balayage");
  assert.equal(q1.notion, "b");
  assert.deepEqual(p.prochaine(t, banque), q1, "même test, même question");
  t = p.repondre(t, { ...q1, source: "catalogue", juste: false });
  const q2 = p.prochaine(t, banque);
  t = p.repondre(t, { ...q2, source: "catalogue", juste: true });
  const q3 = p.prochaine(t, banque);
  assert.deepEqual([q3.notion, q3.etape], ["a", "ciblage"], "b échouée : on descend vers son prérequis");
  t = p.repondre(t, { ...q3, source: "catalogue", juste: true });
  const q4 = p.prochaine(t, banque);
  assert.equal(q4.etape, "consolidation");
  assert.notEqual(q4.exercice, q1.exercice, "jamais deux fois le même exercice");
  for (let i = 0; i < 20 && p.prochaine(t, banque); i += 1) t = p.repondre(t, { ...p.prochaine(t, banque), source: "catalogue", juste: true });
  assert.ok(t.items.length <= p.DUREES.court);
  assert.equal(p.etape(t, banque), "termine");
});

test("notion sans exercice : question IA demandée ; l'IA seule ne suffit jamais à « acquis »", () => {
  let t = p.creerTest({ id: "t2", jour: "2026-11-30", cible: {}, duree: "court", notions: ["d"] });
  const q = p.prochaine(t, banque);
  assert.deepEqual(q, { notion: "d", exercice: null, etape: "balayage" });
  t = p.repondre(t, { notion: "d", exercice: "ia-1", source: "ia", juste: true });
  assert.equal(p.classer(t, banque).notions.d, "fragile");
  const sans = p.repondre(p.creerTest({ id: "t3", jour: "2026-11-30", cible: {}, duree: "court", notions: ["d"] }), { notion: "d", exercice: null, source: "aucune", juste: true });
  assert.deepEqual(sans.items[0], { notion: "d", exercice: "aucun", source: "aucune", juste: null }, "non évaluée");
  assert.deepEqual(p.classer(sans, banque).notions, {});
});

test("classement et plan de travail : à travailler d'abord, puis fragiles, par niveau", () => {
  let t = p.creerTest({ id: "t4", jour: "2026-11-30", cible: {}, duree: "standard", notions: ["a", "b", "c"] });
  for (const [notion, juste, exercice] of [["a", true, "app-1"], ["b", false, "app-1"], ["b", true, "app-2"], ["c", false, "app-1"]]) t = p.repondre(t, { notion, exercice, source: "catalogue", juste });
  const r = p.classer(t, banque);
  assert.deepEqual(r.notions, { a: "acquis", b: "fragile", c: "a-travailler" });
  assert.deepEqual(r.plan, ["c", "b"]);
  assert.deepEqual(r.parMatiere, { mathematiques: { acquis: 1, fragile: 1, "a-travailler": 1 } });
  assert.deepEqual([r.justes, r.total], [2, 4]);
});

test("plan en plusieurs sessions : le test terminé est rattaché à sa session, puis la suivante", () => {
  const grand = { notions: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`n${i}`, { matiere: "mathematiques", rang: i, exercices: ["app-1"] }])) };
  const { plan } = p.planifier(grand, { matieres: ["mathematiques"] }, "court", { id: "plan", jour: "2026-11-30" });
  let e = p.enregistrerPlan(p.etatInitial(), plan);
  const s1 = p.prochaineSession(e, e.plans[0]);
  const t = p.terminer(p.creerTest({ id: "s1", jour: "2026-11-30", cible: plan.cible, duree: "court", notions: s1.notions, plan: "plan" }));
  e = p.enregistrerTest(e, t);
  assert.equal(e.plans[0].sessions[0].test, "s1");
  assert.deepEqual(p.prochaineSession(e, e.plans[0]).notions, plan.sessions[1].notions);
  assert.equal(p.testEnCours(e), null);
});

test("banque publiée : chaque référence d'exercice existe dans le contenu publié de sa notion", async () => {
  const publiee = JSON.parse(await readFile(new URL("../../dist/positionnement.json", import.meta.url), "utf8"));
  const total = Object.values(publiee.notions).reduce((s, n) => s + n.exercices.length, 0);
  assert.ok(total > 2000, `${total} exercices`);
  for (const id of Object.keys(publiee.notions).slice(0, 80)) {
    const contenu = JSON.parse(await readFile(new URL(`../../dist/contenus/${id}.json`, import.meta.url), "utf8").catch(() => "null"));
    if (!contenu) continue;
    for (const ref of publiee.notions[id].exercices) assert.ok(p.exerciceParRef(contenu, ref), `${id} ${ref}`);
  }
  assert.ok(Object.values(publiee.metiers).every((m) => m.disciplines.every((d) => publiee.disciplines[d])));
});
