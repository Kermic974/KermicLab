// Correctif de recette : retirer de la source versionnée les identifiants de la sandbox Stripe de la préproduction.
// À réappliquer après un import :
//
//   node worker/recette/correctifs/identifiants-stripe.mjs
//
// La préproduction et la recette ont des sandbox Stripe distinctes (consigne du propriétaire). Le code de recette de la
// préproduction cite l'abonnement familial de sa propre sandbox : le correctif le remplace par le marqueur
// __STRIPE_ABONNEMENT_FAMILLE__, que la construction rend depuis STRIPE_ABONNEMENT_FAMILLE (vide par défaut : la recette
// n'a alors aucun abonnement de démonstration, et ses écrans Stripe l'indiquent).
import { readFileSync, writeFileSync } from "node:fs";

export const MARQUEUR_ABONNEMENT = "__STRIPE_ABONNEMENT_FAMILLE__";
export const RECETTE = new URL("../recette.js", import.meta.url);
const ABONNEMENT = /\bsub_[A-Za-z0-9]{14,}\b/g;

export function corrigerRecette(recette) {
  const trouves = [...new Set(recette.match(ABONNEMENT) || [])];
  if (trouves.length > 1) throw new Error(`plusieurs abonnements Stripe cités (${trouves.length}) : correctif à revoir`);
  if (!trouves.length) return recette;
  return recette.split(trouves[0]).join(MARQUEUR_ABONNEMENT);
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const avant = readFileSync(RECETTE, "utf8");
  const apres = corrigerRecette(avant);
  if (apres === avant) { console.log("aucun identifiant Stripe à retirer"); process.exit(0); }
  writeFileSync(RECETTE, apres);
  console.log("identifiant d'abonnement Stripe de la préproduction remplacé par " + MARQUEUR_ABONNEMENT);
}
