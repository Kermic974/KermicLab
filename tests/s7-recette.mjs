import { readFile } from "node:fs/promises";
import { genererPageRecetteS7 } from "../scripts/lib/gabarit-recette-s7.mjs";

const base = JSON.parse(await readFile(new URL("./fixtures/evaluations/base.json", import.meta.url), "utf8"));
const id = "recette-s7", version = "0.0.1";
const fiche = { id, version, titre: "Recette synthétique S7", sujet: "mathematiques/calcul", date: "2026-11-24" };
const qcm = { ...base.prepared, experienceId: base.experience.id, legacyEventId: "app-1", indices: ["Compte les unités.", "Ajoute une unité."] };
const nombre = { experienceId: "experience.maths.fraction-demo", legacyEventId: "app-2", type: "nombre",
  question: "Réduis 6/8.", reponse: 0.75, fractionIrreductible: true, solution: "Divise par 2.", indices: ["Cherche un diviseur commun."] };
const sansS7 = { ...qcm, experienceId: undefined, legacyEventId: undefined };
const contenu = {
  niveaux: [{ titre: "Observer", niveau: "Début", paragraphes: ["Observe l'exemple."] },
    { titre: "Calculer", niveau: "Suite", paragraphes: ["Vérifie le résultat."] }],
  // Le rendu est inversé volontairement : chaque liaison doit suivre l'identité, pas la position.
  application: { exercices: [nombre, qcm, sansS7] },
  situation: { titre: "Calcul", histoire: ["Vérifie les résultats."], etapes: [sansS7, sansS7], conclusion: "Fin." }
};

function liaison(exercice, format, versionExperience) {
  const { experienceId: idExperience, legacyEventId } = exercice;
  const source = { path: `catalogue/${id}/contenu.json`, anchor: idExperience, format: "catalogue-json" };
  const experience = { ...base.experience, id: idExperience, version: versionExperience,
    task: { format, prompt: source, expected: source } };
  const ref = { id: experience.id, version: experience.version };
  const definition = { ...base.definition, id: idExperience.replace(/^experience\./, "evaluation."), version: 2, experience: ref,
    submissionPolicy: { allowPartial: false, maxSubmissions: 4 }, criteria: [{ ...base.definition.criteria[0], unit: ref,
      method: { id: `catalogue-${format}`, version: 1, mode: "deterministic" } }] };
  return { legacyEventId, definition, experience };
}
const liaisons = [liaison(qcm, "qcm", 3), liaison(nombre, "number", 4)];

export function preparerRecetteGabaritS7(origine) {
  return genererPageRecetteS7(origine, { fiche, contenu, liaisons });
}
