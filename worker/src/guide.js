// Lia, guide d'expédition — tranche V1 (chantier docs/chantiers/assistant-vnext.md, ADR 0046).
// Fonctions pures, sans modèle ni réseau : sources citées de chaque réponse du chat et cartes de repérage (la notion,
// ce qui vient avant, ce qui vient après, le jeu qui l'entraîne). Tout vient de l'index du catalogue visible ; rien
// ne vient du navigateur. Les sources sont toujours construites ici, jamais par un modèle.
import { routerLocal } from "./router.js";
import { GUIDE_DONNEES } from "./generated/guide-donnees.js";
import { carteChasse, choisir, exercicesEnigme } from "./enigmes.js";
import { contenuDePage } from "./contexte-llm.js";

/** Plafonds d'affichage des cartes (V1) : peu d'éléments, pour rester lisible sur mobile. */
export const MAX_AMONT = 3;
export const MAX_AVAL = 3;
export const MAX_JEUX = 2;
export const MAX_SOURCES = 8;

/** Pages du site citables comme source (liste fermée, chemins relatifs au site du chat). */
export const PAGES_KERMICLAB = Object.freeze({ confidentialite: "confidentialite.html" });

const TITRES_KERMICLAB = {
  fr: { confidentialite: ["Règles de l'assistant et confidentialité", "Ce que l'assistant accepte, refuse et ne conserve jamais"] },
  en: { confidentialite: ["Assistant rules and privacy", "What the assistant accepts, refuses and never keeps"] }
};

const ORDRE_NIVEAUX = ["cycle-2", "cycle-3", "cycle-4", "seconde", "premiere", "terminale"];
const estJeu = (m) => String(m.sujet ?? "").startsWith("jeux/");
const rangNiveau = (m) => {
  const i = ORDRE_NIVEAUX.indexOf(m.niveaux?.[0]);
  return i < 0 ? ORDRE_NIVEAUX.length : i;
};

/**
 * Relecture humaine d'une fiche (lot F1) : date si la version relue est la version publiée, sinon « à revoir »
 * (la notion a changé depuis), sinon rien. Vient de `relecture` dans l'index (scripts/lib/catalogue.mjs).
 */
export function etatRelecture(maquette) {
  const r = maquette?.relecture;
  if (!r?.date || !r.version) return {};
  return r.version === maquette.version ? { relue: r.date } : { aRevoir: true };
}

/** Source « page du catalogue » : même forme que celle du tuteur IA (contexte-llm.js), avec son type. */
export function sourceMaquette(maquette, langue, origine) {
  const langueSource = maquette.langues?.includes(langue) ? langue : "fr";
  return {
    type: "maquette", id: maquette.id, titre: maquette.titre, version: maquette.version, langue: langueSource,
    description: `${maquette.titre} — ${maquette.sujet} · v${maquette.version}`,
    url: `${origine}/maquettes/${encodeURIComponent(maquette.id)}?lang=${langueSource}`,
    ...etatRelecture(maquette)
  };
}

/** Source « page du site » (règles, confidentialité) : chemin relatif, résolu par le navigateur sur le site du chat. */
export function sourceKermiclab(id, langue) {
  const [titre, description] = (TITRES_KERMICLAB[langue] ?? TITRES_KERMICLAB.fr)[id];
  return { type: "kermiclab", id, titre, description, chemin: PAGES_KERMICLAB[id] };
}

/**
 * Source « données ouvertes » (V3) : jeu publié par un producteur public (ONISEP, France Travail, DEPP), avec sa
 * licence et sa date d'extraction, comme l'exigent l'ODbL et la Licence Ouverte. Adresse construite au build.
 */
export function sourceDonnees(s, langue) {
  const description = langue === "en" ? `${s.licence} licence · extracted on ${s.date}` : `Licence ${s.licence} · extrait du ${s.date}`;
  return { type: "donnees-ouvertes", id: s.id, titre: `${s.producteur} — ${s.nom}`, description, url: s.url };
}

/** « À quoi ça sert ? » (V3) : métiers reliés à la notion par le référentiel des métiers, ou null. */
export function carteDestination(index, id, donnees = GUIDE_DONNEES) {
  const m = relations(index).parId.get(id);
  const metiers = donnees.destinations?.[id];
  if (!m || !metiers?.length) return null;
  return { type: "destination", notion: lien(m), metiers };
}

/**
 * « Le savais-tu ? » (V3, profils adultes seulement) : repère national de maîtrise de la compétence la moins maîtrisée
 * qui vise la notion (ADR 0044), et sa source DEPP. Rien pour une notion sans repère.
 */
export function carteRepere(id, donnees = GUIDE_DONNEES) {
  const r = donnees.reperes?.[id];
  if (!r) return null;
  const { source, ...repere } = r;
  return { carte: { type: "repere", ...repere }, source };
}

/** Accès par identifiant et prérequis inverses (« ce qui vient après »), calculés une fois par index. */
const RELATIONS = new WeakMap();
function relations(index) {
  let r = RELATIONS.get(index);
  if (r) return r;
  const parId = new Map(index.maquettes.map((m) => [m.id, m]));
  const suites = new Map();
  const jeux = new Map();
  for (const m of index.maquettes) {
    for (const p of m.prerequis ?? []) {
      if (!suites.has(p)) suites.set(p, []);
      suites.get(p).push(m);
    }
    if (estJeu(m)) for (const n of m.notionsLiees ?? []) {
      if (!jeux.has(n)) jeux.set(n, []);
      jeux.get(n).push(m);
    }
  }
  const tri = (a, b) => rangNiveau(a) - rangNiveau(b) || a.id.localeCompare(b.id);
  for (const liste of [...suites.values(), ...jeux.values()]) liste.sort(tri);
  r = { parId, suites, jeux };
  RELATIONS.set(index, r);
  return r;
}

const lien = (m) => ({ id: m.id, titre: m.titre });

/**
 * Cartes de repérage d'une page servie : « lieu » (la notion), « tu-es-ici » (avant / après) et « entrainement »
 * (jeux qui la travaillent, ou notions travaillées par un jeu). Seules les fiches visibles de l'index apparaissent.
 */
export function cartesMaquette(index, id) {
  const { parId, suites, jeux } = relations(index);
  const m = parId.get(id);
  if (!m) return [];
  const cartes = [{
    type: "lieu", id: m.id, titre: m.titre, version: m.version, onglets: m.onglets?.length ?? 0, ...etatRelecture(m),
    ...(m.duree ? { duree: m.duree } : {}), ...(m.niveaux ? { niveaux: m.niveaux } : {}), ...(m.classes ? { classes: m.classes } : {})
  }];
  if (estJeu(m)) {
    const notions = (m.notionsLiees ?? []).map((n) => parId.get(n)).filter(Boolean).slice(0, MAX_AVAL).map(lien);
    if (notions.length) cartes.push({ type: "entrainement", sens: "notions", liens: notions });
    return cartes;
  }
  const amont = (m.prerequis ?? []).map((p) => parId.get(p)).filter(Boolean).slice(0, MAX_AMONT).map(lien);
  const aval = (suites.get(id) ?? []).slice(0, MAX_AVAL).map(lien);
  if (amont.length || aval.length) cartes.push({ type: "tu-es-ici", amont, aval });
  const terrains = (jeux.get(id) ?? []).slice(0, MAX_JEUX).map(lien);
  if (terrains.length) cartes.push({ type: "entrainement", sens: "jeux", liens: terrains });
  return cartes;
}

/** Identifiants des fiches citées par des cartes, dans l'ordre d'apparition. */
export function idsDesCartes(cartes) {
  const liens = (c) => (c.type === "lieu" ? [c.id] : c.type === "tu-es-ici" ? [...c.amont, ...c.aval] : c.type === "expedition" ? c.etapes
    : c.type === "destination" ? [c.notion] : c.liens ?? []);
  return cartes.flatMap((c) => liens(c).map((x) => x.id ?? x));
}

/** Pages vers lesquelles mènent des questions proposées (les suggestions sont des questions d'exemple du catalogue). */
export function idsDesSuggestions(index, suggestions) {
  return (suggestions ?? []).map((q) => routerLocal(q, index)).filter(Boolean);
}

/** Sources de pages du catalogue, sans doublon ni fiche inconnue (masquée), au plus MAX_SOURCES. */
export function sourcesDePages(index, ids, langue, origine) {
  const { parId } = relations(index);
  const vus = new Set();
  const sources = [];
  for (const id of ids) {
    const m = parId.get(id);
    if (!m || vus.has(id) || sources.length >= MAX_SOURCES) continue;
    vus.add(id);
    sources.push(sourceMaquette(m, langue, origine));
  }
  return sources;
}

/**
 * Contrat de citation (chantier assistant-vnext §3) : toute réponse du chat porte au moins une source, sauf les erreurs
 * techniques (type « erreur » ou statut 5xx). À défaut de page du catalogue, la réponse cite les règles de l'assistant.
 */
export function garantirSources(statut, donnees, langue) {
  if (!donnees || typeof donnees !== "object" || donnees.type === "erreur" || statut >= 500) return donnees;
  if (Array.isArray(donnees.sources) && donnees.sources.length) return donnees;
  return { ...donnees, sources: [sourceKermiclab("confidentialite", langue)] };
}

/** Expédition (V2) : au plus 4 étapes avant la notion cible, cherchées jusqu'à 3 crans de prérequis. */
export const MAX_ETAPES = 4;
const PROFONDEUR_EXPEDITION = 3;

/**
 * Parcours déterministe vers une notion : ses prérequis (directs d'abord, puis ceux des prérequis), ordonnés pour
 * qu'une étape vienne toujours après ses propres prérequis, puis la notion elle-même. Même index → même expédition.
 * @returns {{ type: "expedition", cible: {id, titre}, etapes: Array<{id, titre}> } | null}
 */
export function expedition(index, id) {
  const { parId } = relations(index);
  const cible = parId.get(id);
  if (!cible || estJeu(cible)) return null;
  // Profondeur minimale de chaque ancêtre visible (parcours en largeur, sans boucle).
  const profondeur = new Map();
  let front = [cible];
  for (let d = 1; d <= PROFONDEUR_EXPEDITION && front.length; d += 1) {
    const suivant = [];
    for (const m of front) for (const p of m.prerequis ?? []) {
      const pre = parId.get(p);
      if (!pre || pre.id === id || profondeur.has(p)) continue;
      profondeur.set(p, d);
      suivant.push(pre);
    }
    front = suivant;
  }
  const choisis = [...profondeur.keys()].map((k) => parId.get(k))
    .sort((a, b) => profondeur.get(a.id) - profondeur.get(b.id) || rangNiveau(a) - rangNiveau(b) || a.id.localeCompare(b.id))
    .slice(0, MAX_ETAPES);
  // Ordre topologique (Kahn) sur les étapes retenues : a avant b si a est un ancêtre de b dans le graphe.
  const ids = new Set(choisis.map((m) => m.id));
  const ancetres = (m) => {
    const vus = new Set();
    const pile = [...(m.prerequis ?? [])];
    while (pile.length) {
      const p = pile.pop();
      if (vus.has(p) || p === m.id) continue;
      vus.add(p);
      pile.push(...(parId.get(p)?.prerequis ?? []));
    }
    return vus;
  };
  const avant = new Map(choisis.map((m) => [m.id, [...ancetres(m)].filter((a) => ids.has(a))]));
  const ordre = [];
  const restants = [...choisis];
  while (restants.length) {
    const prets = restants.filter((m) => avant.get(m.id).every((a) => ordre.some((o) => o.id === a)));
    // Garde-fou : un cycle (refusé par le build) ne bloque jamais la réponse.
    const suivant = (prets.length ? prets : restants)
      .sort((a, b) => rangNiveau(a) - rangNiveau(b) || profondeur.get(b.id) - profondeur.get(a.id) || a.id.localeCompare(b.id))[0];
    ordre.push(suivant);
    restants.splice(restants.indexOf(suivant), 1);
  }
  return { type: "expedition", cible: lien(cible), etapes: [...ordre, cible].map(lien) };
}

/**
 * Réponse de repérage (V2) sur la notion ouverte : cartes et identifiants à citer, ou null si la notion est inconnue
 * (masquée ou absente) : l'appelant invite alors à ouvrir une notion.
 */
export function reperage(index, intention, id) {
  const { parId } = relations(index);
  const m = parId.get(id);
  if (!m) return null;
  const cartes = cartesMaquette(index, id);
  const ici = cartes.find((c) => c.type === "tu-es-ici");
  const entrainement = cartes.find((c) => c.type === "entrainement");
  let carte = null;
  if (intention === "avant" && ici?.amont.length) carte = { ...ici, aval: [] };
  else if (intention === "apres" && ici?.aval.length) carte = { ...ici, amont: [] };
  else if (intention === "jeu-lie" && entrainement) carte = entrainement;
  else if (intention === "expedition") carte = expedition(index, id);
  else if (intention === "a-quoi-ca-sert") carte = carteDestination(index, id);
  const choisies = carte ? [carte] : [];
  // Une destination cite le référentiel des métiers (ONISEP, France Travail) en plus de la page.
  const donnees = carte?.type === "destination" ? GUIDE_DONNEES.sourcesMetiers ?? [] : [];
  return { notion: lien(m), cartes: choisies, ids: [m.id, ...idsDesCartes(choisies)], donnees, trouve: Boolean(carte) };
}

/**
 * Énigme (V5) : un QCM publié de la notion ouverte, ou l'énigme du jour (même pour tous le même jour). La bonne réponse
 * voyage avec la carte : c'est un contenu public, la vérification se fait sur l'appareil.
 */
/**
 * Notions visibles dans la langue demandée (lot G). Si aucune ne l'est, toutes, et `traduite` vaut false : la réponse
 * le signale (la page française est servie, comme pour une traduction manquante).
 */
function visiblesDansLangue(index, langue) {
  const dansLangue = index.maquettes.filter((m) => (m.langues ?? ["fr"]).includes(langue)).map((m) => m.id);
  return dansLangue.length || langue === "fr"
    ? { visibles: new Set(dansLangue), traduite: true }
    : { visibles: new Set(index.maquettes.map((m) => m.id)), traduite: false };
}

/** Contenu d'une page dans la langue demandée, sinon en français. */
const contenuDans = (catalogue, id, langue) => contenuDePage(catalogue.pages[id]?.[langue] ?? catalogue.pages[id]?.fr);

export function carteEnigme(catalogue, notion, jour, donnees = GUIDE_DONNEES, langue = "fr") {
  const index = catalogue.index;
  const { visibles, traduite } = visiblesDansLangue(index, langue);
  const choix = choisir(donnees.enigmes ?? {}, visibles, notion, jour);
  if (!choix) return null;
  const liste = exercicesEnigme(contenuDans(catalogue, choix.id, langue));
  const rang = liste.length ? choix.rang % liste.length : 0;
  const e = liste[rang];
  if (!e) return null;
  return { type: "enigme", cle: `${choix.id}-${rang}`, duJour: choix.duJour, traduite, notion: lien(relations(index).parId.get(choix.id)), ...e };
}

/** Chasse aux sources (V5) : une phrase de l'explication à retrouver dans la page, en choisissant son niveau. */
export function carteChasseSources(catalogue, notion, jour, nullePart, donnees = GUIDE_DONNEES, langue = "fr") {
  const index = catalogue.index;
  const { visibles, traduite } = visiblesDansLangue(index, langue);
  const choix = choisir(donnees.chasses ?? {}, visibles, notion, jour);
  if (!choix) return null;
  const c = carteChasse(contenuDans(catalogue, choix.id, langue), choix.rang, nullePart);
  if (!c) return null;
  return { type: "chasse", cle: `${choix.id}-${choix.rang}`, duJour: choix.duJour, traduite, notion: lien(relations(index).parId.get(choix.id)), onglet: "explication", ...c };
}
