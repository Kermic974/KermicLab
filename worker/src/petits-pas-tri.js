/**
 * Contrat du tri assisté d'À petits pas. Module pur : aucun appel, aucune lecture de pochette,
 * aucun stockage. La future route doit vérifier l'accès et les réglages indépendamment.
 */
export const LIMITES_TRI = Object.freeze({ selection: 6, texte: 240 });
export const CATEGORIES_TRI = Object.freeze(["idee", "tache", "echeance", "a_revoir"]);
const cleExacte = (objet, noms) => objet !== null && typeof objet === "object" &&
  Object.getPrototypeOf(objet) === Object.prototype &&
  Object.keys(objet).length === noms.length && noms.every(nom => Object.hasOwn(objet, nom));

/**
 * Produit le contenu minimal prévisualisé. La validation explicite est nécessaire mais
 * ne prouve ni l'anonymat ni l'éligibilité : ne pas exposer ce module seul comme endpoint.
 * Le texte reçu est un résumé rédigé par la personne, jamais le contenu local chargé automatiquement.
 */
export function preparerSelectionTri(requete) {
  if (!cleExacte(requete, ["selection", "accord"]) || requete.accord !== true ||
      !Array.isArray(requete.selection) || !requete.selection.length ||
      requete.selection.length > LIMITES_TRI.selection) return null;
  const elements = [];
  for (const [i, original] of requete.selection.entries()) {
    if (typeof original !== "string" || original.length > LIMITES_TRI.texte) return null;
    const resume = original.trim();
    if (!resume || /[\u0000-\u001f\u007f]/u.test(resume)) return null;
    elements.push({ ref: String(i + 1), resume });
  }
  return { elements };
}

/**
 * Le fournisseur ne peut renvoyer que des catégories pour des références du lot courant.
 * Pas de titre réécrit, action, outil, contenu libre, URL ni identifiant de tâche.
 */
export function validerSuggestionsTri(document, selection) {
  if (!cleExacte(document, ["suggestions"]) || !Array.isArray(document.suggestions) ||
      !Array.isArray(selection?.elements) || document.suggestions.length > selection.elements.length) return null;
  const refs = new Set(selection.elements.map(e => e?.ref));
  const result = [];
  for (const suggestion of document.suggestions) {
    if (!cleExacte(suggestion, ["ref", "categorie"]) || !refs.delete(suggestion.ref) ||
        !CATEGORIES_TRI.includes(suggestion.categorie)) return null;
    result.push({ ref: suggestion.ref, categorie: suggestion.categorie });
  }
  return result; // Une ligne absente reste à trier localement. Rien n'est appliqué automatiquement.
}
