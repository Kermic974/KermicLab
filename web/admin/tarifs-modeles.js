// Grille de prix des modèles (ADR 0034, addendum du 2026-12-01) : une seule source pour les hypothèses financières
// par défaut, le back-office et les contrôles. Prix en dollars par million de tokens. Module pur, sans dépendance.
// - Claude Haiku 5.5 et Claude Sonnet 5.5 : tarifs fournis par le propriétaire le 2026-12-01 ;
// - Llama Guard 3 8B (garde-fou d'AI Gateway) : ajustement exact sur l'export des journaux d'AI Gateway du 2026-12-01
//   (138 évaluations, 0,1226 $ pour 253 268 tokens d'entrée et 297 de sortie ; cache de la passerelle gratuit).

/** Seuil du contexte long de Claude Haiku 5.5 (tokens de prompt) : au-delà, le palier « long » s'applique. */
export const SEUIL_CONTEXTE_LONG = 100_000;

export const TARIFS_MODELES = Object.freeze({
  "anthropic/claude-haiku-5.5": Object.freeze({
    libelle: "Claude Haiku 5.5", source: "propriétaire", date: "2026-12-01",
    court: Object.freeze({ entree: 0.1, cache: 0.01, ecritureCache: 0.125, sortie: 0.5 }),
    long: Object.freeze({ entree: 0.5, cache: 0.05, ecritureCache: 0.625, sortie: 2.5 })
  }),
  "anthropic/claude-sonnet-5.5": Object.freeze({
    libelle: "Claude Sonnet 5.5", source: "propriétaire", date: "2026-12-01",
    court: Object.freeze({ entree: 2, cache: 0.1, ecritureCache: 2.5, sortie: 10 })
  }),
  "@cf/meta/llama-guard-3-8b": Object.freeze({
    libelle: "Llama Guard 3 8B (garde-fou d'AI Gateway)", source: "export AI Gateway", date: "2026-12-01",
    // Le cache de la passerelle ne coûte rien : une évaluation servie par le cache n'est pas facturée.
    court: Object.freeze({ entree: 0.484, cache: 0, ecritureCache: 0.484, sortie: 0.03 })
  })
});

/** Prix d'un modèle pour une taille de prompt (palier long au-delà du seuil, s'il existe), ou null. */
export function tarifDe(modele, tokensPrompt = 0) {
  const t = TARIFS_MODELES[modele];
  if (!t) return null;
  return tokensPrompt > SEUIL_CONTEXTE_LONG && t.long ? t.long : t.court;
}
