import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { recommander } from "../../web/recommandation.js";

// Recommandation déterministe (feuille de route, phase 2 ; issue #186).
const racine = fileURLToPath(new URL("../..", import.meta.url));
const notions = [
  { id: "fractions", titre: "Les fractions", matiere: "mathematiques", niveaux: ["cycle-3", "cycle-4"], prerequis: [] },
  { id: "nombres-decimaux", titre: "Les nombres décimaux", matiere: "mathematiques", niveaux: ["cycle-3"], prerequis: [] },
  { id: "proportionnalite", titre: "La proportionnalité", matiere: "mathematiques", niveaux: ["cycle-3", "cycle-4"], prerequis: ["fractions", "nombres-decimaux"] },
  { id: "thales", titre: "Le théorème de Thalès", matiere: "mathematiques", niveaux: ["cycle-4"], prerequis: ["proportionnalite"] },
  { id: "probabilites", titre: "Les probabilités", matiere: "mathematiques", niveaux: ["cycle-4", "seconde"], prerequis: ["fractions"] },
  { id: "chimie", titre: "La chimie", matiere: "physique-chimie", niveaux: ["cycle-4"], prerequis: ["fractions"] },
  { id: "sudoku", titre: "Sudoku", matiere: "jeux", prerequis: ["fractions"] }
];
const etats = (table) => (id) => table[id] ?? { etat: "non-commencee", revision: null };
const maitrisee = (revision = "2026-11-14") => ({ etat: "maitrisee", revision });

test("recommandation : rien de maîtrisé → aucune proposition (l'accueil garde sa suggestion)", () => {
  assert.equal(recommander({ notions, maitrise: etats({}) }), null);
  assert.equal(recommander({ notions: [], maitrise: etats({}) }), null);
  assert.equal(recommander({ notions: undefined, maitrise: etats({}) }), null);
});

test("recommandation : prochaine notion dont tous les prérequis sont maîtrisés, avec la raison", () => {
  const r = recommander({ notions, maitrise: etats({ fractions: maitrisee() }), matiere: "mathematiques" });
  assert.equal(r.notion.id, "probabilites", "proportionnalité exige aussi les décimaux ; le jeu n'est jamais proposé");
  assert.deepEqual(r.raison, { cle: "recoPrerequis", variables: { prerequis: ["Les fractions"] } });
  const deux = recommander({ notions, maitrise: etats({ fractions: maitrisee(), "nombres-decimaux": { etat: "a-revoir", revision: "2026-11-01" } }) });
  assert.equal(deux.raison.cle, "recoRevision", "une révision due passe avant une nouvelle notion");
});

test("recommandation : départage par matière de la dernière notion, puis niveau de début, puis ordre du catalogue", () => {
  const base = etats({ fractions: maitrisee(), "nombres-decimaux": maitrisee() });
  const maths = recommander({ notions, maitrise: base, matiere: "mathematiques" });
  assert.equal(maths.notion.id, "proportionnalite", "cycle 3 avant cycle 4");
  assert.deepEqual(maths.raison.variables.prerequis, ["Les fractions", "Les nombres décimaux"]);
  assert.equal(recommander({ notions, maitrise: base, matiere: "physique-chimie" }).notion.id, "chimie");
  const acquises = etats({ fractions: maitrisee(), "nombres-decimaux": maitrisee(), proportionnalite: maitrisee(), probabilites: maitrisee(), chimie: maitrisee() });
  assert.equal(recommander({ notions, maitrise: acquises }).notion.id, "thales");
  const tout = etats(Object.fromEntries(notions.map((n) => [n.id, maitrisee()])));
  assert.equal(recommander({ notions, maitrise: tout }), null, "tout est maîtrisé et rien n'est à revoir");
});

test("recommandation : révision la plus ancienne d'abord, puis par identifiant", () => {
  const r = recommander({ notions, maitrise: etats({
    thales: { etat: "a-revoir", revision: "2026-11-10" }, fractions: { etat: "a-revoir", revision: "2026-11-03" },
    probabilites: { etat: "a-revoir", revision: "2026-11-03" }
  }) });
  assert.deepEqual(r.raison, { cle: "recoRevision", variables: { titre: "Les fractions", date: "2026-11-03" } });
});

test("recommandation : mêmes données, même proposition, quel que soit l'appel", () => {
  const donnees = { notions, maitrise: etats({ fractions: maitrisee(), "nombres-decimaux": maitrisee() }), matiere: "mathematiques" };
  const premiere = recommander(donnees);
  for (let i = 0; i < 5; i++) assert.deepEqual(recommander(donnees), premiere);
  assert.deepEqual(notions.map((n) => n.id), ["fractions", "nombres-decimaux", "proportionnalite", "thales", "probabilites", "chimie", "sudoku"], "catalogue non modifié");
});

test("recommandation : raisons traduites en français et en anglais", async () => {
  for (const langue of ["fr", "en"]) {
    const textes = JSON.parse(await readFile(`${racine}web/i18n/${langue}.json`, "utf8"));
    assert.match(textes.recoPrerequis, /\{prerequis\}/, langue);
    assert.match(textes.recoRevision, /\{titre\}.*\{date\}/, langue);
    for (const cle of ["recoRevisionSurTitre", "recoReviser", "recoNote"]) assert.ok(textes[cle], `${langue} : ${cle}`);
  }
});

test("lacune (ADR 0050, lot E2) : prérequis non acquis d'une notion en cours ou à travailler, explication fournie", async () => {
  const { recommander, ALGORITHME } = await import("../../web/recommandation.js");
  const { confianceMaitrise, preuvesNotion, TAXONOMIE } = await import("../../web/evenements.js");
  const notions = [
    { id: "partage", titre: "Partager", matiere: "mathematiques" },
    { id: "fractions", titre: "Les fractions", matiere: "mathematiques", prerequis: ["partage"] }
  ];
  const etats = { partage: "decouverte", fractions: "en-cours" };
  const r = recommander({ notions, maitrise: (id) => ({ etat: etats[id] }), preuves: (id) => ({ niveau: "faible", id }) });
  assert.equal(r.notion.id, "partage");
  assert.equal(r.raison.cle, "recoLacune");
  assert.deepEqual(r.explication, { algorithme: ALGORITHME, regle: "lacune", cible: "fractions", prerequis: "partage", etatPrerequis: "decouverte", preuves: { niveau: "faible", id: "fractions" } });
  const viaTest = recommander({ notions, maitrise: (id) => ({ etat: id === "fractions" ? "non-commencee" : "decouverte" }), aTravailler: ["fractions"] });
  assert.equal(viaTest.raison.cle, "recoLacune", "le positionnement suffit à viser une notion");
  // Confiance : peu de preuves → faible ; réussites avec indice → jamais forte.
  const n = { validations: 2, exercices: { a: { reponses: 2, reussi: true, apresIndice: false }, b: { reponses: 1, reussi: true, apresIndice: false } } };
  assert.deepEqual(preuvesNotion(n), { reponses: 3, tentes: 2, reussis: 2, apresIndice: 0, validations: 2 });
  assert.equal(confianceMaitrise(n).niveau, "forte");
  assert.equal(confianceMaitrise({ exercices: { a: { reponses: 1, reussi: true, apresIndice: true } } }).niveau, "faible");
  assert.equal(confianceMaitrise({ validations: 3, exercices: { a: { reponses: 1, reussi: true, apresIndice: true } } }).niveau, "moyenne");
  assert.equal(TAXONOMIE.reponse, "QUESTION_ANSWERED");
});
