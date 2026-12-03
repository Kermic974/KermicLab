import { rolesManuels } from "./attributions.js";
import { domaineValide } from "./web-research-policy.js";

// Module interne : compteId doit provenir de la session authentifiée, jamais du corps HTTP.
export function preferencesWebValides(input, idsAgents) {
  if (!input || typeof input.internet !== "boolean" || !input.agents ||
      typeof input.agents !== "object" || Array.isArray(input.agents)) throw new TypeError("preferences-invalides");
  const connus = new Set(idsAgents);
  const agents = Object.create(null);
  for (const [id, valeur] of Object.entries(input.agents)) {
    if (!connus.has(id) || typeof valeur !== "boolean") throw new TypeError("agent-invalide");
    agents[id] = valeur;
  }
  return { internet: input.internet, agents };
}

export async function lireProfilWeb(db, compteId) {
  const ligne = await db.prepare("SELECT internet, agents FROM web_research_profils WHERE compte_id = ?").bind(compteId).first();
  const { results } = await db.prepare("SELECT domaine, statut FROM web_research_sources WHERE compte_id = ? ORDER BY domaine").bind(compteId).all();
  return { internet: ligne?.internet === 1, agents: ligne ? JSON.parse(ligne.agents) : {}, sources: results };
}

// La vérification est dans l'écriture : une révocation concurrente ne laisse pas un consentement périmé.
export async function enregistrerProfilWeb(db, compteId, input, idsAgents) {
  const profil = preferencesWebValides(input, idsAgents);
  if (profil.internet && !(await lireConsentementWeb(db, compteId)).activationAutorisee) throw new Error("consentement-requis");
  const resultat = await db.prepare(`INSERT INTO web_research_profils (compte_id, internet, agents)
    SELECT ?, ?, ? WHERE ? = 0 OR EXISTS (SELECT 1 FROM familles_liens WHERE enfant_id = ? AND recherche_web = 1)
    ON CONFLICT(compte_id) DO UPDATE SET internet = excluded.internet, agents = excluded.agents`)
    .bind(compteId, Number(profil.internet), JSON.stringify(profil.agents), Number(profil.internet), compteId).run();
  if (!resultat.meta.changes) throw new Error("consentement-requis");
}

export async function proposerSourceWeb(db, compteId, valeur) {
  const domaine = domaineValide(valeur);
  if (!domaine) throw new TypeError("domaine-invalide");
  await db.prepare(`INSERT INTO web_research_sources (compte_id, domaine)
    SELECT ?, ? WHERE (SELECT count(*) FROM web_research_sources WHERE compte_id = ?) < 25
    ON CONFLICT(compte_id, domaine) DO NOTHING`).bind(compteId, domaine, compteId).run();
}

export async function retirerSourceWeb(db, compteId, valeur) {
  const domaine = domaineValide(valeur);
  if (!domaine) throw new TypeError("domaine-invalide");
  await db.prepare("DELETE FROM web_research_sources WHERE compte_id = ? AND domaine = ?").bind(compteId, domaine).run();
}

// Le rôle parent d'une offre en libre-service n'est pas une preuve d'autorité parentale.
export async function parentRechercheWebVerifie(db, compteId) {
  const ligne = await db.prepare(`SELECT role_id, roles FROM attributions_roles
    WHERE type_compte = 'compte-local' AND compte_id = ?`).bind(compteId).first();
  return rolesManuels(ligne).includes("parent");
}

// L'accord est attaché au lien familial courant. Le détachement le supprime.
export async function lireConsentementWeb(db, compteId) {
  const lien = await db.prepare("SELECT parent_id, recherche_web FROM familles_liens WHERE enfant_id = ?").bind(compteId).first();
  return {
    rattache: !!lien,
    activationAutorisee: lien?.recherche_web === 1 && await parentRechercheWebVerifie(db, lien.parent_id)
  };
}
