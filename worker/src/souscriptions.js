// Souscriptions (ADR 0031) : une offre se compose d'un rôle, des fonctionnalités incluses et de limites de
// consommation, avec une hypothèse d'usage et une position de prix pour le sous-module financier.
// Préparé, non appliqué : tant que CONTROLE_ACCES_ACTIF vaut false, aucune souscription ne limite le site.
// Les offres et les hypothèses financières sont des réglages (table `reglages`, clés `souscriptions` et `finances`).
import { AGENTS_CONSULTABLES, MULTIPLICATEUR_GRANULARITE, clesAgent, lireConfiguration, parametreDuRegistre } from "./configuration.js";
import { FONCTIONNALITES } from "./roles.js";
import { BORNES_FINANCES, FINANCES_PAR_DEFAUT, estimerSouscription, repartitionFixes, validerFinances } from "../../web/admin/financier.js";

export { FINANCES_PAR_DEFAUT, validerFinances };
export const SOUSCRIPTION_GRATUITE = "gratuit";
export const SOUSCRIPTION_TEST = "test";
export const MAX_SOUSCRIPTIONS = 8;
export const STATUTS_SOUSCRIPTION = Object.freeze(["projet", "active"]);
export const MODES_PRIX = Object.freeze(["prix", "marge"]);
export const EXPERIENCES_AGENTIQUES = Object.freeze(["essentiel", "accompagne", "premium"]);
export const CLE_EXPERIENCE_AGENTIQUE = "__KERMICLAB_EXPERIENCE_AGENTIQUE";

/** Modèles que le back-office peut différencier par offre, sans exposer ni secret ni fournisseur. */
export const MODELES_SOUSCRIPTION = Object.freeze([
  Object.freeze({ id: "tuteur-workers-ai", cle: "MODELE_WORKERS_AI", libelle: "Tuteur · premier modèle" }),
  Object.freeze({ id: "tuteur-repli", cle: "MODELE_CHAT", libelle: "Tuteur · modèle de repli" }),
  Object.freeze({ id: "defi", cle: "MODELE_DEFI", libelle: "Défis et positionnement" }),
  Object.freeze({ id: "cahiers", cle: "MODELE_CAHIERS", libelle: "Cahiers enrichis" }),
  Object.freeze({ id: "equipe", cle: "MODELE_EQUIPE", libelle: "Professeurs numériques" }),
  Object.freeze({ id: "lia", cle: "MODELE_LIA", libelle: "Lia orchestratrice" }),
  ...AGENTS_CONSULTABLES.map((id) => Object.freeze({ id: `agent-${id}`, cle: clesAgent(id).modele, libelle: `Avis agent · ${id}` }))
]);
const CLES_MODELES = new Set(MODELES_SOUSCRIPTION.map((m) => m.cle));
const ALIAS_VALIDE = /^[A-Za-z0-9@][A-Za-z0-9@/._:-]{0,99}$/;
const EXPERIENCE_PAR_DEFAUT = "essentiel";

/** Limites de consommation : bornées par le paramètre du registre correspondant (ADR 0019). */
export const LIMITES_CONSOMMATION = Object.freeze({
  tokensSession: "LIMITE_TOKENS_SESSION", tokensAppel: "MAX_TOKENS_APPEL", defisJour: "DEFI_GENERATIONS_JOUR", cahiersJour: "CAHIERS_GENERATIONS_JOUR"
});
/**
 * Limites de structure (comptes rattachés) : déclarées par l'offre, pas encore appliquées par l'Espace famille ni par
 * l'expérience Professeur. 0 = non inclus.
 */
export const LIMITES_STRUCTURE = Object.freeze({
  enfantsMax: [0, 10 * MULTIPLICATEUR_GRANULARITE],
  classesMax: [0, 30 * MULTIPLICATEUR_GRANULARITE],
  elevesMax: [0, 1000 * MULTIPLICATEUR_GRANULARITE]
});
/**
 * Plafonds mensuels, en plus des limites par jour : `cahiersMois` borne le nombre de cahiers IA sur un mois
 * (« 1 par jour, 5 par mois »). 0 = sans plafond mensuel. Déclarés par l'offre et comptés par l'estimation financière ;
 * pas encore appliqués (nouvelle table de quota, ADR 0031).
 */
export const LIMITES_MENSUELLES = Object.freeze({ cahiersMois: [0, 155 * MULTIPLICATEUR_GRANULARITE] });
/**
 * Équipe professorale (ADR 0047) : échanges par jour avec un professeur numérique, appliqués par sa route (plafonnés
 * par EQUIPE_ECHANGES_JOUR). Une offre enregistrée avant cette limite prend la valeur de l'offre pressentie, sinon 0.
 */
export const LIMITES_EQUIPE = Object.freeze({ equipeJour: [0, 100 * MULTIPLICATEUR_GRANULARITE] });

const ID_SOUSCRIPTION = /^[a-z][a-z0-9-]{1,20}$/;
const texteCourt = (v, max) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const bornesConsommation = (champ) => { const p = parametreDuRegistre(LIMITES_CONSOMMATION[champ]); return [p.min, p.max]; };

/** Bornes de toutes les limites, pour l'interface. */
export function bornesLimites() {
  return {
    ...Object.fromEntries(Object.keys(LIMITES_CONSOMMATION).map((c) => [c, bornesConsommation(c)])),
    ...LIMITES_MENSUELLES,
    ...LIMITES_EQUIPE,
    ...LIMITES_STRUCTURE
  };
}

const BASE = ["chat", "ia.tuteur", "jeux", "cahiers", "defi", "synchronisation"];
const IA = ["ia.defi", "ia.cahiers", "ia.idees", "ia.equipe"];

/** Offres pressenties, proposées tant qu'aucune n'a été enregistrée. Toutes au statut « projet ». */
export const SOUSCRIPTIONS_PAR_DEFAUT = Object.freeze([
  {
    id: SOUSCRIPTION_GRATUITE, libelle: "Gratuit", description: "Découverte : catalogue, jeux et tuteur IA dans la limite du quota gratuit.",
    statut: "projet", role: "visiteur", fonctionnalites: BASE,
    limites: { cahiersMois: 0, equipeJour: 0, enfantsMax: 0, classesMax: 0, elevesMax: 0 },
    experience: "essentiel", modeles: {},
    usage: { joursActifsMois: 6, tauxUtilisation: 40, utilisateursCibles: 150 },
    prix: { mode: "prix", prixMensuelHT: 0, margeCible: 0, remiseAnnuelle: 0 }
  },
  {
    id: "solo", libelle: "Solo", description: "Un apprenant : tuteur IA étendu, défis et cahiers générés.",
    statut: "projet", role: "visiteur", fonctionnalites: [...BASE, ...IA],
    limites: { tokensSession: 2500, tokensAppel: 750, defisJour: 8, cahiersJour: 2, cahiersMois: 8, equipeJour: 30, enfantsMax: 0, classesMax: 0, elevesMax: 0 },
    experience: "accompagne", modeles: { MODELE_DEFI: "custom/sonnet-5-5" },
    usage: { joursActifsMois: 12, tauxUtilisation: 30, utilisateursCibles: 25 },
    prix: { mode: "prix", prixMensuelHT: 4.99, margeCible: 60, remiseAnnuelle: 17 }
  },
  {
    id: "parent", libelle: "Parent", description: "Une famille : Espace famille, profils des enfants, suivi et cahiers assignés.",
    statut: "projet", role: "parent", fonctionnalites: [...BASE, ...IA, "famille"],
    limites: { tokensSession: 3500, tokensAppel: 1000, defisJour: 12, cahiersJour: 2, cahiersMois: 10, equipeJour: 60, enfantsMax: 12, classesMax: 0, elevesMax: 0 },
    experience: "premium", modeles: {
      MODELE_LIA: "custom/sonnet-5-5",
      MODELE_AGENT_ORIENTATION: "custom/sonnet-5-5", MODELE_AGENT_CONSEILLER_DYS: "custom/sonnet-5-5"
    },
    usage: { joursActifsMois: 15, tauxUtilisation: 30, utilisateursCibles: 20 },
    prix: { mode: "prix", prixMensuelHT: 7.99, margeCible: 60, remiseAnnuelle: 17 }
  },
  {
    id: "professeur", libelle: "Professeur", description: "Un enseignant : classes, liens d'invitation, suivi des élèves et relecture des contributions.",
    statut: "projet", role: "prof", fonctionnalites: [...BASE, ...IA, "professeur", "contributions.proposer", "contributions.relire"],
    limites: { tokensSession: 12000, tokensAppel: 4000, defisJour: 50, cahiersJour: 15, cahiersMois: 150, equipeJour: 400, enfantsMax: 0, classesMax: 40, elevesMax: 1200 },
    experience: "premium", modeles: {
      MODELE_EQUIPE: "custom/sonnet-5-5", MODELE_LIA: "custom/sonnet-5-5",
      ...Object.fromEntries(AGENTS_CONSULTABLES.map((id) => [clesAgent(id).modele, "custom/sonnet-5-5"]))
    },
    usage: { joursActifsMois: 18, tauxUtilisation: 30, utilisateursCibles: 5 },
    prix: { mode: "marge", prixMensuelHT: 0, margeCible: 60, remiseAnnuelle: 17 }
  },
  {
    // Offre de test (ADR 0050 §8) : toutes les fonctionnalités et tous les agents, limites hautes ; toujours « en
    // projet », donc choisie seulement pendant la phase de libre choix (SOUSCRIPTIONS_LIBRE_CHOIX) et jamais facturée.
    id: SOUSCRIPTION_TEST, libelle: "Test", description: "Offre de test : toutes les fonctionnalités et tous les agents, pour l'équipe et les testeurs.",
    statut: "projet", role: "prof", fonctionnalites: [...FONCTIONNALITES],
    limites: { tokensSession: 50000, tokensAppel: 25000, defisJour: 500, cahiersJour: 250, cahiersMois: 7750, equipeJour: 5000, enfantsMax: 500, classesMax: 1500, elevesMax: 50000 },
    experience: "premium", modeles: {
      MODELE_DEFI: "custom/sonnet-5-5", MODELE_EQUIPE: "custom/opus-5-5", MODELE_LIA: "custom/opus-5-5",
      ...Object.fromEntries(AGENTS_CONSULTABLES.map((id) => [clesAgent(id).modele, "custom/opus-5-5"]))
    },
    usage: { joursActifsMois: 10, tauxUtilisation: 20, utilisateursCibles: 0 }, // offre interne : aucune part des coûts fixes
    prix: { mode: "prix", prixMensuelHT: 0, margeCible: 0, remiseAnnuelle: 0 }
  }
].map((s) => Object.freeze(s)));

/**
 * L'offre de test s'ajoute aux souscriptions enregistrées avant elle (ADR 0050 §8), tant qu'il reste de la place ;
 * une offre « test » enregistrée (modifiée dans le back-office) prime.
 */
export function avecOffreTest(souscriptions) {
  if (souscriptions.some((s) => s.id === SOUSCRIPTION_TEST) || souscriptions.length >= MAX_SOUSCRIPTIONS) return souscriptions;
  return [...souscriptions, SOUSCRIPTIONS_PAR_DEFAUT.find((s) => s.id === SOUSCRIPTION_TEST)];
}

const nombre = (v) => (v === "" || v === null || v === undefined ? NaN : Number(v));
const entierDans = (v, [min, max]) => Number.isInteger(v) && v >= min && v <= max;
const decimalDans = (v, [min, max]) => Number.isFinite(v) && v >= min && v <= max;

/**
 * Valide une souscription. `roles` : identifiants de rôles existants. Tous les champs sont modifiables (ADR 0034),
 * « gratuit » compris : ses limites de consommation, facultatives à la relecture, sont celles du registre (Harness) ;
 * saisies dans « Souscriptions », elles y sont écrites (une seule source). Son prix reste normalement 0.
 * @returns {{ ok: true, souscription } | { ok: false, code: string }}
 */
export function validerSouscription(id, brut, { roles = [] } = {}) {
  if (!ID_SOUSCRIPTION.test(String(id))) return { ok: false, code: "identifiant-invalide" };
  const gratuite = id === SOUSCRIPTION_GRATUITE;
  const libelle = texteCourt(brut?.libelle, 40);
  if (!libelle) return { ok: false, code: "libelle-requis" };
  const statut = STATUTS_SOUSCRIPTION.includes(brut?.statut) ? brut.statut : null;
  if (!statut) return { ok: false, code: "statut-invalide" };
  const role = String(brut?.role ?? "");
  // `roles` à null (relecture des réglages) : seul le format est vérifié ; l'existence l'est à l'enregistrement.
  if (roles === null ? !/^[a-z][a-z0-9-]{1,30}$/.test(role) : !roles.includes(role)) return { ok: false, code: "role-inconnu" };
  const fonctionnalites = [...new Set((Array.isArray(brut?.fonctionnalites) ? brut.fonctionnalites : []).filter((f) => FONCTIONNALITES.includes(f)))];
  const experience = EXPERIENCES_AGENTIQUES.includes(brut?.experience) ? brut.experience : EXPERIENCE_PAR_DEFAUT;
  const modeles = {};
  for (const [cle, valeur] of Object.entries(brut?.modeles ?? {})) {
    if (!CLES_MODELES.has(cle) || typeof valeur !== "string" || !ALIAS_VALIDE.test(valeur.trim())) return { ok: false, code: `modele-invalide:${cle}` };
    modeles[cle] = valeur.trim();
  }

  const limites = {};
  for (const champ of Object.keys(LIMITES_CONSOMMATION)) {
    // « gratuit » : limite facultative (à défaut, celle du registre).
    if (gratuite && (brut?.limites?.[champ] === undefined || brut?.limites?.[champ] === null)) continue;
    const v = nombre(brut?.limites?.[champ]);
    if (!entierDans(v, bornesConsommation(champ))) return { ok: false, code: `hors-bornes:${champ}` };
    limites[champ] = v;
  }
  for (const [champ, bornes] of Object.entries({ ...LIMITES_MENSUELLES, ...LIMITES_EQUIPE, ...LIMITES_STRUCTURE })) {
    const pressentie = champ in LIMITES_EQUIPE ? SOUSCRIPTIONS_PAR_DEFAUT.find((x) => x.id === id)?.limites[champ] : undefined;
    const v = nombre(brut?.limites?.[champ] ?? pressentie ?? 0);
    if (!entierDans(v, bornes)) return { ok: false, code: `hors-bornes:${champ}` };
    limites[champ] = v;
  }

  const usage = {};
  for (const champ of ["joursActifsMois", "tauxUtilisation", "utilisateursCibles"]) {
    // Abonnés visés (ADR 0036) : absents des offres enregistrées avant, repris des offres pressenties, sinon 0.
    const brutChamp = champ === "utilisateursCibles" ? brut?.usage?.[champ] ?? SOUSCRIPTIONS_PAR_DEFAUT.find((x) => x.id === id)?.usage.utilisateursCibles ?? 0 : brut?.usage?.[champ];
    const v = nombre(brutChamp);
    if (!entierDans(v, BORNES_FINANCES[champ])) return { ok: false, code: `hors-bornes:${champ}` };
    usage[champ] = v;
  }

  const mode = MODES_PRIX.includes(brut?.prix?.mode) ? brut.prix.mode : null;
  if (!mode) return { ok: false, code: "mode-prix-invalide" };
  const prix = { mode };
  // `prixAnnuelHT` : prix annuel saisi directement ; 0 = douze mois moins la remise annuelle.
  for (const champ of ["prixMensuelHT", "margeCible", "remiseAnnuelle", "prixAnnuelHT"]) {
    const v = nombre(brut?.prix?.[champ] ?? 0);
    if (!decimalDans(v, BORNES_FINANCES[champ])) return { ok: false, code: `hors-bornes:${champ}` };
    prix[champ] = Math.round(v * 100) / 100;
  }

  return { ok: true, souscription: { id, libelle, description: texteCourt(brut?.description, 200), statut, role, fonctionnalites, experience, modeles, limites, usage, prix } };
}

/** Valide une liste enregistrée (relecture des réglages) : une entrée invalide invalide la liste. */
export function validerListe(liste, { roles = null } = {}) {
  if (!Array.isArray(liste) || !liste.length || liste.length > MAX_SOUSCRIPTIONS) return { ok: false };
  const souscriptions = [];
  for (const brut of liste) {
    const v = validerSouscription(String(brut?.id ?? ""), brut, { roles });
    if (!v.ok || souscriptions.some((s) => s.id === v.souscription.id)) return { ok: false };
    souscriptions.push(v.souscription);
  }
  if (!souscriptions.some((s) => s.id === SOUSCRIPTION_GRATUITE)) return { ok: false };
  return { ok: true, souscriptions };
}

/**
 * Reprise des anciens « niveaux de souscription » du Harness (ADR 0026, clé `niveaux`) : chaque niveau devient une
 * souscription « projet » au rôle visiteur, avec toutes les fonctionnalités et ses limites de consommation.
 */
export function depuisNiveaux(niveaux) {
  const gratuite = SOUSCRIPTIONS_PAR_DEFAUT[0];
  return [gratuite, ...niveaux.map((n) => ({
    id: n.id, libelle: n.libelle, description: "", statut: "projet", role: "visiteur", fonctionnalites: [...FONCTIONNALITES],
    experience: EXPERIENCE_PAR_DEFAUT, modeles: {},
    limites: { tokensSession: n.tokensSession, tokensAppel: n.tokensAppel, defisJour: n.defisJour, cahiersJour: n.cahiersJour, cahiersMois: 0, equipeJour: 0, enfantsMax: 0, classesMax: 0, elevesMax: 0 },
    usage: { joursActifsMois: 12, tauxUtilisation: 50, utilisateursCibles: 0 },
    prix: { mode: "prix", prixMensuelHT: 0, margeCible: 60, remiseAnnuelle: 0 }
  }))];
}

/**
 * Limites effectives : pour « gratuit », les limites de consommation viennent du registre (configuration en vigueur),
 * où « Souscriptions » les écrit.
 */
export function limitesEffectives(souscription, config) {
  if (souscription.id !== SOUSCRIPTION_GRATUITE) return souscription.limites;
  return { ...souscription.limites, ...Object.fromEntries(Object.entries(LIMITES_CONSOMMATION).map(([champ, cle]) => [champ, config[cle]])) };
}

/**
 * Environnement dérivé pour une offre : seuls ses modèles et son niveau d'expérience sont surchargés.
 * Les secrets, bindings, instructions et garde-fous du déploiement restent hérités.
 */
export function envPourOffre(env, offre) {
  if (!offre) return env;
  const derive = Object.create(env);
  for (const [champ, cle] of Object.entries(LIMITES_CONSOMMATION)) {
    const valeur = offre.limites?.[champ];
    if (Number.isInteger(valeur)) derive[cle] = String(valeur);
  }
  for (const [cle, valeur] of Object.entries(offre.modeles ?? {})) {
    if (CLES_MODELES.has(cle) && ALIAS_VALIDE.test(String(valeur))) derive[cle] = valeur;
  }
  derive[CLE_EXPERIENCE_AGENTIQUE] = EXPERIENCES_AGENTIQUES.includes(offre.experience) ? offre.experience : EXPERIENCE_PAR_DEFAUT;
  return derive;
}

/**
 * Souscription prête à afficher : limites effectives et estimation financière. `souscriptions` : toutes les offres,
 * entre lesquelles les coûts fixes sont répartis au prorata des abonnés visés (ADR 0036) ; le prix calculé en mode
 * « marge » en dépend, il doit donc être le même dans le back-office et dans « Mon abonnement ».
 */
export function decrireSouscription(souscription, env, finances, souscriptions = [souscription]) {
  const config = lireConfiguration(env);
  const limites = limitesEffectives(souscription, config);
  const tokensParGeneration = { defi: config.MAX_TOKENS_DEFI, cahiers: config.MAX_TOKENS_CAHIERS, equipe: config.MAX_TOKENS_EQUIPE };
  return { ...souscription, limites, estimation: estimerSouscription({ ...souscription, limites }, finances, tokensParGeneration, repartitionFixes(souscriptions, finances)) };
}

/** Anciens niveaux, dérivés des souscriptions : identifiants attribuables aux comptes et cibles des stratégies. */
export const niveauxDe = (souscriptions) => souscriptions.filter((s) => s.id !== SOUSCRIPTION_GRATUITE).map((s) => ({ id: s.id, libelle: s.libelle }));
