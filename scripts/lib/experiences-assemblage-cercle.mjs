import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { sourceHistoriqueConservee } from "./experiences-conservation.mjs";

export const releveAssemblageCercle = "docs/experiences/assemblage-cercle-s6.proposition.json";
const entree = "src/ui/main.js", lecons = "src/pedagogy/lessons.js";
const entreesConstruction = ["src/index.template.html", "src/styles/app.css",
  "scripts/build-standalone.py", "web/boite-idees.css", "web/boite-idees.js"];
const sorties = ["index.html", "versions/v1.4/standalone.html"];
const clesTraduction = ["ideeAction", "ideeAvertissement"];
const refCercle = { id: "circle-runtime", version: 1 };
const normaliser = s => s.replace(/\r\n/g, "\n");
const sha = s => createHash("sha256").update(normaliser(s)).digest("hex");
const empreinte = s => typeof s === "string" && /^[a-f0-9]{64}(?![\s\S])/.test(s);
const traduction = p => typeof p === "string" && /^web\/i18n\/[a-zA-Z0-9][a-zA-Z0-9_-]*\.json(?![\s\S])/.test(p);

// Autorisation interne et bornée du lecteur d'assemblage. Les modules passent
// par le lecteur de sources ordinaire et les chemins du graphe vérifié.
export function estFichierAssemblageCercle(p) {
  return p === releveAssemblageCercle || entreesConstruction.includes(p) || sorties.includes(p) || traduction(p);
}

function exiger(v, message) { if (!v) throw new Error("Assemblage S6 du cercle : " + message); }
function selectionTraduction(texte, path) {
  const valeurs = JSON.parse(texte);
  exiger(valeurs && clesTraduction.every(c => Object.hasOwn(valeurs, c) && typeof valeurs[c] === "string"),
    "traduction consommée absente ou invalide : " + path);
  // Le constructeur filtre en conservant l'ordre d'insertion du JSON.
  return JSON.stringify(Object.fromEntries(Object.entries(valeurs).filter(([cle]) => clesTraduction.includes(cle))));
}

/** Vérifie le relevé technique v1 contre les deux archives Git et le livrable courant. */
export function creerVerificateurAssemblageCercle({ revisionHistorique, lecteur }) {
  let controle;
  return async fermeture => {
    exiger(fermeture?.kind === "es-modules" && isDeepStrictEqual(fermeture.reference, refCercle),
      "fermeture de construction inconnue.");
    const { sourceRevision, paths } = fermeture;
    exiger(Array.isArray(paths) && paths.length === 28 && new Set(paths).size === paths.length &&
      paths.includes(entree) && paths.includes(lecons), "graphe du cercle incomplet.");
    exiger([lecteur.instantane, lecteur.lireFichierAssemblageCercle, lecteur.listerTraductionsCercle,
      lecteur.lireSourceArchive, lecteur.lireSourceCourante].every(f => typeof f === "function"), "lecteur de preuves incomplet.");
    const cle = JSON.stringify([sourceRevision, [...paths].sort()]);
    if (controle) {
      exiger(cle === controle.cle, "révisions ou graphes divergents dans le même contrôle.");
      return controle.resultat;
    }

    const resultat = (async () => {
      const { lireFichierAssemblageCercle, listerTraductionsCercle, lireSourceArchive, lireSourceCourante } = lecteur;
      const revision = await lecteur.instantane();
      const texte = await lireFichierAssemblageCercle(releveAssemblageCercle, revision);
      exiger(normaliser(await lireFichierAssemblageCercle(releveAssemblageCercle)) === normaliser(texte),
        "relevé courant différent du relevé commité.");
      const preuve = JSON.parse(texte);
      exiger(preuve.formatVersion === 1 && preuve.status === "proposed" && preuve.applicationVersion === "1.4.1" &&
        preuve.sourceRevision === sourceRevision && preuve.legacyRevision === revisionHistorique &&
        isDeepStrictEqual(preuve.sourceClosure, refCercle), "révisions ou identités incompatibles avec le relevé.");

      const langues = await listerTraductionsCercle(sourceRevision);
      exiger(langues.length > 0 && langues.every(traduction) &&
        isDeepStrictEqual(await listerTraductionsCercle(), langues) &&
        isDeepStrictEqual(await listerTraductionsCercle(revisionHistorique), langues), "ensemble des traductions différent de l'archive.");
      const attendus = [...paths, ...entreesConstruction, ...langues].sort();
      exiger(Array.isArray(preuve.inputs) && new Set(attendus).size === attendus.length &&
        isDeepStrictEqual(preuve.inputs.map(f => f?.path), attendus), "inventaire des entrées incomplet ou ambigu.");
      exiger(Array.isArray(preuve.outputs) && isDeepStrictEqual(preuve.outputs.map(f => f?.path), sorties) &&
        preuve.outputs[0].sha256LF === preuve.outputs[1].sha256LF, "livrables attendus absents ou différents.");

      const modules = new Set(paths);
      for (const f of [...preuve.inputs, ...preuve.outputs]) {
        const { path } = f;
        const lire = (r = null) => modules.has(path)
          ? (r ? lireSourceArchive(path, r) : lireSourceCourante(path))
          : lireFichierAssemblageCercle(path, r);
        const archive = await lire(sourceRevision), courant = await lire();
        exiger(empreinte(f.sha256LF) && sha(archive) === f.sha256LF, "empreinte archivée différente : " + path);
        if (traduction(path)) {
          exiger(empreinte(f.sha256Selection) && isDeepStrictEqual(f.consumedKeys, clesTraduction) &&
            [archive, courant, await lire(revisionHistorique)].every(s => sha(selectionTraduction(s, path)) === f.sha256Selection),
            "traductions consommées différentes : " + path);
          continue;
        }
        exiger(f.consumedKeys === undefined && f.sha256Selection === undefined && sha(courant) === f.sha256LF,
          "entrée ou livrable courant différent : " + path);
        if (sorties.includes(path)) continue;
        const ancien = await lire(revisionHistorique);
        if (path === lecons) exiger(sourceHistoriqueConservee(path, ancien, courant), "leçons modifiées.");
        else if (path === entree) {
          const nouvelle = "const VERSION = '1.4.1';", precedente = "const VERSION = '1.4.0';";
          exiger(courant.split(nouvelle).length === 2 &&
            normaliser(courant).replace(nouvelle, precedente) === normaliser(ancien), "contrôleur principal modifié hors version.");
        } else exiger(sha(ancien) === f.sha256LF, "entrée historique modifiée : " + path);
      }
      return true;
    })();
    controle = { cle, resultat };
    return resultat;
  };
}
