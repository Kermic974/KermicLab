// Entretien guidé avec Clara (ADR 0050 §9) : quelques questions à réponses en puces, sans modèle, qui remplissent le
// carnet d'orientation de l'élève sur son appareil. Module pur : étapes, application des réponses, résumé. Clara ne
// décide rien : elle reformule les choix et propose des métiers à explorer, avec le rappel des adultes qui
// accompagnent l'élève.

import { GOUTS, MATIERES_CARNET, normaliser } from "./carnet.js";

/** Étapes : `champ` du carnet rempli, `choix` proposés, `max` réponses (0 = une seule, exclusive). */
export const ETAPES = Object.freeze([
  Object.freeze({ id: "gouts", champ: "gouts", choix: Object.freeze(["creer", "aider", "comprendre", "construire", "bouger", "organiser", "convaincre", "soigner", "nature", "numerique"]), max: 3 }),
  Object.freeze({ id: "matieres", champ: "matieres", choix: MATIERES_CARNET, max: 3 }),
  // Façon de travailler : deux questions à une réponse, chacune peut ajouter un goût (equipe, dehors) ou rien.
  Object.freeze({ id: "equipe", champ: "gouts", choix: Object.freeze(["equipe", "seul"]), max: 0 }),
  Object.freeze({ id: "lieu", champ: "gouts", choix: Object.freeze(["dehors", "dedans"]), max: 0 })
]);

/** Applique les réponses d'une étape au carnet (codes inconnus ignorés, bornes du carnet respectées). */
export function appliquer(carnet, etapeId, reponses) {
  const etape = ETAPES.find((e) => e.id === etapeId);
  const c = normaliser(carnet);
  if (!etape) return c;
  const valides = (Array.isArray(reponses) ? reponses : []).filter((r) => etape.choix.includes(r));
  const retenues = etape.max ? valides.slice(0, etape.max) : valides.slice(0, 1);
  // Seuls les codes de la liste du carnet y entrent (« seul », « dedans » ne sont pas des goûts).
  const codes = retenues.filter((r) => (etape.champ === "gouts" ? Object.hasOwn(GOUTS, r) : true));
  if (etape.id === "gouts" || etape.id === "matieres") return normaliser({ ...c, [etape.champ]: [...new Set([...codes, ...c[etape.champ]])] });
  // Étapes de façon de travailler : remplace le goût de la paire (equipe / dehors) par la réponse.
  const paire = etape.choix.filter((x) => Object.hasOwn(GOUTS, x));
  return normaliser({ ...c, gouts: [...c.gouts.filter((g) => !paire.includes(g)), ...codes] });
}

/** Étape suivante (identifiant) ou null à la fin. */
export const suivante = (etapeId) => {
  const i = ETAPES.findIndex((e) => e.id === etapeId);
  return i >= 0 && i < ETAPES.length - 1 ? ETAPES[i + 1].id : null;
};
