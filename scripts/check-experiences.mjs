import { readFile, readdir } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chargerSchemasExperiences } from "./lib/experiences-structure.mjs";
import { chargerSchemasReferentiel } from "./lib/referentiel-structure.mjs";
import { typesRelation } from "./lib/referentiel-integrite.mjs";
import { verifierIntegriteExperiences } from "./lib/experiences-integrite.mjs";
import { lireCorpusRevision, lireHistorique } from "./lib/referentiel-historique.mjs";
import { creerLecteurSources, preparerSources } from "./lib/experiences-sources.mjs";
import { creerFermeturesDepot } from "./lib/experiences-fermetures-depot.mjs";
import { creerProfilsDepot } from "./lib/experiences-profils.mjs";
import { cheminsPublication, lireManifestePublication, controlerPublicationDepot } from "./lib/experiences-publication-depot.mjs";
import { creerLecteurPreuvesPublication } from "./lib/experiences-publication-preuves.mjs";
import { serialiserIndexExperiences } from "./lib/experiences-export.mjs";

const decoder = new TextDecoder("utf-8", { fatal: true });
async function* fichiersJson(dossier) {
  let contenu;
  try { contenu = await readdir(dossier, { withFileTypes: true }); }
  catch (e) { if (e.code === "ENOENT") return; throw e; }
  for (const entree of contenu.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
    const chemin = join(dossier, entree.name);
    if (entree.isDirectory()) yield* fichiersJson(chemin);
    else if (entree.name.endsWith(".json")) {
      if (!entree.isFile()) throw new Error("Objet canonique non régulier.");
      yield chemin;
    }
  }
}

async function* lireEntreesExperiences(cwd, revision, signaler) {
  const dossier = "experiences/objets";
  if (revision !== null) {
    yield* (await lireCorpusRevision(cwd, revision, dossier, { avecChemins: true })).values();
    return;
  }
  for await (const path of fichiersJson(join(cwd, dossier))) {
    const e = { location: relative(cwd, path).split(sep).join("/") };
    try { e.objet = JSON.parse(decoder.decode(await readFile(path))); }
    catch { signaler(e, "S6-JSON", "Objet JSON illisible ou invalide."); continue; }
    yield e;
  }
}

async function* lireCibles(cwd, revision) {
  const dossier = "referentiel/objets";
  if (revision !== null) {
    yield* (await lireCorpusRevision(cwd, revision, dossier)).values();
    return;
  }
  const chemins = [];
  for await (const path of fichiersJson(join(cwd, dossier))) chemins.push(path);
  for (let i = 0; i < chemins.length; i += 64)
    yield* await Promise.all(chemins.slice(i, i + 64).map(async path => JSON.parse(decoder.decode(await readFile(path)))));
}

async function analyserExperiences(cwd, options, verifierSansManifeste) {
  const issues = [];
  const entrees = [];
  const signaler = (e, rule, message, severity = "ERROR", pointer = "") =>
    issues.push({ rule, severity, message, location: e.location + pointer });
  const lieuPublication = { location: cheminsPublication.manifeste };
  const cibles = new Map(), fermetures = new Map();
  const revisionDemandee = options.revision ?? null;
  const lecteurArchive = revisionDemandee === null ? null : creerLecteurPreuvesPublication(cwd, revisionDemandee, { archive: true });
  let revision = null;
  if (lecteurArchive) {
    try { revision = await lecteurArchive.instantane(); }
    catch {
      signaler(lieuPublication, "S6-HISTORY", "Révision exacte du dépôt et ancêtre de HEAD requise.");
      return { rapport: rapportExperiences(issues, 0), publication: null, experiences: new Map(), cibles, fermetures, revision };
    }
  }
  let manifeste;
  try { manifeste = await lireManifestePublication(cwd, lecteurArchive); }
  catch { signaler(lieuPublication, "S6-PUBLICATION", "Manifeste JSON illisible ou fichier non régulier."); }
  if (manifeste === undefined && !verifierSansManifeste)
    return { rapport: rapportExperiences(issues, 0), publication: null };

  const schemas = await chargerSchemasExperiences();
  const lecteurDe = options.lecteurDe || ((revision) => creerLecteurSources(cwd, revision, options.adaptateurs));
  const lecteur = lecteurDe(revision);
  try { await creerProfilsDepot(cwd, revision).verifierToutes(); }
  catch { signaler({ location: "experiences/profils.json" }, "S6-SOURCE", "Registre, implémentation ou historique des profils préparés invalide."); }
  try {
    const fermees = await creerFermeturesDepot(cwd, revision).verifierToutes((ref, revisionPreuve) =>
      (revisionPreuve ? lecteurDe(revisionPreuve) : lecteur).document(ref));
    for (const f of fermees) {
      const cle = f.reference.id + "@" + f.reference.version;
      fermetures.set(cle, f);
      if (f.adoption.status !== "adopted")
        signaler({ location: "experiences/fermetures-sources.json#" + cle }, "S6-EVIDENCE-REVIEW",
        "Fermeture préparée proposée : adoption humaine encore requise avant publication.", "WARNING");
    }
  } catch { signaler({ location: "experiences/fermetures-sources.json" }, "S6-SOURCE", "Registre, archive, graphe de dépendances ou code courant de fermeture invalide."); }
  try {
    for await (const e of lireEntreesExperiences(cwd, revision, signaler)) {
      const schema = schemas.get(e.objet?.type);
      if (!schema) { signaler(e, "S6-SCHEMA-TYPE", "Type d’expérience absent ou inconnu."); continue; }
      if (!schema(e.objet)) {
        for (const erreur of schema.errors.filter(e => e.keyword !== "if")) {
          signaler(e, "S6-SCHEMA-FORME", "Contrat JSON Schema non respecté : " + erreur.keyword + ".", "ERROR", "#" + erreur.instancePath);
        }
        continue;
      }
      entrees.push(e);
    }
  } catch { signaler({ location: "experiences/objets" }, "S6-JSON", "Corpus d’expériences illisible."); }
  if (entrees.length) {
    const schemasS4 = await chargerSchemasReferentiel();
    try {
      for await (const o of lireCibles(cwd, revision)) {
        const schema = schemasS4.get(typesRelation.has(o?.type) ? "relation" : o?.type);
        if (!schema || !schema(o) || cibles.has(o.id)) throw new Error("Cible invalide.");
        cibles.set(o.id, o);
      }
    } catch { signaler({ location: "referentiel/objets" }, "S6-CANONICAL", "Corpus S4 illisible, structure invalide ou ID dupliqué."); }
    for (const entree of entrees) await preparerSources(entree, lecteur, signaler);
    let historique = null;
    try {
      const revisions = await (options.historiqueDe || lireHistorique)(cwd, "experiences/objets", revision);
      historique = [];
      for (const etat of revisions) {
        const precedent = new Map();
        const lecteurAncien = lecteurDe(etat.revision);
        for (const [id, objet] of etat) {
          const schema = schemas.get(objet.type);
          if (!schema || !schema(objet)) throw new Error("Objet historique invalide.");
          const ancien = { objet, location: "experiences/objets#" + id };
          await preparerSources(ancien, lecteurAncien, (_e, rule) => {
            if (["S6-SOURCE", "S6-ANSWER"].includes(rule)) throw new Error("Source historique illisible.");
          });
          precedent.set(id, { objet, signature: ancien.signature });
        }
        historique.push(precedent);
      }
    } catch { historique = null; signaler({ location: "experiences/objets" }, "S6-HISTORY", "Historique complet des objets et sources requis."); }
    verifierIntegriteExperiences(entrees, cibles, historique, signaler);
  }
  const experiences = new Map(entrees.map(e => [e.objet.id, e]));
  let publication = null;
  if (manifeste !== undefined) {
    try {
      publication = await controlerPublicationDepot(cwd, { manifeste, cibles, fermetures, lecteurArchive,
        experiences,
        rapportCorpus: rapportExperiences(issues, entrees.length) });
    } catch (e) {
      const message = /^(?:Manifeste S6|Publication S6|Couverture S6 du pilote|Compatibilité S6|Assemblage S6 du cercle|Correspondances S6) :/.test(e?.message)
        ? e.message : "Annexe, manifeste ou preuve Git de publication non vérifié.";
      signaler(lieuPublication, "S6-PUBLICATION", message);
    }
  }
  return { rapport: rapportExperiences(issues, entrees.length), publication, experiences, cibles, fermetures,
    ...(options.releverSelection ? { selection: manifeste?.entries } : {}),
    ...(lecteurArchive ? { revision } : {}) };
}

function rapportExperiences(issues, objects) {
  const champs = ["location", "rule", "severity", "message"];
  const uniques = [...new Map(issues.map(i => [JSON.stringify(i), i])).values()];
  uniques.sort((a, b) => {
    for (const c of champs) if (a[c] !== b[c]) return a[c] < b[c] ? -1 : 1;
    return 0;
  });
  const errors = uniques.filter(i => i.severity === "ERROR").length;
  const warnings = uniques.length - errors;
  return { specificationVersion: "1.0.0", verdict: errors ? "ERROR" : warnings ? "WARNING" : "PASS", errors, warnings, objects, issues: uniques };
}

export async function verifierExperiences(cwd = process.cwd(), options = {}) {
  return (await analyserExperiences(cwd, options, true)).rapport;
}

/** Conserve les objets préparés et leur rapport dans le même instantané de contrôle. */
export function lireCorpusExperiencesControle(cwd, options = {}) {
  return analyserExperiences(cwd, options, true);
}

export async function preparerPublicationExperiences(cwd) {
  const { rapport, publication, selection = [], fermetures = new Map() } = await analyserExperiences(cwd, { releverSelection: true }, false);
  if (rapport.errors) {
    const details = rapport.issues.filter(i => i.severity === "ERROR").map(i => i.rule + " " + i.location + " — " + i.message);
    throw new Error("Publication S6 refusée.\n" + details.join("\n"));
  }
  const exportPublication = publication === null ? null : {
    index: serialiserIndexExperiences(publication.index),
    correspondances: serialiserIndexExperiences(publication.correspondances)
  };
  return { publication: exportPublication, selection, fermetures };
}

export async function construirePublicationExperiences(cwd) {
  return (await preparerPublicationExperiences(cwd)).publication;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length > 1 || args.some(a => a !== "--json")) {
    console.error("Usage : npm run check:experiences -- [--json]");
    process.exitCode = 2;
  } else {
    const r = await verifierExperiences();
    console.log(args.includes("--json") ? JSON.stringify(r, null, 2) : r.verdict + " (" + r.errors + " erreurs, " + r.warnings + " avertissements, " + r.objects + " objets)\n" +
      r.issues.map(i => i.severity + " " + i.rule + " " + i.location + " — " + i.message).join("\n"));
    process.exitCode = r.errors ? 1 : 0;
  }
}
