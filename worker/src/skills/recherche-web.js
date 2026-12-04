import { harnessSkill, skillActif } from "../configuration.js";
import { chercherWeb } from "../web-research.js";

export const SKILL_RECHERCHE_WEB = "recherche-web";

/**
 * Skill déterministe, réservé aux routes serveur. Le sujet est un identifiant public déjà résolu ;
 * le compte, l'agent et l'encadrement sont issus de la session et du registre, jamais d'un modèle.
 * Il n'accepte ni texte libre, ni URL, ni jeton de fournisseur. Il ne rend que des liens autorisés.
 */
export async function executerRechercheWeb(env, { demandee, compteId, agentId, delegation = [], sujet, langue, verifierSession } = {}) {
  const skill = harnessSkill(SKILL_RECHERCHE_WEB);
  if (demandee !== true || !skillActif(env, SKILL_RECHERCHE_WEB) ||
      typeof compteId !== "string" || typeof agentId !== "string" || typeof verifierSession !== "function") {
    return { skill, sourcesWeb: [] };
  }
  const sourcesWeb = await chercherWeb(env, { compteId, agentId, delegation, sujet, langue, verifierSession });
  return { skill, sourcesWeb };
}
