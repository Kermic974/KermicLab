// Lia, guide d'expédition — tranche V1 (chantier docs/chantiers/assistant-vnext.md, ADR 0046).
// Fonctions pures, sans modèle ni réseau : sources citées de chaque réponse du chat et cartes de repérage (la notion,
// ce qui vient avant, ce qui vient après, le jeu qui l'entraîne). Tout vient de l'index du catalogue visible ; rien
// ne vient du navigateur. Les sources sont toujours construites ici, jamais par un modèle.
import { routerLocal } from "./router.js";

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

/** Source « page du catalogue » : même forme que celle du tuteur IA (contexte-llm.js), avec son type. */
export function sourceMaquette(maquette, langue, origine) {
  const langueSource = maquette.langues?.includes(langue) ? langue : "fr";
  return {
    type: "maquette", id: maquette.id, titre: maquette.titre, version: maquette.version, langue: langueSource,
    description: `${maquette.titre} — ${maquette.sujet} · v${maquette.version}`,
    url: `${origine}/maquettes/${encodeURIComponent(maquette.id)}?lang=${langueSource}`
  };
}

/** Source « page du site » (règles, confidentialité) : chemin relatif, résolu par le navigateur sur le site du chat. */
export function sourceKermiclab(id, langue) {
  const [titre, description] = (TITRES_KERMICLAB[langue] ?? TITRES_KERMICLAB.fr)[id];
  return { type: "kermiclab", id, titre, description, chemin: PAGES_KERMICLAB[id] };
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
    type: "lieu", id: m.id, titre: m.titre, version: m.version, onglets: m.onglets?.length ?? 0,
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
  return cartes.flatMap((c) => (c.type === "lieu" ? [c.id] : c.type === "tu-es-ici" ? [...c.amont, ...c.aval] : c.liens ?? []).map((x) => x.id ?? x));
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
