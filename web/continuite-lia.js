// Contexte éphémère du fil Lia, distinct du journal local « Discussions ».
export const MAX_TOURS_LIA = 6;
export const MAX_CARACTERES_TOUR_LIA = 600;

// Expressions de reprise du fil, et non détection générale d'intention.
// Laisser le catalogue traiter les nouvelles questions.
export function relanceLia(message) {
  const texte = String(message ?? "").normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
  return /^(?:et pourquoi|pourquoi (?:ca|cela|tu as|on a|on fait)|comment (?:ca|cela)|(?:un|une) autre (?:exemple|indice)|je (?:ne )?comprends (?:toujours )?pas|je n[’']ai pas compris|(?:peux-tu |tu peux )?(?:reexplique[r]?|reformule[r]?|reprends?|reprendre)|why (?:is that|did you|does that)|another (?:example|hint)|i (?:still )?don.t understand|(?:can you )?explain (?:that|it) again)\b/u.test(texte);
}
