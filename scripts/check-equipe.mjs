#!/usr/bin/env node
// Contrôle de l'équipe professorale (ADR 0047) : schéma de chaque fiche, cohérence (web/equipe-professorale.js),
// textes présents dans toutes les langues, portrait présent et léger. Code de sortie 1 en cas d'erreur.
import { readdir, readFile, stat } from "node:fs/promises";
import Ajv2020 from "ajv/dist/2020.js";
import { TAILLE_MAX_PORTRAIT, verifierFiches } from "../web/equipe-professorale.js";

const racine = new URL("../", import.meta.url);
const DOSSIER = "referentiel/equipe-professorale/";

/** Fiches de l'équipe, triées par nom de fichier ; le nom du fichier est l'identifiant. */
export async function lireFiches(base = racine) {
  const noms = (await readdir(new URL(DOSSIER, base))).filter((n) => n.endsWith(".json")).sort();
  return Promise.all(noms.map(async (nom) => ({ nom, fiche: JSON.parse(await readFile(new URL(DOSSIER + nom, base), "utf8")) })));
}

export async function controlerEquipe(base = racine) {
  const erreurs = [];
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const valider = ajv.compile(JSON.parse(await readFile(new URL("referentiel/equipe-professorale.schema.json", base), "utf8")));
  const lues = await lireFiches(base);
  for (const { nom, fiche } of lues) {
    if (!valider(fiche)) for (const e of valider.errors) erreurs.push(`${nom} : ${e.instancePath || "/"} ${e.message}`);
    if (`${fiche.id}.json` !== nom) erreurs.push(`${nom} : le fichier doit s'appeler ${fiche.id}.json`);
  }
  const fiches = lues.map((l) => l.fiche);
  erreurs.push(...verifierFiches(fiches));
  const langues = (await readdir(new URL("web/i18n/", base))).filter((f) => f.endsWith(".json"));
  for (const langue of langues) {
    const textes = JSON.parse(await readFile(new URL(`web/i18n/${langue}`, base), "utf8"));
    for (const f of fiches) if (!textes[f.accroche_cle_i18n]) erreurs.push(`${f.id} : texte ${f.accroche_cle_i18n} absent de ${langue}`);
  }
  for (const f of fiches) {
    const fichier = f.portrait?.fichier;
    if (!fichier) continue;
    try {
      const { size } = await stat(new URL(`web/${fichier}`, base));
      const max = TAILLE_MAX_PORTRAIT[fichier.split(".").pop()];
      if (size > max) erreurs.push(`${f.id} : portrait de ${size} octets, ${max} au plus`);
    } catch {
      erreurs.push(`${f.id} : portrait web/${fichier} introuvable`);
    }
  }
  return { fiches: fiches.length, erreurs };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { fiches, erreurs } = await controlerEquipe();
  for (const e of erreurs) console.error(`ERREUR ${e}`);
  console.log(erreurs.length ? `FAIL (${erreurs.length} erreur(s), ${fiches} fiche(s))` : `Équipe professorale OK (${fiches} fiches)`);
  process.exitCode = erreurs.length ? 1 : 0;
}
