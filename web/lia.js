// Lia, guide d'expédition (V2, ADR 0046) : expéditions suivies et trophées d'explorateur, calculés sur l'appareil.
// Module pur, sans DOM ni réseau : rien n'est envoyé. L'état vit dans le module « lia » des trophées
// (web/trophees.js, gamification unifiée ADR 0032), au même titre que le mini-cercle.

export const MODULE = "lia";
export const MAX_SOURCES = 200;
export const MAX_EXPEDITIONS = 10;
export const MAX_ETAPES = 5;
const IDENTIFIANT = /^[a-z0-9][a-z0-9-]{0,79}$/;

/** Seuils des trophées d'explorateur. */
export const TROPHEES = Object.freeze([
  { id: "lia-enqueteur", icone: "🔎", cible: 10 },
  { id: "lia-cartographe", icone: "🗺️", cible: 1 },
  { id: "lia-eclaireur", icone: "🔭", cible: 3 },
  { id: "lia-visionnaire", icone: "💼", cible: 3 },
  { id: "lia-sphinx", icone: "🧩", cible: 5 },
  { id: "lia-detective", icone: "🕵️", cible: 3 },
  { id: "lia-boussole", icone: "🎯", cible: 1 }
]);
/** Énigmes et chasses réussies gardées au plus (identifiants « notion-rang »). */
export const MAX_REUSSITES = 200;
export const MAX_METIERS = 100;

const ids = (v, max) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && IDENTIFIANT.test(x)))].slice(0, max) : []);

/** Relit l'état stocké : seuls des identifiants valides, en nombre borné (le stockage local n'est pas une source sûre). */
export function normaliserEtat(brut) {
  const b = brut && typeof brut === "object" && !Array.isArray(brut) ? brut : {};
  const expeditions = {};
  const brutes = b.expeditions && typeof b.expeditions === "object" && !Array.isArray(b.expeditions) ? b.expeditions : {};
  for (const [cible, etapes] of Object.entries(brutes).slice(0, MAX_EXPEDITIONS)) {
    const liste = ids(etapes, MAX_ETAPES);
    if (IDENTIFIANT.test(cible) && liste.length) expeditions[cible] = liste;
  }
  return { sources: ids(b.sources, MAX_SOURCES), expeditions, metiers: ids(b.metiers, MAX_METIERS), enigmes: ids(b.enigmes, MAX_REUSSITES), chasses: ids(b.chasses, MAX_REUSSITES) };
}

/** Une source citée ouverte par l'utilisateur (identifiant de page ou de règle) : comptée une seule fois. */
export function noterSource(etat, id) {
  const e = normaliserEtat(etat);
  if (!IDENTIFIANT.test(String(id)) || e.sources.includes(id) || e.sources.length >= MAX_SOURCES) return e;
  return { ...e, sources: [...e.sources, id] };
}

/** Un métier découvert depuis « À quoi ça sert ? » (trophée Visionnaire, V3) : compté une seule fois. */
export function noterMetier(etat, id) {
  const e = normaliserEtat(etat);
  if (!IDENTIFIANT.test(String(id)) || e.metiers.includes(id) || e.metiers.length >= MAX_METIERS) return e;
  return { ...e, metiers: [...e.metiers, id] };
}

/** Une énigme (V5) ou une chasse aux sources réussie : identifiant « notion-rang », compté une seule fois. */
export function noterReussite(etat, genre, cle) {
  const e = normaliserEtat(etat);
  if (!["enigmes", "chasses"].includes(genre) || !IDENTIFIANT.test(String(cle)) || e[genre].includes(cle) || e[genre].length >= MAX_REUSSITES) return e;
  return { ...e, [genre]: [...e[genre], cle] };
}

/** Suivre une expédition (carte renvoyée par le chat) : ses étapes, dans l'ordre, la cible en dernier. */
export function suivre(etat, carte) {
  const e = normaliserEtat(etat);
  const cible = carte?.cible?.id;
  const etapes = ids((carte?.etapes ?? []).map((x) => x?.id), MAX_ETAPES);
  if (!IDENTIFIANT.test(String(cible)) || !etapes.length) return e;
  const autres = Object.entries(e.expeditions).filter(([c]) => c !== cible).slice(-(MAX_EXPEDITIONS - 1));
  return { ...e, expeditions: Object.fromEntries([...autres, [cible, etapes]]) };
}

export const suivie = (etat, cible) => Boolean(normaliserEtat(etat).expeditions[cible]);

/** Avancement d'une liste d'étapes : `acquise(id)` dit si une notion est maîtrisée (ou à revoir). */
export function avancement(etapes, acquise) {
  const faites = etapes.filter((id) => acquise(id)).length;
  return { faites, total: etapes.length, prochaine: etapes.find((id) => !acquise(id)) ?? null };
}

/**
 * Trophées d'explorateur : Enquêteur (sources citées ouvertes), Cartographe (expédition terminée), Éclaireur (notions
 * découvertes dans plusieurs matières), Visionnaire (métiers découverts depuis « À quoi ça sert ? », V3), Sphinx (énigmes
 * résolues, V5), Détective (chasses aux sources réussies, V5). `textes(id)` → { nom, description } dans la langue courante.
 */
export function badges(etat, { acquise, matieres, positionnements = 0 }, textes) {
  const e = normaliserEtat(etat);
  const terminees = Object.values(e.expeditions).filter((etapes) => avancement(etapes, acquise).faites === etapes.length).length;
  const valeurs = { "lia-enqueteur": e.sources.length, "lia-cartographe": terminees, "lia-eclaireur": new Set(matieres).size, "lia-visionnaire": e.metiers.length,
    "lia-sphinx": e.enigmes.length, "lia-detective": e.chasses.length, "lia-boussole": Number.isSafeInteger(positionnements) ? positionnements : 0 };
  return TROPHEES.map(({ id, icone, cible }) => ({
    id, icone, ...textes(id), actuel: Math.min(valeurs[id], cible), cible, obtenu: valeurs[id] >= cible
  }));
}

/** Instantané du module « lia » au format de web/trophees.js. */
export function instantane(etat, contexte, textes) {
  const e = normaliserEtat(etat);
  return { genre: "notions", etat: e, badges: badges(e, contexte, textes) };
}
