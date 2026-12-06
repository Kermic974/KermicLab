import { lstat, readFile, realpath } from "node:fs/promises";
import { resolve } from "node:path";
import { controlerPublicationExperiences, verifierPropositionPublication } from "./experiences-publication.mjs";
import { cheminsPublication, creerLecteurPreuvesPublication } from "./experiences-publication-preuves.mjs";
import { creerVerificateurConservationPublication } from "./experiences-publication-conservation.mjs";
import { creerVerificateurCouverturePilote, estDefinitionPilote } from "./experiences-publication-couverture.mjs";
import { construireCorrespondancesPilote } from "./experiences-correspondances-pilote.mjs";
import { empreinteDefinitionExperience } from "./experiences-export.mjs";
import { releverEvolutionAnnexePilote, verifierPropositionEvolutionAnnexe } from "../preparer-evolution-annexe-pilote-s6.mjs";

export { cheminsPublication };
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

export function lireManifestePublication(cwd, lecteurArchive = null) {
  return lecteurArchive ? lecteurArchive.lireFichierPublication(cheminsPublication.manifeste, true)
    : lireJsonRegulier(cwd, cheminsPublication.manifeste, true);
}

/** Raccorde les preuves au corpus déjà analysé par check:experiences. */
export async function controlerPublicationDepot(cwd, { manifeste, experiences, cibles, fermetures, rapportCorpus, lecteurArchive = null }) {
  const perimetre = lecteurArchive ? await lecteurArchive.lireFichierPublication(cheminsPublication.perimetre)
    : await lireJsonRegulier(cwd, cheminsPublication.perimetre);
  const lecteur = lecteurArchive ?? creerLecteurPreuvesPublication(cwd);
  const verifierCouverture = creerVerificateurCouverturePilote({ lecteur });
  if (manifeste?.adoption?.status === "proposed") {
    verifierPropositionPublication({ manifeste, perimetre, experiences, rapportCorpus });
    if ([...experiences.values()].some(estDefinitionPilote)) {
      const revisionInventaires = await lecteur.instantane();
      await verifierCouverture({ entrees: manifeste.entries, perimetre, experiences, fermetures, revisionInventaires });
    }
    return null;
  }
  let revisionInventaires;
  const index = await controlerPublicationExperiences({ manifeste, perimetre, experiences, cibles, fermetures, rapportCorpus,
    async lirePropositionAdoptee(...args) {
      const preuve = await lecteur.lirePropositionAdoptee(...args);
      revisionInventaires = preuve.revisionProposition;
      return preuve;
    },
    async verifierEvolution(revisionEvolution, revisionProposition) {
      const evolution = await lecteur.lireEvolutionAnnexe(revisionEvolution, revisionProposition);
      const releve = await releverEvolutionAnnexePilote(cwd, { annexeFigee: perimetre, lecteurCourant: lecteur });
      verifierPropositionEvolutionAnnexe(evolution, releve);
      const resultat = new Map();
      for (const { kind, id, impact } of releve.entries) {
        for (const unite of impact) {
          const entree = experiences.get(unite.id);
          if (entree?.objet.version !== unite.apres.version || entree.signature !== unite.apres.source ||
              empreinteDefinitionExperience(entree.objet) !== unite.apres.definition)
            throw new Error("Compatibilité S6 : unité différente de l'évolution proposée " + unite.id + ".");
        }
        resultat.set(kind + ":" + id, releve.revisions.reference);
      }
      return resultat;
    },
    verifierDocument: lecteur.verifierDocument,
    verifierCompatibilite: creerVerificateurConservationPublication({ revisionHistorique: perimetre?.sourceRevision, lecteur }),
    verifierCouverture
  });
  const correspondances = await construireCorrespondancesPilote({ lecteur, experiences, revisionInventaires });
  const publiees = new Map(index.experiences.map(e => [e.id, e.version]));
  for (const { experience } of [...correspondances.events, ...correspondances.storage]) {
    if (publiees.get(experience.id) !== experience.version) throw new Error("Correspondances S6 : révision absente de l'index publié : " + experience.id);
  }
  return { index, correspondances };
}
