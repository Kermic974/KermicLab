import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import Ajv2020 from "ajv/dist/2020.js";
import { construireIndexExperiences, empreinteDefinitionExperience } from "./experiences-export.mjs";
import { chargerSchemasExperiences } from "./experiences-structure.mjs";

const lireSchema = async p => JSON.parse(await readFile(new URL("../../" + p, import.meta.url), "utf8"));
const ajv = new Ajv2020({ strict: true, strictRequired: false, allErrors: true });
ajv.addSchema(await lireSchema("referentiel/schemas/primitives.schema.json"));
ajv.addSchema(await lireSchema("experiences/schemas/primitives.schema.json"));
const schema = ajv.compile(await lireSchema("experiences/schemas/publication.schema.json"));
const schemaPerimetre = ajv.compile(await lireSchema("experiences/schemas/perimetre-migration.schema.json"));
const schemasExperiences = await chargerSchemasExperiences();
const cle = e => e.kind + ":" + e.id;
const reference = e => e.id + "@" + e.version;
const cleSource = s => JSON.stringify([s.path, s.anchor, s.format]);
const revisionExacte = s => typeof s === "string" && /^[a-f0-9]{40}(?![\s\S])/.test(s);
function exiger(v, message) { if (!v) throw new Error("Manifeste S6 : " + message); }

function sourcesObjet(o, resultat = []) {
  if (!o || typeof o !== "object") return resultat;
  if (typeof o.path === "string" && typeof o.anchor === "string" && typeof o.format === "string") resultat.push(o);
  for (const v of Object.values(o)) if (v && typeof v === "object") sourcesObjet(v, resultat);
  return resultat;
}

function verifierContexte(manifeste, perimetre, experiences, rapportCorpus) {
  exiger(schema(manifeste), "forme invalide.");
  exiger(schemaPerimetre(perimetre) && manifeste.sourceRevision === perimetre.sourceRevision, "annexe incompatible.");
  exiger(experiences instanceof Map, "snapshot canonique incomplet.");
  exiger(rapportCorpus && ["PASS", "WARNING"].includes(rapportCorpus.verdict) && rapportCorpus.errors === 0 &&
    rapportCorpus.objects === experiences.size && Array.isArray(rapportCorpus.issues) &&
    !rapportCorpus.issues.some(i => i.severity === "ERROR"), "corpus non contrôlé ou en erreur.");
}

function resoudreSelection(manifeste, perimetre, experiences) {
  const inventaire = new Map(), entrees = new Set(), unites = new Set();
  for (const e of perimetre.entries) {
    exiger(!inventaire.has(cle(e)), "entrée historique ambiguë : " + cle(e));
    inventaire.set(cle(e), e);
  }
  return manifeste.entries.map(e => {
    const k = cle(e), historique = inventaire.get(k), sourcesPubliees = new Set();
    exiger(!entrees.has(k), "entrée publiée en double : " + k);
    entrees.add(k);
    const selections = e.units.map(u => {
      const r = reference(u.experience), entree = experiences.get(u.experience.id), o = entree?.objet;
      exiger(!unites.has(u.experience.id), "unité affectée plusieurs fois : " + u.experience.id);
      unites.add(u.experience.id);
      exiger(o?.id === u.experience.id && o.version === u.experience.version, "unité absente ou obsolète : " + r);
      exiger(schemasExperiences.get(o.type)?.(o) === true, "définition invalide : " + r);
      exiger((u.mode === "legacy-review" && o.status === "review") || (u.mode === "validated" && o.status === "validated"), "mode incompatible avec le statut : " + r);
      exiger(u.definitionSha256 === empreinteDefinitionExperience(o), "définition différente de celle du manifeste : " + r);
      exiger(u.sourceSignature === entree.signature, "sources différentes de celles du manifeste : " + r);
      if (u.mode === "legacy-review") {
        exiger(historique, "nouvelle entrée sans dérogation historique : " + k);
        const migration = o.provenance?.migration;
        exiger(o.provenance.type === "legacy-v0" && migration?.slug === e.id && migration.revision === perimetre.sourceRevision,
          "rattachement historique incompatible : " + r);
        exiger(o.targets.every(id => historique.allowedTargets.includes(id)), "extension de cible non autorisée : " + r);
      }
      for (const s of sourcesObjet(o)) sourcesPubliees.add(cleSource(s));
      return { unite: u, objet: o, reference: r };
    });
    const exclusions = new Set();
    for (const x of e.exclusions) {
      const s = cleSource(x.source);
      exiger(!exclusions.has(s) && !sourcesPubliees.has(s), "exclusion dupliquée ou déjà publiée : " + s);
      exclusions.add(s);
    }
    return { entree: e, historique, selections };
  });
}

export function verifierPropositionPublication({ manifeste, perimetre, experiences, rapportCorpus }) {
  verifierContexte(manifeste, perimetre, experiences, rapportCorpus);
  exiger(manifeste.adoption.status === "proposed", "statut proposé requis.");
  resoudreSelection(manifeste, perimetre, experiences);
}

/**
 * Contrôle sémantique du manifeste dans un snapshot déjà vérifié du dépôt.
 * Les vérificateurs sont fournis par le contrôleur Git. La proposition lue
 * à son commit d'origine fixe la sélection et les empreintes approuvées.
 * L'absence d'un vérificateur interdit l'export ; aucun fallback n'est ajouté.
 */
export async function controlerPublicationExperiences({ manifeste, perimetre, experiences, cibles, fermetures,
  rapportCorpus, lirePropositionAdoptee, verifierDocument, verifierCompatibilite, verifierCouverture, verifierEvolution }) {
  verifierContexte(manifeste, perimetre, experiences, rapportCorpus);
  exiger([cibles, fermetures].every(m => m instanceof Map), "snapshot canonique incomplet.");
  exiger([lirePropositionAdoptee, verifierDocument, verifierCompatibilite, verifierCouverture].every(f => typeof f === "function"), "vérificateurs de preuves requis.");
  exiger(manifeste.adoption.status === "adopted", "adoption encore proposée.");
  const preuve = await lirePropositionAdoptee(manifeste.adoption.source, manifeste.adoption.revision);
  const { proposition, revisionProposition } = preuve || {};
  exiger(revisionExacte(revisionProposition) && revisionProposition !== manifeste.adoption.revision &&
    schema(proposition) && proposition.adoption.status === "proposed", "proposition archivée non vérifiée.");
  exiger(proposition.formatVersion === manifeste.formatVersion && proposition.sourceRevision === manifeste.sourceRevision &&
    proposition.sourceEvolutionRevision === manifeste.sourceEvolutionRevision &&
    isDeepStrictEqual(proposition.entries, manifeste.entries), "sélection différente de la proposition archivée adoptée.");
  let evolutions = new Map();
  if (proposition.sourceEvolutionRevision !== undefined) {
    exiger(typeof verifierEvolution === "function", "vérification de l'évolution des sources requise.");
    evolutions = await verifierEvolution(proposition.sourceEvolutionRevision, revisionProposition);
    exiger(evolutions instanceof Map && evolutions.size > 0, "évolution des sources non vérifiée.");
    const entrees = new Set(proposition.entries.map(cle));
    exiger([...evolutions.keys()].every(k => entrees.has(k)), "évolution de sources hors sélection.");
  }
  const autorisations = new Map(), references = [];
  for (const { entree: e, historique, selections } of resoudreSelection(proposition, perimetre, experiences)) {
    for (const { unite: u, objet: o, reference: r } of selections) {
      if (u.mode === "legacy-review") {
        exiger(await verifierDocument(u.justification, revisionProposition) === true, "justification non vérifiée : " + r);
        const f = o.sourceClosure ? fermetures.get(reference(o.sourceClosure)) : null;
        // La fermeture adoptée ne suffit pas : le rapprochement avec la source
        // historique et toute extension explicitement adoptée restent obligatoires.
        const revisionReference = evolutions.get(cle(e));
        exiger(await verifierCompatibilite({ objet: o, entreeHistorique: historique, fermeture: f,
          ...(revisionReference === undefined ? {} : { revisionReference }) }) === true, "conservation historique non démontrée : " + r);
        autorisations.set(r, { kind: "legacy-review", definitionSha256: u.definitionSha256, sourceSignature: u.sourceSignature,
          sourceRevision: perimetre.sourceRevision, entry: { kind: e.kind, id: e.id }, allowedTargets: historique.allowedTargets,
          sourcePaths: [...new Set([...historique.sources.map(s => s.path), ...(f?.adoption?.status === "adopted" ? f.paths || [] : [])])] });
      }
      references.push(u.experience);
    }
    for (const x of e.exclusions) {
      const s = cleSource(x.source);
      exiger(await verifierDocument(x.review.source, x.review.revision) === true, "revue d'exclusion non vérifiée : " + s);
    }
  }
  exiger(await verifierCouverture({ entrees: proposition.entries, perimetre, experiences, fermetures,
    revisionInventaires: revisionProposition }) === true, "couverture réelle du lot non démontrée.");
  return construireIndexExperiences({ references, experiences, cibles, fermetures, autorisations });
}
