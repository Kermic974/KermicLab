// Carnet d'orientation modifiable (ADR 0050 §9) : ce que l'élève choisit pour personnaliser son orientation, gardé sur
// l'appareil. Module pur. Les choix guidés (objectif, goûts, matières) sont des codes de listes fixes ; seuls eux peuvent
// être partagés avec les agents (si le partage de progression est activé). Les notes personnelles, en texte libre,
// ne quittent jamais l'appareil. Les métiers suivis restent dans web/suivi.js (source unique).

export const CLE_STOCKAGE = "kermiclab:carnet";
export const VERSION = 1;
export const MAX_GOUTS = 5;
export const MAX_MATIERES = 5;
export const MAX_NOTES = 1000;

/** Objectifs (mêmes valeurs que la boussole découverte). */
export const OBJECTIFS = Object.freeze(["comprendre", "positionner", "reviser", "metiers"]);

/**
 * Ce que l'élève aime faire, chacun relié aux familles de métiers du référentiel (`categories` de dist/metiers.json :
 * disc, app, craft, trade, mkt, health, btp, services, nature). Sert aux pistes de l'entretien guidé, jamais à décider.
 */
export const GOUTS = Object.freeze({
  creer: Object.freeze(["craft", "mkt", "app"]),
  aider: Object.freeze(["services", "health"]),
  comprendre: Object.freeze(["disc", "health"]),
  construire: Object.freeze(["btp", "craft", "disc"]),
  bouger: Object.freeze(["services", "nature", "btp"]),
  organiser: Object.freeze(["trade", "services"]),
  convaincre: Object.freeze(["mkt", "trade"]),
  soigner: Object.freeze(["health"]),
  nature: Object.freeze(["nature"]),
  numerique: Object.freeze(["app", "disc"]),
  equipe: Object.freeze(["services", "health", "btp"]),
  dehors: Object.freeze(["nature", "btp"])
});

/** Matières qu'un élève peut préférer (identifiants du catalogue, hors « jeux »). */
export const MATIERES_CARNET = Object.freeze(["mathematiques", "physique-chimie", "svt", "histoire", "geographie", "emc", "philosophie", "francais", "ses", "technologie", "anglais", "arts-plastiques", "musique", "eps"]);

export const etatInitial = () => ({ v: VERSION, objectif: null, gouts: [], matieres: [], notes: "" });

const liste = (v, valeurs, max) => [...new Set((Array.isArray(v) ? v : []).filter((x) => valeurs.includes(x)))].slice(0, max);
/** Notes : texte brut, caractères de contrôle retirés (sauts de ligne gardés), borné. */
export const nettoyerNotes = (v) => (typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").slice(0, MAX_NOTES) : "");

export function normaliser(brut) {
  const b = brut && typeof brut === "object" && !Array.isArray(brut) ? brut : {};
  return {
    v: VERSION,
    objectif: OBJECTIFS.includes(b.objectif) ? b.objectif : null,
    gouts: liste(b.gouts, Object.keys(GOUTS), MAX_GOUTS),
    matieres: liste(b.matieres, MATIERES_CARNET, MAX_MATIERES),
    notes: nettoyerNotes(b.notes)
  };
}

export function charger(stockage) {
  try { return normaliser(JSON.parse(stockage?.getItem(CLE_STOCKAGE) ?? "null")); } catch { return etatInitial(); }
}

export function sauver(stockage, etat) {
  try { stockage?.setItem(CLE_STOCKAGE, JSON.stringify(normaliser(etat))); } catch { /* stockage plein ou bloqué */ }
}

/** Ajoute ou retire un code d'une liste du carnet (goûts, matières), dans ses bornes. */
export function basculer(etat, champ, code) {
  const e = normaliser(etat);
  if (!["gouts", "matieres"].includes(champ)) return e;
  const deja = e[champ].includes(code);
  return normaliser({ ...e, [champ]: deja ? e[champ].filter((x) => x !== code) : [...e[champ], code] });
}

/**
 * Part du carnet partageable avec un agent : les seuls choix guidés (codes de listes fixes), jamais les notes.
 * @returns {{ objectif: string|null, gouts: string[], matieres: string[] } | null} null si rien n'est choisi
 */
export function partageable(etat) {
  const e = normaliser(etat);
  if (!e.objectif && !e.gouts.length && !e.matieres.length) return null;
  return { objectif: e.objectif, gouts: e.gouts, matieres: e.matieres };
}

/** Le carnet partagé, relu côté serveur (mêmes listes) : codes inconnus retirés. */
export const lirePartage = (brut) => {
  const e = normaliser(brut);
  return partageable(e);
};

/**
 * Pistes de métiers à explorer (entretien guidé) : score déterministe = familles reliées aux goûts (2 points par goût) +
 * disciplines touchant les matières préférées (1 point chacune, plafonné à 2). Ex aequo : ordre alphabétique de
 * l'identifiant. Les métiers déjà suivis sont écartés. Une piste à explorer, jamais un pronostic.
 * @param {{ metiers: Map, disciplines: Map }} carte carte de web/metiers.js (preparerCarte)
 */
export function pistesMetiers(carte, carnet, { exclure = [], nombre = 3 } = {}) {
  const e = normaliser(carnet);
  if (!carte?.metiers || (!e.gouts.length && !e.matieres.length)) return [];
  // Poids d'une famille : nombre de goûts qui y mènent (soigner + aider → santé compte double).
  const familles = new Map();
  for (const g of e.gouts) for (const f of GOUTS[g]) familles.set(f, (familles.get(f) ?? 0) + 1);
  const disciplinesMatieres = new Set();
  for (const [id, d] of carte.disciplines ?? new Map()) {
    if ((d.notions ?? []).some((n) => e.matieres.includes(String(n).split(".")[1]))) disciplinesMatieres.add(id);
  }
  const exclus = new Set(exclure);
  const scores = [];
  for (const [id, m] of carte.metiers) {
    if (exclus.has(id)) continue;
    const score = 2 * (familles.get(m.categorie) ?? 0) + Math.min(2, (m.disciplines ?? []).filter((d) => disciplinesMatieres.has(d)).length);
    if (score > 0) scores.push({ id, score });
  }
  return scores.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, nombre).map((s) => s.id);
}
