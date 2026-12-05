// Progression partagée avec les agents (sprint « Lia et l'équipe », lot 9, ADR 0049) : module pur, partagé par le site
// (résumé envoyé avec une question) et le Worker (validation, filtrage par rôle). Seulement des identifiants publics du
// catalogue et des métiers, bornés : jamais une réponse tapée, un score détaillé, une date ou un pseudo. Le serveur ne
// conserve rien ; l'envoi se désactive dans « Mes conversations » (réglage « Partager ma progression avec l'équipe »).

import { lirePartage } from "./carnet.js";

export const VERSION_RESUME = 1;
export const CLE_PARTAGE = "kermiclab:agents:progression";
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
const BORNES = Object.freeze({ maitrisees: 20, enCours: 15, aRevoir: 15, decouvertes: 20, acquis: 15, fragiles: 15, aTravailler: 15, expeditions: 5, metiers: 10 });
const CHAMPS_NOTIONS = Object.freeze(["maitrisees", "enCours", "aRevoir", "decouvertes"]);
const CHAMPS_POSITIONNEMENT = Object.freeze(["acquis", "fragiles", "aTravailler"]);

const ids = (v, max) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && ID.test(x)))].slice(0, max) : []);
const entier = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

/**
 * Résumé de la progression sur l'appareil. `maitrise(id)` : état d'une notion (web/evenements.js, maitriseNotion) ;
 * `notions` : identifiants suivis par l'agrégat d'événements ; `dernierTest` : classement du dernier test de
 * positionnement ({ id: "acquis" | "fragile" | "a-travailler" }) ; `lia` : expéditions et métiers suivis (web/lia.js).
 */
export function resumeProgression({ notions = [], maitrise = () => "non-commencee", decouvertes = [], dernierTest = null, lia = null, serie = 0, niveau = 1, carnet = null, metiersSuivis = [] } = {}) {
  const parEtat = { maitrisee: [], "en-cours": [], "a-revoir": [] };
  for (const id of notions) {
    const e = maitrise(id);
    if (parEtat[e]) parEtat[e].push(id);
  }
  const test = dernierTest && typeof dernierTest === "object" ? Object.entries(dernierTest) : [];
  return normaliserResume({
    v: VERSION_RESUME,
    notions: { maitrisees: parEtat.maitrisee, enCours: parEtat["en-cours"], aRevoir: parEtat["a-revoir"], decouvertes },
    positionnement: {
      acquis: test.filter(([, e]) => e === "acquis").map(([id]) => id),
      fragiles: test.filter(([, e]) => e === "fragile").map(([id]) => id),
      aTravailler: test.filter(([, e]) => e === "a-travailler").map(([id]) => id)
    },
    // Carnet d'orientation (ADR 0050 §9) : métiers suivis d'abord, puis découverts ; choix guidés seulement, jamais les notes.
    expeditions: Object.keys(lia?.expeditions ?? {}), metiers: [...metiersSuivis, ...(lia?.metiers ?? [])], serie, niveau,
    orientation: carnet ? lirePartage(carnet) : null
  });
}

/** Résumé borné, identifiants valides seulement ; `connu(id)` (facultatif) écarte un identifiant inconnu du catalogue. */
export function normaliserResume(brut, { connu = () => true, metierConnu = () => true } = {}) {
  const b = brut && typeof brut === "object" && !Array.isArray(brut) ? brut : {};
  const filtre = (v, max, ok) => ids(v, max).filter(ok);
  const n = b.notions && typeof b.notions === "object" ? b.notions : {};
  const p = b.positionnement && typeof b.positionnement === "object" ? b.positionnement : {};
  return {
    v: VERSION_RESUME,
    notions: Object.fromEntries(CHAMPS_NOTIONS.map((c) => [c, filtre(n[c], BORNES[c], connu)])),
    positionnement: Object.fromEntries(CHAMPS_POSITIONNEMENT.map((c) => [c, filtre(p[c], BORNES[c], connu)])),
    expeditions: filtre(b.expeditions, BORNES.expeditions, connu),
    metiers: filtre(b.metiers, BORNES.metiers, metierConnu),
    serie: entier(b.serie, 3650), niveau: Math.max(1, entier(b.niveau, 1000)),
    orientation: lirePartage(b.orientation)
  };
}

/** Le résumé est-il vide (rien à partager) ? */
export const resumeVide = (r) => !r || ([...CHAMPS_NOTIONS.map((c) => r.notions[c]), ...CHAMPS_POSITIONNEMENT.map((c) => r.positionnement[c]), r.expeditions, r.metiers].every((l) => !l.length) && !r.serie && !r.orientation);

/**
 * Part du résumé utile à un agent : un professeur ne voit que les notions de son périmètre (`couvre(id)`) ; Métiers et
 * Orientation, les métiers suivis, les expéditions et la synthèse du positionnement (sans les notions détaillées) ;
 * Lia, tout.
 */
export function pourAgent(resume, role, couvre = () => true) {
  const r = normaliserResume(resume);
  if (role === "orchestratrice") return r;
  if (role === "professeur") {
    return {
      ...r, notions: Object.fromEntries(CHAMPS_NOTIONS.map((c) => [c, r.notions[c].filter(couvre)])),
      positionnement: Object.fromEntries(CHAMPS_POSITIONNEMENT.map((c) => [c, r.positionnement[c].filter(couvre)])), expeditions: r.expeditions.filter(couvre), metiers: [], orientation: null
    };
  }
  const compte = (l) => l.length;
  return {
    v: r.v, metiers: r.metiers, expeditions: r.expeditions, serie: r.serie, niveau: r.niveau,
    // Carnet d'orientation : pour Orientation et Métiers seulement.
    orientation: ["conseil-orientation", "expert-metiers"].includes(role) ? r.orientation : null,
    synthese: { maitrisees: compte(r.notions.maitrisees), aRevoir: compte(r.notions.aRevoir), aTravailler: compte(r.positionnement.aTravailler) }
  };
}

/* ---------- Actions de suivi proposées par les agents ---------- */

/** Types d'actions : revoir une notion, l'ajouter au plan, un objectif de la semaine, suivre un métier. Jamais valider. */
export const TYPES_ACTION = Object.freeze(["revoir", "plan", "objectif", "metier"]);
export const MAX_ACTIONS = 3;
export const TAILLE_TEXTE_ACTION = 120;

/**
 * Actions valides d'une sortie d'agent : type connu, identifiant connu (notion pour revoir et plan, métier pour
 * métier), texte court pour un objectif ; les autres sont écartées. `texteSur(t)` : contrôle de modération.
 */
export function actionsValides(brut, { notionConnue, metierConnu, texteSur = () => true }) {
  const sortie = [];
  for (const a of Array.isArray(brut) ? brut.slice(0, 6) : []) {
    if (!a || !TYPES_ACTION.includes(a.type) || sortie.length >= MAX_ACTIONS) continue;
    const texte = typeof a.texte === "string" ? a.texte.replace(/\s+/g, " ").trim() : "";
    if (texte.length > TAILLE_TEXTE_ACTION || /<|https?:|www\./i.test(texte) || (texte && !texteSur(texte))) continue;
    if (a.type === "objectif") {
      if (texte) sortie.push({ type: "objectif", id: "", texte });
      continue;
    }
    const ok = a.type === "metier" ? metierConnu(a.id) : notionConnue(a.id);
    if (typeof a.id === "string" && ID.test(a.id) && ok && !sortie.some((x) => x.type === a.type && x.id === a.id)) sortie.push({ type: a.type, id: a.id, texte });
  }
  return sortie;
}
