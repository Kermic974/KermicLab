import { isDeepStrictEqual } from "node:util";
import { canonique } from "./experiences-integrite.mjs";

// Les références exactes et les données de rattachement restent dans les
// inventaires. Seule leur correspondance avec l'annexe est définie ici.
const inventaires = new Map([
  ["json", { kind: "fiche" }],
  ["solaire", { kind: "lab", id: "systeme-solaire" }],
  ["cercle-autonome", { kind: "fiche", id: "trigo-cercle", fermeture: true }],
  ["cercle-catalogue", { kind: "fiche", id: "trigo-cercle", fermeture: true }],
  ["2048", { kind: "fiche", id: "2048", fermeture: true }],
  ["echecs", { kind: "fiche", id: "echecs", fermeture: true }]
]);
const chemin = nom => "docs/experiences/inventaire-pilote-" + nom + "-s6.json";
const chemins = new Set([...inventaires.keys()].map(chemin));
const normaliser = s => s.replace(/\r\n/g, "\n");
const cleEntree = ({ kind, id }) => kind + ":" + id;
const ref = ({ id, version }) => id + "@" + version;
const lieuPilote = "experiences/objets/pilote/";
const revisionExacte = s => typeof s === "string" && /^[a-f0-9]{40}(?![\s\S])/.test(s);
function exiger(v, message) { if (!v) throw new Error("Couverture S6 du pilote : " + message); }
export const estInventairePilote = path => chemins.has(path);
export const estDefinitionPilote = entree => entree?.location?.startsWith(lieuPilote) === true;

function verifierUniteInventoriee(unite, { slug, sourceRevision, sourceClosure }, experiences) {
  const { id, version } = unite.experience ?? unite;
  exiger(typeof id === "string" && Number.isSafeInteger(version) && version > 0, "référence d'inventaire invalide.");
  const entree = experiences.get(id), o = entree?.objet;
  exiger(estDefinitionPilote(entree) && o?.id === id && o.version === version,
    "définition du pilote absente ou obsolète : " + id + "@" + version);
  const m = o.provenance?.migration;
  exiger(o.provenance?.type === "legacy-v0" && m?.slug === slug && m.revision === sourceRevision &&
    isDeepStrictEqual(o.sourceClosure, sourceClosure), "rattachement canonique incompatible : " + id);
  exiger((unite.type === undefined || unite.type === o.type) &&
    (unite.sources === undefined || isDeepStrictEqual(canonique(unite.sources), canonique(o.sources ?? []))) &&
    (unite.targets === undefined || isDeepStrictEqual(unite.targets, o.targets)), "contenu différent de l'inventaire : " + id);
  return { id, version };
}

/**
 * Couverture globale du lot pilote uniquement. Les inventaires de ce lot
 * n'attestent aucune exclusion unitaire. Le contrôle n'accorde aucun droit de
 * publication, et la révision probante lui est fournie par le contrôleur Git.
 */
export function creerVerificateurCouverturePilote({ lecteur }) {
  exiger(typeof lecteur?.lireInventairePilote === "function", "lecteur d'inventaires Git requis.");
  return async ({ entrees, perimetre, experiences, fermetures, revisionInventaires }) => {
    exiger(revisionExacte(revisionInventaires), "révision exacte des inventaires requise.");
    exiger(Array.isArray(entrees) && Array.isArray(perimetre?.entries) &&
      [experiences, fermetures].every(m => m instanceof Map), "contexte de couverture incomplet.");
    const annexe = new Map(perimetre.entries.map(e => [cleEntree(e), e]));
    const attendus = new Map(), affectations = new Map();
    for (const [nom, { kind, id, fermeture }] of inventaires) {
      const path = chemin(nom), texte = await lecteur.lireInventairePilote(path, revisionInventaires);
      exiger(normaliser(await lecteur.lireInventairePilote(path)) === normaliser(texte),
        "inventaire courant différent de sa révision de preuve : " + path);
      const inventaire = JSON.parse(texte);
      const { sourceRevision, sourceClosure, preparedRevision } = inventaire;
      exiger(sourceRevision === perimetre.sourceRevision && revisionExacte(sourceRevision), "révision historique incohérente : " + path);
      const unites = fermeture ? inventaire.definitions : inventaire.units;
      exiger(Array.isArray(unites) && unites.length > 0, "inventaire d'unités absent : " + path);
      if (fermeture) {
        const f = sourceClosure && fermetures.get(ref(sourceClosure));
        exiger(f && isDeepStrictEqual(f.reference, sourceClosure) && f.lifecycle === "current" &&
          revisionExacte(preparedRevision) && preparedRevision === f.sourceRevision, "fermeture préparée incompatible : " + path);
      } else exiger(sourceClosure === undefined && preparedRevision === undefined, "fermeture inattendue : " + path);

      for (const unite of unites) {
        const slug = id ?? unite.slug, k = cleEntree({ kind, id: slug });
        exiger(annexe.has(k), "entrée absente de l'annexe publique : " + k);
        const reference = verifierUniteInventoriee(unite, { slug, sourceRevision, sourceClosure }, experiences);
        exiger(!affectations.has(reference.id), "définition inventoriée plusieurs fois : " + reference.id);
        affectations.set(reference.id, k);
        if (!attendus.has(k)) attendus.set(k, new Map());
        attendus.get(k).set(reference.id, reference.version);
      }
    }

    for (const [id, e] of experiences)
      exiger(!estDefinitionPilote(e) || affectations.has(id), "définition canonique hors inventaire : " + id);
    const presentes = new Set();
    for (const entree of entrees) {
      const k = cleEntree(entree), inventoriees = attendus.get(k);
      exiger(inventoriees && !presentes.has(k), "entrée inconnue ou dupliquée : " + k);
      presentes.add(k);
      exiger(Array.isArray(entree.exclusions) && entree.exclusions.length === 0, "exclusion unitaire non attestée : " + k);
      exiger(Array.isArray(entree.units), "unités du manifeste absentes : " + k);
      const vues = new Set();
      for (const { experience } of entree.units) {
        const { id, version } = experience;
        const emplacement = affectations.get(id);
        exiger(emplacement, "unité absente de l'inventaire : " + id);
        exiger(emplacement === k, "unité rattachée à la mauvaise entrée : " + id);
        exiger(inventoriees.get(id) === version, "version du manifeste obsolète : " + ref(experience));
        exiger(!vues.has(id), "unité dupliquée dans le manifeste : " + id);
        vues.add(id);
      }
      const manquante = [...inventoriees.keys()].find(id => !vues.has(id));
      exiger(manquante === undefined, "unité inventoriée absente du manifeste : " + manquante);
    }
    const manquante = [...attendus.keys()].find(k => !presentes.has(k));
    exiger(manquante === undefined, "entrée inventoriée absente du manifeste : " + manquante);
    return true;
  };
}
