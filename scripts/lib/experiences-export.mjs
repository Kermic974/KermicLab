import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { canonique } from "./experiences-integrite.mjs";
import { chargerSchemasExperiences, typesExperience } from "./experiences-structure.mjs";

const schemas = await chargerSchemasExperiences();

const cle = r => r.id + "@" + r.version;
const sha = s => createHash("sha256").update(s).digest("hex");
const ciblePedagogique = o => o && ["notion", "microskill", "skill"].includes(o.type);
function exiger(v, message) { if (!v) throw new Error("Publication S6 : " + message); }
function reference(r) {
  exiger(r && typeof r === "object" && !Array.isArray(r) &&
    Object.keys(r).length === 2 && Object.hasOwn(r, "id") && Object.hasOwn(r, "version") &&
    typeof r.id === "string" && /^experience\.[a-z0-9]+(?:-[a-z0-9]+)*\.[a-z0-9]+(?:-[a-z0-9]+)*(?![\s\S])/.test(r.id) &&
    Number.isSafeInteger(r.version) && r.version > 0, "référence exacte requise.");
  return cle(r);
}

export const empreinteDefinitionExperience = objet => sha(JSON.stringify(canonique(objet)));

/**
 * Résolution et projection de publication, après contrôle du corpus et des preuves.
 * Les Map sont un contexte interne construit par le contrôleur du dépôt : elles
 * ne doivent jamais être désérialisées depuis le manifeste ou une requête client.
 * Une autorisation historique lie définition, sources et périmètre exacts. Cette
 * fonction ne collecte pas de preuve humaine et n'adopte aucune proposition.
 */
export function construireIndexExperiences({ references, experiences, cibles, autorisations, fermetures }) {
  exiger(Array.isArray(references) && [experiences, cibles, autorisations, fermetures].every(m => m instanceof Map), "contexte de dépôt incomplet.");
  const selection = new Map();
  for (const ref of references) {
    const k = reference(ref);
    exiger(!selection.has(k), "référence publiée en double : " + k);
    const entree = experiences.get(ref.id), o = entree?.objet;
    exiger(o && o.id === ref.id && o.version === ref.version, "révision absente ou obsolète : " + k);
    exiger(typeof entree.signature === "string" && entree.signature.length > 0, "sources non contrôlées : " + k);
    exiger(typesExperience.includes(o.type) && ["review", "validated"].includes(o.status), "statut ou type non publiable : " + k);
    exiger(schemas.get(o.type)(o), "définition canonique invalide : " + k);
    if (o.status === "validated") exiger(entree.revueValide === true && entree.accessibiliteValide === true, "preuves de validation absentes : " + k);
    exiger(Array.isArray(o.targets) && o.targets.length > 0 && new Set(o.targets).size === o.targets.length, "cibles invalides : " + k);
    for (const id of o.targets) {
      const cible = cibles.get(id);
      exiger(cible?.id === id && ciblePedagogique(cible) && ["review", "validated"].includes(cible.status), "cible non publiable : " + id);
      exiger(o.status !== "validated" || cible.status === "validated", "cible non validée : " + id);
    }
    if (o.sourceClosure) {
      const f = fermetures.get(cle(o.sourceClosure));
      exiger(f && isDeepStrictEqual(f.reference, o.sourceClosure) && f.lifecycle === "current" && f.adoption?.status === "adopted", "fermeture non adoptée ou archivée : " + k);
    }
    if (o.status === "review") {
      const a = autorisations.get(k), migration = o.provenance?.migration;
      exiger(a && a.kind === "legacy-review" && migration && o.provenance.type === "legacy-v0", "dérogation historique absente : " + k);
      exiger(a.definitionSha256 === empreinteDefinitionExperience(o) && a.sourceSignature === entree.signature,
        "dérogation périmée pour la définition ou ses sources : " + k);
      exiger(migration.revision === a.sourceRevision && migration.slug === a.entry.id && ["fiche", "lab"].includes(a.entry.kind), "périmètre historique incompatible : " + k);
      exiger(Array.isArray(a.allowedTargets) && o.targets.every(t => a.allowedTargets.includes(t)), "extension de cible non autorisée : " + k);
      exiger(Array.isArray(a.sourcePaths) && Array.isArray(migration.sourcePaths) && migration.sourcePaths.length > 0 &&
        migration.sourcePaths.every(p => a.sourcePaths.includes(p)), "extension de source non autorisée : " + k);
    }
    selection.set(k, o);
  }
  // Aucune fermeture implicite : une composition ou variante ne publie pas
  // silencieusement un enfant draft, obsolète ou omis du manifeste.
  for (const [k, o] of selection) {
    for (const ref of [...(o.components || []), ...(o.variantOf ? [o.variantOf] : [])])
      exiger(selection.has(reference(ref)), "dépendance non publiée : " + k + " → " + cle(ref));
  }
  const objets = [...selection.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0).map(canonique);
  const families = Object.fromEntries(typesExperience.map(type => [type, objets.filter(o => o.type === type).length]));
  // La copie canonique détache le résultat du corpus du contrôleur.
  return { formatVersion: 1, families, experiences: objets };
}

export function serialiserIndexExperiences(index) {
  return JSON.stringify(canonique(index)) + "\n";
}
