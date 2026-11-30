// Tests de positionnement (sprint « Lia, cap et positionnement », ADR 0047). Module pur, sans DOM ni réseau :
// modèle de données stocké sur l'appareil, ciblage (matière, classe, discipline, métier, notion, ou un mélange),
// moteur en étapes (balayage, ciblage, consolidation), classement par notion et plan de travail. Partagé par le site
// et par le build (scripts/lib/positionnement-banque.mjs). Rien n'est envoyé : la synchronisation passe par le compte
// local chiffré (ADR 0024) et seulement après consentement (`consentement.synchro`).

export const CLE_STOCKAGE = "kermiclab:positionnement";
export const VERSION = 1;
/** Version des conditions d'utilisation des données de positionnement acceptées pour la synchronisation. */
export const VERSION_CGU = "cgu-donnees-v1";
/** Nombre de questions par durée ; la part du balayage fixe le nombre de notions d'une session. */
export const DUREES = Object.freeze({ court: 10, standard: 20, approfondi: 30 });
export const PART_BALAYAGE = 0.6;
export const ETAPES = Object.freeze(["balayage", "ciblage", "consolidation", "termine"]);
export const ETATS = Object.freeze(["acquis", "fragile", "a-travailler"]);
export const MAX_TESTS = 20;
export const MAX_PLANS = 5;
export const MAX_SESSIONS = 8;
export const MAX_NOTIONS_TEST = 30;
export const MAX_CIBLES = 12;
const MAX_ITEMS = 40;
const IDENTIFIANT = /^[a-z0-9][a-z0-9-]{0,79}$/;
const REF_EXERCICE = /^(?:app|defi)-\d{1,3}$|^ia-\d{1,2}$|^aucun$/;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const CHAMPS_CIBLE = Object.freeze(["matieres", "classes", "disciplines", "metiers", "notions"]);
const CLASSE = /^(?:CP|CE1|CE2|CM1|CM2|6e|5e|4e|3e|seconde|premiere|terminale)$/;

const objet = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const ids = (v, max, motif = IDENTIFIANT) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && motif.test(x)))].slice(0, max) : []);

/* ---------- Exercices du catalogue ---------- */

const texte = (t, max = 600) => typeof t === "string" && t.trim().length > 0 && t.length <= max;
const nombreFini = (v) => typeof v === "number" && Number.isFinite(v);

function exerciceValide(e) {
  if (e?.type === "qcm") {
    return texte(e.question) && Array.isArray(e.choix) && e.choix.length >= 2 && e.choix.length <= 6 && e.choix.every((c) => texte(c, 200))
      && Number.isInteger(e.bonne) && e.bonne >= 0 && e.bonne < e.choix.length;
  }
  return e?.type === "nombre" && texte(e.question) && nombreFini(e.reponse) && (e.tolerance === undefined || (nombreFini(e.tolerance) && e.tolerance >= 0));
}

/** Références des exercices utilisables d'un contenu (« app-N » : onglet S'entraîner, « defi-N » : Défi), dans l'ordre. */
export function exercicesPositionnement(contenu) {
  const refs = [];
  (Array.isArray(contenu?.application?.exercices) ? contenu.application.exercices : []).forEach((e, i) => { if (exerciceValide(e)) refs.push(`app-${i + 1}`); });
  (Array.isArray(contenu?.situation?.etapes) ? contenu.situation.etapes : []).forEach((e, i) => { if (exerciceValide(e)) refs.push(`defi-${i + 1}`); });
  return refs;
}

/** Exercice d'un contenu par sa référence, ou null s'il n'existe pas ou n'est pas utilisable. */
export function exerciceParRef(contenu, ref) {
  const [, genre, rang] = String(ref).match(/^(app|defi)-(\d+)$/) ?? [];
  if (!genre) return null;
  const e = (genre === "app" ? contenu?.application?.exercices : contenu?.situation?.etapes)?.[Number(rang) - 1];
  return exerciceValide(e) ? e : null;
}

/* ---------- Données locales ---------- */

export function etatInitial() {
  return { v: VERSION, consentement: { version: null, date: null, synchro: false }, tests: [], plans: [] };
}

function normaliserCible(brut) {
  const b = objet(brut);
  return Object.fromEntries(CHAMPS_CIBLE.map((c) => [c, ids(b[c], MAX_CIBLES, c === "classes" ? CLASSE : IDENTIFIANT)]));
}

function normaliserItem(brut) {
  const b = objet(brut);
  if (!IDENTIFIANT.test(String(b.notion)) || !REF_EXERCICE.test(String(b.exercice))) return null;
  const source = ["catalogue", "ia", "aucune"].includes(b.source) ? b.source : null;
  if (!source) return null;
  return { notion: b.notion, exercice: b.exercice, source, juste: typeof b.juste === "boolean" && source !== "aucune" ? b.juste : null };
}

function normaliserTest(brut) {
  const b = objet(brut);
  if (!IDENTIFIANT.test(String(b.id)) || !JOUR.test(String(b.cree)) || !Object.hasOwn(DUREES, b.duree)) return null;
  const notions = ids(b.notions, MAX_NOTIONS_TEST);
  if (!notions.length) return null;
  const items = (Array.isArray(b.items) ? b.items : []).map(normaliserItem).filter(Boolean).slice(0, MAX_ITEMS);
  return {
    id: b.id, cree: b.cree, cible: normaliserCible(b.cible), duree: b.duree, notions, items,
    termine: b.termine === true, ...(IDENTIFIANT.test(String(b.plan)) ? { plan: b.plan } : {})
  };
}

function normaliserPlan(brut) {
  const b = objet(brut);
  if (!IDENTIFIANT.test(String(b.id)) || !JOUR.test(String(b.cree)) || !Object.hasOwn(DUREES, b.duree)) return null;
  const sessions = (Array.isArray(b.sessions) ? b.sessions : []).slice(0, MAX_SESSIONS).map((s) => {
    const n = ids(objet(s).notions, MAX_NOTIONS_TEST);
    if (!n.length) return null;
    return { titre: IDENTIFIANT.test(String(s.titre)) ? s.titre : null, notions: n, test: IDENTIFIANT.test(String(s.test)) ? s.test : null };
  }).filter(Boolean);
  return sessions.length ? { id: b.id, cree: b.cree, cible: normaliserCible(b.cible), duree: b.duree, sessions } : null;
}

/** Relit l'état stocké en ne gardant que des valeurs valides et bornées (le stockage local n'est pas une source sûre). */
export function normaliser(brut) {
  const b = objet(brut);
  const c = objet(b.consentement);
  const consenti = c.version === VERSION_CGU && JOUR.test(String(c.date));
  return {
    v: VERSION,
    consentement: { version: consenti ? c.version : null, date: consenti ? c.date : null, synchro: consenti && c.synchro === true },
    tests: (Array.isArray(b.tests) ? b.tests : []).map(normaliserTest).filter(Boolean).slice(-MAX_TESTS),
    plans: (Array.isArray(b.plans) ? b.plans : []).map(normaliserPlan).filter(Boolean).slice(-MAX_PLANS)
  };
}

export function charger(stockage) {
  try { return normaliser(JSON.parse(stockage?.getItem(CLE_STOCKAGE) ?? "null")); } catch { return etatInitial(); }
}

export function sauver(stockage, etat) {
  try { stockage?.setItem(CLE_STOCKAGE, JSON.stringify(normaliser(etat))); } catch { /* stockage plein ou bloqué : l'état reste en mémoire */ }
}

/** Acceptation des conditions d'utilisation des données (version courante) ; `synchro` : copie chiffrée en ligne. */
export function consentir(etat, { synchro, jour }) {
  const e = normaliser(etat);
  return { ...e, consentement: { version: VERSION_CGU, date: jour, synchro: synchro === true } };
}

/** Retrait du consentement à la synchronisation : les données restent sur l'appareil, plus en ligne. */
export const retirerSynchro = (etat) => {
  const e = normaliser(etat);
  return { ...e, consentement: { ...e.consentement, synchro: false } };
};

/** Les données de positionnement ne rejoignent l'instantané synchronisé qu'après consentement explicite. */
export const doitSynchroniser = (etat) => normaliser(etat).consentement.synchro;

/* ---------- Ciblage ---------- */

/**
 * Notions d'une cible, depuis la banque (dist/positionnement.json) : union des matières, disciplines, métiers (via leurs
 * disciplines) et notions choisis ; les classes filtrent ce résultat, ou le forment si rien d'autre n'est choisi.
 * Jeux exclus. Ordre : niveau scolaire, matière, identifiant (déterministe).
 */
export function notionsDeCible(banque, cibleBrute) {
  const cible = normaliserCible(cibleBrute);
  const notions = objet(banque?.notions);
  const base = new Set();
  for (const [id, n] of Object.entries(notions)) if (cible.matieres.includes(n.matiere)) base.add(id);
  const disciplines = new Set(cible.disciplines);
  for (const m of cible.metiers) for (const d of objet(banque?.metiers)[m]?.disciplines ?? []) disciplines.add(d);
  for (const d of disciplines) for (const id of objet(banque?.disciplines)[d]?.notions ?? []) base.add(id);
  for (const id of cible.notions) base.add(id);
  let liste = [...base].filter((id) => notions[id]);
  if (cible.classes.length) {
    const dansClasses = (id) => (notions[id].classes ?? []).some((c) => cible.classes.includes(c));
    liste = liste.length ? liste.filter(dansClasses) : Object.keys(notions).filter(dansClasses);
  }
  return liste.filter((id) => notions[id].matiere !== "jeux")
    .sort((a, b) => (notions[a].rang ?? 9) - (notions[b].rang ?? 9) || String(notions[a].matiere).localeCompare(String(notions[b].matiere)) || a.localeCompare(b));
}

export const notionsParSession = (duree) => Math.max(1, Math.floor(DUREES[duree] * PART_BALAYAGE));

/**
 * Plan de positionnement : une seule session si la cible tient dans la durée choisie, sinon des sessions par matière
 * (puis découpées à la taille d'une session), au plus MAX_SESSIONS. Les notions au-delà sont écartées et comptées.
 */
export function planifier(banque, cible, duree, { id, jour }) {
  const notions = notionsDeCible(banque, cible);
  const taille = notionsParSession(duree);
  const parMatiere = new Map();
  for (const n of notions) {
    const m = banque.notions[n].matiere;
    if (!parMatiere.has(m)) parMatiere.set(m, []);
    parMatiere.get(m).push(n);
  }
  const sessions = [];
  for (const [matiere, liste] of parMatiere) {
    for (let i = 0; i < liste.length; i += taille) sessions.push({ titre: IDENTIFIANT.test(matiere) ? matiere : null, notions: liste.slice(i, i + taille), test: null });
  }
  const gardees = notions.length <= taille ? [{ titre: null, notions, test: null }] : sessions.slice(0, MAX_SESSIONS);
  const ecartees = notions.length - gardees.reduce((s, x) => s + x.notions.length, 0);
  return { plan: { id, cree: jour, cible: normaliserCible(cible), duree, sessions: gardees }, ecartees };
}

/* ---------- Moteur en étapes ---------- */

/** Empreinte FNV-1a 32 bits : choix d'exercice déterministe à identifiant de test égal. */
function empreinte(chaine) {
  let h = 0x811c9dc5;
  for (let i = 0; i < chaine.length; i += 1) { h ^= chaine.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
}

export function creerTest({ id, jour, cible, duree, notions, plan = null }) {
  return normaliserTest({ id, cree: jour, cible, duree, notions: notions.slice(0, MAX_NOTIONS_TEST), items: [], termine: false, ...(plan ? { plan } : {}) });
}

/** Ordre du balayage : du milieu de la liste (niveau intermédiaire) vers les extrémités, en alternant. */
export function ordreBalayage(notions) {
  const milieu = Math.floor((notions.length - 1) / 2);
  const ordre = [];
  for (let k = 0; ordre.length < notions.length; k += 1) {
    for (const i of k === 0 ? [milieu] : [milieu + k, milieu - k]) if (i >= 0 && i < notions.length) ordre.push(notions[i]);
  }
  return ordre;
}

const posees = (test, notion) => test.items.filter((i) => i.notion === notion);
const echouee = (test, notion) => posees(test, notion).some((i) => i.juste === false);
const reussie = (test, notion) => { const p = posees(test, notion).filter((i) => i.juste !== null); return p.length > 0 && p.every((i) => i.juste); };

/** Successeurs d'une notion dans la banque (notions qui l'ont en prérequis), même matière, ordre déterministe. */
function successeurs(banque, id) {
  const m = banque.notions[id]?.matiere;
  return Object.entries(banque.notions).filter(([, n]) => n.matiere === m && (n.prerequis ?? []).includes(id)).map(([x]) => x).sort();
}


/**
 * Prochaine question : { notion, exercice, etape } (exercice : référence du catalogue, ou null s'il faut une question IA),
 * ou null quand le test est terminé (budget atteint ou plus rien à demander).
 */
export function prochaine(test, banque) {
  if (test.termine || test.items.length >= DUREES[test.duree]) return null;
  const choisir = (notion, phase) => {
    const refs = banque.notions[notion]?.exercices ?? [];
    const deja = new Set(posees(test, notion).map((i) => i.exercice));
    const libres = refs.filter((r) => !deja.has(r));
    if (!libres.length) return refs.length ? null : { notion, exercice: null, etape: phase };
    return { notion, exercice: libres[(empreinte(`${test.id}:${notion}`) + deja.size) % libres.length], etape: phase };
  };
  // 1. Balayage : une question par notion de la session.
  for (const n of ordreBalayage(test.notions)) if (!posees(test, n).length) return choisir(n, "balayage");
  // 2. Ciblage : sous une notion échouée, ses prérequis (2 au plus) ; au-dessus d'une notion réussie, une suite.
  const candidats = [];
  for (const n of test.notions) {
    if (echouee(test, n)) candidats.push(...(banque.notions[n]?.prerequis ?? []).filter((p) => banque.notions[p]).slice(0, 2));
    else if (reussie(test, n)) candidats.push(...successeurs(banque, n).slice(0, 1));
  }
  for (const n of candidats) if (!posees(test, n).length && !test.notions.includes(n)) { const q = choisir(n, "ciblage"); if (q) return q; }
  // 3. Consolidation : une seconde question sur les notions encore incertaines (une seule réponse du catalogue).
  for (const n of test.notions) {
    const cat = posees(test, n).filter((i) => i.source === "catalogue");
    if (cat.length === 1 || (!cat.length && posees(test, n).some((i) => i.source === "ia"))) { const q = choisir(n, "consolidation"); if (q?.exercice) return q; }
  }
  return null;
}

/** Étape en cours, déduite des réponses (le moteur ne garde aucun autre état) : celle de la prochaine question. */
export const etape = (test, banque) => prochaine(test, banque)?.etape ?? "termine";

/** Enregistre une réponse (juste ou fausse ; `source` « aucune » quand la notion n'a pas pu être évaluée). */
export function repondre(test, { notion, exercice, source, juste }) {
  const item = normaliserItem({ notion, exercice: exercice ?? "aucun", source, juste });
  if (!item || test.termine) return test;
  return { ...test, items: [...test.items, item].slice(0, MAX_ITEMS) };
}

export const terminer = (test) => ({ ...test, termine: true });

/**
 * Classement par notion : « acquis » (au moins une réponse juste du catalogue, aucune erreur), « fragile » (réponses
 * mêlées, ou seulement des questions IA réussies : jamais « acquis » sur la seule foi de l'IA), « a-travailler » (aucune
 * réponse juste). Plan de travail : à travailler puis fragiles, du niveau le plus bas au plus haut.
 */
export function classer(test, banque) {
  const notions = {};
  for (const n of [...new Set(test.items.map((i) => i.notion))]) {
    const notees = posees(test, n).filter((i) => i.juste !== null);
    if (!notees.length) continue;
    const justesCatalogue = notees.filter((i) => i.source === "catalogue" && i.juste).length;
    const fautes = notees.filter((i) => !i.juste).length;
    notions[n] = !fautes && justesCatalogue ? "acquis" : notees.some((i) => i.juste) ? "fragile" : "a-travailler";
  }
  const rang = (id) => banque?.notions?.[id]?.rang ?? 9;
  const plan = Object.keys(notions).filter((n) => notions[n] !== "acquis")
    .sort((a, b) => (notions[a] === notions[b] ? 0 : notions[a] === "a-travailler" ? -1 : 1) || rang(a) - rang(b) || a.localeCompare(b));
  const parMatiere = {};
  for (const [n, e] of Object.entries(notions)) {
    const m = banque?.notions?.[n]?.matiere ?? "autres";
    parMatiere[m] ??= { acquis: 0, fragile: 0, "a-travailler": 0 };
    parMatiere[m][e] += 1;
  }
  return { notions, plan, parMatiere, justes: test.items.filter((i) => i.juste).length, total: test.items.filter((i) => i.juste !== null).length };
}

/** Ajoute ou remplace un test et rattache la session de plan correspondante. */
export function enregistrerTest(etat, test) {
  const e = normaliser(etat);
  const tests = [...e.tests.filter((t) => t.id !== test.id), test].slice(-MAX_TESTS);
  const plans = e.plans.map((p) => (p.id !== test.plan ? p : {
    ...p, sessions: p.sessions.map((s) => (s.test === null && s.notions.join() === test.notions.join() ? { ...s, test: test.id } : s))
  }));
  return normaliser({ ...e, tests, plans });
}

export function enregistrerPlan(etat, plan) {
  const e = normaliser(etat);
  return normaliser({ ...e, plans: [...e.plans.filter((p) => p.id !== plan.id), plan].slice(-MAX_PLANS) });
}

/** Prochaine session à faire d'un plan (la première sans test terminé), ou null. */
export function prochaineSession(etat, plan) {
  const termines = new Set(normaliser(etat).tests.filter((t) => t.termine).map((t) => t.id));
  return plan.sessions.find((s) => !s.test || !termines.has(s.test)) ?? null;
}

/** Test en cours (non terminé), le plus récent, ou null. */
export const testEnCours = (etat) => [...normaliser(etat).tests].reverse().find((t) => !t.termine) ?? null;
