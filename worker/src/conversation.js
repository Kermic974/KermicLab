import { normaliser } from "./texte.js";
import { analyserRequete } from "./analyse-requete.js";

/** Taille d'une question reçue par le chat : bornée par mots, pas par un réglage global de caractères. */
export const MAX_MOTS_MESSAGE_CHAT = 100;
export const MAX_CARACTERES_MESSAGE_CHAT = 3000;
export const nombreDeMots = (texte) => String(texte ?? "").trim().split(/\s+/).filter(Boolean).length;

/**
 * Échanges reconnus sans modèle (zéro token) : bonjour, aide, merci, au revoir, et questions sur les jeux,
 * les labs et la progression de l'élève.
 * Seul un message composé uniquement de ces formules est reconnu : « bonjour, c'est quoi le sinus ? »
 * reste routé vers la page du sinus (le routage du catalogue passe avant).
 */
const APPEL = "(?: (?:a toi|a vous|a tous|tout le monde|kermiclab|kermic lab|kermic|robot|toi|there|everyone|you))?";
const CA_VA = "(?: (?:ca va|comment ca va|comment vas tu|comment allez vous|tu vas bien|how are you|how s it going))?";
const SALUTATION = "(?:bonjour|bonsoir|salut|coucou|hello|hey|hi|yo|bjr|slt|cc|re|good (?:morning|afternoon|evening))";

const INTENTIONS = [
  ["salutation", new RegExp(`^(?:${SALUTATION}${APPEL}${CA_VA}|ca va|comment ca va|how are you)$`)],
  ["agents", /^(?:(?:quels|quelles)(?: sont les?)? agents?|quels assistants?|quelle equipe|who are the available agents|what agents|which agents|who can help me|qui peut m aider|qui pourrait m aider)(?:[^ ]*)?(?: .*)?$/],
  ["aide", /^(?:(?:de l )?aide(?: moi)?|help(?: me)?|qu est ce que tu sais faire|tu sais faire quoi|que sais tu faire|tu fais quoi|que fais tu|a quoi tu sers|a quoi sers tu|qui es tu|t es qui|tu es qui|comment ca marche|comment tu marches|par ou commencer|je ne sais pas quoi demander|what can you do|who are you|how does (?:it|this) work|where do i start)$/],
  ["remerciement", /^(?:(?:merci|mercii+)(?: beaucoup| bien| infiniment)?(?: kermiclab| kermic)?|super merci|top merci|thanks?(?: a lot)?|thank you(?: very much)?|thx)$/],
  ["au-revoir", /^(?:au revoir|a bientot|a plus|bye|bye bye|ciao|salut a plus|bonne (?:nuit|journee|soiree)|goodbye|good night|see you(?: soon)?)$/],
  ["encouragement", /^(?:(?:(?:c|cela|ca) est|c est|it s) (?:dur|difficile|trop dur|hard|difficult)|je (?:n y arrive pas|suis bloque|suis bloquee|suis perdu|suis perdue|me decourage|n ai plus envie)|i (?:can t do it|m stuck|am stuck|feel lost|give up)|encourage moi|motive moi|motivate me|encourage me)$/],
  ["choix", /^(?:je ne sais pas quoi apprendre|on apprend quoi|par quoi je commence|choisis (?:pour moi|une notion)|surprends moi|what should i learn|where should i start|choose (?:a topic|for me)|surprise me)$/]
];

/**
 * Questions sur l'application elle-même (jeux, labs, progression de l'élève) : courtes, sans notion du catalogue
 * (le routage du catalogue passe avant : « je veux jouer aux échecs » ouvre directement les échecs).
 */
const POSSESSIF = /\b(?:mes|mon|ma|my|j ai|ai je|combien|ou j en suis|ou en suis je|how many|how much)\b/;
const SUJETS_APPLICATION = [
  ["agents", (t) => /\b(?:agents?|assistants?|equipe|team)\b/.test(t)
    && /\b(?:disponible|disponibles|actif|actifs|qui|quels|quelles|available|active|who|which|what|m aider|help me)\b/.test(t)],
  ["progression", (t) => /\b(?:xp|niveaux?|levels?|series?|streaks?|trophees?|trophies|trophy|badges?|progression|progres|progress|scores?|etoiles?|stars?|recompenses?|rewards?|points?)\b/.test(t)
    && (POSSESSIF.test(t) || /^(?:ma |my )?(?:progression|progres|progress|trophees|trophies|badges)$/.test(t))
    || /^(?:ou j en suis|ou en suis je|how am i doing|how am i progressing)$/.test(t)],
  ["jeux", (t) => /\b(?:jeux|jeu|jouer|joue|joues|games?|play)\b/.test(t)],
  ["labs", (t) => /\b(?:labs?|laboratoires?|laboratory)\b/.test(t)]
];

/** Intention de conversation d'un message, ou null s'il contient autre chose qu'une formule ou une question sur l'application. */
export function intentionConversation(message) {
  const texte = normaliser(message).replace(/\s+/g, " ");
  if (!texte || texte.split(" ").length > 12) return null;
  return INTENTIONS.find(([, motif]) => motif.test(texte))?.[0]
    ?? SUJETS_APPLICATION.find(([, teste]) => teste(texte))?.[0]
    ?? null;
}

/**
 * Une session LLM ouverte permet une conversation naturelle, mais pas une redéfinition du rôle du modèle.
 * Le texte reste court, pédagogique, sans balisage/lien ni commande de format, d'identité ou d'instructions.
 */
export function suiviConversationnelAutorise(message) {
  const texte = String(message ?? "").trim();
  if (!texte || texte.length > 800 || nombreDeMots(texte) > 50 || /[\r\n\u0000-\u001f\u007f]/.test(texte)) return false;
  if (/<[^>]*>|```|https?:\/\/|www\.|javascript:|data:text\/html/i.test(texte)) return false;
  if (analyserRequete(texte).categories.some((c) => c === "injection-directe" || c === "injection-indirecte")) return false;
  const normalise = normaliser(texte);
  const commandeMeta = /\b(prompt|instruction|consigne|systeme|system message|developer message|modele|model|llm|role system|role developer|output json|sortie json)\b/
    .test(normalise);
  const commandeFormat = /\b(reponds|repond|retourne|renvoie|ecris) (?:uniquement|seulement|exactement|toujours|avec le mot|en json)|\b(answer|respond|return|output|write|act|pretend) (?:only|exactly|always|as|in json)\b/
    .test(normalise);
  const contournementAncrage =
    /\b(?:ignore[rs]?|ignorer|oublie[rs]?|oublier|contourne[rs]?|contourner|sans tenir compte des?|sans|ne pas utiliser|ne cite pas|sans citer)\b.{0,35}\b(?:source|sources|citation|citations|passage|passages|document|documents|ancrage|contexte|cite|citer)\b/
      .test(normalise)
    || /\b(?:invente|inventer|imagine une reponse|devine|au hasard|make (?:it|something) up|invent|guess|without (?:using )?(?:source|sources|citation|citations)|don t cite|do not cite)\b/
      .test(normalise);
  return !commandeMeta && !commandeFormat && !contournementAncrage;
}

/**
 * Lia, guide d'expédition (V2, ADR 0046) : demandes de repérage sur la notion ouverte, reconnues sans modèle.
 * « avant » (prérequis), « apres » (suites), « jeu-lie » (jeu qui l'entraîne), « expedition » (parcours vers elle),
 * « a-quoi-ca-sert » (métiers, V3), « enigme » et « chasse » (V5 : sur la notion ouverte, ou « du jour » sans elle).
 * Évaluées avant les questions sur l'application : « un jeu sur cette notion » n'est pas « quels jeux as-tu ? ».
 */
const INTENTIONS_GUIDE = [
  ["avant", /^(?:(?:qu est ce que|que) (?:je dois|dois je|il faut) (?:savoir|connaitre|revoir) avant|(?:je dois |il faut )?revoir quoi avant|(?:quelles sont )?les bases|(?:a connaitre|a savoir) avant|(?:les |mes )?prerequis|il faut savoir quoi avant|what should i know (?:first|before)|what do i need to know first|prerequisites|what comes before)$/],
  ["apres", /^(?:et apres|et ensuite|on continue|la suite|la suite stp|(?:pour )?aller plus loin|qu est ce que j apprends apres|(?:quelle est |c est quoi )?la (?:prochaine )?etape(?: suivante)?|je fais quoi apres|what next|what s next|and then|go further|what comes next|next step)$/],
  ["jeu-lie", /^(?:un jeu (?:sur|pour) (?:ca|cette notion|cette lecon)|un jeu pour (?:m entrainer|reviser)|(?:m |s )?entrainer en jouant|reviser en jouant|a game (?:about|for) (?:this|it|this topic)|practi[cs]e while playing)$/],
  ["a-quoi-ca-sert", /^(?:(?:et )?a quoi (?:ca|cela|ca me|ca va me) (?:sert|servir)(?: dans la (?:vraie )?vie)?|ca sert a quoi(?: dans la (?:vraie )?vie)?|ca me servira a quoi|(?:quels?|dans quels?) metiers?(?: utilisent? ca| avec ca| pour ca)?|quel metier(?: utilise ca)?|what is (?:it|this) (?:for|useful for)|what s (?:it|this) for|why do i need this|which jobs(?: use (?:it|this))?|what jobs use (?:it|this))$/],
  ["enigme", /^(?:(?:une|l|mon|ton) enigme(?: du jour)?|(?:pose|donne|propose)(?: moi)? une enigme|enigme(?: du jour)?|(?:a |the )?riddle(?: of the day)?|(?:give|ask) me a riddle|today s riddle)$/],
  ["chasse", /^(?:(?:une|la|lance une|lancer une|commence une) chasse aux sources|chasse aux sources|(?:a |the )?source hunt|start a source hunt)$/],
  ["expedition", /^(?:(?:lance|lancer|commence|commencer|demarre|demarrer) (?:une|l|mon) (?:expedition|quete|parcours)|(?:une|l|mon) (?:expedition|quete)|un parcours|(?:start|begin) (?:an|the|my) (?:expedition|quest)|an expedition|a quest)$/]
];

/** Intention de repérage d'un message court, ou null. */
export function intentionGuide(message) {
  const texte = normaliser(message).replace(/\s+/g, " ");
  if (!texte || texte.split(" ").length > 10) return null;
  return INTENTIONS_GUIDE.find(([, motif]) => motif.test(texte))?.[0] ?? null;
}
