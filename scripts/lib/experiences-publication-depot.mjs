import { lstat, readFile, realpath } from "node:fs/promises";
import { resolve } from "node:path";
import { controlerPublicationExperiences, verifierPropositionPublication } from "./experiences-publication.mjs";
import { creerLecteurPreuvesPublication } from "./experiences-publication-preuves.mjs";
import { creerVerificateurConservationPublication } from "./experiences-publication-conservation.mjs";
import { creerVerificateurCouverturePilote } from "./experiences-publication-couverture.mjs";

export const cheminsPublication = {
  manifeste: "experiences/publication.json",
  perimetre: "experiences/perimetre-migration-v1.json"
};
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

async function lireJsonRegulier(cwd, chemin, facultatif = false) {
  const racine = await realpath(cwd), absolu = resolve(racine, chemin);
  let fichier;
  try { fichier = await lstat(absolu); }
  catch (e) { if (facultatif && e.code === "ENOENT") return undefined; throw e; }
  if (!fichier.isFile() || fichier.size > 16 * 1024 * 1024 || await realpath(absolu) !== absolu)
    throw new Error("Fichier de publication régulier sans alias requis.");
  return JSON.parse(decoder.decode(await readFile(absolu)));
}

export function lireManifestePublication(cwd) {
  return lireJsonRegulier(cwd, cheminsPublication.manifeste, true);
}

/** Raccorde les preuves au corpus déjà analysé par check:experiences. */
export async function controlerPublicationDepot(cwd, { manifeste, experiences, cibles, fermetures, rapportCorpus }) {
  const perimetre = await lireJsonRegulier(cwd, cheminsPublication.perimetre);
  if (manifeste?.adoption?.status === "proposed") {
    verifierPropositionPublication({ manifeste, perimetre, experiences, rapportCorpus });
    return null;
  }
  const lecteur = creerLecteurPreuvesPublication(cwd);
  return controlerPublicationExperiences({ manifeste, perimetre, experiences, cibles, fermetures, rapportCorpus,
    lirePropositionAdoptee: lecteur.lirePropositionAdoptee,
    verifierDocument: lecteur.verifierDocument,
    verifierCompatibilite: creerVerificateurConservationPublication({ revisionHistorique: perimetre?.sourceRevision, lecteur }),
    verifierCouverture: creerVerificateurCouverturePilote({ lecteur })
  });
}
