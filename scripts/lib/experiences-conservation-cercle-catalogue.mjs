import { sourceHistoriqueConservee } from "./experiences-conservation.mjs";
import { appliquerCsp } from "./catalogue.mjs";

/** Exception bornée au raccordement des identités du cercle catalogue 1.1.1, pas aux règles pédagogiques. */
export function sourceCercleCatalogueConservee(avant, apres) {
  const ancien = "const exercice = `defi-${indice + 1}`, essai =";
  const nouveau = "const exercice = DEFIS[indice].legacyEventId ?? `defi-${indice + 1}`, essai =";
  const version = '"version": "1.1.1"';
  if (typeof avant !== "string" || typeof apres !== "string" || appliquerCsp(apres) !== apres ||
      apres.split(nouveau).length !== 2 || apres.split(version).length !== 2) return false;
  const normalise = appliquerCsp(apres.replace(nouveau, ancien).replace(version, '"version": "1.1.0"'));
  return sourceHistoriqueConservee("catalogue/trigo-cercle/page.html", avant, normalise);
}
