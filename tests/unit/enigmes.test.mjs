// Lia V5 : énigmes et chasses aux sources tirées du contenu publié (worker/src/enigmes.js, ADR 0046).
import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE } from "../../worker/src/generated/catalogue.js";
import { GUIDE_DONNEES } from "../../worker/src/generated/guide-donnees.js";
import { carteChasse, choisir, exercicesEnigme, exercicesQcm, phrasesChasse, PHRASE_MAX, PHRASE_MIN } from "../../worker/src/enigmes.js";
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
    if (e.format === "qcm") assert.ok(e.bonne < e.choix.length);
    else assert.ok(Number.isFinite(e.reponse), id);
  }
  for (const id of Object.keys(GUIDE_DONNEES.chasses).slice(0, 60)) {
    const c = carteChasseSources(CATALOGUE, id, 0, "Nulle part");
    assert.equal(c.notion.id, id);
    assert.ok(c.choix.length >= 3 && c.bonne < c.choix.length, id);
  }
  assert.equal(carteEnigme(CATALOGUE, null, 12).duJour, true);
});

test("énigmes numériques (lot G) : réponse, tolérance, unité et solution gardées, dans l'ordre des onglets", () => {
  const c = { ...contenu, application: { exercices: [
    contenu.application.exercices[0],
    { type: "nombre", titre: "Hypoténuse", question: "Combien ?", reponse: 15, unite: "cm", solution: "√225 = **15**", tolerance: 0.1 },
    { type: "nombre", question: "Sans réponse" },
    { type: "nombre", question: "Tolérance négative", reponse: 1, tolerance: -1 }
  ] } };
  const e = exercicesEnigme(c);
  assert.deepEqual(e.map((x) => [x.onglet, x.format]), [["application", "qcm"], ["application", "nombre"], ["mise-en-situation", "qcm"]]);
  assert.deepEqual(e[1], { onglet: "application", format: "nombre", bloc: 2, titre: "Hypoténuse", question: "Combien ?", reponse: 15, tolerance: 0.1, unite: "cm", solution: "√225 = 15" });
  assert.deepEqual(e.map((x) => x.bloc), [1, 2, 1], "rang de l'exercice dans son onglet (ancre de la source)");
});

test("langue (lot G) : notions de la langue demandée, sinon contenu français signalé", () => {
  const maquettes = [{ id: "a", titre: "A", sujet: "m/a", version: "1.0.0", langues: ["fr"] }, { id: "b", titre: "B", sujet: "m/b", version: "1.0.0", langues: ["fr", "en"] }];
  const page = `<script type="application/json" id="kermiclab-contenu">${JSON.stringify(contenu)}</script>`;
  const catalogue = { index: { maquettes }, pages: { a: { fr: page }, b: { fr: page, en: page } } };
  const donnees = { enigmes: { a: 2, b: 2 } };
  for (const jour of [0, 1, 2, 3]) assert.equal(carteEnigme(catalogue, null, jour, donnees, "en").notion.id, "b", `jour ${jour}`);
  assert.equal(carteEnigme(catalogue, null, 0, donnees, "en").traduite, true);
  const francais = { index: { maquettes: [maquettes[0]] }, pages: { a: { fr: page } } };
  assert.equal(carteEnigme(francais, null, 0, donnees, "en").traduite, false);
});
