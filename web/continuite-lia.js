// Contexte éphémère du fil Lia, distinct du journal local « Discussions ».
export const MAX_TOURS_LIA = 6;
export const MAX_CARACTERES_TOUR_LIA = 600;

// Expressions de reprise du fil, et non détection générale d'intention.
// Laisser le catalogue traiter les nouvelles questions.
export function relanceLia(message) {
  const texte = String(message ?? "").normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
  return /^(?:et pourquoi|pourquoi (?:ca|cela|tu as|on a|on fait)|comment (?:ca|cela)|(?:un|une) autre (?:exemple|indice)|je (?:ne )?comprends (?:toujours )?pas|je n[’']ai pas compris|(?:peux-tu |tu peux )?(?:reexplique[r]?|reformule[r]?|reprends?|reprendre)|why (?:is that|did you|does that)|another (?:example|hint)|i (?:still )?don.t understand|(?:can you )?explain (?:that|it) again)\b/u.test(texte);
}

export const MAX_TOURS_RESUME_LIA = 8;

/** Intentions de fin de fil ; on reconnaît une demande, pas une simple occurrence de « Brave » ou « résumé ». */
export function actionDeFilLia(message) {
  const mot = String(message ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const texte = mot.replace(/[’']/g, " ").replace(/[\s-]+/g, " ");
  const depart = /^(?:lia[, ]+)?(?:(?:peux tu |pourrais tu |tu peux |stp |please |can you |could you )?)/u;
  const commande = texte.replace(depart, "");
  if (/^(?:enrichi[rs]?|cherche[r]?|recherche[r]?|trouve[r]?|ajoute[r]?|search|find|add)\b/u.test(commande) &&
      /\b(?:brave|internet|web|online|liens (?:externes|web))\b/u.test(commande)) return "web";
  if (/^(?:resum(?:e|er)\b|(?:fais|faire|donne|donner)(?: moi)? un resume\b|summari[sz]e\b|give me a summary\b)/u.test(commande) &&
      /\b(?:fil|discussion|conversation|echange[s]?|thread|what we discussed)\b/u.test(commande)) return "resume";
  return null;
}
