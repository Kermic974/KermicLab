import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { sourceHistoriqueConservee } from "./experiences-conservation.mjs";
import { sourceCercleCatalogueConservee } from "./experiences-conservation-cercle-catalogue.mjs";
import { pageProgressionConservee } from "./experiences-conservation-progression.mjs";
import { creerVerificateurAssemblageCercle } from "./experiences-assemblage-cercle.mjs";

const sha = s => createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex");
const progression = "gabarit/jeux/progression.js";
function exiger(v, message) { if (!v) throw new Error("Compatibilité S6 : " + message); }
function cheminsReferences(o, resultat = new Set()) {
  if (!o || typeof o !== "object") return resultat;
  if (typeof o.path === "string" && typeof o.anchor === "string" && typeof o.format === "string") resultat.add(o.path);
  for (const v of Object.values(o)) if (v && typeof v === "object") cheminsReferences(v, resultat);
  return resultat;
}

/** Comparaison technique seulement : ne constitue jamais une autorisation de publication. */
export async function conserverSourcePublication(path, ancien, courant, lireProgression) {
  if (sourceHistoriqueConservee(path, ancien, courant)) return true;
  if (path === "catalogue/trigo-cercle/page.html") return sourceCercleCatalogueConservee(ancien, courant);
  if (/^catalogue\/(?:belote|demineur|echecs|mots-fleches|pendu|poker-texas-holdem)\/page\.html(?![\s\S])/.test(path)) {
    exiger(typeof lireProgression === "function", "archive du module de progression requise.");
    const { avant, apres } = await lireProgression();
    return pageProgressionConservee(path, ancien, courant, avant, apres);
  }
  if (path === "src/ui/main.js") {
    const nouvelle = "const VERSION = '1.4.1';", precedente = "const VERSION = '1.4.0';";
    return courant.split(nouvelle).length === 2 && ancien.split(precedente).length === 2 &&
      sourceHistoriqueConservee(path, ancien, courant.replace(nouvelle, precedente));
  }
  return false;
}

/**
 * Rapprochement réel des sources avec l'annexe figée. Le lecteur impose fichiers
 * réguliers, ascendance Git et limites de chemins. Les fermetures doivent avoir
 * été vérifiées par leur contrôleur ; leur adoption ne remplace pas l'assemblage.
 */
export function creerVerificateurConservationPublication({ revisionHistorique, lecteur,
  verifierAssemblage = creerVerificateurAssemblageCercle({ revisionHistorique, lecteur }) }) {
  exiger(typeof revisionHistorique === "string" && /^[a-f0-9]{40}(?![\s\S])/.test(revisionHistorique), "révision historique exacte requise.");
  exiger(lecteur && [lecteur.lireSourceArchive, lecteur.lireSourceCourante].every(f => typeof f === "function"), "lecteur de dépôt requis.");
  const archivesEntrees = new Map(), conservations = new Map();
  let modulesProgression;
  const lireProgression = () => modulesProgression ||= Promise.all([
    lecteur.lireSourceArchive(progression, revisionHistorique), lecteur.lireSourceCourante(progression)
  ]).then(([avant, apres]) => ({ avant, apres }));
  async function conserver(path, revision) {
    const cle = revision + ":" + path;
    if (!conservations.has(cle)) conservations.set(cle, (async () => {
      const ancien = await lecteur.lireSourceArchive(path, revision), courant = await lecteur.lireSourceCourante(path);
      exiger(await conserverSourcePublication(path, ancien, courant, lireProgression), "contenu ou règle modifiés : " + path);
    })());
    await conservations.get(cle);
  }
  return async ({ objet: o, entreeHistorique: e, fermeture: f, revisionReference = revisionHistorique }) => {
    const m = o?.provenance?.migration;
    exiger(o?.provenance?.type === "legacy-v0" && m?.revision === revisionHistorique && m.slug === e?.id && Array.isArray(e.sources), "périmètre de migration incompatible.");
    exiger(typeof revisionReference === "string" && /^[a-f0-9]{40}(?![\s\S])/.test(revisionReference), "révision de référence exacte requise.");
    const cle = JSON.stringify(e.sources);
    if (!archivesEntrees.has(cle)) archivesEntrees.set(cle, (async () => {
      for (const s of e.sources) exiger(sha(await lecteur.lireSourceArchive(s.path, revisionHistorique)) === s.sha256LF, "archive différente de l'annexe : " + s.path);
    })());
    await archivesEntrees.get(cle);
    if (o.sourceClosure) {
      exiger(f && isDeepStrictEqual(f.reference, o.sourceClosure) && f.lifecycle === "current" && f.adoption?.status === "adopted" &&
        ["es-modules", "standalone-html"].includes(f.kind) && Array.isArray(f.paths) && f.paths.length > 0, "fermeture exacte adoptée requise.");
      if (f.kind === "es-modules") {
        exiger(typeof verifierAssemblage === "function" && await verifierAssemblage(f) === true, "assemblage du livrable non démontré.");
      }
    } else exiger(f === null || f === undefined, "fermeture étrangère à l'expérience.");
    const autorises = new Set([...e.sources.map(s => s.path), ...(f?.paths || [])]);
    const chemins = new Set([...(m.sourcePaths || []), ...cheminsReferences(o), ...(f?.paths || [])]);
    exiger(Array.isArray(m.sourcePaths) && m.sourcePaths.length > 0 && chemins.size > 0, "sources de migration absentes.");
    for (const path of chemins) {
      exiger(autorises.has(path), "source hors périmètre adopté : " + path);
      const revision = e.sources.some(s => s.path === path) ? revisionReference : revisionHistorique;
      await conserver(path, revision);
    }
    return true;
  };
}
