import { readFile } from "node:fs/promises";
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
function exiger(v, message) { if (!v) throw new Error("Manifeste S6 : " + message); }

function sourcesObjet(o, resultat = []) {
  if (!o || typeof o !== "object") return resultat;
  if (typeof o.path === "string" && typeof o.anchor === "string" && typeof o.format === "string") resultat.push(o);
  for (const v of Object.values(o)) if (v && typeof v === "object") sourcesObjet(v, resultat);
  return resultat;
}

/**
 * Contrôle sémantique du manifeste dans un snapshot déjà vérifié du dépôt.
 * Les trois vérificateurs sont des implémentations internes du contrôleur Git,
 * jamais des options déclarées dans le manifeste. Ils doivent confirmer les
 * documents archivés, la conservation réelle et l'inventaire complet du lot.
 * L'absence d'un vérificateur interdit l'export ; aucun fallback n'est ajouté.
 */
export async function controlerPublicationExperiences({ manifeste, perimetre, experiences, cibles, fermetures,
  rapportCorpus, verifierDocument, verifierCompatibilite, verifierCouverture }) {
  exiger(schema(manifeste), "forme invalide.");
  exiger(schemaPerimetre(perimetre) && manifeste.sourceRevision === perimetre.sourceRevision, "annexe incompatible.");
  exiger([experiences, cibles, fermetures].every(m => m instanceof Map), "snapshot canonique incomplet.");
  exiger(rapportCorpus && ["PASS", "WARNING"].includes(rapportCorpus.verdict) && rapportCorpus.errors === 0 &&
    rapportCorpus.objects === experiences.size && Array.isArray(rapportCorpus.issues) &&
    !rapportCorpus.issues.some(i => i.severity === "ERROR"), "corpus non contrôlé ou en erreur.");
  exiger([verifierDocument, verifierCompatibilite, verifierCouverture].every(f => typeof f === "function"), "vérificateurs de preuves requis.");
  exiger(manifeste.adoption.status === "adopted", "adoption encore proposée.");
  exiger(await verifierDocument(manifeste.adoption.source, manifeste.adoption.revision) === true, "preuve d'adoption non vérifiée.");
  const inventaire = new Map();
  for (const e of perimetre.entries) {
    exiger(!inventaire.has(cle(e)), "entrée historique ambiguë : " + cle(e));
    inventaire.set(cle(e), e);
  }
  const entrees = new Set(), unites = new Set(), autorisations = new Map(), references = [];
  for (const e of manifeste.entries) {
    const k = cle(e), historique = inventaire.get(k);
    exiger(!entrees.has(k), "entrée publiée en double : " + k); entrees.add(k);
    const sourcesPubliees = new Set();
    for (const u of e.units) {
      const r = reference(u.experience), entree = experiences.get(u.experience.id), o = entree?.objet;
      exiger(!unites.has(u.experience.id), "unité affectée plusieurs fois : " + u.experience.id); unites.add(u.experience.id);
      exiger(o?.id === u.experience.id && o.version === u.experience.version, "unité absente ou obsolète : " + r);
      exiger(schemasExperiences.get(o.type)?.(o) === true, "définition invalide : " + r);
      exiger((u.mode === "legacy-review" && o.status === "review") || (u.mode === "validated" && o.status === "validated"), "mode incompatible avec le statut : " + r);
      if (u.mode === "legacy-review") {
        exiger(historique, "nouvelle entrée sans dérogation historique : " + k);
        exiger(await verifierDocument(u.justification, manifeste.adoption.revision) === true, "justification non vérifiée : " + r);
        const f = o.sourceClosure ? fermetures.get(reference(o.sourceClosure)) : null;
        // La fermeture adoptée ne suffit pas : le rapprochement avec la source
        // historique et toute extension explicitement adoptée restent obligatoires.
        exiger(await verifierCompatibilite({ objet: o, entreeHistorique: historique, fermeture: f }) === true, "conservation historique non démontrée : " + r);
        autorisations.set(r, { kind: "legacy-review", definitionSha256: empreinteDefinitionExperience(o), sourceSignature: entree.signature,
          sourceRevision: perimetre.sourceRevision, entry: { kind: e.kind, id: e.id }, allowedTargets: historique.allowedTargets,
          sourcePaths: [...new Set([...historique.sources.map(s => s.path), ...(f?.adoption?.status === "adopted" ? f.paths || [] : [])])] });
      }
      for (const s of sourcesObjet(o)) sourcesPubliees.add(cleSource(s));
      references.push(u.experience);
    }
    const exclusions = new Set();
    for (const x of e.exclusions) {
      const s = cleSource(x.source);
      exiger(!exclusions.has(s) && !sourcesPubliees.has(s), "exclusion dupliquée ou déjà publiée : " + s);
      exclusions.add(s);
      exiger(await verifierDocument(x.review.source, x.review.revision) === true, "revue d'exclusion non vérifiée : " + s);
    }
  }
  exiger(await verifierCouverture({ entrees: manifeste.entries, perimetre, experiences, fermetures,
    revisionInventaires: manifeste.adoption.revision }) === true, "couverture réelle du lot non démontrée.");
  return construireIndexExperiences({ references, experiences, cibles, fermetures, autorisations });
}
