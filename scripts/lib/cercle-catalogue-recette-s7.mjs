import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { appliquerCsp } from "./catalogue.mjs";
import { creerLecteurSources } from "./experiences-sources.mjs";
import { insererUneFois } from "./gabarit-recette-s7.mjs";

const racine = new URL("../../", import.meta.url);
const cwd = fileURLToPath(racine);
const lireJson = chemin => readFile(new URL(chemin, racine), "utf8").then(JSON.parse);
const cheminPage = "catalogue/trigo-cercle/page.html";
const pointPlacement = "if (points > record) { record = points; stockage.ecrire(\"record\", record); sortie(\"record\").textContent = record; publier(); }";

/** Construit la preuve locale à partir du profil S6 et des octets exacts de la page actuelle. */
export async function preparerRecetteCercleCatalogueS7() {
  const inventaire = await lireJson("docs/experiences/inventaire-pilote-cercle-catalogue-s6.json");
  const lecteur = creerLecteurSources(cwd);
  const fermeture = await lecteur.fermeture(inventaire.sourceClosure);
  const publicV0 = await lecteur.lire(cheminPage);
  assert.equal(fermeture.sourceRevision, inventaire.preparedRevision);
  assert.equal(publicV0, fermeture.lire(cheminPage), "copie du cercle différente de la page S6 exacte");
  assert.equal(inventaire.units.length, 10);
  const liaisons = await Promise.all(inventaire.units.map(async unite => {
    const { id, version } = unite.experience;
    assert.match(id, /^experience\.mathematiques\.cercle-catalogue-defi-(?:[1-9]|10)(?![\s\S])/);
    const experience = await lireJson(`experiences/objets/pilote/${id}.json`);
    assert.deepEqual({ id: experience.id, version: experience.version }, { id, version });
    assert.equal(experience.type, "exercise");
    assert.deepEqual(experience.sourceClosure, fermeture.reference);
    const profil = await lecteur.profil(experience.task);
    assert.equal(profil.id, "catalogue-circle-placement");
    assert.equal(profil.version, 1);
    assert.equal(profil.closureSignature, fermeture.signature);
    const { experienceId, legacyEventId, libelle } = await lecteur.source(experience.task.parameters, fermeture.reference);
    assert.equal(experienceId, unite.sourceAnchor);
    assert.equal(legacyEventId, unite.legacyEventId);
    return { ancre: experienceId, legacyEventId, libelle, experience: { id, version } };
  }));
  assert.equal(new Set(liaisons.map(l => l.ancre)).size, 10);
  assert.equal(new Set(liaisons.map(l => l.experience.id)).size, 10);

  const { outputFiles } = await build({
    stdin: { resolveDir: cwd, contents: `
import { creerRecetteCercleCatalogue } from "./scripts/lib/evaluation-action-cercle-catalogue-proposition.js";
window.recetteCercleCatalogueS7 = creerRecetteCercleCatalogue(${JSON.stringify(liaisons).replaceAll("<", "\\u003c")});` },
    bundle: true, format: "iife", platform: "browser", target: "es2022", legalComments: "none", write: false
  });
  const script = outputFiles[0].text;
  assert.doesNotMatch(script, /<\/script\b/i);
  const instrumente = insererUneFois(publicV0, pointPlacement,
    `${pointPlacement}\n        globalThis.recetteCercleCatalogueS7.reponse(DEFIS[indice], a);`);
  const recette = appliquerCsp(insererUneFois(instrumente, "</body>", `<script>${script}</script></body>`));
  return { publicV0, recette, liaisons };
}
