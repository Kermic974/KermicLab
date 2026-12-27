import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { JEUX, classificationJeu, jeuPourMatieres } from "../../web/contrat-jeux.js";

const lire = (chemin) => readFile(new URL("../../" + chemin, import.meta.url), "utf8");
const json = async (chemin) => JSON.parse(await lire(chemin));
const annexe = await json("experiences/perimetre-migration-v1.json");
const jeux = annexe.entries.filter((e) => e.discipline === "jeux");

test("Neuf jeux du périmètre S6, familles compatibles avec les catégories ADR 0039 et modes typés", async () => {
  const types = (await json("experiences/schemas/common.schema.json")).properties.type.enum;
  const categories = { nombres: "calcul", logique: "calcul", strategie: "strategie", cartes: "strategie", langage: "mots" };
  assert.equal(jeux.length, 9);
  assert.deepEqual(Object.keys(JEUX).sort(), jeux.map((e) => e.id).sort());
  for (const { id } of jeux) {
    const c = classificationJeu(id);
    const fiche = await lire(`catalogue/${id}/fiche.md`);
    assert.equal(fiche.match(/^sujet: (.+)$/m)?.[1], "jeux/" + id);
    assert.ok(Object.hasOwn(categories, c.famille));
    assert.equal(fiche.match(/^categorie: (.+)$/m)?.[1], categories[c.famille]);
    assert.equal(c.statut, "review");
    assert.ok(c.intention && c.interaction && c.restitution && c.difficulte);
    assert.equal(c.typePrincipal, "manipulation");
    assert.deepEqual(c.activites, Object.keys(c.typesActivite));
    for (const type of Object.values(c.typesActivite)) assert.ok(types.includes(type), type);
    const academie = !["2048", "sudoku", "mots-croises"].includes(id);
    assert.deepEqual(c.typesActivite, {
      partie: "manipulation",
      ...(academie ? { lecon: "guided-activity", revision: "exercise", defi: "exercise" } : {}),
      ...(id === "pendu" ? { orthographe: "exercise" } : {})
    });
  }
  assert.equal(classificationJeu("absent"), null);
  assert.equal(classificationJeu("__proto__"), null);
});

test("Les 13 cibles éditoriales sont des notions du référentiel associées aux seules fiches prévues", async () => {
  const dossier = "referentiel/objets/cibles-s6/";
  const fichiers = await readdir(new URL("../../" + dossier, import.meta.url));
  const candidates = new Set();
  for (const fichier of fichiers.filter((f) => f.endsWith(".json"))) {
    const cible = await json(dossier + fichier);
    if (cible.provenance.ref !== "docs/experiences/cibles-et-extension-s6.md#cibles-des-jeux") continue;
    assert.equal(cible.type, "notion");
    assert.ok(["review", "validated"].includes(cible.status));
    candidates.add(cible.id);
  }
  assert.equal(candidates.size, 13);
  for (const { id, allowedTargets } of jeux) {
    const attendues = allowedTargets.filter((cible) => candidates.has(cible));
    assert.ok(attendues.length > 0);
    assert.deepEqual([...JEUX[id].ciblesEditoriales].sort(), attendues.sort(), id);
  }
  assert.deepEqual(new Set(jeux.flatMap(({ id }) => JEUX[id].ciblesEditoriales)), candidates);
});

test("Seule la cible explicite Puissances, publiée en mathématiques, autorise le partage professeur", async () => {
  const projection = await json("referentiel/projection-v0.json");
  for (const { id, allowedTargets } of jeux) {
    for (const cible of JEUX[id].cibles) {
      assert.equal(projection.notions[cible.notion], cible.id);
      assert.ok(allowedTargets.includes(cible.id));
    }
    assert.equal(jeuPourMatieres(id, ["mathematiques"], (n) => n === "puissances" ? "mathematiques" : null), id === "2048");
    assert.equal(jeuPourMatieres(id, ["francais"], () => "francais"), false);
    assert.equal(jeuPourMatieres(id, ["mathematiques"], () => null), false);
  }
  classificationJeu("pendu").cibles.push(...JEUX["2048"].cibles);
  assert.equal(jeuPourMatieres("pendu", ["mathematiques"], () => "mathematiques"), false);
  assert.equal(jeuPourMatieres("inconnu", ["mathematiques"], () => "mathematiques"), false);
});
