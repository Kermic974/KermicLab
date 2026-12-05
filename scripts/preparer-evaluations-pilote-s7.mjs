import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chargerSchemasEvaluations } from "./lib/evaluations-structure.mjs";
import { creerLecteurSources } from "./lib/experiences-sources.mjs";
import { lireCorpusRevision } from "./lib/referentiel-historique.mjs";
import { methodeConnue } from "../web/evaluation-correction-v1.js";

const racine = new URL("../", import.meta.url);
const cwd = fileURLToPath(racine);
const lire = async chemin => JSON.parse(await readFile(new URL(chemin, racine), "utf8"));
const reference = ({ id, version }) => ({ id, version });
const dossier = new URL("evaluations/objets/pilote-gabarit/", racine);
const partieExercice = new Set(["application.exercice", "situation.etape"]);
const formats = new Map([["qcm", "qcm"], ["number", "nombre"]]);

async function preparer() {
  const [inventaire, proposition, perimetre, schemas] = await Promise.all([
    lire("docs/experiences/inventaire-pilote-json-s6.json"),
    lire("docs/experiences/cibles-pilote-s7.proposition.json"),
    lire("experiences/perimetre-migration-v1.json"),
    chargerSchemasEvaluations()
  ]);
  assert.equal(inventaire.sourceRevision, perimetre.sourceRevision);
  assert.equal(proposition.sourceRevision, perimetre.sourceRevision);
  assert.equal(proposition.status, "proposed");
  const valider = schemas.get("definition");
  const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }).trim();
  const cibles = await lireCorpusRevision(cwd, revision);
  const annexe = new Map(perimetre.entries.filter(e => e.kind === "fiche").map(e => [e.id, e]));
  const lecteur = creerLecteurSources(cwd);
  const exercices = inventaire.units.filter(u => partieExercice.has(u.part));
  assert.equal(exercices.length, 56, "Périmètre exact des exercices JSON du pilote initial.");
  assert.equal(new Set(exercices.map(u => u.slug)).size, 7);
  const dettes = new Map(proposition.assignments.map(a => [a.experience.id, a]));
  assert.equal(dettes.size, 5);
  assert.equal(proposition.assignments.length, dettes.size, "Affectation de cible proposée dupliquée.");
  const sorties = new Map();
  const ancres = new Set();
  for (const unite of exercices) {
    const ref = unite.experience;
    assert.match(ref.id, /^experience\.[a-z][a-z0-9-]*\.[a-z0-9]+(?:-[a-z0-9]+)*(?![\s\S])/);
    assert.ok(!ancres.has(ref.id), ref.id + " dupliquée dans l'inventaire.");
    ancres.add(ref.id);
    const exp = await lire(`experiences/objets/pilote/${ref.id}.json`);
    assert.deepEqual(reference(exp), ref);
    assert.equal(exp.type, "exercise");
    assert.equal(exp.status, "review");
    assert.deepEqual(exp.targets, unite.targets);
    assert.equal(exp.provenance.migration.slug, unite.slug);
    assert.equal(exp.provenance.migration.revision, inventaire.sourceRevision);
    assert.deepEqual(exp.task.expected, { path: `catalogue/${unite.slug}/contenu.json`, anchor: ref.id, format: "catalogue-json" });
    assert.ok(formats.has(exp.task.format) && !exp.task.prepared, ref.id + " n'est pas un exercice littéral du gabarit.");
    const preparation = await lecteur.source(exp.task.expected);
    assert.equal(preparation.type, formats.get(exp.task.format));
    assert.equal(preparation.experienceId, ref.id);
    assert.equal(preparation.legacyEventId, unite.legacyEventId);
    const eligibles = annexe.get(unite.slug)?.allowedTargets;
    assert.ok(eligibles && exp.targets.every(id => eligibles.includes(id)), ref.id + " : cible hors annexe S6.");
    const rattachements = exp.targets.map(id => {
      const cible = cibles.get(id);
      assert.ok(cible && ["notion", "microskill"].includes(cible.type) && ["review", "validated"].includes(cible.status), "Cible non admissible : " + id);
      return cible;
    });
    const diagnostiques = rattachements.filter(c => c.type === "microskill");
    const contexte = rattachements.filter(c => c.type === "notion");
    assert.equal(contexte.length, 1, ref.id + " : contexte de Notion attendu.");
    if (unite.s7TargetGap) {
      const dette = dettes.get(ref.id);
      assert.ok(dette, ref.id + " : dette de cible non documentée.");
      assert.deepEqual(dette.experience, ref);
      assert.deepEqual(dette.source, exp.task.expected);
      assert.equal(diagnostiques.length, 0);
      dettes.delete(ref.id);
      continue;
    }
    assert.equal(diagnostiques.length, 1, ref.id + " : cible diagnostique absente ou ambiguë.");
    const method = { id: "catalogue-" + exp.task.format, version: 1, mode: "deterministic" };
    assert.equal(methodeConnue(method)?.format, exp.task.format);
    const observationKinds = ["answer"];
    if (exp.task.hints?.length) observationKinds.push("help");
    const feedback = exp.task.feedback || [];
    assert.ok(feedback.length <= 1, ref.id + " : choix de feedback à établir.");
    const id = exp.id.replace(/^experience\./, "evaluation.");
    const objet = { id, type: "evaluation", version: 1, status: "draft", label: exp.label, experience: ref,
      submissionPolicy: { allowPartial: false, maxSubmissions: 99 },
      criteria: [{ id: "reponse", unit: ref, method, observationKinds,
        bindings: [{ target: reference(diagnostiques[0]), relation: "direct" }],
        contextTargets: contexte.map(reference),
        ...(feedback.length ? { feedback: { source: feedback[0], required: false } } : {}) }],
      provenance: [{ path: "docs/evaluation/gabarit-pilote-s7.md", anchor: "sources-des-criteres-candidats" }, ...exp.provenance.references]
    };
    assert.ok(valider(objet), id + " : " + JSON.stringify(valider.errors));
    assert.ok(!sorties.has(id + ".json"), id + " dupliquée.");
    sorties.set(id + ".json", JSON.stringify(objet, null, 2) + "\n");
  }
  assert.equal(dettes.size, 0, "Affectations de cibles proposées sans exercice correspondant.");
  assert.equal(sorties.size, 51);
  return sorties;
}

const [option, ...suppl] = process.argv.slice(2);
if (suppl.length || !["--check", "--write"].includes(option)) {
  console.error("Usage : node scripts/preparer-evaluations-pilote-s7.mjs --check|--write");
  process.exitCode = 2;
} else {
  const sorties = await preparer();
  const presents = await readdir(dossier).catch(e => { if (e.code === "ENOENT") return []; throw e; });
  for (const fichier of presents) {
    assert.ok(sorties.has(fichier), "Objet inattendu dans le pilote : " + fichier);
    const actuel = await readFile(new URL(fichier, dossier), "utf8");
    assert.equal(actuel.replace(/\r\n/g, "\n"), sorties.get(fichier), "Révision existante différente, aucun écrasement : " + fichier);
    sorties.delete(fichier);
  }
  if (option === "--check") assert.equal(sorties.size, 0, "Définitions initiales manquantes : " + [...sorties.keys()].join(", "));
  else if (sorties.size) {
    await mkdir(dossier, { recursive: true });
    for (const [fichier, contenu] of sorties) await writeFile(new URL(fichier, dossier), contenu, { encoding: "utf8", flag: "wx" });
  }
  console.log("Pilote S7 : 51 définitions draft et 5 dettes de cible documentées.");
}
