// Carnet d'orientation modifiable et entretien guidé avec Clara (ADR 0050 §9).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as carnet from "../../web/carnet.js";
import * as entretien from "../../web/entretien-orientation.js";
import { preparerCarte } from "../../web/metiers.js";

test("carnet : choix guidés bornés, codes inconnus retirés, notes nettoyées et bornées", () => {
  const c = carnet.normaliser({ objectif: "metiers", gouts: ["aider", "pirate", "aider", "nature", "creer", "bouger", "soigner", "numerique"], matieres: ["svt", "jeux", "eps"],
    notes: `Mes envies\u0000\nvétérinaire${"x".repeat(2000)}` });
  assert.equal(c.objectif, "metiers");
  assert.deepEqual(c.gouts, ["aider", "nature", "creer", "bouger", "soigner"], "5 goûts au plus, sans doublon ni code inconnu");
  assert.deepEqual(c.matieres, ["svt", "eps"], "« jeux » n'est pas une matière du carnet");
  assert.equal(c.notes.length, carnet.MAX_NOTES);
  assert.ok(c.notes.startsWith("Mes envies \nvétérinaire"), "caractère de contrôle retiré, saut de ligne gardé");
  assert.equal(carnet.normaliser({ objectif: "pirate" }).objectif, null);
  assert.deepEqual(carnet.basculer(carnet.basculer(carnet.etatInitial(), "gouts", "aider"), "gouts", "aider").gouts, []);
  assert.equal(carnet.partageable(carnet.etatInitial()), null);
  assert.deepEqual(carnet.partageable({ ...c, notes: "secret" }), { objectif: "metiers", gouts: c.gouts, matieres: c.matieres });
  // Stockage : relecture tolérante.
  const memoire = new Map();
  const stockage = { getItem: (k) => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, v) };
  carnet.sauver(stockage, c);
  assert.deepEqual(carnet.charger(stockage), c);
  memoire.set(carnet.CLE_STOCKAGE, "pas du json");
  assert.deepEqual(carnet.charger(stockage), carnet.etatInitial());
});

test("carnet : pistes de métiers déterministes, réelles, sans les métiers déjà suivis", async () => {
  const carte = preparerCarte(JSON.parse(await readFile(new URL("../../dist/metiers.json", import.meta.url), "utf8")));
  const choix = { gouts: ["soigner", "aider"], matieres: ["svt"] };
  const pistes = carnet.pistesMetiers(carte, choix);
  assert.equal(pistes.length, 3);
  assert.ok(pistes.every((id) => carte.metiers.has(id)), "métiers du référentiel");
  assert.ok(pistes.every((id) => carte.metiers.get(id).categorie === "health" || carte.metiers.get(id).categorie === "services"));
  assert.deepEqual(carnet.pistesMetiers(carte, choix), pistes, "même résultat à chaque appel");
  assert.ok(!carnet.pistesMetiers(carte, choix, { exclure: [pistes[0]] }).includes(pistes[0]));
  assert.deepEqual(carnet.pistesMetiers(carte, {}), [], "sans choix, aucune piste inventée");
  assert.deepEqual(carnet.pistesMetiers(null, choix), []);
});

test("entretien guidé : chaque étape remplit le carnet, les réponses hors liste sont ignorées", () => {
  let c = carnet.etatInitial();
  assert.deepEqual(entretien.ETAPES.map((e) => e.id), ["gouts", "matieres", "equipe", "lieu"]);
  c = entretien.appliquer(c, "gouts", ["aider", "nature", "soigner", "creer", "pirate"]);
  assert.deepEqual(c.gouts, ["aider", "nature", "soigner"], "3 réponses au plus");
  c = entretien.appliquer(c, "matieres", ["svt", "maths-inconnues"]);
  assert.deepEqual(c.matieres, ["svt"]);
  c = entretien.appliquer(c, "equipe", ["equipe"]);
  assert.ok(c.gouts.includes("equipe"));
  c = entretien.appliquer(c, "equipe", ["seul"]);
  assert.ok(!c.gouts.includes("equipe"), "changer d'avis retire le goût de la paire");
  c = entretien.appliquer(c, "lieu", ["dedans"]);
  assert.ok(!c.gouts.includes("dehors"));
  assert.equal(entretien.appliquer(c, "inconnue", ["x"]).gouts.length, c.gouts.length);
  assert.equal(entretien.suivante("gouts"), "matieres");
  assert.equal(entretien.suivante("lieu"), null);
});
