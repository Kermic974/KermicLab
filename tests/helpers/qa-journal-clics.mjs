import { performance } from "node:perf_hooks";

// Identifiants de cas fixes uniquement. Jamais de texte saisi, URL, jeton ni session.
const identifiant = /^[A-Z0-9][A-Z0-9_-]{1,39}$/u;
export function journalClicsQA({ parcours, maintenant = () => performance.now() }) {
  if (!identifiant.test(parcours ?? "")) throw new TypeError("Code de parcours requis");
  const depart = maintenant(), clics = [];
  let enCours = false;
  const duree = (fin, debut) => Math.round(Math.max(0, fin - debut));
  return {
    async clic({ code, cliquer, attendre }) {
      if (!identifiant.test(code ?? "")) throw new TypeError("Code de clic requis");
      if (typeof cliquer !== "function" || typeof attendre !== "function") throw new TypeError("Clic et repère observable requis");
      if (enCours) throw new Error("Un seul clic mesuré à la fois");
      enCours = true;
      const t0 = maintenant();
      let tClic, resultat = "echec-clic";
      try {
        await cliquer();
        tClic = maintenant();
        resultat = "echec-attente";
        const pret = await attendre();
        if (pret === false) throw new Error("Repère attendu non atteint");
        resultat = "passe";
      } finally {
        const tFin = maintenant();
        clics.push({ numero: clics.length + 1, code, debutMs: duree(t0, depart),
          actionMs: tClic === undefined ? null : duree(tClic, t0),
          versRepereMs: resultat === "passe" ? duree(tFin, t0) : null,
          observationMs: duree(tFin, t0), resultat });
        enCours = false;
      }
    },
    rapport() {
      if (enCours) throw new Error("Mesure encore en cours");
      return { parcours, dureeParcoursMs: duree(maintenant(), depart), clics: clics.map(c => ({ ...c })) };
    },
  };
}

export function mesuresComparables(valeurs) {
  if (!Array.isArray(valeurs) || valeurs.length < 3 || valeurs.some(x => !Number.isFinite(x) || x < 0)) {
    throw new TypeError("Trois mesures comparables au minimum");
  }
  const v = [...valeurs].sort((a, b) => a - b);
  const mid = Math.floor(v.length / 2);
  return { essais: v.length, min: v[0], mediane: v.length % 2 ? v[mid] : (v[mid-1]+v[mid])/2, max: v.at(-1) };
}
