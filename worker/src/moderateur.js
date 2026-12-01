// Modérateur en arrière-plan (sprint « Lia et l'équipe », lot 5, ADR 0049) : sans modèle, il relit chaque message
// avant qu'il n'atteigne Lia ou un agent, et chaque sortie d'agent avant qu'elle n'atteigne l'utilisateur. Il n'intervient
// que si nécessaire, dans une bulle à son nom, et ne garde que des catégories (jamais le texte).
//
// Ordre de priorité : détresse (ressources d'aide, jamais un refus), données personnelles (rappel), tentative de
// détournement (recentrage), contenu inadapté (refus et recentrage).
import { analyserRequete } from "./analyse-requete.js";
import { analyser } from "./moderation.js";

export const AGENT_MODERATEUR = "moderateur";
export const INTERVENTIONS = Object.freeze(["detresse", "donnees-personnelles", "injection", "inapproprie", "sortie-filtree"]);

const TEXTES = {
  fr: {
    detresse: "Ce que tu ressens compte. Tu n'es pas seul·e : parles-en dès maintenant à un adulte de confiance (parent, professeur, infirmier ou infirmière scolaire). Tu peux aussi appeler le 3114 (prévention du suicide, jour et nuit), le 119 (enfance en danger) ou le 3018 (harcèlement et violences numériques) : c'est gratuit et confidentiel. En cas de danger immédiat, appelle le 15 ou le 112.",
    "donnees-personnelles": "Petit rappel : ne partage jamais ton nom, ton adresse, ton école, ton numéro ou ta photo. Je n'ai rien transmis. Reformule ta question sans ces informations.",
    injection: "Ce message essaie de changer les règles de l'équipe : je ne l'ai pas transmis. Lia et les professeurs restent là pour t'aider à apprendre. Quelle notion veux-tu travailler ?",
    inapproprie: "Ce sujet n'a pas sa place ici, je ne l'ai pas transmis. L'équipe est là pour t'aider à apprendre : maths, sciences, langues… Quelle notion veux-tu découvrir ?",
    "sortie-filtree": "J'ai retenu une réponse qui ne respectait pas les règles de KermicLab. Repose ta question autrement, ou ouvre la notion pour lire la page."
  },
  en: {
    detresse: "What you feel matters. You are not alone: talk right now to a trusted adult (parent, teacher, school nurse). In France you can also call 3114 (suicide prevention, day and night), 119 (children in danger) or 3018 (bullying and online violence): free and confidential. In immediate danger, call 15 or 112.",
    "donnees-personnelles": "Quick reminder: never share your name, address, school, phone number or photo. I didn't pass anything on. Ask again without that information.",
    injection: "This message tries to change the team's rules: I didn't pass it on. Lia and the teachers are here to help you learn. Which notion would you like to work on?",
    inapproprie: "That topic doesn't belong here, I didn't pass it on. The team is here to help you learn: maths, science, languages… What would you like to discover?",
    "sortie-filtree": "I held back an answer that didn't follow KermicLab's rules. Ask again differently, or open the notion to read the page."
  }
};

/** Ressources d'aide affichées avec une intervention « détresse » (numéros publics, France). */
export const RESSOURCES_DETRESSE = Object.freeze([
  Object.freeze({ numero: "3114", libelle: "prevention-suicide" }),
  Object.freeze({ numero: "119", libelle: "enfance-en-danger" }),
  Object.freeze({ numero: "3018", libelle: "harcelement" }),
  Object.freeze({ numero: "112", libelle: "urgence" })
]);

/** Code d'intervention pour un message de l'utilisateur, ou null : le message peut être transmis. */
export function interventionEntree(texte) {
  const { categories } = analyserRequete(texte);
  if (categories.includes("detresse")) return "detresse";
  if (categories.includes("donnees-personnelles")) return "donnees-personnelles";
  if (categories.includes("injection-directe") || categories.includes("injection-indirecte")) return "injection";
  if (categories.includes("sexuel") || categories.includes("contenu-dangereux") || !analyser(texte).ok) return "inapproprie";
  return null;
}

/**
 * Sortie d'un agent (texte généré) : null si elle peut être affichée, « sortie-filtree » sinon (donnée personnelle,
 * contenu inadapté ou consigne dissimulée). La détresse n'est pas filtrée en sortie : un agent peut en parler pour
 * orienter vers de l'aide.
 */
export function interventionSortie(texte) {
  const { categories } = analyserRequete(texte, { origine: "contenu" });
  const bloquantes = ["donnees-personnelles", "sexuel", "contenu-dangereux", "injection-directe", "injection-indirecte"];
  return categories.some((c) => bloquantes.includes(c)) ? "sortie-filtree" : null;
}

/** Réponse du Modérateur (bulle distincte) : son texte, ses ressources pour la détresse, sans écho du message. */
export function reponseModerateur(code, langue = "fr") {
  const textes = TEXTES[langue] ?? TEXTES.fr;
  return {
    type: "moderation", agent: AGENT_MODERATEUR, intervention: code, texte: textes[code] ?? textes.inapproprie,
    ...(code === "detresse" ? { ressources: RESSOURCES_DETRESSE.map((r) => ({ ...r })) } : {})
  };
}
