// Lia V5 : énigmes et chasses aux sources tirées du contenu publié (worker/src/enigmes.js, ADR 0046).
import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE } from "../../worker/src/generated/catalogue.js";
import { GUIDE_DONNEES } from "../../worker/src/generated/guide-donnees.js";
import { carteChasse, choisir, exercicesQcm, phrasesChasse, PHRASE_MAX, PHRASE_MIN } from "../../worker/src/enigmes.js";
import { carteChasseSources, carteEnigme } from "../../worker/src/guide.js";

const contenu = {
  niveaux: [
    { titre: "Intuition", paragraphes: ["Une **fraction** partage une unité en parts égales, toutes de la même taille. Court."] },
    { titre: "Le calcul", paragraphes: ["Pour additionner deux fractions, on les met d'abord au même dénominateur commun."] }
  ],
  application: { exercices: [
    { type: "qcm", titre: "Q1", question: "La **moitié** de 1 ?", choix: ["1/2", "2"], bonne: 0, explication: "Une part sur deux." },
    { type: "nombre", question: "1 + 1 ?", reponse: 2 },
    { type: "qcm", question: "Mauvaise bonne", choix: ["a", "b"], bonne: 5 }
  ] },
  situation: { etapes: [{ type: "qcm", question: "Étape ?", choix: ["x", "y", "z"], bonne: 2 }] }
};

test("énigmes : seuls les QCM publiés et cohérents, onglet d'origine, Markdown retiré", () => {
  assert.deepEqual(exercicesQcm(contenu), [
    { onglet: "application", titre: "Q1", question: "La moitié de 1 ?", choix: ["1/2", "2"], bonne: 0, explication: "Une part sur deux." },
    { onglet: "mise-en-situation", titre: "", question: "Étape ?", choix: ["x", "y", "z"], bonne: 2 }
  ]);
  assert.deepEqual(exercicesQcm(null), []);
});

test("chasse : phrases de longueur raisonnable rattachées à leur niveau ; « nulle part » quand deux niveaux", () => {
  const { titres, phrases } = phrasesChasse(contenu);
  assert.deepEqual(titres, ["Intuition", "Le calcul"]);
  assert.ok(phrases.every((p) => p.texte.length >= PHRASE_MIN && p.texte.length <= PHRASE_MAX));
  assert.deepEqual(phrases.map((p) => p.niveau), [0, 1]);
  assert.deepEqual(carteChasse(contenu, 1, "Nulle part"), { phrase: phrases[1].texte, choix: ["Intuition", "Le calcul", "Nulle part"], bonne: 1 });
  assert.equal(carteChasse(contenu, 9, "Nulle part"), null);
  assert.deepEqual(phrasesChasse({ niveaux: [contenu.niveaux[0]] }), { titres: [], phrases: [] }, "un seul niveau : rien à chercher");
});

test("choix du jour : déterministe, sur la notion ouverte si possible, parmi les notions visibles sinon", () => {
  const dispo = { a: 3, b: 2, c: 0 };
  const visibles = new Set(["a", "b", "c"]);
  assert.deepEqual(choisir(dispo, visibles, "b", 7), { id: "b", rang: 1, duJour: false });
  assert.deepEqual(choisir(dispo, visibles, "c", 7), choisir(dispo, visibles, null, 7));
  assert.deepEqual(choisir(dispo, visibles, null, 4), { id: "a", rang: 2, duJour: true });
  assert.deepEqual(choisir(dispo, new Set(["b"]), "a", 0), { id: "b", rang: 0, duJour: true }, "notion masquée ignorée");
  assert.equal(choisir({}, visibles, null, 1), null);
});

test("catalogue réel : chaque notion annoncée a bien ses énigmes et chasses, cartes valides", () => {
  for (const [id, n] of Object.entries(GUIDE_DONNEES.enigmes).slice(0, 60)) {
    const e = carteEnigme(CATALOGUE, id, n - 1);
    assert.equal(e.notion.id, id);
    assert.equal(e.cle, `${id}-${n - 1}`);
    assert.ok(e.bonne < e.choix.length);
  }
  for (const id of Object.keys(GUIDE_DONNEES.chasses).slice(0, 60)) {
    const c = carteChasseSources(CATALOGUE, id, 0, "Nulle part");
    assert.equal(c.notion.id, id);
    assert.ok(c.choix.length >= 3 && c.bonne < c.choix.length, id);
  }
  assert.equal(carteEnigme(CATALOGUE, null, 12).duJour, true);
});
