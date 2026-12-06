import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { appliquerCsp } from "./catalogue.mjs";
import { creerLecteurSources } from "./experiences-sources.mjs";
import { validerExercice } from "./gabarit.mjs";
import { assemblerRecetteS7, compilerPontRecetteS7, insererUneFois } from "./gabarit-recette-s7.mjs";
import { methodeConnue } from "../../web/evaluation-correction-v1.js";
import { jourValide, referenceEgale } from "../../web/evaluation-journal.js";

const racine = new URL("../../", import.meta.url);
const lireJson = chemin => readFile(new URL(chemin, racine), "utf8").then(JSON.parse);
const source = { path: "Sample/lab/systeme-solaire.html", anchor: "solaire-quiz-jour-nuit", format: "html" };
const pointReponse = "quizRacine.append(pourquoi, suite);";
const pointRecommencer = "qIndex = 0; score = 0; choisi = null; quiz();";

let scriptPont;

/** Produit une copie privée du vrai lab. Le rendu et les scores V0 continuent à utiliser le tableau QUIZ de la page. */
export async function preparerRecetteSolaireS7(jour) {
  assert.ok(jourValide(jour), "jour de recette S7 requis");
  const [experience, definition] = await Promise.all([
    lireJson("experiences/objets/pilote/experience.svt.systeme-solaire-quiz-jour-nuit.json"),
    lireJson("evaluations/objets/pilote-solaire/evaluation.svt.systeme-solaire-quiz-jour-nuit.json")
  ]);
  const [critere] = definition.criteria;
  assert.ok(experience.type === "exercise" && experience.task.format === "qcm" && !experience.sourceClosure && !experience.task.prepared);
  assert.deepEqual(experience.task.prompt, source);
  assert.deepEqual(experience.task.expected, source);
  assert.ok(definition.status === "draft" && definition.criteria.length === 1 &&
    referenceEgale(definition.experience, experience) && referenceEgale(critere.unit, experience) &&
    methodeConnue(critere.method)?.format === "qcm" && critere.observationKinds.includes("answer"));
  assert.deepEqual(definition.submissionPolicy, { allowPartial: false, maxSubmissions: 1 });
  const lecteur = creerLecteurSources(fileURLToPath(racine));
  const [html, prepare] = await Promise.all([lecteur.lire(source.path), lecteur.source(source)]);
  validerExercice(prepare, source.anchor);
  assert.equal(prepare.experienceId, source.anchor);
  const publicV0 = appliquerCsp(html);
  const avecReponse = insererUneFois(publicV0, pointReponse, `${pointReponse}\n        globalThis.recetteS7.reponse(q, i);`);
  const instrumente = insererUneFois(avecReponse, pointRecommencer, `${pointRecommencer} globalThis.recetteS7.recommencer();`);
  scriptPont ??= compilerPontRecetteS7(`
import { creerPontRecetteSolaire } from "./scripts/lib/evaluation-pont-solaire-recette-s7.js";
const config = JSON.parse(document.getElementById("kermiclab-recette-s7").textContent);
window.recetteS7 = creerPontRecetteSolaire({ ...config, validerDefinition, validerJournal });`);
  const recette = await assemblerRecetteS7(instrumente, { jour, prepare, definition, experience }, scriptPont);
  return { recette, publicV0 };
}
