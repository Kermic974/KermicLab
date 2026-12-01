// Conversations avec les agents (sprint « Lia et l'équipe », lot 6, ADR 0049) : module pur, sans DOM ni réseau.
// Un seul journal sur l'appareil réunit les fils (Lia, chaque professeur, Métiers, Orientation) ; chaque réponse garde
// sa trace d'audit (agent, type de réponse, modèle et harness s'il y a eu IA, sources, agents consultés, intervention du
// Modérateur, quota). Rien n'est envoyé : la synchronisation chiffrée (ADR 0024) n'a lieu qu'après consentement
// `cgu-donnees-v2`, et le serveur ne compte que des messages, jamais leur texte.

export const CLE_STOCKAGE = "kermiclab:conversations";
export const VERSION = 1;
/** Conditions d'utilisation des données qui couvrent les conversations (et le positionnement). */
export const VERSION_CGU = "cgu-donnees-v2";
export const MAX_FILS = 30;
export const MAX_MESSAGES = 100;
export const MAX_TEXTE = 2000;
const MAX_SOURCES = 8;
const MAX_IDS = 6;
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
const FIL = /^(?:[a-z0-9][a-z0-9-]{0,40}|groupe:[a-z0-9-]{1,30})$/;
const AUTEUR = /^(?:moi|[a-z0-9][a-z0-9-]{0,40})$/;
const DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const TYPES = Object.freeze(["reponse", "lia", "maquette", "conversation", "hors-catalogue", "refus", "moderation", "erreur", "equipe", "ressources"]);

const objet = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const chaine = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").slice(0, max) : "");
const ids = (v, max = MAX_IDS) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && ID.test(x)))].slice(0, max) : []);
const entier = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : null);

export function etatInitial() {
  return { v: VERSION, consentement: { version: null, date: null, synchro: false }, fils: [] };
}

/** Source citée, réduite à ce qui permet de la retrouver : type, identifiant ou adresse, titre court. */
function normaliserSource(s) {
  const o = objet(s);
  const type = chaine(o.type, 30);
  if (!type) return null;
  const url = typeof o.url === "string" && /^https:\/\/[^\s"<>]{1,300}$/.test(o.url) ? o.url : null;
  const id = typeof o.id === "string" && ID.test(o.id) ? o.id : null;
  if (!url && !id) return null;
  return { type, ...(id ? { id } : {}), ...(url ? { url } : {}), ...(o.titre ? { titre: chaine(o.titre, 120) } : {}) };
}

/** Trace d'audit d'une réponse : seulement des métadonnées, jamais un extrait de la question. */
export function normaliserAudit(brut) {
  const a = objet(brut);
  const llm = objet(a.llm);
  const sortie = {
    agent: typeof a.agent === "string" && AUTEUR.test(a.agent) && a.agent !== "moi" ? a.agent : "lia",
    type: TYPES.includes(a.type) ? a.type : "reponse",
    sources: (Array.isArray(a.sources) ? a.sources : []).map(normaliserSource).filter(Boolean).slice(0, MAX_SOURCES),
    destinataires: ids(a.destinataires),
    consultes: ids(a.consultes)
  };
  if (typeof a.routage === "string" && ID.test(a.routage)) sortie.routage = a.routage;
  if (typeof a.moderation === "string" && ID.test(a.moderation)) sortie.moderation = a.moderation;
  if (llm.modele || llm.fournisseur) {
    sortie.llm = {
      fournisseur: chaine(llm.fournisseur, 40), modele: chaine(llm.modele, 80),
      ...(llm.harness ? { harness: chaine(typeof llm.harness === "string" ? llm.harness : [llm.harness.prompt, llm.harness.version].filter(Boolean).join(" "), 80) } : {}),
      ...(entier(llm.remplacements) !== null ? { remplacements: llm.remplacements } : {})
    };
  }
  if (entier(a.quotaRestant) !== null) sortie.quotaRestant = a.quotaRestant;
  return sortie;
}

/**
 * Trace d'audit tirée d'une réponse du Worker (`/api/chat` ou `/api/equipe-professorale`) : agent, type, sources,
 * destinataires validés et agents consultés, intervention du Modérateur, modèle et harness s'il y a eu IA.
 */
export function auditDeReponse(donnees, { agent = null } = {}) {
  const d = objet(donnees);
  const dest = objet(d.destinataires);
  const llm = objet(d.llm);
  const harness = objet(llm.harness);
  return normaliserAudit({
    agent: agent ?? d.agent ?? "lia", type: d.type ?? (typeof d.reponse === "string" ? "equipe" : "reponse"),
    sources: [...(Array.isArray(d.sources) ? d.sources : []), ...(d.maquette?.id ? [{ type: "maquette", id: d.maquette.id, titre: d.maquette.titre }] : [])],
    destinataires: [...ids(dest.agents), ...ids(dest.groupes)], consultes: ids(dest.consultes),
    routage: d.intention ?? d.intervention ?? null, moderation: d.type === "moderation" ? d.intervention : null,
    llm: llm.modele || llm.fournisseur ? { fournisseur: llm.fournisseur, modele: llm.modele, harness: harness.prompt ? harness : llm.harness, remplacements: objet(llm.pseudonymisation).remplacements } : null,
    quotaRestant: entier(d.quota?.restantes) ?? entier(llm.quota?.restants)
  });
}

function normaliserMessage(brut) {
  const m = objet(brut);
  const texte = chaine(m.texte, MAX_TEXTE).trim();
  if (!texte || typeof m.auteur !== "string" || !AUTEUR.test(m.auteur) || !DATE.test(String(m.date))) return null;
  return { auteur: m.auteur, texte, date: m.date, ...(m.auteur !== "moi" ? { audit: normaliserAudit({ agent: m.auteur, ...objet(m.audit) }) } : {}) };
}

function normaliserFil(brut) {
  const f = objet(brut);
  if (typeof f.id !== "string" || !FIL.test(f.id)) return null;
  const messages = (Array.isArray(f.messages) ? f.messages : []).map(normaliserMessage).filter(Boolean).slice(-MAX_MESSAGES);
  if (!messages.length) return null;
  return { id: f.id, messages };
}

/** Relit l'état stocké en ne gardant que des valeurs valides et bornées (le stockage local n'est pas une source sûre). */
export function normaliser(brut) {
  const b = objet(brut);
  const c = objet(b.consentement);
  const consenti = c.version === VERSION_CGU && JOUR.test(String(c.date));
  const vus = new Set();
  const fils = [];
  for (const f of (Array.isArray(b.fils) ? b.fils : []).map(normaliserFil).filter(Boolean)) {
    if (vus.has(f.id)) continue;
    vus.add(f.id);
    fils.push(f);
  }
  return {
    v: VERSION,
    consentement: { version: consenti ? c.version : null, date: consenti ? c.date : null, synchro: consenti && c.synchro === true },
    fils: trier(fils).slice(0, MAX_FILS)
  };
}

const derniere = (f) => f.messages[f.messages.length - 1]?.date ?? "";
const trier = (fils) => [...fils].sort((a, b) => derniere(b).localeCompare(derniere(a)));

export function charger(stockage) {
  try { return normaliser(JSON.parse(stockage?.getItem(CLE_STOCKAGE) ?? "null")); } catch { return etatInitial(); }
}

export function sauver(stockage, etat) {
  try { stockage?.setItem(CLE_STOCKAGE, JSON.stringify(normaliser(etat))); } catch { /* stockage plein ou bloqué : l'état reste en mémoire */ }
}

/**
 * Ajoute des messages à un fil (créé au besoin, remonté en tête). `messages` : [{ auteur, texte, date, audit? }].
 * Le fil garde ses MAX_MESSAGES derniers messages ; au-delà de MAX_FILS fils, le plus ancien est oublié.
 */
export function ajouter(etat, filId, messages) {
  const e = normaliser(etat);
  if (!FIL.test(String(filId))) return e;
  const nouveaux = (Array.isArray(messages) ? messages : [messages]).map(normaliserMessage).filter(Boolean);
  if (!nouveaux.length) return e;
  const existant = e.fils.find((f) => f.id === filId);
  const fil = { id: filId, messages: [...(existant?.messages ?? []), ...nouveaux].slice(-MAX_MESSAGES) };
  return { ...e, fils: trier([fil, ...e.fils.filter((f) => f.id !== filId)]).slice(0, MAX_FILS) };
}

export const effacerFil = (etat, filId) => {
  const e = normaliser(etat);
  return { ...e, fils: e.fils.filter((f) => f.id !== filId) };
};

/** Efface tous les fils ; le consentement est gardé (il se retire séparément). */
export const effacerTout = (etat) => ({ ...normaliser(etat), fils: [] });

/** Fils pour la liste de l'onglet : dernier message, nombre de messages, date, du plus récent au plus ancien. */
export function resume(etat) {
  return normaliser(etat).fils.map((f) => {
    const dernier = f.messages[f.messages.length - 1];
    return { id: f.id, nombre: f.messages.length, date: dernier.date, auteur: dernier.auteur, apercu: dernier.texte.slice(0, 140) };
  });
}

/**
 * Journal exporté (droit d'accès et de portabilité) : tous les fils, messages et traces d'audit, avec la date de
 * l'export et la version des conditions acceptées. Aucune donnée n'est ajoutée à ce qui est stocké.
 */
export function exporter(etat, maintenant = new Date()) {
  const e = normaliser(etat);
  return { format: "kermiclab-conversations", version: VERSION, exporte: maintenant.toISOString(), consentement: e.consentement, fils: e.fils };
}

/**
 * Reprise de l'historique de l'équipe professorale (`kermiclab:equipe:<id>`, ADR 0047) : chaque professeur devient un
 * fil, sans dupliquer un fil déjà repris. Les dates d'origine n'existaient pas : elles prennent la date de reprise.
 * `historiques` : { idProfesseur: [{ de: "eleve" | "professeur", texte }] }.
 */
export function reprendreEquipe(etat, historiques, maintenant = new Date()) {
  let e = normaliser(etat);
  const date = maintenant.toISOString();
  for (const [id, liste] of Object.entries(objet(historiques))) {
    if (!/^prof-[a-z0-9-]{1,40}$/.test(id) || e.fils.some((f) => f.id === id) || !Array.isArray(liste)) continue;
    e = ajouter(e, id, liste.filter((m) => m && (m.de === "eleve" || m.de === "professeur")).map((m) => ({
      auteur: m.de === "eleve" ? "moi" : id, texte: m.texte, date,
      ...(m.de === "professeur" ? { audit: { agent: id, type: "equipe", routage: "reprise" } } : {})
    })));
  }
  return e;
}

/** Acceptation des conditions `cgu-donnees-v2` ; `synchro` : copie chiffrée en ligne avec le compte local. */
export function consentir(etat, { synchro, jour }) {
  const e = normaliser(etat);
  return JOUR.test(String(jour)) ? { ...e, consentement: { version: VERSION_CGU, date: jour, synchro: synchro === true } } : e;
}

export const retirerSynchro = (etat) => {
  const e = normaliser(etat);
  return { ...e, consentement: { ...e.consentement, synchro: false } };
};

export const doitSynchroniser = (etat) => normaliser(etat).consentement.synchro;
