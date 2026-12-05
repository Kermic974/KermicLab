// Progression partagée avec les agents et Mon suivi (sprint « Lia et l'équipe », lot 9).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as pa from "../../web/progression-agents.js";
import * as suivi from "../../web/suivi.js";

const resume = () => pa.resumeProgression({
  notions: ["fractions", "pythagore", "trigo-cercle", "<x>"],
  maitrise: (id) => ({ fractions: "maitrisee", pythagore: "a-revoir", "trigo-cercle": "en-cours" })[id] ?? "decouverte",
  decouvertes: ["fractions", "photosynthese"],
  dernierTest: { fractions: "acquis", pythagore: "fragile", "thales": "a-travailler" },
  lia: { expeditions: { pythagore: ["fractions", "pythagore"] }, metiers: ["data-analyst"] }, serie: 3, niveau: 2
});

test("résumé : identifiants publics bornés, classés par état, sans texte", () => {
  const r = resume();
  assert.deepEqual(r.notions, { maitrisees: ["fractions"], enCours: ["trigo-cercle"], aRevoir: ["pythagore"], decouvertes: ["fractions", "photosynthese"] });
  assert.deepEqual(r.positionnement, { acquis: ["fractions"], fragiles: ["pythagore"], aTravailler: ["thales"] });
  assert.deepEqual(r.expeditions, ["pythagore"]);
  assert.deepEqual(r.metiers, ["data-analyst"]);
  assert.equal(pa.resumeVide(pa.resumeProgression()), true);
  const valide = pa.normaliserResume({ ...r, notions: { maitrisees: ["fractions", "inconnue"] }, serie: -4, pirate: "x" }, { connu: (id) => id !== "inconnue" });
  assert.deepEqual(valide.notions.maitrisees, ["fractions"]);
  assert.equal(valide.serie, 0);
  assert.equal("pirate" in valide, false);
  assert.equal(pa.normaliserResume({ notions: { decouvertes: Array.from({ length: 100 }, (_, i) => `n${i}`) } }).notions.decouvertes.length, 20);
});

test("filtrage par rôle : professeur limité à ses notions, Métiers et Orientation à une synthèse", () => {
  const r = resume();
  const prof = pa.pourAgent(r, "professeur", (id) => id === "pythagore");
  assert.deepEqual(prof.notions.aRevoir, ["pythagore"]);
  assert.deepEqual(prof.notions.maitrisees, []);
  assert.deepEqual(prof.metiers, []);
  const metiers = pa.pourAgent(r, "expert-metiers");
  assert.deepEqual(Object.keys(metiers).sort(), ["expeditions", "metiers", "niveau", "orientation", "serie", "synthese", "v"]);
  assert.deepEqual(metiers.synthese, { maitrisees: 1, aRevoir: 1, aTravailler: 1 });
  assert.deepEqual(pa.pourAgent(r, "orchestratrice"), r);
});

test("actions de suivi : types fermés, identifiants connus, texte court et modéré ; jamais de validation", () => {
  const ok = { notionConnue: (id) => ["fractions", "pythagore"].includes(id), metierConnu: (id) => id === "data-analyst", texteSur: (t) => !/porno/.test(t) };
  const a = pa.actionsValides([
    { type: "revoir", id: "pythagore", texte: "" }, { type: "valider", id: "fractions" }, { type: "plan", id: "inconnue" },
    { type: "objectif", id: "", texte: "Faire 2 exercices par jour" }, { type: "metier", id: "data-analyst", texte: "" },
    { type: "objectif", id: "", texte: "x".repeat(200) }
  ], ok);
  assert.deepEqual(a.map((x) => x.type), ["revoir", "objectif", "metier"]);
  assert.deepEqual(pa.actionsValides([{ type: "objectif", id: "", texte: "Voir https://x.y" }, { type: "objectif", id: "", texte: "porno" }], ok), []);
  assert.equal(pa.actionsValides("x", ok).length, 0);
});

test("Mon suivi : accepter, annuler, marquer fait, bornes et relecture sûre", () => {
  let e = suivi.accepter(suivi.etatInitial(), { type: "revoir", id: "pythagore", texte: "" }, { agent: "lia", jour: "2026-12-01" });
  assert.equal(suivi.estSuivie(e, { type: "revoir", id: "pythagore" }), true);
  e = suivi.accepter(e, { type: "revoir", id: "pythagore", texte: "" }, { agent: "prof-college-maths", jour: "2026-12-02" });
  assert.equal(e.actions.length, 1, "pas de doublon");
  e = suivi.changerEtat(e, { type: "revoir", id: "pythagore" }, "faite");
  assert.deepEqual(suivi.actives(e), []);
  e = suivi.retirer(e, { type: "revoir", id: "pythagore" });
  assert.equal(e.actions.length, 0);
  assert.equal(suivi.accepter(e, { type: "valider", id: "x" }, { agent: "lia", jour: "2026-12-01" }).actions.length, 0);
  assert.equal(suivi.accepter(e, { type: "objectif", id: "", texte: "" }, { agent: "lia", jour: "2026-12-01" }).actions.length, 0);
  let beaucoup = suivi.etatInitial();
  for (let i = 0; i < 40; i += 1) beaucoup = suivi.accepter(beaucoup, { type: "objectif", texte: `Objectif ${i}` }, { agent: "lia", jour: "2026-12-01" });
  assert.equal(beaucoup.actions.length, suivi.MAX_ACTIONS);
  assert.deepEqual(suivi.normaliser({ actions: [{ type: "revoir", id: "<b>", agent: "lia", date: "2026-12-01", etat: "active" }] }).actions, []);
});

test("carnet d'orientation partagé (ADR 0050 §9) : choix guidés seulement, jamais les notes ; Orientation et Métiers seuls", () => {
  const carnet = { objectif: "metiers", gouts: ["aider", "inconnu", "nature"], matieres: ["svt"], notes: "Mon secret : je veux devenir vétérinaire" };
  const r = pa.resumeProgression({ carnet, metiersSuivis: ["veterinaire"], lia: { metiers: ["data-analyst"] } });
  assert.deepEqual(r.orientation, { objectif: "metiers", gouts: ["aider", "nature"], matieres: ["svt"] });
  assert.deepEqual(r.metiers, ["veterinaire", "data-analyst"], "métiers suivis d'abord");
  assert.ok(!JSON.stringify(r).includes("secret"), "les notes ne quittent jamais l'appareil");
  assert.deepEqual(pa.pourAgent(r, "conseil-orientation").orientation, r.orientation);
  assert.deepEqual(pa.pourAgent(r, "expert-metiers").orientation, r.orientation);
  assert.equal(pa.pourAgent(r, "professeur").orientation, null);
  assert.equal(pa.pourAgent(r, "autre").orientation, null);
  // Relu côté serveur : codes inconnus retirés, notes absentes même si on en envoie.
  assert.deepEqual(pa.normaliserResume({ orientation: { objectif: "pirate", gouts: ["aider"], notes: "x" } }).orientation, { objectif: null, gouts: ["aider"], matieres: [] });
  assert.equal(pa.normaliserResume({}).orientation, null);
  assert.equal(pa.resumeVide(pa.normaliserResume({ orientation: { gouts: ["aider"] } })), false);
});
