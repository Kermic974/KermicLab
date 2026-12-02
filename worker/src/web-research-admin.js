import { lireReglagesWeb } from "./reglages.js";
import { AGENTS_RECHERCHE_WEB, lireConfiguration } from "./configuration.js";
import { domaineValide } from "./web-research-policy.js";

const lister = async (db, sql) => (await db.prepare(sql).all()).results;

const PAR_PAGE = 50;

export async function etatAdminWeb(env, page) {
  const config = lireConfiguration(await lireReglagesWeb(env.DB));
  const [agents, listes, sources] = await Promise.all([
    lister(env.DB, "SELECT agent, internet FROM web_research_agents ORDER BY agent"),
    lister(env.DB, "SELECT portee, domaine, decision FROM web_research_listes ORDER BY portee, domaine"),
    env.DB.prepare(`SELECT compte_id, domaine, statut FROM web_research_sources
      WHERE statut IN ('attente', 'validee') ORDER BY statut, domaine, compte_id LIMIT ? OFFSET ?`)
      .bind(PAR_PAGE + 1, (page - 1) * PAR_PAGE).all()
  ]);
  return { actif: config.WEB_RESEARCH_ACTIF, quota: config.WEB_RESEARCH_APPELS_JOUR, agentsDisponibles: AGENTS_RECHERCHE_WEB, agents, listes,
    propositions: sources.results.slice(0, PAR_PAGE), page, suite: sources.results.length > PAR_PAGE };
}

export async function modifierAdminWeb(db, corps) {
  const agent = AGENTS_RECHERCHE_WEB.includes(corps?.agent) ? corps.agent : null;
  const domaine = domaineValide(corps?.domaine);
  let requete;
  let cible;
  let decision;
  if (corps?.action === "agent" && agent && typeof corps.internet === "boolean") {
    requete = db.prepare(`INSERT INTO web_research_agents (agent, internet) VALUES (?, ?)
      ON CONFLICT(agent) DO UPDATE SET internet = excluded.internet`).bind(agent, Number(corps.internet));
    cible = agent;
  } else if (corps?.action === "liste" && domaine && (agent || corps.agent === "global")) {
    if (corps.decision === "retiree") {
      requete = db.prepare("DELETE FROM web_research_listes WHERE portee = ? AND domaine = ?").bind(corps.agent, domaine);
    } else if (corps.decision === "validee" || (corps.agent === "global" && corps.decision === "interdite")) {
      requete = db.prepare(`INSERT INTO web_research_listes (portee, domaine, decision) VALUES (?, ?, ?)
        ON CONFLICT(portee, domaine) DO UPDATE SET decision = excluded.decision`).bind(corps.agent, domaine, corps.decision);
    }
    cible = corps.agent;
    decision = requete ? corps.decision : null;
  } else if (corps?.action === "personnelle" && domaine && ["validee", "refusee"].includes(corps.decision) &&
      typeof corps.compte === "string" && /^[a-f0-9-]{36}$/.test(corps.compte)) {
    requete = db.prepare("UPDATE web_research_sources SET statut = ? WHERE domaine = ? AND compte_id = ?")
      .bind(corps.decision, domaine, corps.compte);
    cible = "personnelle";
    decision = corps.decision;
  }
  if (!requete) return 400;
  const [resultat] = await db.batch([requete,
    db.prepare(`INSERT INTO journal_admin (acteur, action, cible) SELECT 'cle-partagee', ?, ? WHERE changes() > 0`)
      .bind(`web-research-${corps.action}${decision ? `-${decision}` : ""}`, cible)
  ]);
  return resultat.meta.changes ? 200 : 404;
}
