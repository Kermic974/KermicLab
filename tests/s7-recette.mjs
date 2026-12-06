import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import Ajv2020 from "ajv/dist/2020.js";
import compiler from "ajv/dist/standalone/index.js";
import { appliquerCsp } from "../scripts/lib/catalogue.mjs";
import { genererPage } from "../scripts/lib/gabarit.mjs";

const lire = chemin => readFile(new URL("../" + chemin, import.meta.url), "utf8");
const json = valeur => JSON.stringify(valeur).replaceAll("<", "\\u003c");
const base = JSON.parse(await lire("tests/fixtures/evaluations/base.json"));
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

async function validateursNavigateur() {
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, code: { esm: true, source: true } });
  for (const chemin of ["referentiel/schemas/primitives.schema.json", "experiences/schemas/primitives.schema.json",
    ...["primitives", "definition", "attempt", "observation", "submission", "decision", "closure", "journal"].map(n => `evaluations/schemas/${n}.schema.json`)]) {
    ajv.addSchema(JSON.parse(await lire(chemin)));
  }
  const code = compiler(ajv, { validerJournal: "https://schemas.kermiclab.online/s7/journal.schema.json",
    validerDefinition: "https://schemas.kermiclab.online/s7/definition.schema.json" });
  const modules = [...new Set([...code.matchAll(/\brequire\("([^"]+)"\)/g)].map(([, nom]) => nom))];
  const inclus = ["ajv/dist/runtime/ucs2length", "ajv/dist/runtime/equal"];
  assert.deepEqual(modules.filter(nom => !inclus.includes(nom)), [], "dépendances Ajv de recette non incluses");
  // Le code généré cible Node pour ces auxiliaires. Inclure les fonctions installées dans le module de recette.
  const charger = createRequire(import.meta.url);
  const fonctions = modules.map(nom => `${json(nom)}: { default: ${charger(nom).default.toString()} }`);
  return `const auxiliaires = { ${fonctions.join(",\n")} };\nconst require = nom => auxiliaires[nom];\n${code}`;
}

function insererUneFois(html, marqueur, remplacement) {
  assert.equal(html.split(marqueur).length, 2, "point de raccordement unique du moteur V0");
  return html.replace(marqueur, remplacement);
}

export async function preparerRecetteGabaritS7(origine) {
  const html = await genererPage({ fiche, contenu });
  assert.doesNotMatch(html, /recetteS7|evaluation-recette/);
  const publicV0 = appliquerCsp(html.replace(/(<script type="application\/json" id="kermiclab-meta">)([\s\S]*?)(<\/script>)/,
    (_m, a, b, c) => a + json({ ...JSON.parse(b), parentOrigin: origine }) + c));
  let recette = publicV0;
  const points = [
    ['signaler("indice", { exercice: id, rang: donnes });', 'globalThis.recetteS7.indice(id, donnes);'],
    ['signaler("reponse", { exercice: id, correct: i === ex.bonne, essai: essais });', 'globalThis.recetteS7.reponse(id, i);'],
    ['const lu = lireNombre(champ.value);', 'globalThis.recetteS7.reponse(id, champ.value);']
  ];
  for (const [marqueur, raccord] of points) recette = insererUneFois(recette, marqueur, `${raccord}\n        ${marqueur}`);
  const parametres = { versionPage: { id, version, langue: "fr" }, liaisons, jour: fiche.date };
  recette = insererUneFois(recette, "</body>", `<script type="module">
import { creerPontRecetteGabarit } from "/gabarit/evaluation-recette.js";
import { validerDefinition, validerJournal } from "/__s7-validateur.js";
const lire = id => JSON.parse(document.getElementById(id).textContent);
window.recetteS7 = creerPontRecetteGabarit({ ...${json(parametres)}, page: lire("kermiclab-meta"),
  contenu: lire("kermiclab-contenu"), validerDefinition, validerJournal });
</script></body>`);
  // Les trois modules statiques et le validateur sont servis uniquement pendant la recette de test.
  recette = appliquerCsp(recette).replace("script-src ", "script-src 'self' ");
  return { recette, publicV0, validateur: await validateursNavigateur(), liaisons };
}
