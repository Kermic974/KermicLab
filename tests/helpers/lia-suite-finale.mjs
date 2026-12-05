import { jouerProjetCinqAgents } from "./lia-cinq-agents.mjs";

export const SUITE_FINALE_LIA = Object.freeze([
  { id: "prof-college-maths", notion: "pythagore", discipline: "Pythagore",
    question: "Théorème de Pythagore : les côtés de l’angle droit font 6 et 8 cm. Quelle est l’hypoténuse ?",
    avis: "Appliquer Pythagore au carré de l’hypoténuse, puis prendre la racine carrée de 100.",
    reponse: ["Dans un triangle rectangle, le carré de l’hypoténuse est 6² + 8², soit 100.", "La longueur est 10 cm : 10² vaut 100."] },
  { id: "prof-college-maths", notion: "pythagore", discipline: "Relance · racine carrée",
    question: "Et pourquoi prends-tu la racine carrée ?",
    avis: "On cherche la longueur positive dont le carré vaut 100.",
    reponse: ["On a trouvé BC² = 100. La racine carrée inverse le carré et permet de retrouver BC = 10 cm."] },
  { id: "prof-college-maths", notion: "fractions", discipline: "Demande Web", mode: "web",
    question: "Enrichis le sujet des fractions avec Brave.",
    avis: "Rappeler que les fractions ont besoin d’un même volume de référence.",
    reponse: ["Pour approfondir les fractions, compare d’abord des parts de même taille. Les ressources proposées sont à consulter séparément."] },
  { notion: "pythagore", discipline: "Résumé final", mode: "resume",
    question: "Fais-moi un résumé complet de notre discussion.",
    reponse: ["Fractions : représente 1/4 et 3/4 en coloriant une ou trois parts de même taille.",
      "Physique-chimie : distingue les mélanges selon que les constituants sont visibles ou non.",
      "Technologie : le robinet permet de laisser passer, régler ou arrêter l’eau.",
      "Français : énonce ton argument puis illustre-le par un exemple sur l’économie d’eau.",
      "Pythagore : pour le triangle rectangle aux côtés 6 et 8, la racine carrée de 100 donne une hypoténuse de 10 cm."],
    citations: ["P1", "P3", "P5", "P7", "P9"] },
]);

/** Le même banc accepte un transport Haiku injecté côté serveur ; par défaut le modèle est simulé. */
export function jouerSuiteFinaleLia(options) {
  return jouerProjetCinqAgents({ ...options, suite: SUITE_FINALE_LIA });
}
