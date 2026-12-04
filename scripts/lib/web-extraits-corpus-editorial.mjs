// Corpus éditorial pilote, exclusivement importé par la recette hors ligne.
// Aucun téléchargement : passages précis du catalogue PUBLIC, à révision épinglée.
const REVISION = "14af539e5261ec29e4300d172357fd458d6d68d7";
const BASE = `https://github.com/Kermic974/KermicLab/blob/${REVISION}`;
export const PREUVE_DROIT_CORPUS = `${BASE}/LICENSE`;
const DROIT = "MIT-kermiclab-interne";
export const HOTE_CORPUS = "github.com";

function fiche({ notion, titre, ...donnees }) {
  return Object.freeze({
    notion, titre, ...donnees, url: `${BASE}/catalogue/${notion}/contenu.json`,
    langue: "fr", editeur: "KermicLab", droit: DROIT,
    consulteeLe: "2026-12-04T00:00:00.000Z", expireLe: "2027-01-04T00:00:00.000Z",
  });
}

export const CORPUS_INTERNE = Object.freeze([
  fiche({
    id: "fractions-parts-egales", notion: "fractions", titre: "Fractions · Parts égales", niveau: "6e",
    texte: "Le nombre du bas, le dénominateur, dit en combien de parts égales on a coupé. Le nombre du haut, le numérateur, dit combien de parts on prend.",
  }),
  fiche({
    id: "pythagore-triangle-rectangle", notion: "pythagore", titre: "Pythagore · Le théorème", niveau: "4e",
    texte: "Théorème de Pythagore : si le triangle ABC est rectangle en A, alors BC² = AB² + AC². Autrement dit : le carré de l'hypoténuse est égal à la somme des carrés des deux autres côtés.",
  }),
]);

/** Le registre approuvé pour ce test est indépendant du lot d'extraits demandé.
 * relireRetraits est une dépendance serveur synchrone, jamais fournie par le navigateur.
 */
export function verifierSourceEditoriale(relireRetraits = () => new Set()) {
  const manifeste = new Map(CORPUS_INTERNE.map((source) => [source.id, source]));
  return (candidate, url) => {
    const source = manifeste.get(candidate.id);
    return url.hostname === HOTE_CORPUS && source !== undefined &&
      Object.keys(source).every((cle) => candidate[cle] === source[cle]) &&
      !relireRetraits().has(source.id);
  };
}

// Extractif et sans modèle : la sortie dépend du passage sélectionné, pas d'un scénario textuel.
export function restituerPassage(passages) {
  const [passage] = passages;
  return { reponse: passage.texte, citations: [passage.id] };
}
