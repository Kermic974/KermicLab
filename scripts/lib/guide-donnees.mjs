// Données de Lia, guide d'expédition (V3, ADR 0046), calculées au build et embarquées dans le Worker
// (worker/src/generated/guide-donnees.js) : destinations métiers et repères nationaux par notion, avec leurs sources.
// Fonctions pures et déterministes : mêmes fichiers du référentiel, mêmes données.

/** Métiers proposés au plus par notion (« À quoi ça sert ? »). */
export const MAX_METIERS = 3;
const PALIERS = { fort: 2, moyen: 1, faible: 0 };
const relue = (statut) => statut !== "proposition";
const compareFr = (a, b) => a.localeCompare(b, "fr", { sensitivity: "base" });

/** Identifiant de source lisible et stable (sert aussi au trophée Enquêteur côté appareil). */
export const slugSource = (texte) => String(texte).replace(/œ/g, "oe").replace(/Œ/g, "OE").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

/**
 * Pour chaque notion du catalogue (slug), les métiers qui s'appuient sur une discipline qui la travaille.
 * Ordre : correspondances relues d'abord (métier → disciplines, puis discipline → notions), perspectives de recrutement
 * (BMO) les plus fortes, puis nom. `proposition` : au moins une des deux correspondances n'est pas encore relue.
 */
export function destinationsParNotion(donnees, projection, { max = MAX_METIERS } = {}) {
  const slugDe = new Map(Object.entries(projection.notions ?? {}).map(([slug, id]) => [id, slug]));
  const disciplines = new Map(donnees.disciplines.map((d) => [d.id, d]));
  const candidats = new Map();
  for (const m of donnees.metiers) {
    for (const idDiscipline of m.disciplines ?? []) {
      const d = disciplines.get(idDiscipline);
      if (!d) continue;
      for (const notion of d.notions ?? []) {
        const slug = slugDe.get(notion);
        if (!slug) continue;
        const score = Number(relue(m.correspondance)) + Number(relue(d.correspondance));
        const liste = candidats.get(slug) ?? new Map();
        const avant = liste.get(m.id);
        if (!avant || score > avant.score) liste.set(m.id, { m, d, score });
        candidats.set(slug, liste);
      }
    }
  }
  const sortie = {};
  for (const slug of [...candidats.keys()].sort(compareFr)) {
    sortie[slug] = [...candidats.get(slug).values()]
      .sort((a, b) => b.score - a.score || (PALIERS[b.m.perspectives?.palier] ?? -1) - (PALIERS[a.m.perspectives?.palier] ?? -1)
        || compareFr(a.m.nom, b.m.nom) || compareFr(a.m.id, b.m.id))
      .slice(0, max)
      .map(({ m, d, score }) => ({
        id: m.id, nom: m.nom, discipline: d.nom, ...(m.gestes?.[0] ? { geste: m.gestes[0] } : {}), proposition: score < 2
      }));
  }
  return sortie;
}

/** Sources citées par une carte de destination : celles du référentiel des métiers (ONISEP, France Travail). */
export function sourcesMetiers(donnees) {
  return (donnees.sources ?? []).map((s) => ({ id: slugSource(`${s.producteur}-${s.nom}`), producteur: s.producteur, nom: s.nom, licence: s.licence, date: s.date, url: s.url }));
}

/**
 * Repères nationaux (ADR 0044) par notion, avec la source du jeu DEPP de leur niveau (CP à CM2) : même calcul que
 * dist/reperes-nationaux.json, plus l'adresse du jeu, pour que Lia cite exactement la donnée affichée.
 */
export function reperesAvecSources(publie, evaluationsSource) {
  const jeux = new Map((evaluationsSource?.jeux ?? []).map((j) => [j.id, j.url]));
  const reperes = {};
  for (const [notion, r] of Object.entries(publie.reperes ?? {})) {
    const jeu = `fr-en-evaluations_nationales_${String(r.niveau).toLowerCase()}_region`;
    const url = jeux.get(jeu);
    if (!url) continue;
    reperes[notion] = {
      ...r, proposition: publie.statut === "proposition",
      source: { id: slugSource(`depp-${jeu}`), producteur: "DEPP", nom: `Évaluations nationales Repères ${r.niveau}`, licence: publie.licence, date: evaluationsSource.extrait_le, url }
    };
  }
  return reperes;
}
