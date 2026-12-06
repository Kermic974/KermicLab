import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import compiler from "ajv/dist/standalone/index.js";
import { build } from "esbuild";
import { preparerRapprochementMathematiques } from "../planifier-rapprochement-lot-mathematiques.mjs";
import { appliquerCsp, lireFrontMatter } from "./catalogue.mjs";
import { genererPage } from "./gabarit.mjs";

const racine = new URL("../../", import.meta.url);
const lire = chemin => readFile(new URL(chemin, racine), "utf8");
const lireJson = async chemin => JSON.parse(await lire(chemin));
const jsonDansScript = valeur => JSON.stringify(valeur).replaceAll("<", "\\u003c");
const reference = ({ id, version }) => ({ id, version });
const partiesExercices = new Set(["application.exercice", "situation.etape"]);
const inventairePilote = () => lireJson("docs/experiences/inventaire-pilote-json-s6.json");

async function chargerFiche(slug, inventaire) {
  assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*(?![\s\S])/);
  const [fiche, contenu] = await Promise.all([
    lire(`catalogue/${slug}/fiche.md`).then(lireFrontMatter),
    lireJson(`catalogue/${slug}/contenu.json`)
  ]);
  assert.equal(fiche.id, slug);
  const exercices = [...contenu.application.exercices, ...contenu.situation.etapes];
  const unites = inventaire.units.filter(unite => unite.slug === slug && partiesExercices.has(unite.part));
  assert.equal(exercices.length, unites.length, "couverture du contenu de la fiche du pilote");
  const parId = new Map(unites.map(unite => [unite.experience.id, unite]));
  assert.equal(parId.size, unites.length, "identités d’expérience uniques dans le pilote");
  assert.equal(new Set(exercices.map(exercice => exercice.experienceId)).size, exercices.length, "identités d’exercice uniques");
  const liaisons = await Promise.all(exercices.map(async ({ experienceId, legacyEventId }) => {
    const unite = parId.get(experienceId);
    assert.ok(unite, "expérience présente dans le relevé du pilote : " + experienceId);
    assert.equal(unite.legacyEventId, legacyEventId);
    assert.match(experienceId, /^experience\.[a-z][a-z0-9-]*\.[a-z0-9]+(?:-[a-z0-9]+)*(?![\s\S])/);
    const experience = await lireJson(`experiences/objets/pilote/${experienceId}.json`);
    assert.deepEqual(reference(experience), unite.experience);
    if (unite.s7TargetGap) return null;
    const evaluationId = experienceId.replace(/^experience\./, "evaluation.");
    const definition = await lireJson(`evaluations/objets/pilote-gabarit/${evaluationId}.json`);
    assert.equal(definition.id, evaluationId);
    assert.deepEqual(definition.experience, unite.experience);
    return { legacyEventId, definition, experience };
  }));
  return { fiche, contenu, liaisons: liaisons.filter(Boolean) };
}

async function validerDansNavigateur() {
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, code: { esm: true, source: true } });
  for (const chemin of ["referentiel/schemas/primitives.schema.json", "experiences/schemas/primitives.schema.json",
    ...["primitives", "definition", "attempt", "observation", "submission", "decision", "closure", "journal"].map(n => `evaluations/schemas/${n}.schema.json`)]) {
    ajv.addSchema(await lireJson(chemin));
  }
  const code = compiler(ajv, { validerJournal: "https://schemas.kermiclab.online/s7/journal.schema.json",
    validerDefinition: "https://schemas.kermiclab.online/s7/definition.schema.json" });
  const modules = [...new Set([...code.matchAll(/\brequire\("([^"]+)"\)/g)].map(([, nom]) => nom))];
  const inclus = ["ajv/dist/runtime/ucs2length", "ajv/dist/runtime/equal"];
  assert.deepEqual(modules.filter(nom => !inclus.includes(nom)), [], "dépendances Ajv de recette non incluses");
  const charger = createRequire(import.meta.url);
  const fonctions = modules.map(nom => `${JSON.stringify(nom)}: { default: ${charger(nom).default.toString()} }`);
  return `const auxiliaires = { ${fonctions.join(",\n")} };\nconst require = nom => auxiliaires[nom];\n${code}`;
}

export async function compilerPontRecetteS7(entree) {
  const validateurs = await validerDansNavigateur();
  const { outputFiles } = await build({
    stdin: { resolveDir: fileURLToPath(racine), contents: `${validateurs}\n${entree}` },
    bundle: true, format: "iife", platform: "browser", target: "es2022", legalComments: "none", write: false
  });
  assert.equal(outputFiles.length, 1);
  const code = outputFiles[0].text;
  assert.doesNotMatch(code, /<\/script\b/i);
  return code;
}

export function insererUneFois(html, marqueur, remplacement) {
  assert.equal(html.split(marqueur).length, 2, "point unique de raccordement au moteur V0");
  return html.replace(marqueur, () => remplacement);
}

export async function assemblerRecetteS7(html, parametres, script) {
  return appliquerCsp(insererUneFois(html, "</body>", `<script type="application/json" id="kermiclab-recette-s7">${jsonDansScript(parametres)}</script>
<script id="kermiclab-pont-s7">${await script}</script></body>`));
}

export function lierOrigineRecetteS7(html, origine) {
  return html.replace(/(<script type="application\/json" id="kermiclab-meta">)([\s\S]*?)(<\/script>)/,
    (_m, a, b, c) => a + jsonDansScript({ ...JSON.parse(b), parentOrigin: origine }) + c);
}

let scriptPont;
export async function genererPageRecetteS7(origine, { fiche, contenu, liaisons }, jour = fiche.date) {
  const html = await genererPage({ fiche, contenu });
  assert.doesNotMatch(html, /recetteS7|evaluation-recette/);
  const publicV0 = appliquerCsp(lierOrigineRecetteS7(html, origine));
  let recette = publicV0;
  const points = [
    ['signaler("indice", { exercice: id, rang: donnes });', 'globalThis.recetteS7.indice(id, donnes);'],
    ['signaler("reponse", { exercice: id, correct: i === ex.bonne, essai: essais });', 'globalThis.recetteS7.reponse(id, i);'],
    ['const lu = lireNombre(champ.value);', 'globalThis.recetteS7.reponse(id, champ.value);']
  ];
  for (const [marqueur, raccord] of points) recette = insererUneFois(recette, marqueur, `${raccord}\n        ${marqueur}`);
  recette = insererUneFois(recette, 'solution.addEventListener("click", () => terminer(false));',
    'solution.addEventListener("click", () => { terminer(false); globalThis.recetteS7.abandonner(id); });');
  const parametres = { versionPage: { ...reference(fiche), langue: "fr" }, liaisons, jour };
  scriptPont ??= compilerPontRecetteS7(`
import { creerPontRecetteGabarit } from "./scripts/lib/evaluation-pont-recette-s7.js";
const lire = id => JSON.parse(document.getElementById(id).textContent);
window.recetteS7 = creerPontRecetteGabarit({ ...lire("kermiclab-recette-s7"), page: lire("kermiclab-meta"),
  contenu: lire("kermiclab-contenu"), validerDefinition, validerJournal });`);
  return { recette: await assemblerRecetteS7(recette, parametres, scriptPont), publicV0, liaisons };
}

export async function preparerRecetteFicheS7(origine, slug) {
  return genererPageRecetteS7(origine, await chargerFiche(slug, await inventairePilote()));
}

export async function construirePagesRecetteGabaritS7(origine, jour) {
  const inventaire = await inventairePilote();
  const slugs = [...new Set(inventaire.units.filter(unite => partiesExercices.has(unite.part)).map(unite => unite.slug))].sort();
  const fiches = await Promise.all(slugs.map(slug => chargerFiche(slug, inventaire)));
  const pages = await Promise.all(fiches.map(fiche => genererPageRecetteS7(origine, fiche, jour)));
  return new Map(slugs.map((slug, i) => [slug, pages[i].recette]));
}

export async function construirePagesRelectureMathematiquesS7(origine, jour) {
  const { plan, contenus } = await preparerRapprochementMathematiques(fileURLToPath(racine));
  return new Map(await Promise.all(plan.fiches.map(async ({ id, version, unites }) => {
    const fiche = lireFrontMatter(await lire(`catalogue/${id}/fiche.md`));
    assert.deepEqual(reference(fiche), { id, version });
    const liaisons = unites.filter(u => u.s7).map(({ evenementV0, s6, s7 }) => ({
      legacyEventId: evenementV0, experience: s6.objet, definition: s7.objet
    }));
    const { recette } = await genererPageRecetteS7(origine, { fiche, contenu: contenus.get(id), liaisons }, jour);
    return [id, recette];
  })));
}
