#!/usr/bin/env node
// Auditeur qualité (ADR 0050, branche D) : contrôles au build des contenus exposés par les agents. Fiches métiers :
// aucun terme stéréotypé (erreur) ; métiers sans source ONISEP ni ROME (information). Code de sortie 1 en cas d'erreur.
import { readFile } from "node:fs/promises";
import { auditerMetiers } from "../web/metiers.js";

export async function controlerQualite(base = new URL("../", import.meta.url)) {
  const metiers = JSON.parse(await readFile(new URL("referentiel/metiers-v0.json", base), "utf8"));
  return auditerMetiers(metiers);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { erreurs, avertissements } = await controlerQualite();
  for (const e of erreurs) console.error(`ERREUR ${e}`);
  console.log(erreurs.length ? `FAIL (${erreurs.length} erreur(s))` : `Auditeur qualité OK : aucun terme stéréotypé ; ${avertissements.length} métier(s) sans source ONISEP ni ROME (information).`);
  process.exitCode = erreurs.length ? 1 : 0;
}
