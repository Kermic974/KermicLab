/** Les délais mesurés varient ; le reste de la réponse reste comparé strictement. */
export function sansDureesDiagnosticLia(donnees) {
  const diagnostic = donnees?.llm?.diagnostic;
  if (!diagnostic) return donnees;
  const { dureeMs: _duree, etapes, ...reste } = diagnostic;
  return { ...donnees, llm: { ...donnees.llm, diagnostic: {
    ...reste,
    etapes: etapes.map(({ dureeMs: _dureeEtape, ...etape }) => etape)
  } } };
}
