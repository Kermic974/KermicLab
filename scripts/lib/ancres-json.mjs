import { isDeepStrictEqual } from "node:util";

const formats = { experienceId: /^[a-zA-Z][a-zA-Z0-9._:-]*(?![\s\S])/, legacyEventId: /^[a-z0-9][a-z0-9-]{0,39}(?![\s\S])/,
  legacyStorageId: /^[a-z0-9]+(?:-[a-z0-9]+)*\/(?:0|[1-9][0-9]{0,3})(?![\s\S])/ };
export const estChampAncre = cle => Object.hasOwn(formats, cle);
export function valeurAncreValide(cle, valeur) { return typeof valeur === "string" && formats[cle]?.test(valeur); }

/** Exception précise : seulement AJOUTER des métadonnées techniques ; aucun déplacement, retrait ou changement. */
export function seulementAjoutsAncresJSON(avant, apres) {
  try {
    const a = typeof avant === "string" ? JSON.parse(avant) : avant;
    const b = typeof apres === "string" ? JSON.parse(apres) : apres;
    let ajouts = 0;
    function comparer(x, y) {
      if (Array.isArray(x)) return Array.isArray(y) && x.length === y.length && x.every((v, i) => comparer(v, y[i]));
      if (x !== null && typeof x === "object") {
        if (y === null || typeof y !== "object" || Array.isArray(y)) return false;
        for (const k of Object.keys(x)) if (!Object.hasOwn(y, k) || !comparer(x[k], y[k])) return false;
        for (const k of Object.keys(y)) if (!Object.hasOwn(x, k)) {
          if (!estChampAncre(k) || !valeurAncreValide(k, y[k])) return false;
          ajouts++;
        }
        return true;
      }
      return isDeepStrictEqual(x, y);
    }
    return comparer(a, b) && ajouts > 0;
  } catch { return false; }
}
