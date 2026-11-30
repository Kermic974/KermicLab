// Lia, guide d'expédition (V5, ADR 0046) : énigmes et chasses aux sources tirées du contenu des pages, sans modèle.
// Fonctions pures : partagées par le Worker (réponses du chat) et par le build (scripts/build.mjs, comptage des
// énigmes et chasses disponibles par notion, embarqué dans worker/src/generated/guide-donnees.js).

const nettoyer = (t) => String(t ?? "").replace(/\*\*|__|`/g, "").replace(/\s+/g, " ").trim();
const texteValide = (t, max = 400) => typeof t === "string" && nettoyer(t).length > 0 && t.length <= max;

/** Longueurs acceptées d'une phrase de chasse : assez longue pour être reconnue, assez courte pour une bulle. */
export const PHRASE_MIN = 40;
export const PHRASE_MAX = 220;

/**
 * QCM d'une page (onglets S'entraîner puis Défi), dans l'ordre : seuls ceux qui ont une question, 2 à 6 choix et une
 * bonne réponse valide. Les QCM sont des contenus publiés et corrigés : rien n'est inventé.
 */
export function exercicesQcm(contenu) {
  const sources = [
    ...(Array.isArray(contenu?.application?.exercices) ? contenu.application.exercices.map((e) => ["application", e]) : []),
    ...(Array.isArray(contenu?.situation?.etapes) ? contenu.situation.etapes.map((e) => ["mise-en-situation", e]) : [])
  ];
  return sources
    .filter(([, e]) => e?.type === "qcm" && texteValide(e.question) && Array.isArray(e.choix) && e.choix.length >= 2 && e.choix.length <= 6
      && e.choix.every((c) => texteValide(c, 200)) && Number.isInteger(e.bonne) && e.bonne >= 0 && e.bonne < e.choix.length)
    .map(([onglet, e]) => ({
      onglet, titre: nettoyer(e.titre), question: nettoyer(e.question), choix: e.choix.map(nettoyer), bonne: e.bonne,
      ...(texteValide(e.explication, 600) ? { explication: nettoyer(e.explication) } : {})
    }));
}

/**
 * Chasse aux sources : des phrases de l'explication, chacune rattachée à son niveau. Il faut au moins deux niveaux
 * titrés pour qu'il y ait à chercher.
 */
export function phrasesChasse(contenu) {
  const niveaux = (Array.isArray(contenu?.niveaux) ? contenu.niveaux : []).filter((n) => texteValide(n?.titre, 200) && Array.isArray(n.paragraphes));
  if (niveaux.length < 2) return { titres: [], phrases: [] };
  const phrases = [];
  niveaux.forEach((n, niveau) => {
    for (const p of n.paragraphes) {
      for (const phrase of nettoyer(p).split(/(?<=[.!?])\s+/)) {
        if (phrase.length >= PHRASE_MIN && phrase.length <= PHRASE_MAX) phrases.push({ texte: phrase, niveau });
      }
    }
  });
  return { titres: niveaux.map((n) => nettoyer(n.titre)), phrases };
}

/**
 * Notion et numéro choisis pour un jour : sur la notion ouverte si elle en propose, sinon « du jour » (même choix pour
 * tous le même jour) parmi les notions visibles qui en proposent. `disponibles` : { id: nombre }.
 */
export function choisir(disponibles, idsVisibles, notion, jour) {
  if (notion && disponibles[notion] > 0 && idsVisibles.has(notion)) return { id: notion, rang: jour % disponibles[notion], duJour: false };
  const ids = Object.keys(disponibles).filter((id) => disponibles[id] > 0 && idsVisibles.has(id)).sort();
  if (!ids.length) return null;
  const id = ids[jour % ids.length];
  return { id, rang: Math.floor(jour / ids.length) % disponibles[id], duJour: true };
}

/** Carte « chasse » : la phrase à retrouver et les niveaux où chercher, plus « nulle part » quand ils ne sont que deux. */
export function carteChasse(contenu, rang, nullePart) {
  const { titres, phrases } = phrasesChasse(contenu);
  const p = phrases[rang];
  if (!p) return null;
  const choix = titres.length >= 3 ? titres.slice(0, 6) : [...titres, nullePart];
  if (p.niveau >= choix.length) return null;
  return { phrase: p.texte, choix, bonne: p.niveau };
}
