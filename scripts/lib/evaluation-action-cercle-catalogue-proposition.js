const tour = 2 * Math.PI;

/** Proposition de méthode pour les défis fixes du seul cercle catalogue. */
export function qualifierPlacementCatalogue(angle, cible) {
  if ([angle, cible].some(v => !Number.isFinite(v) || v < 0 || v > tour)) throw new RangeError("Angle hors du tour du cercle catalogue.");
  const distance = Math.abs(angle - cible);
  const degres = Math.round(Math.min(distance, tour - distance) * 180 / Math.PI);
  const bande = degres <= 5 ? "proche" : degres <= 15 ? "toleree" : "hors-tolerance";
  return { outcome: bande === "hors-tolerance" ? "failure" : "success", bande };
}

export function creerRecetteCercleCatalogue(liaisons) {
  const parAncre = new Map(liaisons.map(liaison => [liaison.ancre, liaison]));
  let resultat = null;
  return Object.freeze({
    reponse(defi, angle) {
      const liaison = parAncre.get(defi.experienceId);
      if (!liaison || liaison.legacyEventId !== defi.legacyEventId || liaison.libelle !== defi.libelle)
        throw new Error("Ancre du défi différente de la fermeture du cercle catalogue.");
      resultat = { ancre: liaison.ancre, experience: liaison.experience, ...qualifierPlacementCatalogue(angle, defi.rad) };
    },
    relever() { return structuredClone(resultat); }
  });
}
