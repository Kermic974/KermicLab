import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, realpath, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { FICHIER_RELEVE_PUBLIC } from "../../scripts/lib/releve-perimetre-public.mjs";
import { planifierRapprochementMathematiques } from "../../scripts/planifier-rapprochement-lot-mathematiques.mjs";
import { PROPOSITION_RAPPROCHEMENT } from "../../scripts/verifier-rapprochement-lot-mathematiques.mjs";

const ANNEXE = "experiences/perimetre-migration-v1.json";
const lire = path => readFile(new URL("../../" + path, import.meta.url), "utf8");
const lireJSON = async path => JSON.parse(await lire(path));

async function fixture(t) {
  const parent = await realpath(tmpdir()), cwd = await mkdtemp(join(parent, "kermiclab-plan-unites-"));
  t.after(() => {
    assert.equal(dirname(cwd), parent);
    assert.ok(basename(cwd).startsWith("kermiclab-plan-unites-"));
    return rm(cwd, { recursive: true, force: true });
  });
  async function ecrire(path, texte) {
    await mkdir(dirname(join(cwd, path)), { recursive: true });
    await writeFile(join(cwd, path), typeof texte === "string" ? texte : JSON.stringify(texte));
  }
  const git = (...args) => execFileSync("git", ["-c", "core.autocrlf=false", "-c", "user.name=Fixture",
    "-c", "user.email=fixture@example.invalid", ...args], { cwd, encoding: "utf8", stdio: "pipe" }).trim();
  const proposition = await lireJSON(PROPOSITION_RAPPROCHEMENT), annexe = await lireJSON(ANNEXE);
  const entrees = [], referentiel = new Set();
  for (const { id, route, unites } of proposition.fiches) {
    const fiche = annexe.entries.find(e => e.id === id && e.kind === "fiche");
    const sources = [...fiche.sources].sort((a, b) => a.path < b.path ? -1 : 1);
    for (const { path } of sources) await ecrire(path, await lire(path));
    const { version, discipline } = fiche;
    entrees.push({ kind: "fiche", id, etat: "inchange", construit: { version, discipline, sources,
      routes: [{ langue: "fr", route, sha256LF: "a".repeat(64) }] } });
    referentiel.add("notion.mathematiques." + id);
    for (const u of unites) for (const cible of u.cibles) referentiel.add(cible.id);
  }
  for (const id of referentiel) {
    const path = "referentiel/objets/v0.5/mathematiques/" + id + ".json";
    await ecrire(path, await lire(path));
  }
  git("init", "-q");
  git("add", "catalogue");
  git("commit", "-qm", "archives du lot test");
  const revision = git("rev-parse", "HEAD");
  await ecrire(ANNEXE, { ...annexe, sourceRevision: revision });
  await ecrire(PROPOSITION_RAPPROCHEMENT, { ...proposition, sourceRevision: revision });
  await ecrire(FICHIER_RELEVE_PUBLIC, { formatVersion: 1, annexe: { fichier: ANNEXE, revision }, entrees });
  return { cwd, ecrire, proposition };
}

test("plan à blanc déterministe : 20 clés V0 conservées, 14 critères directs et 6 décisions ouvertes", async t => {
  const { cwd, proposition, ecrire } = await fixture(t);
  const plan = await planifierRapprochementMathematiques(cwd);
  assert.deepEqual(await planifierRapprochementMathematiques(cwd), plan);
  assert.equal(plan.status, "proposed");
  assert.deepEqual(plan.compteurs, { "direct-propose": 14, "a-arbitrer": 3, "sans-cible": 3 });
  const ids = new Set();
  for (const [i, fiche] of plan.fiches.entries()) {
    const { modifications, unites } = fiche;
    const source = proposition.fiches[i].source.path;
    assert.equal(modifications.path, source);
    assert.equal(await readFile(join(cwd, source), "utf8"), await lire(source), "la preuve source est intacte");
    assert.equal(modifications.operations.length, unites.length * 3);
    for (const [j, { pointeur, evenementV0, statut, ciblesProposees, s6, s7 }] of unites.entries()) {
      const { id } = s6.objet;
      assert.equal(s6.objet.status, "draft");
      assert.ok(!ids.has(id));
      ids.add(id);
      assert.equal(evenementV0, proposition.fiches[i].unites[j].evenementV0);
      assert.deepEqual(modifications.operations.slice(j * 3 + 1, j * 3 + 3), [
        { op: "add", path: pointeur + "/experienceId", value: id },
        { op: "add", path: pointeur + "/legacyEventId", value: evenementV0 }
      ]);
      assert.equal(modifications.operations[j * 3].op, "test");
      assert.equal(modifications.operations[j * 3].path, pointeur);
      if (statut === "direct-propose") {
        assert.equal(s7.objet.status, "draft");
        assert.deepEqual(s7.objet.experience, { id, version: 1 });
        assert.deepEqual(s7.objet.criteria[0].bindings, [{ target: ciblesProposees[0], relation: "direct" }]);
      } else {
        assert.equal(s7, null);
        assert.deepEqual(s6.objet.targets, ["notion.mathematiques." + fiche.id]);
      }
    }
  }
  assert.equal(ids.size, 20);
  for (const dossier of ["experiences/objets", "evaluations/objets"])
    await assert.rejects(stat(join(cwd, dossier)), { code: "ENOENT" });

  const { path } = proposition.fiches[0].source;
  const texte = await lire(path);
  await ecrire(path, texte.replace("Résous x + 7", "Résous x + 8"));
  await assert.rejects(planifierRapprochementMathematiques(cwd), /Empreinte source différente/);
  const reordonne = JSON.parse(texte);
  reordonne.application.exercices.reverse();
  await ecrire(path, reordonne);
  await assert.rejects(planifierRapprochementMathematiques(cwd), /Empreinte source différente/);
});
