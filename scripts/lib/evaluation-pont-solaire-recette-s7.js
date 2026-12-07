import { creerPontRecette } from "./evaluation-pont-recette-s7.js";
import { memeContenu } from "../../web/evaluation-journal.js";

/** Une soumission du vrai quiz par tentative locale. L'indice cliqué n'est jamais conservé. */
export function creerPontRecetteSolaire({ jour, prepare, definition, experience, validerDefinition, validerJournal }) {
  if (!validerDefinition(definition)) throw new Error("Recette du lab solaire : définition S7 hors schéma.");
  const id = prepare.experienceId;
  const index = new Map([[id, { prepare, definition, experience, critere: definition.criteria[0] }]]);
  const ouvrir = () => creerPontRecette({ index, jour, validerJournal });
  const precedentes = [];
  let pont = ouvrir();
  return Object.freeze({
    reponse(question, indice) {
      if (question.experienceId !== id) return;
      if (question.q !== prepare.question || question.bonne !== prepare.bonne || question.pourquoi !== prepare.explication ||
          !memeContenu(question.choix, prepare.choix) || !Number.isInteger(indice) || indice < 0 || indice >= prepare.choix.length)
        throw new Error("Recette du lab solaire : question ou choix incompatible avec la source S6.");
      pont.reponse(id, indice);
    },
    recommencer() {
      precedentes.push(...pont.relever());
      pont = ouvrir();
    },
    relever() { return [...structuredClone(precedentes), ...pont.relever()]; }
  });
}
