// Lia V2 : expéditions suivies et trophées d'explorateur, calculés sur l'appareil (web/lia.js, ADR 0046).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as lia from "../../web/lia.js";
import { normaliser as normaliserTrophees } from "../../web/trophees.js";

const textes = (id) => ({ nom: id, description: `description ${id}` });

test("état relu : identifiants valides seulement, bornes respectées", () => {
  const e = lia.normaliserEtat({ sources: ["a", "a", "<b>", 3, "c"], expeditions: { x: ["a", "b", "../z"], "<y>": ["a"], vide: [] } });
  assert.deepEqual(e, { sources: ["a", "c"], expeditions: { x: ["a", "b"] }, metiers: [], enigmes: [], chasses: [] });
  assert.deepEqual(lia.normaliserEtat("n'importe quoi"), { sources: [], expeditions: {}, metiers: [], enigmes: [], chasses: [] });
  let s = {};
  for (let i = 0; i < lia.MAX_SOURCES + 5; i += 1) s = lia.noterSource(s, `s${i}`);
  assert.equal(s.sources.length, lia.MAX_SOURCES);
});

test("sources comptées une fois, expédition suivie remplacée sans doublon", () => {
  let e = lia.noterSource({}, "pythagore");
  e = lia.noterSource(e, "pythagore");
  assert.deepEqual(e.sources, ["pythagore"]);
  const carte = { cible: { id: "pythagore" }, etapes: [{ id: "fractions" }, { id: "pythagore" }] };
  e = lia.suivre(lia.suivre(e, carte), carte);
  assert.deepEqual(e.expeditions, { pythagore: ["fractions", "pythagore"] });
  assert.equal(lia.suivie(e, "pythagore"), true);
  assert.deepEqual(lia.suivre(e, { cible: { id: "x" }, etapes: [] }), e, "carte invalide ignorée");
});

test("trophées : Enquêteur, Cartographe, Éclaireur, Visionnaire ; instantané accepté par trophees.js", () => {
  let e = {};
  for (let i = 0; i < 10; i += 1) e = lia.noterSource(e, `s${i}`);
  e = lia.suivre(e, { cible: { id: "c" }, etapes: [{ id: "a" }, { id: "c" }] });
  const acquises = new Set(["a"]);
  const contexte = { acquise: (id) => acquises.has(id), matieres: ["maths", "svt", "maths"] };
  const avant = lia.badges(e, contexte, textes);
  assert.deepEqual(avant.map((b) => [b.id, b.actuel, b.obtenu]), [["lia-enqueteur", 10, true], ["lia-cartographe", 0, false], ["lia-eclaireur", 2, false], ["lia-visionnaire", 0, false], ["lia-sphinx", 0, false], ["lia-detective", 0, false], ["lia-boussole", 0, false]]);
  for (const cle of ["a-1", "a-1", "b-2", "c-0"]) e = lia.noterReussite(e, "chasses", cle);
  assert.deepEqual(e.chasses, ["a-1", "b-2", "c-0"]);
  assert.equal(lia.badges(e, contexte, textes)[5].obtenu, true, "Détective : 3 chasses");
  assert.deepEqual(lia.noterReussite(e, "autre", "x-1"), lia.normaliserEtat(e), "genre inconnu ignoré");
  for (const id of ["a", "a", "b", "c"]) e = lia.noterMetier(e, id);
  assert.deepEqual(e.metiers, ["a", "b", "c"]);
  assert.equal(lia.badges(e, contexte, textes)[3].obtenu, true, "3 métiers distincts");
  acquises.add("c");
  assert.equal(lia.badges(e, contexte, textes)[1].obtenu, true, "toutes les étapes maîtrisées");
  assert.deepEqual(lia.avancement(["a", "c", "d"], (id) => acquises.has(id)), { faites: 2, total: 3, prochaine: "d" });
  const module = lia.instantane(e, contexte, textes);
  assert.deepEqual(normaliserTrophees(module)?.badges.length, 7);
  assert.equal(lia.badges(e, { ...contexte, positionnements: 1 }, textes)[6].obtenu, true, "Boussole : un test terminé");
});
