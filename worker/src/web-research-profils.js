import { domaineValide } from "./web-research-policy.js";

// Module interne : compteId doit provenir de la session authentifiée, jamais du corps HTTP.
// L'appelant doit vérifier le consentement parental avant toute activation.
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

export async function enregistrerProfilWeb(db, compteId, input, idsAgents, { activationAutorisee = false } = {}) {
  const profil = preferencesWebValides(input, idsAgents);
  if (profil.internet && activationAutorisee !== true) throw new Error("consentement-requis");
  await db.prepare("INSERT INTO web_research_profils (compte_id, internet, agents) VALUES (?, ?, ?) ON CONFLICT(compte_id) DO UPDATE SET internet = excluded.internet, agents = excluded.agents")
    .bind(compteId, Number(profil.internet), JSON.stringify(profil.agents)).run();
}

export async function proposerSourceWeb(db, compteId, valeur) {
  const domaine = domaineValide(valeur);
  if (!domaine) throw new TypeError("domaine-invalide");
  await db.prepare("INSERT INTO web_research_sources (compte_id, domaine) VALUES (?, ?) ON CONFLICT(compte_id, domaine) DO NOTHING")
    .bind(compteId, domaine).run();
}

export async function retirerSourceWeb(db, compteId, valeur) {
  const domaine = domaineValide(valeur);
  if (!domaine) throw new TypeError("domaine-invalide");
  await db.prepare("DELETE FROM web_research_sources WHERE compte_id = ? AND domaine = ?").bind(compteId, domaine).run();
}
