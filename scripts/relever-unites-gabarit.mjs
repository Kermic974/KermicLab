import { createHash } from "node:crypto";
import { lstat, readFile, readdir, realpath } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { VERSION_GABARIT, validerContenu } from "./lib/gabarit.mjs";
import { FICHIER_RELEVE_PUBLIC } from "./lib/releve-perimetre-public.mjs";
import { valeurAncreValide } from "./lib/ancres-json.mjs";

const INVENTAIRE = "docs/experiences/inventaire-pilote-json-s6.json";
const parTexte = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const ref = ({ id, version }) => id + "@" + version;
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const sha = texte => createHash("sha256").update(texte.replace(/\r\n/g, "\n")).digest("hex");
const idFiche = /^[a-z0-9]+(?:-[a-z0-9]+)*(?![\s\S])/;
const idExperience = /^experience\.[a-z0-9-]+\.[a-z0-9-]+(?![\s\S])/;
const champsExercice = ["titre", "question", "choix", "bonne", "reponse", "unite", "tolerance",
  "fractionIrreductible", "indice", "indices", "erreurs", "explication", "solution"];
function exiger(v, message) { if (!v) throw new Error("Relevé des unités du gabarit : " + message); }

function champs(base, objet, noms) {
  return noms.flatMap(nom => {
    if (!Object.hasOwn(objet, nom)) return [];
    const chemin = base + "/" + nom, valeur = objet[nom];
    return Array.isArray(valeur) ? valeur.map((_, i) => chemin + "/" + i) : [chemin];
  });
}

/** Relevé du contenu réellement rendu. Un pointeur est une position, pas une identité S6. */
export function extraireUnitesGabarit(contenu, chemin) {
  validerContenu(contenu, chemin);
  const unites = [], ancres = new Set();
  function noter(partie, pointeur, objet, champsReleves, details = {}) {
    if (Object.hasOwn(objet, "experienceId")) {
      exiger(valeurAncreValide("experienceId", objet.experienceId) && !ancres.has(objet.experienceId),
        "ancre source invalide ou dupliquée : " + chemin + "#" + pointeur);
      ancres.add(objet.experienceId);
    }
    unites.push({ partie, pointeur, champs: champsReleves,
      ...(objet.experienceId ? { ancreSource: objet.experienceId } : {}), ...details });
  }
  if (contenu.intro) noter("explication.intro", "/intro", {}, ["/intro"]);
  for (const [i, niveau] of contenu.niveaux.entries()) {
    const base = "/niveaux/" + i;
    noter("explication.niveau", base, niveau, champs(base, niveau, ["titre", "niveau", "paragraphes", ...(niveau.aRetenir ? ["aRetenir"] : [])]));
    if (niveau.exemple) noter("explication.exemple", base + "/exemple", niveau.exemple,
      champs(base + "/exemple", niveau.exemple, ["titre", "etapes"]));
  }
  if (contenu.memo) {
    const { memo } = contenu, base = "/memo";
    const formules = (memo.formules || []).flatMap((f, i) => champs(base + "/formules/" + i, f, ["titre", "formule", "explication"]));
    noter("memo", base, memo, [...champs(base, memo, ["intro"]), ...formules, ...champs(base, memo, ["pointsCles"])]);
  }
  const { application, situation } = contenu;
  noter("application", "/application", application, application.intro ? ["/application/intro"] : []);
  if (application.figure) {
    const noms = Object.keys(application.figure).filter(k => k !== "experienceId").sort(parTexte);
    noter("application.figure", "/application/figure", application.figure,
      champs("/application/figure", application.figure, noms), { figure: application.figure.type });
  }
  function releverExercices(liste, partie, chemin) {
    for (const [i, exercice] of liste.entries()) {
      const base = chemin + "/" + i;
      noter(partie, base, exercice, champs(base, exercice, champsExercice), {
        format: exercice.type,
        ...(exercice.legacyEventId ? { legacyEventIdDeclare: exercice.legacyEventId } : {})
      });
    }
  }
  releverExercices(application.exercices, "application.exercice", "/application/exercices");
  noter("situation", "/situation", situation, champs("/situation", situation, ["titre", "histoire", "conclusion"]));
  releverExercices(situation.etapes, "situation.etape", "/situation/etapes");
  return unites;
}

function sourcesObservees(releve) {
  exiger(releve?.formatVersion === 1 && Array.isArray(releve.entrees), "relevé de build v1 requis.");
  const fiches = new Map();
  for (const { id, kind, construit } of releve.entrees) {
    if (kind !== "fiche" || !construit) continue;
    exiger(typeof id === "string" && idFiche.test(id) && construit.id === id && construit.kind === kind &&
      Array.isArray(construit.sources), "fiche de build incohérente.");
    const chemin = "catalogue/" + id + "/contenu.json", sources = construit.sources.filter(s => s.path === chemin);
    if (!sources.length) continue;
    exiger(sources.length === 1 && !fiches.has(id) && /^[a-f0-9]{64}(?![\s\S])/.test(sources[0].sha256LF), "source de build ambiguë : " + id);
    fiches.set(id, { id, discipline: construit.discipline, versionFiche: construit.version, source: sources[0] });
  }
  return [...fiches.values()].sort((a, b) => parTexte(a.id, b.id));
}

async function lireTexte(racine, path) {
  const fichier = resolve(racine, path);
  exiger(await realpath(fichier) === fichier && (await lstat(fichier)).isFile(), "source régulière requise : " + path);
  return decoder.decode(await readFile(fichier));
}

async function indexerDefinitionsS7(racine) {
  const parUnite = new Map(), ids = new Set(), empreintes = [];
  async function parcourir(dossier) {
    let entrees;
    try { entrees = await readdir(resolve(racine, dossier), { withFileTypes: true }); }
    catch (e) { if (dossier === "evaluations/objets" && e.code === "ENOENT") return; throw e; }
    for (const entree of entrees.sort((a, b) => parTexte(a.name, b.name))) {
      const path = dossier + "/" + entree.name;
      if (entree.isDirectory()) { await parcourir(path); continue; }
      if (!entree.name.endsWith(".json")) continue;
      const texte = await lireTexte(racine, path), o = JSON.parse(texte);
      exiger(o.type === "evaluation" && typeof o.id === "string" && Number.isSafeInteger(o.version) && Array.isArray(o.criteria), "définition S7 illisible : " + path);
      exiger(!ids.has(ref(o)), "définition S7 dupliquée : " + ref(o));
      ids.add(ref(o));
      empreintes.push({ path, sha256LF: sha(texte) });
      for (const c of o.criteria) {
        exiger(c.unit && Array.isArray(c.bindings), "critère S7 illisible : " + path);
        const cle = ref(c.unit), liste = parUnite.get(cle) ?? [];
        liste.push({ definition: { id: o.id, version: o.version }, statutDeclare: o.status, critere: c.id,
          ciblesDeclarees: c.bindings.map(b => ({ target: b.target, relation: b.relation })) });
        parUnite.set(cle, liste);
      }
    }
  }
  await parcourir("evaluations/objets");
  return { parUnite, empreintes };
}

function diagnosticS7(candidat, definitions) {
  if (!candidat) return { etat: "experience-s6-a-rapprocher" };
  const declarees = definitions.get(ref(candidat.experience)) ?? [];
  const mentions = declarees.length ? { declarations: declarees } : {};
  if (candidat.s7TargetGap) return { etat: "cible-manquante-inventoriee", ...mentions };
  return { etat: declarees.length ? "criteres-declares-a-qualifier" : "critere-non-atteste", ...mentions };
}

async function relireCandidat(racine, candidat) {
  const { experience, slug, sources, targets } = candidat;
  exiger(idExperience.test(experience?.id) && Number.isSafeInteger(experience.version) && experience.version > 0,
    "référence pilote invalide.");
  const path = "experiences/objets/pilote/" + experience.id + ".json", texte = await lireTexte(racine, path), o = JSON.parse(texte);
  exiger(o.id === experience.id && o.version === experience.version && o.provenance?.migration?.slug === slug &&
    isDeepStrictEqual(o.targets, targets) && isDeepStrictEqual(o.sources ?? [], sources), "inventaire pilote incompatible : " + ref(experience));
  return { statutS6: o.status, preuveS6: { path, sha256LF: sha(texte) } };
}

function ajouterCompteurs(compteurs, fiche) {
  compteurs.fiches++;
  compteurs.fichesPilotes += Number(fiche.pilote);
  compteurs.compositionsPilotes += fiche.compositionsPilotes.length;
  for (const u of fiche.unites) {
    compteurs.unites++;
    compteurs[u.etatS6 === "candidate-pilote" ? "unitesPilotes" : "unitesARapprocher"]++;
    compteurs.parPartie[u.partie] = (compteurs.parPartie[u.partie] ?? 0) + 1;
    if (u.diagnosticS7) {
      compteurs.exercices++;
      const etat = u.diagnosticS7.etat;
      compteurs.diagnosticS7[etat] = (compteurs.diagnosticS7[etat] ?? 0) + 1;
    }
  }
}

export async function releverUnitesGabarit(racine = process.cwd()) {
  const depot = await realpath(racine);
  const texteReleve = await lireTexte(depot, FICHIER_RELEVE_PUBLIC), texteInventaire = await lireTexte(depot, INVENTAIRE);
  const releve = JSON.parse(texteReleve), fiches = sourcesObservees(releve), inventaire = JSON.parse(texteInventaire);
  exiger(inventaire.sourceRevision === releve.annexe?.revision && Array.isArray(inventaire.units), "inventaire pilote incompatible avec l'annexe du build.");
  const identites = inventaire.units.map(u => u.experience?.id);
  exiger(new Set(identites).size === identites.length, "définition du pilote inventoriée plusieurs fois.");
  const { parUnite: evaluations, empreintes } = await indexerDefinitionsS7(depot);
  const parFiche = Map.groupBy(inventaire.units, u => u.slug);
  const compteurs = { fiches: 0, fichesPilotes: 0, unites: 0, unitesPilotes: 0, unitesARapprocher: 0, compositionsPilotes: 0,
    exercices: 0, parPartie: {}, diagnosticS7: {} };

  for (const fiche of fiches) {
    const texte = await lireTexte(depot, fiche.source.path);
    exiger(sha(texte) === fiche.source.sha256LF, "contenu différent de celui du dernier build : " + fiche.source.path);
    const candidats = parFiche.get(fiche.id) ?? [], parAncre = new Map();
    fiche.pilote = parFiche.has(fiche.id);
    fiche.compositionsPilotes = [];
    for (const c of candidats) {
      const preuve = await relireCandidat(depot, c);
      if (c.part === "application.quiz" && c.sources.length === 0)
        fiche.compositionsPilotes.push({ experience: c.experience, ...preuve });
      else {
        exiger(!parAncre.has(c.experience.id), "ancre pilote dupliquée : " + c.experience.id);
        parAncre.set(c.experience.id, { ...c, ...preuve });
      }
    }
    fiche.unites = extraireUnitesGabarit(JSON.parse(texte), fiche.source.path).map(unite => {
      const c = parAncre.get(unite.ancreSource);
      if (c) {
        exiger(c.part === unite.partie && c.legacyEventId === unite.legacyEventIdDeclare &&
          c.sources.length > 0 && c.sources.every(s => s.path === fiche.source.path &&
            (s.anchor === unite.ancreSource || s.anchor.startsWith(unite.ancreSource + ":"))),
          "rattachement d'ancre du pilote incohérent : " + c.experience.id);
        parAncre.delete(unite.ancreSource);
      }
      return { ...unite, etatS6: c ? "candidate-pilote" : "a-rapprocher",
        ...(c ? { experience: c.experience, statutS6: c.statutS6, preuveS6: c.preuveS6, ciblesS6: c.targets } : {}),
        ...(unite.format ? { diagnosticS7: diagnosticS7(c, evaluations) } : {}) };
    });
    exiger(parAncre.size === 0, "ancre pilote absente : " + [...parAncre.keys()].join(", "));
    parFiche.delete(fiche.id);
    ajouterCompteurs(compteurs, fiche);
  }
  exiger(parFiche.size === 0, "fiche pilote absente du build : " + [...parFiche.keys()].join(", "));
  return { formatVersion: 1, versionGabarit: VERSION_GABARIT, entrees: { releveBuild: { path: FICHIER_RELEVE_PUBLIC, sha256LF: sha(texteReleve) },
    inventairePilote: { path: INVENTAIRE, sha256LF: sha(texteInventaire) }, definitionsS7: empreintes }, compteurs, fiches };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = process.argv.slice(2);
  if (options.length > 1 || options.some(o => o !== "--json")) {
    console.error("Usage : node scripts/relever-unites-gabarit.mjs [--json]");
    process.exitCode = 2;
  } else {
    try {
      const releve = await releverUnitesGabarit();
      console.log(JSON.stringify(options.length ? releve : releve.compteurs, null, 2));
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
  }
}
