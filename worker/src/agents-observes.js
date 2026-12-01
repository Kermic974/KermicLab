// Agents versionnés et observés (ADR 0050, cible « KermicLab v4 », lot D3) : compteurs d'exécutions par heure, agent,
// version et modèle, et passages de relais entre agents par jour. Aucun identifiant de compte ou de session, aucun
// texte. Une panne de D1 n'empêche jamais une réponse : l'observation est facultative.
import { VERSIONS_AGENTS } from "./generated/agents.js";
import { heureCourante } from "./telemetrie.js";

export const STATUTS_EXECUTION = Object.freeze(["valide", "invalide", "refus", "repli", "intervention"]);
const entier = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);
const NOM = /^[a-z0-9][a-z0-9-]{0,60}$/;

/** Version publiée d'un agent : version de sa fiche et empreinte de sa fiche et de son prompt (calculées au build). */
export function versionAgent(id) {
  const v = VERSIONS_AGENTS[id];
  return v ? `${v.version}+${v.empreinte}` : "inconnue";
}

export async function noterExecution(env, { agent, modele = "-", statut, tokensSortie = 0, dureeMs = 0 }, maintenant = Date.now()) {
  if (!env?.DB || !NOM.test(String(agent)) || !STATUTS_EXECUTION.includes(statut)) return;
  try {
    await env.DB.prepare(`INSERT INTO executions_agents (heure, agent, version, modele, statut, appels, tokens_sortie, duree_ms) VALUES (?, ?, ?, ?, ?, 1, ?, ?)
      ON CONFLICT (heure, agent, version, modele, statut) DO UPDATE SET appels = appels + 1, tokens_sortie = tokens_sortie + excluded.tokens_sortie, duree_ms = duree_ms + excluded.duree_ms`)
      .bind(heureCourante(maintenant), agent, versionAgent(agent), String(modele).slice(0, 80), statut, entier(tokensSortie), entier(dureeMs)).run();
  } catch { /* table absente ou D1 indisponible */ }
}

export async function noterPassage(env, { source, cible, type = "HANDOFF_TO" }, maintenant = Date.now()) {
  if (!env?.DB || !NOM.test(String(source)) || !NOM.test(String(cible)) || !["HANDOFF_TO", "RECOMMENDS"].includes(type)) return;
  try {
    await env.DB.prepare(`INSERT INTO passages_agents (jour, source, cible, type, n) VALUES (?, ?, ?, ?, 1)
      ON CONFLICT (jour, source, cible, type) DO UPDATE SET n = n + 1`).bind(new Date(maintenant).toISOString().slice(0, 10), source, cible, type).run();
  } catch { /* table absente ou D1 indisponible */ }
}

/** Synthèse du back-office : exécutions par agent, version, modèle et statut ; passages par source et cible. */
export async function syntheseAgents(env, jours = 7, maintenant = Date.now()) {
  const depuis = new Date(maintenant - jours * 86400000).toISOString();
  const lire = async (sql, valeur) => { try { return (await env.DB.prepare(sql).bind(valeur).all()).results ?? []; } catch { return []; } };
  const [executions, passages] = await Promise.all([
    lire(`SELECT agent, version, modele, statut, sum(appels) AS appels, sum(tokens_sortie) AS tokensSortie, sum(duree_ms) AS dureeMs
      FROM executions_agents WHERE heure >= ? GROUP BY agent, version, modele, statut ORDER BY agent, version, statut`, depuis.slice(0, 13)),
    lire("SELECT source, cible, type, sum(n) AS n FROM passages_agents WHERE jour >= ? GROUP BY source, cible, type ORDER BY n DESC", depuis.slice(0, 10))
  ]);
  return { jours, executions, passages };
}

export async function purgerExecutions(env, jours, maintenant = Date.now()) {
  if (!env?.DB) return 0;
  const limite = new Date(maintenant - jours * 86400000).toISOString();
  const a = await env.DB.prepare("DELETE FROM executions_agents WHERE heure < ?").bind(limite.slice(0, 13)).run();
  const b = await env.DB.prepare("DELETE FROM passages_agents WHERE jour < ?").bind(limite.slice(0, 10)).run();
  return (a?.meta?.changes ?? 0) + (b?.meta?.changes ?? 0);
}
