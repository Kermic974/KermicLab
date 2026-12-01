// Campagne de charge × N (sprint « Lia et l'équipe », lot 8, ADR 0049) : multiplier temporairement les plafonds de
// tokens des appels aux modèles pour mesurer la qualité des réponses en fonction du budget, et dimensionner les tarifs.
// Logique pure, partagée par le Worker (application, budget) et le back-office (rapport). Aucun identifiant, aucun texte :
// la tranche d'un visiteur se déduit de son profil pseudonyme, et la télémétrie ne garde que des compteurs par tranche.

export const MULTIPLICATEUR_MAX = 50;
export const DUREE_MAX_JOURS = 30;
/** Plafonds absolus, quelle que soit la tranche : sortie d'un appel et budget d'une session du tuteur. */
export const PLAFOND_SORTIE_APPEL = 64000;
export const PLAFOND_SESSION = 200000;
/** Paramètres multipliés : budgets de tokens seulement, jamais les quotas d'échanges ni les limites de structure. */
export const PARAMETRES_MULTIPLIES = Object.freeze([
  "LIMITE_TOKENS_SESSION", "MAX_TOKENS_APPEL", "MAX_TOKENS_DEFI", "MAX_TOKENS_CAHIERS", "MAX_TOKENS_EQUIPE", "MAX_TOKENS_LIA", "MAX_TOKENS_ASSISTANT"
]);
/** Séparateur de tranche dans les modules de la télémétrie : « lia-orchestratrice@x50 ». */
export const MARQUE_TRANCHE = "@x";
/** Échantillon minimal d'une tranche pour qu'elle puisse être recommandée. */
export const ECHANTILLON_MIN = 20;

const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const dateValide = (s) => JOUR.test(String(s)) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
const jourDe = (maintenant) => new Date(maintenant).toISOString().slice(0, 10);
const joursEntre = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

/**
 * État de la campagne d'après la configuration : active seulement avec un multiplicateur > 1, des dates de début et de
 * fin valides (30 jours au plus), la date du jour comprise, et un budget > 0. `depense` : dépense déjà mesurée.
 * @returns {{ active: boolean, raison: string, multiplicateur: number, debut?: string, fin?: string, budget?: number }}
 */
export function etatCampagne(config, maintenant = Date.now(), depense = 0) {
  const multiplicateur = Math.max(1, Math.min(MULTIPLICATEUR_MAX, Number(config.TEST_CHARGE_MULTIPLICATEUR) || 1));
  const debut = String(config.TEST_CHARGE_DEBUT ?? "");
  const fin = String(config.TEST_CHARGE_FIN ?? "");
  const budget = Number(config.TEST_CHARGE_BUDGET) || 0;
  const base = { multiplicateur, debut, fin, budget, partTemoin: Number(config.TEST_CHARGE_PART_TEMOIN) || 0 };
  const inactive = (raison) => ({ ...base, active: false, raison });
  if (multiplicateur <= 1) return inactive("multiplicateur-1");
  if (!dateValide(debut) || !dateValide(fin) || fin < debut) return inactive("dates-invalides");
  if (joursEntre(debut, fin) > DUREE_MAX_JOURS) return inactive("duree-depassee");
  const aujourdhui = jourDe(maintenant);
  if (aujourdhui < debut) return inactive("pas-commencee");
  if (aujourdhui > fin) return inactive("terminee");
  if (budget <= 0) return inactive("budget-absent");
  if (depense >= budget) return inactive("budget-atteint");
  return { ...base, active: true, raison: "active" };
}

/** Empreinte FNV-1a 32 bits d'une chaîne (tirage stable, sans cryptographie : aucune donnée sensible n'est hachée). */
function empreinte(texte) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i += 1) { h ^= texte.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

/**
 * Tranche d'un visiteur pendant une campagne active : 1 (groupe témoin, `partTemoin` %) ou le multiplicateur. Stable
 * pour un même profil pseudonyme et une même campagne (la date de début entre dans le tirage).
 */
export function trancheDe(cle, campagne) {
  if (!campagne?.active) return null;
  const part = Math.max(0, Math.min(90, campagne.partTemoin));
  return empreinte(`${campagne.debut}|${cle}`) % 100 < part ? 1 : campagne.multiplicateur;
}

/** Configuration effective d'une tranche : budgets de tokens multipliés, bornés par les plafonds absolus. */
export function appliquerTranche(config, tranche) {
  if (!Number.isInteger(tranche) || tranche <= 1) return config;
  const sortie = { ...config };
  for (const cle of PARAMETRES_MULTIPLIES) {
    if (!Number.isInteger(sortie[cle])) continue;
    sortie[cle] = Math.min(sortie[cle] * tranche, cle === "LIMITE_TOKENS_SESSION" ? PLAFOND_SESSION : PLAFOND_SORTIE_APPEL);
  }
  // Un appel ne dépasse jamais le budget de session (même règle que la configuration ordinaire).
  if (Number.isInteger(sortie.MAX_TOKENS_APPEL) && Number.isInteger(sortie.LIMITE_TOKENS_SESSION)) sortie.MAX_TOKENS_APPEL = Math.min(sortie.MAX_TOKENS_APPEL, sortie.LIMITE_TOKENS_SESSION);
  return sortie;
}

/** Module de télémétrie étiqueté par la tranche (« tuteur@x50 »), ou tel quel hors campagne. */
export const moduleAvecTranche = (module, tranche) => (Number.isInteger(tranche) && tranche >= 1 ? `${module}${MARQUE_TRANCHE}${tranche}` : module);

/** Sépare « lia-orchestratrice@x50 » en { module, tranche } ; tranche null hors campagne. */
export function lireTranche(module) {
  const m = String(module).match(/^(.*)@x(\d{1,2})$/);
  return m ? { module: m[1], tranche: Number(m[2]) } : { module: String(module), tranche: null };
}

/** Hypothèse de prix (finances, ADR 0034) d'un module de télémétrie : tuteur, cahiers, ou Haiku (défi) par défaut. */
export function prixDuModule(module, finances) {
  const m = finances?.modeles ?? {};
  const cle = ["tuteur", "cadrage-idee"].includes(module) ? "tuteur" : module === "constructeur-cahier" ? "cahiers" : "defi";
  return m[cle] ?? m.defi ?? { entree: 0, sortie: 0 };
}

/** Coût (devise des finances) de tokens d'entrée et de sortie pour un module. */
export function cout(module, tokensEntree, tokensSortie, finances) {
  const p = prixDuModule(module, finances);
  return ((Number(tokensEntree) || 0) * (Number(p.entree) || 0) + (Number(tokensSortie) || 0) * (Number(p.sortie) || 0)) / 1e6;
}

/** Dépense de la campagne : somme des coûts des lignes d'appels étiquetées par une tranche. */
export function depenseCampagne(lignes, finances) {
  return lignes.reduce((s, l) => {
    const { module, tranche } = lireTranche(l.module);
    return tranche === null ? s : s + cout(module, l.tokensEntree, l.tokensSortie, finances);
  }, 0);
}

const arrondi = (v, n = 4) => Math.round(v * 10 ** n) / 10 ** n;

/**
 * Rapport de campagne (back-office) : par module et tranche, appels, tokens, coût par appel, durée, troncatures ; par
 * module de qualité et tranche, part des réponses valides ; recommandation : la plus petite tranche dont la qualité
 * atteint celle de la meilleure à 2 points près, avec un échantillon suffisant.
 * `appels` : lignes { module, statut, appels, tokensEntree, tokensSortie, dureeMs } ; `qualite` : { module, statut, n }.
 */
export function rapportCampagne(appels, qualite, finances) {
  const parTranche = new Map();
  for (const l of appels) {
    const { module, tranche } = lireTranche(l.module);
    if (tranche === null) continue;
    const cle = `${module}|${tranche}`;
    const e = parTranche.get(cle) ?? { module, tranche, appels: 0, tokensEntree: 0, tokensSortie: 0, dureeMs: 0, tronques: 0 };
    e.appels += l.appels; e.tokensEntree += l.tokensEntree; e.tokensSortie += l.tokensSortie; e.dureeMs += l.dureeMs;
    if (l.statut === "tronque") e.tronques += l.appels;
    parTranche.set(cle, e);
  }
  const lignes = [...parTranche.values()].map((e) => {
    const c = cout(e.module, e.tokensEntree, e.tokensSortie, finances);
    return {
      ...e, cout: arrondi(c), coutParAppel: arrondi(c / Math.max(1, e.appels), 6), dureeMoyenneMs: Math.round(e.dureeMs / Math.max(1, e.appels)),
      partTronques: arrondi(e.tronques / Math.max(1, e.appels), 3)
    };
  }).sort((a, b) => a.module.localeCompare(b.module) || a.tranche - b.tranche);
  const parQualite = new Map();
  for (const l of qualite) {
    const { module, tranche } = lireTranche(String(l.module).replace(/-qualite$/, ""));
    if (tranche === null) continue;
    const cle = `${module}|${tranche}`;
    const e = parQualite.get(cle) ?? { module, tranche, total: 0, valides: 0 };
    e.total += l.n;
    if (l.statut === "valide") e.valides += l.n;
    parQualite.set(cle, e);
  }
  const qualites = [...parQualite.values()].map((e) => ({ ...e, partValides: arrondi(e.valides / Math.max(1, e.total), 3) }))
    .sort((a, b) => a.module.localeCompare(b.module) || a.tranche - b.tranche);
  const recommandations = [];
  for (const module of new Set(qualites.map((q) => q.module))) {
    const candidates = qualites.filter((q) => q.module === module && q.total >= ECHANTILLON_MIN);
    if (!candidates.length) continue;
    const meilleure = Math.max(...candidates.map((q) => q.partValides));
    const retenue = candidates.filter((q) => q.partValides >= meilleure - 0.02).sort((a, b) => a.tranche - b.tranche)[0];
    recommandations.push({ module, tranche: retenue.tranche, partValides: retenue.partValides, echantillon: retenue.total, meilleure });
  }
  return { lignes, qualites, recommandations, devise: finances?.devise ?? "USD" };
}

/** Export CSV du rapport (séparateur « ; », une ligne par module et tranche). */
export function csvCampagne(rapport) {
  const entete = "module;tranche;appels;tokens_entree;tokens_sortie;cout;cout_par_appel;duree_moyenne_ms;part_tronques;part_valides";
  const qualite = new Map(rapport.qualites.map((q) => [`${q.module}|${q.tranche}`, q.partValides]));
  const lignes = rapport.lignes.map((l) => [l.module, l.tranche, l.appels, l.tokensEntree, l.tokensSortie, l.cout, l.coutParAppel, l.dureeMoyenneMs, l.partTronques,
    qualite.get(`${l.module.replace("-orchestratrice", "")}|${l.tranche}`) ?? qualite.get(`${l.module}|${l.tranche}`) ?? ""].join(";"));
  return `${[entete, ...lignes].join("\n")}\n`;
}
