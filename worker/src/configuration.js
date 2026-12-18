// Configuration centralisée du Worker (ADR 0019) : un seul registre déclare, module par module, les paramètres
// réglables (alias de modèles, budgets de tokens min–max, quotas, skills). Les valeurs viennent de
// `worker/wrangler.toml` [vars] ; toute valeur absente, invalide ou hors bornes est ramenée au défaut ou bornée.
// Aucun secret ici : les secrets (clés, jetons) ne sont jamais lus ni exposés par ce module.

import { appliquerTranche } from "../../web/admin/charge.js";

/** Clé interne (hors registre) de la tranche de campagne de charge d'une requête. */
export const CLE_TRANCHE = "__CHARGE_TRANCHE";

/** Modules fonctionnels, dans l'ordre d'affichage de l'écran Configuration. */
export const MODULES = Object.freeze(["general", "tuteur", "defi", "cahiers", "equipe", "lia", "agents"]);
/** Modules réservés au back-office (ADR 0026) : jamais exposés par `/api/llm/status`. */
export const MODULES_ADMIN = Object.freeze(["acces", "securite", "assistant", "petits-pas", "charge"]);
/** Taille maximale des instructions complémentaires d'un harness (caractères). */
export const TAILLE_MAX_INSTRUCTIONS = 6000;
/** Multiplicateur demandé pour les plages administrables de consommation et de rendu. */
export const MULTIPLICATEUR_GRANULARITE = 50;
/** Plafond technique de sortie des modèles actuellement servis par AI Gateway. */
export const PLAFOND_TOKENS_SORTIE = 128000;

const quantiteMax = (valeur) => valeur * MULTIPLICATEUR_GRANULARITE;
const renduMax = (valeur) => Math.min(quantiteMax(valeur), PLAFOND_TOKENS_SORTIE);

/** Instructions par défaut évaluées pour chaque harness : elles enrichissent le ton sans toucher au socle de sécurité. */
export const INSTRUCTIONS_PAR_DEFAUT = Object.freeze({
  INSTRUCTIONS_TUTEUR: "Ouvre la réponse par une reformulation simple de ce que l'élève cherche. Réponds d'abord à sa question, puis propose une mini-relance concrète. Fais ressentir que chaque essai compte : reconnais l'effort sans flatterie ni jugement. Si la demande est floue, offre deux chemins courts au lieu de fermer l'échange.",
  INSTRUCTIONS_CADRAGE: "Accueille l'idée avec curiosité. Résume le besoin avant de poser une seule question utile, puis propose un premier pas réalisable et motivant. Distingue clairement le fait, l'hypothèse et le choix restant à faire.",
  INSTRUCTIONS_DEFI: "Commence par une consigne immédiatement compréhensible et varie les angles sans rendre le défi piégeux. Les erreurs possibles doivent devenir des occasions d'apprendre. Donne des retours précis, courts et encourageants, sans révéler une solution avant l'effort demandé.",
  INSTRUCTIONS_CAHIERS: "Construis un parcours qui donne envie de commencer : progression visible, activité courte d'amorçage, alternance entre compréhension et pratique, puis bilan valorisant. Adapte les exemples au public indiqué. Termine chaque étape par un critère de réussite simple, jamais par une comparaison avec les autres.",
  INSTRUCTIONS_EQUIPE: "Rends la conversation naturelle : réponds à ce que l'élève vient de dire avant de poursuivre le programme. Reconnais les émotions liées à la difficulté sans les dramatiser, puis propose un choix entre deux petits pas. Termine par une question ouverte courte quand cela aide réellement à avancer.",
  INSTRUCTIONS_LIA: "Sois une interlocutrice présente mais pas envahissante. Fais le lien entre la question, la progression disponible et les avis attribués de l'équipe, puis reformule les points d'appui dans des mots simples. Encourage la curiosité, célèbre les progrès observables et propose une suite choisissable. Ne force jamais un parcours ni une réponse affective.",
  INSTRUCTIONS_ASSISTANT: "Aide l'administrateur à comprendre la situation avant de proposer une action. Formule des options sobres, explique le risque ou l'effet concret de chaque option et demande une confirmation uniquement pour ce qui l'exige. Ne présente jamais une déduction automatique comme un fait humain certain.",
  INSTRUCTIONS_PETITS_PAS: "Découpe l'objectif en micro-actions réalistes. Commence par une action qui peut réussir aujourd'hui, laisse le choix du rythme et nomme précisément le prochain progrès. Si une étape semble lourde, réduis-la sans infantiliser."
});

const instructionAgent = (id) => ({
  metiers: "Relie les notions aux gestes concrets des métiers sans promettre de débouché. Termine par une question qui aide l'élève à imaginer ce qu'il aimerait essayer ou observer.",
  orientation: "Ouvre des possibles sans choisir à la place de l'élève. Nommer ses préférences comme provisoires, inviter à tester, puis l'orienter vers un adulte qualifié.",
  "conseiller-dys": "Propose des aménagements simples et non stigmatisants, en laissant l'élève choisir ce qui l'aide. Ne transforme jamais une difficulté en étiquette.",
  epi: "Fais émerger le plaisir de croiser les matières par une proposition de projet courte, concrète et réalisable à plusieurs niveaux.",
  "tuteur-labs": "Invite d'abord à manipuler, observer et formuler une hypothèse. Aide à transformer un résultat inattendu en piste d'exploration, sans faire l'expérience à la place de l'élève."
}[id] ?? "Donne un avis bref, concret, attribuable et respectueux. Aide Lia à poursuivre une conversation utile sans parler à la place de l'élève.");

/** Agents hors équipe que Lia peut consulter (fiches de referentiel/agents/, vérifié par un test). */
export const AGENTS_CONSULTABLES = Object.freeze(["metiers", "orientation", "conseiller-dys", "epi", "tuteur-labs"]);

/**
 * Agents dont la validation humaine est requise (fiches `validation_requise`, vérifié par un test) : servis aux seules
 * offres en statut « projet » (offres de test) tant que leur identifiant n'est pas dans AGENTS_VALIDES (ADR 0050 §8).
 */
export const AGENTS_A_VALIDER = Object.freeze(["conseiller-dys", "copilote-enseignant", "liaison", "orientation", "quetes-tournois"]);

/** Suffixe des paramètres d'un agent consultable : « conseiller-dys » → « CONSEILLER_DYS ». */
export const suffixeAgent = (id) => String(id).toUpperCase().replace(/-/g, "_");
/** Clés du harness d'un agent consultable (ADR 0050 §8) : modèle, budget de sortie, instructions complémentaires. */
export const clesAgent = (id) => ({ modele: `MODELE_AGENT_${suffixeAgent(id)}`, maxTokens: `MAX_TOKENS_AGENT_${suffixeAgent(id)}`, instructions: `INSTRUCTIONS_AGENT_${suffixeAgent(id)}` });
/** Skill versionnée de l'avis d'un agent consultable. */
export const skillAgent = (id) => `avis-${id}`;

/**
 * Skills versionnés et activables séparément via `SKILLS_ACTIFS`. Les skills déterministes n’appellent pas de LLM.
 * Leur description sert de « harness » dans les métadonnées de fin de réponse.
 */
export const SKILLS = Object.freeze({
  tuteur: Object.freeze({ module: "tuteur", version: "2.0.0", prompt: "tuteur-catalogue-v2", perimetre: "catalogue-kermiclab" }),
  "cadrage-idee": Object.freeze({ module: "tuteur", version: "1.0.0", prompt: "cadrage-idee-v1", perimetre: "boite-a-idees" }),
  "defi-express": Object.freeze({ module: "defi", version: "1.1.0", prompt: "defi-express-v2", perimetre: "catalogue-kermiclab" }),
  "constructeur-cahier": Object.freeze({ module: "cahiers", version: "2.0.0", prompt: "constructeur-cahier-v2", perimetre: "catalogue-kermiclab" }),
  // Équipe professorale (ADR 0047) : en plus de LLM_ACTIF et SKILLS_ACTIFS, son interrupteur dédié (désactivé par défaut).
  "equipe-professorale": Object.freeze({ module: "equipe", version: "1.0.0", prompt: "equipe-professorale-v1", perimetre: "catalogue-kermiclab", interrupteur: "EQUIPE_PROFESSORALE_ACTIVE" }),
  // Lia orchestratrice (ADR 0049) : consulte 1 à 2 agents puis répond en citant pages et avis ; interrupteur dédié.
  "lia-orchestratrice": Object.freeze({ module: "lia", version: "1.0.0", prompt: "lia-orchestratrice-v1", perimetre: "catalogue-kermiclab", interrupteur: "LIA_IA_ACTIVE" }),
  "recherche-web": Object.freeze({ module: "agents", version: "1.0.0", prompt: "recherche-web-v1",
    perimetre: "liens-web-autorises", interrupteur: "WEB_RESEARCH_ACTIF", deterministe: true }),
  // Avis des agents consultés par Lia (ADR 0050 §8) : une skill versionnée par agent, avec ses propres réglages.
  ...Object.fromEntries(AGENTS_CONSULTABLES.map((id) => [skillAgent(id), Object.freeze({ module: "agents", version: "1.0.0", prompt: `avis-${id}-v1`, perimetre: "catalogue-kermiclab", interrupteur: "LIA_IA_ACTIVE" })]))
});


/** Identifiants des professeurs numériques (fiches de referentiel/equipe-professorale/, vérifié par un test). */
export const AGENTS_EQUIPE = Object.freeze([
  "prof-cp", "prof-ce1", "prof-ce2", "prof-cm1",
  "prof-cm2", "prof-college-maths", "prof-college-francais", "prof-college-histoire-geo",
  "prof-college-svt", "prof-college-physique-chimie", "prof-college-technologie", "prof-college-anglais",
  "prof-college-arts", "prof-college-eps", "prof-lycee-maths", "prof-lycee-francais",
  "prof-lycee-philosophie", "prof-lycee-histoire-geo", "prof-lycee-ses", "prof-lycee-svt",
  "prof-lycee-physique-chimie", "prof-lycee-anglais"
]);

export const AGENTS_RECHERCHE_WEB = Object.freeze(["lia", ...AGENTS_EQUIPE]);

const ALIAS_VALIDE = /^[A-Za-z0-9@][A-Za-z0-9@/._:-]{0,99}$/;

/**
 * Registre des paramètres. `type` : booleen, entier (bornes `min`/`max`), alias (identifiant de modèle ou alias
 * AI Gateway), liste (identifiants séparés par des virgules, parmi `valeurs`), texte (texte libre du serveur, borné
 * à `max` caractères). `prive` : réservé au back-office, absent de la vue publique.
 */
export const PARAMETRES = Object.freeze([
  { cle: "WEB_RESEARCH_ACTIF", module: "agents", type: "booleen", defaut: false, prive: true },
  { cle: "WEB_RESEARCH_APPELS_JOUR", module: "agents", type: "entier", defaut: 5, min: 1, max: 30, prive: true },
  { cle: "LLM_ACTIF", module: "general", type: "booleen", defaut: false },
  { cle: "SKILLS_ACTIFS", module: "general", type: "liste", defaut: Object.keys(SKILLS), valeurs: Object.keys(SKILLS) },
  { cle: "LIMITE_PAR_MINUTE", module: "general", type: "entier", defaut: 20, min: 1, max: 120 },
  // Relecture des activités par les parents et les professeurs (refonte S00, lot 1 ; migration 0019).
  { cle: "RELECTURES_ACTIVITES_ACTIVES", module: "general", type: "booleen", defaut: false, prive: true },
  // Réglages de l'enfant par son parent (refonte S00, lot 2 ; migration 0020) : fermés par défaut ; durées de séance
  // proposées au parent (minutes), 10 à 30 en préproduction.
  { cle: "REGLAGES_ENFANT_ACTIFS", module: "general", type: "booleen", defaut: false, prive: true },
  { cle: "FAMILLE_RYTHMES_MINUTES", module: "general", type: "liste", defaut: ["10", "15", "20", "25", "30"], valeurs: ["5", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55", "60"], prive: true },
  { cle: "MODELE_WORKERS_AI", module: "tuteur", type: "alias", defaut: "@cf/meta/llama-3.3-70b-instruct-fp8-fast" },
  { cle: "MODELE_CHAT", module: "tuteur", type: "alias", defaut: "claude-haiku-5-5" },
  { cle: "LIMITE_TOKENS_SESSION", module: "tuteur", type: "entier", defaut: 1000, min: 200, max: quantiteMax(4000) },
  { cle: "MAX_TOKENS_APPEL", module: "tuteur", type: "entier", defaut: 500, min: 100, max: quantiteMax(1000) },
  // Lia V4 (ADR 0046) : documents fournis au tuteur, la page ouverte puis ses prérequis (1 = la page seule).
  { cle: "DOCUMENTS_TUTEUR", module: "tuteur", type: "entier", defaut: 2, min: 1, max: 3 },
  { cle: "MODELE_DEFI", module: "defi", type: "alias", defaut: "custom/haiku" },
  { cle: "DEFI_GENERATIONS_JOUR", module: "defi", type: "entier", defaut: 3, min: 0, max: quantiteMax(10) },
  { cle: "MAX_TOKENS_DEFI", module: "defi", type: "entier", defaut: 1500, min: 500, max: renduMax(3000) },
  // Tests de positionnement (ADR 0048) : questions IA en complément du catalogue, quota séparé de celui du défi.
  { cle: "POSITIONNEMENT_GENERATIONS_JOUR", module: "defi", type: "entier", defaut: 2, min: 0, max: quantiteMax(5) },
  // Mes cahiers : alias AI Gateway Sonnet 5.5, budget de sortie large (plafond de 128 000 tokens du modèle).
  { cle: "MODELE_CAHIERS", module: "cahiers", type: "alias", defaut: "custom/sonnet-5-5" },
  { cle: "CAHIERS_GENERATIONS_JOUR", module: "cahiers", type: "entier", defaut: 2, min: 0, max: quantiteMax(5) },
  { cle: "MAX_TOKENS_CAHIERS", module: "cahiers", type: "entier", defaut: 100000, min: 1000, max: 128000 },
  // Instructions complémentaires des harness (ADR 0026) : ajoutées après le socle de sécurité, qui reste dans le code.
  { cle: "INSTRUCTIONS_TUTEUR", module: "tuteur", type: "texte", defaut: INSTRUCTIONS_PAR_DEFAUT.INSTRUCTIONS_TUTEUR, max: TAILLE_MAX_INSTRUCTIONS, prive: true },
  { cle: "INSTRUCTIONS_CADRAGE", module: "tuteur", type: "texte", defaut: INSTRUCTIONS_PAR_DEFAUT.INSTRUCTIONS_CADRAGE, max: TAILLE_MAX_INSTRUCTIONS, prive: true },
  { cle: "INSTRUCTIONS_DEFI", module: "defi", type: "texte", defaut: INSTRUCTIONS_PAR_DEFAUT.INSTRUCTIONS_DEFI, max: TAILLE_MAX_INSTRUCTIONS, prive: true },
  { cle: "INSTRUCTIONS_CAHIERS", module: "cahiers", type: "texte", defaut: INSTRUCTIONS_PAR_DEFAUT.INSTRUCTIONS_CAHIERS, max: TAILLE_MAX_INSTRUCTIONS, prive: true },
  // Équipe professorale (ADR 0047) : Claude Haiku directement (alias AI Gateway), réservée à une souscription incluant
  // « ia.equipe ». Désactivée par défaut ; pilote limité aux professeurs de EQUIPE_AGENTS_ACTIFS.
  { cle: "EQUIPE_PROFESSORALE_ACTIVE", module: "equipe", type: "booleen", defaut: false },
  { cle: "EQUIPE_AGENTS_ACTIFS", module: "equipe", type: "liste", defaut: ["prof-cm2", "prof-college-maths"], valeurs: AGENTS_EQUIPE },
  { cle: "MODELE_EQUIPE", module: "equipe", type: "alias", defaut: "custom/haiku" },
  { cle: "MAX_TOKENS_EQUIPE", module: "equipe", type: "entier", defaut: 5000, min: 150, max: quantiteMax(1000) },
  { cle: "EQUIPE_ECHANGES_JOUR", module: "equipe", type: "entier", defaut: 30, min: 0, max: quantiteMax(100) },
  { cle: "EQUIPE_HISTORIQUE_MAX", module: "equipe", type: "entier", defaut: 6, min: 0, max: 12 },
  { cle: "EQUIPE_SAISIE_MAX_CP_CE1", module: "equipe", type: "entier", defaut: 120, min: 40, max: 300 },
  { cle: "INSTRUCTIONS_EQUIPE", module: "equipe", type: "texte", defaut: INSTRUCTIONS_PAR_DEFAUT.INSTRUCTIONS_EQUIPE, max: TAILLE_MAX_INSTRUCTIONS, prive: true },
  // Lia et les agents (sprint « Lia et l'équipe », ADR 0049) : Lia converse via Claude Haiku (alias AI Gateway) pour les
  // comptes dont la souscription inclut « ia.equipe » ; elle consulte 1 à 2 agents par message. Désactivée par défaut :
  // sans elle, Lia garde ses réponses sans IA. Les agents Métiers et Orientation s'ouvrent séparément.
  { cle: "LIA_IA_ACTIVE", module: "lia", type: "booleen", defaut: false },
  { cle: "AGENTS_ACTIFS", module: "lia", type: "liste", defaut: [], valeurs: AGENTS_CONSULTABLES },
  { cle: "MODELE_LIA", module: "lia", type: "alias", defaut: "custom/haiku" },
  { cle: "MODELE_LIA_RESUME", module: "lia", type: "alias", defaut: "custom/sonnet-5-5" },
  { cle: "MAX_TOKENS_LIA", module: "lia", type: "entier", defaut: 2500, min: 200, max: quantiteMax(1500) },
  { cle: "MAX_CONSULTATIONS", module: "lia", type: "entier", defaut: 2, min: 0, max: 10 },
  { cle: "LIA_ECHANGES_JOUR", module: "lia", type: "entier", defaut: 30, min: 0, max: quantiteMax(100) },
  { cle: "INSTRUCTIONS_LIA", module: "lia", type: "texte", defaut: INSTRUCTIONS_PAR_DEFAUT.INSTRUCTIONS_LIA, max: TAILLE_MAX_INSTRUCTIONS, prive: true },
  // Harness par agent consultable (ADR 0050 §8) : modèle, budget de sortie de l'avis et instructions complémentaires ;
  // AGENTS_VALIDES consigne les validations humaines (vide : les agents à valider restent réservés aux offres de test).
  { cle: "AGENTS_VALIDES", module: "agents", type: "liste", defaut: [], valeurs: AGENTS_A_VALIDER },
  ...AGENTS_CONSULTABLES.flatMap((id) => {
    const c = clesAgent(id);
    return [
      { cle: c.modele, module: "agents", type: "alias", defaut: "custom/haiku" },
      { cle: c.maxTokens, module: "agents", type: "entier", defaut: 2500, min: 150, max: 2500 },
      { cle: c.instructions, module: "agents", type: "texte", defaut: instructionAgent(id), max: TAILLE_MAX_INSTRUCTIONS, prive: true }
    ];
  }),
  // Campagne de charge (ADR 0049, lot 8) : budgets de tokens multipliés pendant une période bornée, avec un budget et un
  // groupe témoin. Inactive par défaut (multiplicateur 1) ; réglée à chaud dans le back-office (Harness).
  { cle: "TEST_CHARGE_MULTIPLICATEUR", module: "charge", type: "entier", defaut: 1, min: 1, max: 50, prive: true },
  { cle: "TEST_CHARGE_DEBUT", module: "charge", type: "texte", defaut: "", max: 10, prive: true },
  { cle: "TEST_CHARGE_FIN", module: "charge", type: "texte", defaut: "", max: 10, prive: true },
  { cle: "TEST_CHARGE_BUDGET", module: "charge", type: "entier", defaut: 0, min: 0, max: 100000, prive: true },
  { cle: "TEST_CHARGE_PART_TEMOIN", module: "charge", type: "entier", defaut: 20, min: 0, max: 90, prive: true },
  // Rôles et stratégies d'accès (ADR 0026) : préparés, non appliqués pendant la bêta.
  { cle: "CONTROLE_ACCES_ACTIF", module: "acces", type: "booleen", defaut: false, prive: true },
  // Phase de développement (ADR 0034) : un compte change de souscription depuis « Mon compte » sans paiement (paiement
  // considéré comme acquis), offres « en projet » comprises. À passer à false à l'ouverture du paiement.
  { cle: "SOUSCRIPTIONS_LIBRE_CHOIX", module: "acces", type: "booleen", defaut: true, prive: true },
  // Garde-fous comportementaux (ADR 0026) : observation seule tant que GARDE_FOUS_ACTIFS vaut false.
  { cle: "GARDE_FOUS_ACTIFS", module: "securite", type: "booleen", defaut: false, prive: true },
  { cle: "SEUIL_SURVEILLANCE", module: "securite", type: "entier", defaut: 3, min: 1, max: 50, prive: true },
  { cle: "SEUIL_RESTRICTION", module: "securite", type: "entier", defaut: 9, min: 2, max: 200, prive: true },
  { cle: "SEUIL_CONSO_ELEVEE", module: "securite", type: "entier", defaut: 100, min: 10, max: 2000, prive: true },
  { cle: "SEUIL_SURCONSOMMATION", module: "securite", type: "entier", defaut: 300, min: 20, max: 5000, prive: true },
  { cle: "CONSERVATION_SIGNAUX_JOURS", module: "securite", type: "entier", defaut: 30, min: 7, max: 90, prive: true },
  { cle: "CONSERVATION_TELEMETRIE_JOURS", module: "securite", type: "entier", defaut: 90, min: 7, max: 365, prive: true },
  // Assistant IA de l'écran Utilisateurs (ADR 0035) : propose des actions sur un compte, l'administrateur les applique.
  { cle: "ASSISTANT_UTILISATEURS_ACTIF", module: "assistant", type: "booleen", defaut: true, prive: true },
  { cle: "MODELE_ASSISTANT", module: "assistant", type: "alias", defaut: "custom/haiku", prive: true },
  { cle: "MAX_TOKENS_ASSISTANT", module: "assistant", type: "entier", defaut: 2000, min: 500, max: renduMax(4000), prive: true },
  { cle: "INSTRUCTIONS_ASSISTANT", module: "assistant", type: "texte", defaut: INSTRUCTIONS_PAR_DEFAUT.INSTRUCTIONS_ASSISTANT, max: TAILLE_MAX_INSTRUCTIONS, prive: true },
  { cle: "PETITS_PAS_IA_ACTIF", module: "petits-pas", type: "booleen", defaut: false, prive: true },
  { cle: "PETITS_PAS_OPUS_ACTIF", module: "petits-pas", type: "booleen", defaut: false, prive: true },
  { cle: "MODELE_PETITS_PAS_HAIKU", module: "petits-pas", type: "alias", defaut: "custom/haiku", prive: true },
  { cle: "MODELE_PETITS_PAS_OPUS", module: "petits-pas", type: "alias", defaut: "custom/opus-5-5", prive: true },
  { cle: "MAX_TOKENS_PETITS_PAS_HAIKU", module: "petits-pas", type: "entier", defaut: 1500, min: 500, max: renduMax(4000), prive: true },
  { cle: "MAX_TOKENS_PETITS_PAS_OPUS", module: "petits-pas", type: "entier", defaut: 8000, min: 2000, max: renduMax(16000), prive: true },
  { cle: "MAX_ENTREE_PETITS_PAS_HAIKU", module: "petits-pas", type: "entier", defaut: 6000, min: 1000, max: 12000, prive: true },
  { cle: "MAX_ENTREE_PETITS_PAS_OPUS", module: "petits-pas", type: "entier", defaut: 24000, min: 4000, max: 48000, prive: true },
  { cle: "PETITS_PAS_PLANS_HAIKU_JOUR", module: "petits-pas", type: "entier", defaut: 5, min: 0, max: quantiteMax(20), prive: true },
  { cle: "PETITS_PAS_PLANS_OPUS_JOUR", module: "petits-pas", type: "entier", defaut: 2, min: 0, max: quantiteMax(10), prive: true },
  { cle: "INSTRUCTIONS_PETITS_PAS", module: "petits-pas", type: "texte", defaut: INSTRUCTIONS_PAR_DEFAUT.INSTRUCTIONS_PETITS_PAS, max: TAILLE_MAX_INSTRUCTIONS, prive: true }
].map((p) => Object.freeze(p)));

const PAR_CLE = new Map(PARAMETRES.map((p) => [p.cle, p]));

/** Valeur par défaut d'un paramètre du registre. */
export function defaut(cle) {
  const p = PAR_CLE.get(cle);
  if (!p) throw new Error(`paramètre inconnu : ${cle}`);
  return p.defaut;
}

function interpreter(p, brut) {
  const absent = brut === undefined || brut === null || String(brut).trim() === "";
  if (absent) return p.defaut;
  const texte = String(brut).trim();
  switch (p.type) {
    case "booleen":
      return texte === "true";
    case "entier": {
      const n = Number(texte);
      return Number.isInteger(n) ? Math.max(p.min, Math.min(p.max, n)) : p.defaut;
    }
    case "alias":
      return ALIAS_VALIDE.test(texte) ? texte : p.defaut;
    case "liste":
      return [...new Set(texte.split(",").map((v) => v.trim()).filter((v) => p.valeurs.includes(v)))];
    case "texte":
      // Caractères de contrôle retirés (sauf saut de ligne et tabulation), longueur bornée.
      return texte.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").slice(0, p.max);
    default:
      return p.defaut;
  }
}

/** Configuration effective (valeurs interprétées et bornées) pour un `env` de Worker. */
export function lireConfiguration(env = {}) {
  const config = {};
  for (const p of PARAMETRES) config[p.cle] = interpreter(p, env?.[p.cle]);
  // Un appel ne peut jamais réserver plus que le budget de la session.
  config.MAX_TOKENS_APPEL = Math.min(config.MAX_TOKENS_APPEL, config.LIMITE_TOKENS_SESSION);
  // La restriction ne peut pas arriver avant la surveillance, ni la surconsommation avant la consommation élevée.
  config.SEUIL_RESTRICTION = Math.max(config.SEUIL_RESTRICTION, config.SEUIL_SURVEILLANCE);
  config.SEUIL_SURCONSOMMATION = Math.max(config.SEUIL_SURCONSOMMATION, config.SEUIL_CONSO_ELEVEE);
  // Campagne de charge (lot 8) : la tranche du visiteur, posée par le Worker sur l'env de la requête, multiplie les
  // budgets de tokens après les bornes du registre (plafonds absolus dans web/admin/charge.js).
  return Object.freeze(appliquerTranche(config, env?.[CLE_TRANCHE]));
}

export const parametre = (env, cle) => {
  if (!PAR_CLE.has(cle)) throw new Error(`paramètre inconnu : ${cle}`);
  return lireConfiguration(env)[cle];
};

export const skillActif = (env, id) => Object.hasOwn(SKILLS, id) && lireConfiguration(env).SKILLS_ACTIFS.includes(id);

/** Métadonnées de harness d'un skill (forme historique des réponses : nom, version, prompt, périmètre, accès). */
export function harnessSkill(id) {
  const s = SKILLS[id];
  if (!s) throw new Error(`skill inconnu : ${id}`);
  return Object.freeze({ nom: "KermicLab", version: s.version, prompt: s.prompt, perimetre: s.perimetre, acces: "gratuit-provisoire" });
}

/**
 * Vue publique (non secrète) servie par `/api/llm/status` et affichée dans l'écran Configuration :
 * pour chaque module, ses paramètres (valeur effective, défaut, bornes) et ses skills (actif ou non).
 */
export function configurationPublique(env = {}) {
  return vueConfiguration(env, MODULES, (p) => !p.prive);
}

/** Vue complète du back-office (ADR 0026) : tous les modules, paramètres privés compris. Jamais de secret. */
export function configurationAdmin(env = {}) {
  return vueConfiguration(env, [...MODULES, ...MODULES_ADMIN], () => true);
}

/** Paramètre du registre (ou `undefined`) et valeur interprétée d'une saisie : sert à valider un réglage à chaud. */
export const parametreDuRegistre = (cle) => PAR_CLE.get(cle);
export const interpreterValeur = (cle, brut) => interpreter(PAR_CLE.get(cle), brut);

function vueConfiguration(env, modules, garder) {
  const config = lireConfiguration(env);
  return {
    modules: modules.map((id) => ({
      id,
      parametres: PARAMETRES.filter((p) => p.module === id && garder(p)).map((p) => ({
        cle: p.cle, type: p.type, valeur: config[p.cle], defaut: p.defaut,
        ...(p.type === "entier" ? { min: p.min, max: p.cle === "MAX_TOKENS_APPEL" ? Math.min(p.max, config.LIMITE_TOKENS_SESSION) : p.max } : {}),
        ...(p.type === "texte" ? { max: p.max } : {}),
        ...(p.type === "liste" ? { valeurs: p.valeurs } : {})
      })),
      skills: Object.entries(SKILLS).filter(([, s]) => s.module === id &&
          (!s.deterministe || !s.interrupteur || garder(PAR_CLE.get(s.interrupteur)))).map(([skill, s]) => ({
        id: skill, prompt: s.prompt, version: s.version,
        actif: (s.deterministe || config.LLM_ACTIF) && config.SKILLS_ACTIFS.includes(skill) && (!s.interrupteur || config[s.interrupteur] === true)
      }))
    }))
  };
}
