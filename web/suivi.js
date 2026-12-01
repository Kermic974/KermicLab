// Mon suivi (sprint « Lia et l'équipe », lot 9, ADR 0049) : actions de suivi proposées par un agent et acceptées par
// l'utilisateur, gardées sur l'appareil. Module pur. Une action ne valide jamais une notion et ne donne aucun XP : la
// validation reste réservée aux exercices corrigés (contrat d'événements, ADR 0025). Synchronisée avec les
// conversations, seulement après consentement cgu-donnees-v2.

import { TYPES_ACTION, TAILLE_TEXTE_ACTION } from "./progression-agents.js";

export const CLE_STOCKAGE = "kermiclab:suivi";
export const VERSION = 1;
export const MAX_ACTIONS = 30;
export const ETATS = Object.freeze(["active", "faite", "annulee"]);
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
const AGENT = /^[a-z0-9][a-z0-9-]{0,40}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const etatInitial = () => ({ v: VERSION, actions: [] });

const cleAction = (a) => `${a.type}:${a.id || a.texte}`;

function normaliserAction(brut) {
  const a = brut && typeof brut === "object" ? brut : {};
  if (!TYPES_ACTION.includes(a.type) || !AGENT.test(String(a.agent)) || !DATE.test(String(a.date)) || !ETATS.includes(a.etat)) return null;
  const texte = typeof a.texte === "string" ? a.texte.replace(/\s+/g, " ").trim().slice(0, TAILLE_TEXTE_ACTION) : "";
  if (a.type === "objectif" ? !texte : !ID.test(String(a.id))) return null;
  return { type: a.type, id: a.type === "objectif" ? "" : a.id, texte, agent: a.agent, date: a.date, etat: a.etat };
}

export function normaliser(brut) {
  const b = brut && typeof brut === "object" && !Array.isArray(brut) ? brut : {};
  const vues = new Set();
  const actions = [];
  for (const a of (Array.isArray(b.actions) ? b.actions : []).map(normaliserAction).filter(Boolean)) {
    if (vues.has(cleAction(a))) continue;
    vues.add(cleAction(a));
    actions.push(a);
  }
  return { v: VERSION, actions: actions.slice(-MAX_ACTIONS) };
}

export function charger(stockage) {
  try { return normaliser(JSON.parse(stockage?.getItem(CLE_STOCKAGE) ?? "null")); } catch { return etatInitial(); }
}

export function sauver(stockage, etat) {
  try { stockage?.setItem(CLE_STOCKAGE, JSON.stringify(normaliser(etat))); } catch { /* stockage plein ou bloqué */ }
}

/** Accepte une action proposée par `agent` (confirmation de l'utilisateur) ; une action déjà suivie est réactivée. */
export function accepter(etat, action, { agent, jour }) {
  const e = normaliser(etat);
  const a = normaliserAction({ ...action, agent, date: jour, etat: "active" });
  if (!a) return e;
  return normaliser({ ...e, actions: [...e.actions.filter((x) => cleAction(x) !== cleAction(a)), a] });
}

/** Change l'état d'une action (« faite » par l'utilisateur, « annulee » pour revenir en arrière). */
export function changerEtat(etat, action, nouvelEtat) {
  const e = normaliser(etat);
  if (!ETATS.includes(nouvelEtat)) return e;
  return { ...e, actions: e.actions.map((x) => (cleAction(x) === cleAction(action) ? { ...x, etat: nouvelEtat } : x)) };
}

/** Retire une action (annulation immédiate après l'avoir ajoutée). */
export const retirer = (etat, action) => {
  const e = normaliser(etat);
  return { ...e, actions: e.actions.filter((x) => cleAction(x) !== cleAction(action)) };
};

export const estSuivie = (etat, action) => normaliser(etat).actions.some((x) => x.etat === "active" && cleAction(x) === cleAction(action));
export const actives = (etat) => normaliser(etat).actions.filter((a) => a.etat === "active");
