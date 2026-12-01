// Observatoire éco-sobriété (ADR 0050, branche F) : à partir des compteurs anonymes de la télémétrie, part des
// réponses servies sans modèle et estimation de l'énergie consommée par les appels aux modèles. Module pur, partagé
// par le back-office et les tests. Les facteurs sont des HYPOTHÈSES d'ordre de grandeur (affichées comme telles) :
// le propriétaire les remplace par des valeurs sourcées (docs/actions-manuelles.md).

/** Routages d'une réponse qui ont appelé un modèle ; tous les autres (catalogue, mots-clés, conversation…) n'en appellent aucun. */
export const ROUTAGES_AVEC_MODELE = Object.freeze(["modele", "lia", "ia", "equipe"]);

/** Hypothèses : Wh pour 1 000 tokens traités, intensité carbone de l'électricité (g CO₂e / kWh). */
export const HYPOTHESES = Object.freeze({ whPar1000Tokens: 0.3, gCo2ParKwh: 60, statut: "hypothese" });

/**
 * @param {{ llm: { total: object, parModule: object[] }, requetes: { routages: { routage: string, n: number }[] } }} t
 * @returns {{ reponses: number, sansModele: number, partSansModele: number, tokens: number, wh: number, gCo2: number,
 *   parModule: { module: string, tokens: number, wh: number, part: number }[] }}
 */
export function bilanSobriete(t, hypotheses = HYPOTHESES) {
  const routages = Array.isArray(t?.requetes?.routages) ? t.requetes.routages : [];
  const reponses = routages.reduce((s, l) => s + (Number(l.n) || 0), 0);
  const avecModele = routages.filter((l) => ROUTAGES_AVEC_MODELE.includes(l.routage)).reduce((s, l) => s + (Number(l.n) || 0), 0);
  const sansModele = reponses - avecModele;
  const wh = (tokens) => (tokens / 1000) * hypotheses.whPar1000Tokens;
  const tokensDe = (l) => (Number(l?.tokensEntree) || 0) + (Number(l?.tokensSortie) || 0);
  const tokens = tokensDe(t?.llm?.total);
  const parModule = (Array.isArray(t?.llm?.parModule) ? t.llm.parModule : [])
    .map((l) => ({ module: l.module, tokens: tokensDe(l), wh: wh(tokensDe(l)), part: tokens ? tokensDe(l) / tokens : 0 }))
    .sort((a, b) => b.tokens - a.tokens || a.module.localeCompare(b.module));
  return {
    reponses, sansModele, partSansModele: reponses ? sansModele / reponses : 0,
    tokens, wh: wh(tokens), gCo2: (wh(tokens) / 1000) * hypotheses.gCo2ParKwh, parModule
  };
}
