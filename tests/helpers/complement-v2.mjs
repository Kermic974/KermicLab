import assert from "node:assert/strict";

// Extrait fictif de recette : ni vraie page ni source à ouvrir.
export const COMPLEMENT_V2 = {
  reponse: "Une part parmi huit représente un huitième. <b>Texte brut</b>",
  citations: [{
    id: "parts", titre: "Atelier de partage", editeur: "Éditeur fictif",
    url: "https://sources-recette.example.org/fractions", consulteeLe: "2026-12-01T00:00:00.000Z",
  }],
};

// Vérifier les valeurs complètes réellement stockées, pas la présence d'un fragment d'URL.
export async function verifierComplementNonConserve(page) {
  const traces = await page.evaluate(() => [
    ...Object.values(sessionStorage), ...Object.values(localStorage),
  ]);
  const valeurs = new Set([
    COMPLEMENT_V2.reponse,
    ...COMPLEMENT_V2.citations.flatMap(({ titre, url }) => [titre, url]),
  ]);
  function contientComplement(v) {
    if (typeof v === "string") return valeurs.has(v);
    return v !== null && typeof v === "object" &&
      (Object.hasOwn(v, "complementV2") || Object.values(v).some(contientComplement));
  }
  for (const trace of traces) {
    let valeur = trace;
    try { valeur = JSON.parse(trace); } catch { /* certaines préférences sont du texte brut */ }
    assert.equal(contientComplement(valeur), false, "le complément cité ne doit pas être stocké");
  }
}
