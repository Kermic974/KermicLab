// Rétention (ADR 0050, cible v4, lot E3, branche C) : module pur, sans DOM ni réseau. Tout est calculé sur l'appareil
// à partir de l'agrégat d'événements (web/evenements.js) et du catalogue.
//   - micro-quiz : quelques questions au bon moment (révisions dues, jalons J+1, J+7, J+30 après une validation,
//     prérequis à consolider), sans IA ;
//   - radar : notions maîtrisées, en cours et à revoir par matière ;
//   - passeport : badges obtenus et notions validées par des exercices corrigés, imprimable.

export const CLE_STOCKAGE = "kermiclab:micro-quiz";
export const JALONS = Object.freeze([1, 7, 30]);
export const MAX_QUESTIONS = 3;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;

export function ajouterJours(jour, n) {
  const [a, m, j] = jour.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, j + n)).toISOString().slice(0, 10);
}

/** Jalons déjà faits : { notion: ["2026-11-30+1", …] } (validation du jour + jalon), bornés. */
export function normaliserFaits(brut) {
  const sortie = {};
  for (const [id, liste] of Object.entries(brut && typeof brut === "object" ? brut : {}).slice(0, 600)) {
    if (!ID.test(id) || !Array.isArray(liste)) continue;
    const ok = liste.filter((x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}\+\d{1,2}$/.test(x)).slice(-6);
    if (ok.length) sortie[id] = ok;
  }
  return sortie;
}

/**
 * Sélection du micro-quiz (au plus `max` éléments, une notion une seule fois) : révisions dues d'abord (cartes de
 * Leitner), puis le premier jalon dû non fait après la dernière validation de chaque notion, puis les prérequis à
 * consolider (`lacunes`). Chaque élément dit pourquoi il est là.
 * @returns {Array<{ notion: string, exercice: string | null, raison: string, jalon?: string }>}
 */
export function selectionMicroQuiz({ notions = {}, jour, revisions = [], lacunes = [], faits = {}, max = MAX_QUESTIONS }) {
  if (!JOUR.test(String(jour))) return [];
  const sortie = [];
  const vues = new Set();
  const ajouter = (x) => { if (sortie.length < max && !vues.has(x.notion)) { vues.add(x.notion); sortie.push(x); } };
  for (const r of revisions) ajouter({ notion: r.notion, exercice: r.exercice, raison: "revision" });
  const valides = Object.entries(notions).filter(([, n]) => JOUR.test(String(n?.derniereValidation)))
    .sort(([, a], [, b]) => a.derniereValidation.localeCompare(b.derniereValidation));
  for (const [id, n] of valides) {
    const d = n.derniereValidation;
    const jalon = JALONS.find((j) => ajouterJours(d, j) <= jour && !(faits[id] ?? []).includes(`${d}+${j}`));
    // Un jalon plus lointain déjà atteint remplace les plus proches : on ne rattrape pas J+1 un mois après.
    const atteints = JALONS.filter((j) => ajouterJours(d, j) <= jour && !(faits[id] ?? []).includes(`${d}+${j}`));
    if (jalon) ajouter({ notion: id, exercice: null, raison: `jalon-j${atteints.at(-1)}`, jalon: `${d}+${atteints.at(-1)}` });
  }
  for (const id of lacunes) ajouter({ notion: id, exercice: null, raison: "lacune" });
  return sortie;
}

/** Marque les jalons du micro-quiz comme faits (tous les jalons atteints de la validation, pour ne pas les rejouer). */
export function marquerFaits(faits, selection, notions) {
  const sortie = normaliserFaits(faits);
  for (const s of selection) {
    if (!s.jalon) continue;
    const [d, j] = s.jalon.split("+");
    const deja = new Set(sortie[s.notion] ?? []);
    for (const x of JALONS.filter((x) => x <= Number(j))) deja.add(`${d}+${x}`);
    if (notions[s.notion]) sortie[s.notion] = [...deja].slice(-6);
  }
  return sortie;
}

/**
 * Radar par matière : pour chaque matière du catalogue explorée, nombre de notions maîtrisées, à revoir et en cours,
 * et total des notions de la matière. `maitrise(id)` : état (web/evenements.js, maitriseNotion).
 */
export function radarMatieres(catalogue, maitrise) {
  const parMatiere = new Map();
  for (const n of catalogue) {
    if (!n?.matiere || n.matiere === "jeux") continue;
    const m = parMatiere.get(n.matiere) ?? { matiere: n.matiere, total: 0, maitrisees: 0, aRevoir: 0, enCours: 0 };
    m.total += 1;
    const e = maitrise(n.id);
    if (e === "maitrisee") m.maitrisees += 1; else if (e === "a-revoir") m.aRevoir += 1; else if (e === "en-cours") m.enCours += 1;
    parMatiere.set(n.matiere, m);
  }
  return [...parMatiere.values()].filter((m) => m.maitrisees + m.aRevoir + m.enCours > 0)
    .map((m) => ({ ...m, part: (m.maitrisees + m.aRevoir) / m.total }));
}

/**
 * Points du radar (SVG, rayon `r` autour de `c`) : un axe par matière, la part acquise (maîtrisées + à revoir) sur
 * l'axe. Au moins 3 matières pour un polygone ; sinon les barres suffisent.
 */
export function pointsRadar(radar, { c = 120, r = 90 } = {}) {
  const n = radar.length;
  return radar.map((m, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return { matiere: m.matiere, x: +(c + Math.cos(a) * r * m.part).toFixed(1), y: +(c + Math.sin(a) * r * m.part).toFixed(1),
      xAxe: +(c + Math.cos(a) * r).toFixed(1), yAxe: +(c + Math.sin(a) * r).toFixed(1) };
  });
}

/** Passeport : badges obtenus et notions validées (validations > 0), avec la date de la dernière validation. */
export function passeport({ badges = [], notions = {}, titre = (id) => id }) {
  return {
    badges: badges.filter((b) => b.obtenu).map((b) => ({ id: b.id, nom: b.nom })),
    notions: Object.entries(notions).filter(([, n]) => (n?.validations ?? 0) > 0)
      .map(([id, n]) => ({ id, titre: titre(id), validations: n.validations, date: n.derniereValidation }))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
  };
}
