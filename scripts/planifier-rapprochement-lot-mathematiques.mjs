import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lireRapprochementMathematiques, PROPOSITION_RAPPROCHEMENT } from "./verifier-rapprochement-lot-mathematiques.mjs";
import { seulementAjoutsAncresJSON } from "./lib/ancres-json.mjs";
import { definirEvaluationGabarit } from "./lib/evaluations-definition-gabarit.mjs";
import { chargerSchemasEvaluations } from "./lib/evaluations-structure.mjs";
import { indexerDonneesJSON } from "./lib/experiences-adaptateurs.mjs";
import { canonique } from "./lib/experiences-integrite.mjs";
import { chargerSchemasExperiences } from "./lib/experiences-structure.mjs";
import { validerContenu } from "./lib/gabarit.mjs";

const provenance = { path: "docs/experiences/releve-unites-gabarit.md", anchor: "preparation-a-blanc-du-lot-mathematiques" };
const dossier = "migration-gabarit";
const lirePointeur = (donnees, pointeur) => pointeur.slice(1).split("/").reduce((o, cle) => o[cle], donnees);

function identiteFigee(fiche, onglet, exercice) {
  const libelle = exercice.question.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+/, "").slice(0, 40).replace(/-+$/, "") || "exercice";
  const empreinte = createHash("sha256")
    .update(JSON.stringify([fiche, onglet, canonique(exercice)])).digest("hex").slice(0, 16);
  return `experience.mathematiques.${fiche}-${onglet}-${libelle}-${empreinte}`;
}

function proposerExercice({ id, fiche, unite, notion, cibleDirecte, sourceRevision }) {
  const { exercice } = unite;
  const source = { path: fiche.source.path, anchor: id, format: "catalogue-json" };
  const champAide = exercice.indices?.length ? "indices" : exercice.indice ? "indice" : null;
  const champCorrection = exercice.type === "qcm" ? "explication" : "solution";
  const sourceChamp = champ => ({ ...source, anchor: id + ":" + champ });
  return { id, type: "exercise", version: 1, status: "draft",
    label: exercice.titre ?? exercice.question, description: "Exercice du gabarit " + fiche.id + ".",
    objective: exercice.question, targets: [notion.id, ...(cibleDirecte ? [cibleDirecte.id] : [])],
    provenance: { type: "legacy-v0", references: [provenance],
      migration: { slug: fiche.id, revision: sourceRevision, sourcePaths: fiche.sourcesAnnexees.map(s => s.path) } },
    accessibility: { modalities: ["text", "keyboard"], alternatives: [] },
    sources: [source],
    task: { format: exercice.type === "qcm" ? "qcm" : "number", prompt: source, expected: source,
      ...(champAide ? { hints: [sourceChamp(champAide)] } : {}),
      ...(exercice[champCorrection] ? { feedback: [sourceChamp(champCorrection)] } : {}) }
  };
}

/** Produit le plan et les copies de relecture à partir des mêmes sources vérifiées. */
export async function preparerRapprochementMathematiques(racine = process.cwd()) {
  const [rapport, schemasS6, schemasS7] = await Promise.all([
    lireRapprochementMathematiques(racine), chargerSchemasExperiences(), chargerSchemasEvaluations()
  ]);
  const validerS6 = schemasS6.get("exercise"), validerS7 = schemasS7.get("definition");
  const { sourceRevision, compteurs, fiches } = rapport;
  const ids = new Set();
  const plans = [], contenus = new Map();
  for (const fiche of fiches) {
    const notionId = "notion.mathematiques." + fiche.id;
    const { id, version, status, type } = JSON.parse(await readFile(resolve(racine,
      "referentiel/objets/v0.5/mathematiques", notionId + ".json"), "utf8"));
    assert.ok(fiche.ciblesAutorisees.includes(id) && id === notionId && type === "notion" &&
      Number.isSafeInteger(version) && version > 0 && ["review", "validated"].includes(status),
      "Notion de contexte incompatible : " + fiche.id);
    const notion = { id, version };
    const apres = structuredClone(fiche.donnees), operations = [], unites = [];
    for (const unite of fiche.unites) {
      const { pointeur, evenementV0, statut, cibles, exercice, justification } = unite;
      const experienceId = identiteFigee(fiche.id, evenementV0.split("-")[0], exercice);
      assert.ok(!ids.has(experienceId), "Contenus identiques dans un onglet ou collision d’ancre : " + experienceId);
      ids.add(experienceId);
      const metadonnees = { experienceId, legacyEventId: evenementV0 };
      operations.push({ op: "test", path: pointeur, value: exercice });
      for (const [champ, value] of Object.entries(metadonnees))
        operations.push({ op: "add", path: pointeur + "/" + champ, value });
      Object.assign(lirePointeur(apres, pointeur), metadonnees);

      const cibleDirecte = statut === "direct-propose" ? cibles[0] : null;
      const experience = proposerExercice({ id: experienceId, fiche, unite, notion, cibleDirecte, sourceRevision });
      const evaluation = cibleDirecte ? definirEvaluationGabarit(experience, cibleDirecte, notion, [provenance]) : null;
      assert.ok(validerS6(experience), experienceId + " : " + JSON.stringify(validerS6.errors));
      if (evaluation) assert.ok(validerS7(evaluation), evaluation.id + " : " + JSON.stringify(validerS7.errors));
      unites.push({ pointeur, evenementV0, statut, ciblesProposees: cibles, justification,
        s6: { path: `experiences/objets/${dossier}/${experience.id}.json`, objet: experience },
        s7: evaluation && { path: `evaluations/objets/${dossier}/${evaluation.id}.json`, objet: evaluation } });
    }
    assert.ok(seulementAjoutsAncresJSON(fiche.donnees, apres), "Le plan doit conserver le contenu et l’ordre de la fiche.");
    validerContenu(apres, fiche.source.path);
    const index = indexerDonneesJSON(apres);
    for (const { s6 } of unites) {
      const { prompt, hints, feedback } = s6.objet.task;
      for (const s of [prompt, ...(hints ?? []), ...(feedback ?? [])])
        assert.ok(index.has(s.anchor), "Ancre du plan absente de la source préparée : " + s.anchor);
    }
    plans.push({ id: fiche.id, version: fiche.version, route: fiche.route, sources: fiche.sourcesAnnexees,
      modifications: { path: fiche.source.path, operations }, unites });
    contenus.set(fiche.id, apres);
  }
  const plan = { formatVersion: 1, status: "proposed", proposition: PROPOSITION_RAPPROCHEMENT, sourceRevision, compteurs, fiches: plans };
  return { plan, contenus };
}

export async function planifierRapprochementMathematiques(racine = process.cwd()) {
  return (await preparerRapprochementMathematiques(racine)).plan;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 2) {
    console.error("Usage : node scripts/planifier-rapprochement-lot-mathematiques.mjs");
    process.exitCode = 2;
  } else {
    try { console.log(JSON.stringify(await planifierRapprochementMathematiques(), null, 2)); }
    catch (e) {
      console.error("Plan du lot mathématiques — " + e.message);
      process.exitCode = 1;
    }
  }
}
