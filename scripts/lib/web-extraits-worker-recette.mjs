// Adaptateur exclusivement de recette : aucun import depuis le point d'entrée de production.
import worker from "../../worker/src/index.js";
import { compteDeSession } from "../../worker/src/compte-local.js";
import { AGENTS_EQUIPE } from "../../worker/src/configuration.js";
import { politiqueDuCompte } from "../../worker/src/web-research.js";
import { enrichirDepuisCorpusRecette } from "./web-extraits-recette.mjs";

/**
 * Joue un vrai parcours Worker en mémoire, puis compose un complément de recette à part.
 * La recette, et non le navigateur ou le modèle, fixe la notion et le niveau du scénario.
 * En cas de refus, la réponse originale (y compris les sources catalogue) est inchangée.
 */
export async function jouerRecetteExtraits({ requete, db, aiSimulee, scenario, corpus, synthetiser, horloge, origineRecette, sourceAdmise, indexWebRecette }) {
  // Seules des dépendances locales explicites sont transmises au Worker. Pas de jeton ni d'index par défaut ; le banc peut fournir une liaison dédiée.
  const env = {
    DB: db, AI: aiSimulee, LLM_ACTIF: "true",
    LIA_IA_ACTIVE: "true", EQUIPE_PROFESSORALE_ACTIVE: "true",
    ...(origineRecette ? { ORIGINES_AUTORISEES: origineRecette } : {}),
    ...(indexWebRecette ? { WEB_RESEARCH_INDEX: indexWebRecette } : {}),
  };
  const chemin = new URL(requete.url).pathname;
  const lia = chemin === "/api/lia";
  if (requete.method !== "POST" || (!lia && chemin !== "/api/equipe-professorale")) {
    throw new TypeError("Route hors recette");
  }
  const entrees = await requete.clone().json().catch(() => null);
  const resultat = await worker.fetch(requete, env, { waitUntil: () => {} });
  const base = { statut: resultat.status, donnees: await resultat.json() };
  if (base.statut !== 200 || entrees?.rechercheWeb === false || entrees?.mentionSeule === true ||
      !scenario?.notion || !["fr", "en"].includes(scenario.langue) || entrees?.langue !== scenario.langue) return base;
  const { donnees } = base;
  const { notion, niveau, langue } = scenario;
  let cadre;
  const rolesWeb = donnees.type === "recherche-web" ? donnees.destinataires?.encadrementWeb : donnees.destinataires?.consultes;
  if (lia && ["lia", "recherche-web"].includes(donnees.type) && donnees.notion === notion && Array.isArray(rolesWeb)) {
    const delegation = rolesWeb.filter((id) => AGENTS_EQUIPE.includes(id));
    cadre = { notion, langue, niveau, agentId: "lia", delegation };
  } else if (!lia && entrees.notion === notion && AGENTS_EQUIPE.includes(donnees.agent) &&
      ["explication", "question", "indice", "correction"].includes(donnees.type) &&
      donnees.notions?.length === 1 && donnees.notions[0] === notion) {
    // L'API a vérifié la notion dans le périmètre du professeur. Le scénario exige un sujet unique.
    cadre = { notion, langue, niveau, agentId: donnees.agent, delegation: [] };
  }
  if (!cadre) return base;
  // La requête a été consommée par le Worker, mais ses en-têtes restent lisibles.
  const session = await compteDeSession(requete, env).catch(() => null);
  if (!session) return base;
  const complement = await enrichirDepuisCorpusRecette({
    contexte: cadre, corpus, synthetiser, horloge, sourceAdmise,
    catalogue: lia ? donnees.texte : donnees.reponse,
    relirePolitique: async ({ agentId, delegation }) => {
      // La session peut elle aussi avoir expiré ou été révoquée pendant la recette.
      const actuelle = await compteDeSession(requete, env);
      return actuelle?.compteId === session.compteId
        ? politiqueDuCompte(env, session.compteId, agentId, delegation) : null;
    },
  });
  return complement.citations.length ? { ...base, donnees: { ...donnees, complementV2: complement } } : base;
}
