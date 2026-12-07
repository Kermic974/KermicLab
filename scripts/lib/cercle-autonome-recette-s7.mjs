import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { creerVerificateurAssemblageCercle } from "./experiences-assemblage-cercle.mjs";
import { creerLecteurPreuvesPublication } from "./experiences-publication-preuves.mjs";
import { creerLecteurSources } from "./experiences-sources.mjs";
import { assemblerRecetteS7, insererUneFois } from "./gabarit-recette-s7.mjs";
import { publierHtmlLabo } from "./labs-publication.mjs";

const racine = new URL("../../", import.meta.url);
const cwd = fileURLToPath(racine);
const lireJson = chemin => readFile(new URL(chemin, racine), "utf8").then(JSON.parse);
const reference = ({ id, version }) => ({ id, version });
const cibles = new Map([
  ["cercle-lecon-unite", "placer-un-angle-sur-le-cercle"],
  ["cercle-lecon-radians", "convertir-degres-et-radians"]
]);

// Branché après les autotests synchrones de la page. La réussite est consommable en mémoire.
const observateur = `(() => {
  const { liaisons } = JSON.parse(document.getElementById("kermiclab-recette-s7").textContent);
  const parAncre = new Map(liaisons.map(liaison => [liaison.ancre, liaison]));
  let reussite = null;
  window.recetteS7Apprendre = Object.freeze({
    observer(ancre) {
      const liaison = parAncre.get(ancre);
      if (liaison) reussite = { evenement: "reussite-v0", ...liaison };
    },
    relever() {
      const observation = reussite;
      reussite = null;
      return structuredClone(observation);
    }
  });
})();`;

export async function preparerRecetteCercleAutonomeS7() {
  const inventaire = await lireJson("docs/experiences/inventaire-pilote-cercle-autonome-s6.json");
  const lecteur = creerLecteurSources(cwd);
  const preuves = creerLecteurPreuvesPublication(cwd);
  const fermeture = await lecteur.fermeture(inventaire.sourceClosure);
  assert.equal(fermeture.sourceRevision, inventaire.preparedRevision);
  await creerVerificateurAssemblageCercle({ revisionHistorique: inventaire.sourceRevision, lecteur: preuves })(fermeture);
  const liaisons = await Promise.all([...cibles].map(async ([ancre, slug]) => {
    const unite = inventaire.units.find(u => u.sourceAnchor === ancre);
    const id = `experience.mathematiques.cercle-autonome-lecon-${ancre.slice("cercle-lecon-".length)}-exercice`;
    assert.equal(unite?.exercise?.id, id);
    const [experience, cible] = await Promise.all([
      lireJson(`experiences/objets/pilote/${id}.json`),
      lireJson(`referentiel/objets/pilote-mathematiques/microskill/${slug}.json`)
    ]);
    assert.deepEqual(reference(experience), unite.exercise);
    assert.equal(experience.type, "exercise");
    assert.deepEqual(experience.sourceClosure, fermeture.reference);
    assert.equal(cible.type, "microskill");
    assert.equal(cible.id, `microskill.mathematiques.${slug}`);
    assert.ok(experience.targets.includes(cible.id) && unite.targets.includes(cible.id));
    const profil = await lecteur.profil(experience.task);
    assert.equal(profil.id, "circle-lesson");
    assert.equal(profil.version, 1);
    assert.equal(profil.closureSignature, fermeture.signature);
    assert.equal(experience.task.parameters.anchor, ancre);
    return { ancre, experience: reference(experience), cible: reference(cible) };
  }));

  const html = await preuves.lireFichierAssemblageCercle("index.html", fermeture.sourceRevision);
  const publicV0 = publierHtmlLabo(html, { cercle: true });
  const marqueur = "$('ltaskOk').textContent = '✓ Réussi !';";
  const instrumente = insererUneFois(publicV0, marqueur,
    `${marqueur}\n  globalThis.recetteS7Apprendre?.observer(LESSONS[lesson.i].experienceId);`);
  const recette = await assemblerRecetteS7(instrumente, { liaisons }, observateur);
  return { publicV0, recette, liaisons };
}
