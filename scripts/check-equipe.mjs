#!/usr/bin/env node
// Contrôle de l'équipe professorale (ADR 0047) : schéma de chaque fiche, cohérence (web/equipe-professorale.js),
// textes présents dans toutes les langues, portrait présent et léger. Code de sortie 1 en cas d'erreur.
import { readdir, readFile, stat } from "node:fs/promises";
import Ajv2020 from "ajv/dist/2020.js";
import { TAILLE_MAX_PORTRAIT, verifierFiches } from "../web/equipe-professorale.js";
import { TAILLE_MAX_PORTRAIT_AGENT, absentsDeLaCartographie, verifierAgents } from "../web/agents.js";

const racine = new URL("../", import.meta.url);
const DOSSIER = "referentiel/equipe-professorale/";

/** Fiches de l'équipe, triées par nom de fichier ; le nom du fichier est l'identifiant. */
export async function lireFiches(base = racine) {
  const noms = (await readdir(new URL(DOSSIER, base))).filter((n) => n.endsWith(".json")).sort();
  return Promise.all(noms.map(async (nom) => ({ nom, fiche: JSON.parse(await readFile(new URL(DOSSIER + nom, base), "utf8")) })));
}

/** Fiches des autres agents (referentiel/agents/, sprint « Lia et l'équipe »), triées par nom de fichier. */
export async function lireFichesAgents(base = racine) {
  const noms = (await readdir(new URL("referentiel/agents/", base))).filter((n) => n.endsWith(".json")).sort();
  return Promise.all(noms.map(async (nom) => ({ nom, fiche: JSON.parse(await readFile(new URL(`referentiel/agents/${nom}`, base), "utf8")) })));
}

/** Contrôle des agents : schéma, cohérence (web/agents.js), accroches dans toutes les langues, portraits légers. */
export async function controlerAgents(base = racine) {
  const erreurs = [];
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const valider = ajv.compile(JSON.parse(await readFile(new URL("referentiel/agents.schema.json", base), "utf8")));
  const lues = await lireFichesAgents(base);
  for (const { nom, fiche } of lues) {
    if (!valider(fiche)) for (const e of valider.errors) erreurs.push(`agents/${nom} : ${e.instancePath || "/"} ${e.message}`);
    if (`${fiche.id}.json` !== nom) erreurs.push(`agents/${nom} : le fichier doit s'appeler ${fiche.id}.json`);
  }
  const fiches = lues.map((l) => l.fiche);
  erreurs.push(...verifierAgents(fiches));
  // Activation (ADR 0050 §8) : un agent actif dont la validation humaine est requise doit figurer, par son
  // identifiant entre accents graves, dans docs/actions-manuelles.md (sinon la validation serait oubliée).
  const actions = await readFile(new URL("docs/actions-manuelles.md", base), "utf8");
  for (const f of fiches) if (f.validation_requise && !actions.includes(`\`${f.id}\``)) erreurs.push(`${f.id} : validation requise absente de docs/actions-manuelles.md`);
  // Cartographie « KermicLab v4 » (ADR 0050) : chaque agent du document est repris par une fiche, chaque sphère a un agent.
  const v4 = JSON.parse(await readFile(new URL("referentiel/ontologie/agents-v4.json", base), "utf8")).agents;
  for (const id of absentsDeLaCartographie(fiches, v4)) erreurs.push(`cartographie v4 : ${id} repris par aucune fiche`);
  const spheres = JSON.parse(await readFile(new URL("referentiel/ontologie/spheres.json", base), "utf8")).spheres.map((x) => x.id);
  for (const sphere of spheres) if (sphere !== "professeurs" && !fiches.some((f) => f.sphere === sphere)) erreurs.push(`sphère ${sphere} sans agent`);
  const langues = (await readdir(new URL("web/i18n/", base))).filter((f) => f.endsWith(".json"));
  for (const langue of langues) {
    const textes = JSON.parse(await readFile(new URL(`web/i18n/${langue}`, base), "utf8"));
    for (const f of fiches) if (!textes[f.accroche_cle_i18n]) erreurs.push(`${f.id} : texte ${f.accroche_cle_i18n} absent de ${langue}`);
  }
  for (const f of fiches) {
    try {
      const { size } = await stat(new URL(`web/${f.portrait.fichier}`, base));
      const max = TAILLE_MAX_PORTRAIT_AGENT[f.portrait.fichier.split(".").pop()];
      if (size > max) erreurs.push(`${f.id} : portrait de ${size} octets, ${max} au plus`);
    } catch {
      erreurs.push(`${f.id} : portrait web/${f.portrait?.fichier} introuvable`);
    }
  }
  return { fiches: fiches.length, erreurs };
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
  const { fiches, erreurs: e1 } = await controlerEquipe();
  const { fiches: agents, erreurs: e2 } = await controlerAgents();
  const erreurs = [...e1, ...e2];
  for (const e of erreurs) console.error(`ERREUR ${e}`);
  console.log(erreurs.length ? `FAIL (${erreurs.length} erreur(s), ${fiches} fiche(s), ${agents} agent(s))` : `Équipe professorale OK (${fiches} fiches) ; agents OK (${agents} fiches)`);
  process.exitCode = erreurs.length ? 1 : 0;
}
