// Assemble le graphe typé de KermicLab (ADR 0050) à partir des fichiers du dépôt et des artefacts du build
// (worker/src/generated/catalogue-index.json, dist/positionnement.json). Partagé par scripts/build.mjs et
// scripts/check-graphe.mjs : une seule construction, contrôlée en CI.
import { readFile } from "node:fs/promises";
import { construireGrapheType } from "../../web/graphe-type.js";
import { creerRegistre } from "../../web/experiences.js";
import { couvre } from "../../web/equipe-professorale.js";
import { lireFiches as lireFichesEquipe, lireFichesAgents } from "../check-equipe.mjs";

const json = async (racine, chemin) => JSON.parse(await readFile(new URL(chemin, racine), "utf8"));
const matiereDe = (m) => String(m.sujet ?? "").split("/")[0] || "autres";

export async function chargerOntologie(racine) {
  return { ontologie: await json(racine, "referentiel/ontologie/relations.json"), spheres: (await json(racine, "referentiel/ontologie/spheres.json")).spheres };
}

export async function grapheDuDepot(racine) {
  const { ontologie, spheres } = await chargerOntologie(racine);
  const { maquettes } = await json(racine, "worker/src/generated/catalogue-index.json");
  const banque = await json(racine, "dist/positionnement.json");
  const projection = await json(racine, "referentiel/projection-v0.json");
  const labs = (await json(racine, "referentiel/ressources/labs.json")).labs;
  const competences = (await json(racine, "referentiel/ressources/competences-transversales.json")).competences;
  const registre = creerRegistre(maquettes.map((m) => ({ ...m, matiere: String(m.sujet).startsWith("jeux/") ? "jeux" : matiereDe(m) })));
  const parId = new Map(registre.entrees.map((e) => [e.id, e]));
  const professeurs = (await lireFichesEquipe(racine)).map(({ fiche }) => ({
    id: fiche.id, nom: fiche.nom ?? fiche.id, statut: "prepare", couvre: (m) => couvre(fiche, parId.get(m.id))
  }));
  const agents = (await lireFichesAgents(racine)).map(({ fiche }) => fiche);
  const graphe = construireGrapheType({
    maquettes,
    exercices: Object.fromEntries(Object.entries(banque.notions).map(([id, n]) => [id, n.exercices ?? []])),
    projection, labs,
    disciplines: Object.entries(banque.disciplines).map(([id, d]) => ({ id, nom: d.nom, notions: d.notions })),
    metiers: Object.entries(banque.metiers).map(([id, m]) => ({ id, nom: m.nom, disciplines: m.disciplines })),
    professeurs, agents, spheres, competences
  });
  return { graphe, ontologie, spheres };
}
