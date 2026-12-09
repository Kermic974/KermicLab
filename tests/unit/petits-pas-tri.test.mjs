import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITES_TRI, preparerSelectionTri, validerSuggestionsTri } from "../../worker/src/petits-pas-tri.js";

test("Tri IA : aperçu et accord explicite ; seules les lignes sélectionnées sont préparées", () => {
  const brouillon = { accord: true, selection: [" Acheter un cahier ", "Idée de jeu pour l’atelier"] };
  const attendu = { elements: [{ ref: "1", resume: "Acheter un cahier" }, { ref: "2", resume: "Idée de jeu pour l’atelier" }] };
  assert.deepEqual(preparerSelectionTri(brouillon), attendu);
  assert.equal(brouillon.selection[0], " Acheter un cahier ");
  assert.equal(preparerSelectionTri({ ...brouillon, accord: false }), null);
  assert.equal(preparerSelectionTri({ ...brouillon, profil: { nom: "Fictif" } }), null);
  assert.equal(preparerSelectionTri({ ...brouillon, selection: [{ id: "local", texte: "Exemple" }] }), null);
});

test("Tri IA : sélection vide, taille excessive et texte multiligne sont refusés", () => {
  for (const selection of [[], [" "], ["a\nb"], ["a".repeat(LIMITES_TRI.texte + 1)], Array(7).fill("Exemple")]) {
    assert.equal(preparerSelectionTri({ accord: true, selection }), null);
  }
  assert.ok(preparerSelectionTri({ accord: true, selection: ["a".repeat(LIMITES_TRI.texte)] }));
});

test("Tri IA : catégories et références autorisées uniquement, sans écriture implicite", () => {
  const selection = preparerSelectionTri({ accord: true, selection: ["Un exemple de préparation", "Une deuxième idée"] });
  const a = { ref: "1", categorie: "tache" };
  assert.deepEqual(validerSuggestionsTri({ suggestions: [a] }, selection), [a]);
  assert.deepEqual(validerSuggestionsTri({ suggestions: [] }, selection), []);
  for (const choix of [
    [{ ref: "9", categorie: "idee" }], [a, a],
    [{ ref: "1", categorie: "diagnostic" }], [{ ...a, outil: "creer" }], [{ ...a, resume: "Texte non attendu" }]
  ]) assert.equal(validerSuggestionsTri({ suggestions: choix }, selection), null);
  assert.equal(validerSuggestionsTri({ suggestions: [a], appliquer: true }, selection), null);
  assert.equal(selection.elements[0].resume, "Un exemple de préparation");
});
