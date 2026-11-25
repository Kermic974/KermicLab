import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { creerLecteurSources, preparerSources } from "../../scripts/lib/experiences-sources.mjs";
import { chargerSchemasExperiences } from "../../scripts/lib/experiences-structure.mjs";

const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root);
const lire = async p => JSON.parse(await readFile(new URL(p, root), "utf8"));
const inventaire = await lire("docs/experiences/inventaire-pilote-echecs-s6.json");
const objets = await Promise.all(inventaire.definitions.map(r => lire("experiences/objets/pilote/" + r.id + ".json")));
const index = new Map(objets.map(o => [o.id, o])), lecteur = creerLecteurSources(cwd);
const html = await readFile(new URL("catalogue/echecs/page.html", root), "utf8");
const P = JSON.parse(html.match(/<script type="application\/json" id="parcours-echecs">([\s\S]*?)<\/script>/)[1]);

test("pilote échecs : 89 candidats structurés et leurs sources exactes, sans fausse revue", async () => {
  const schemas = await chargerSchemasExperiences();
  const annexe = await lire("experiences/perimetre-migration-v1.json"), cibles = annexe.entries.find(e => e.id === "echecs").allowedTargets;
  assert.equal(objets.length, 89); assert.equal(index.size, 89);
  assert.equal(objets.filter(o => o.type === "exercise").length, 41);
  assert.equal(objets.filter(o => o.type === "guided-activity").length, 20);
  for (const o of objets) {
    assert.equal(o.status, "review"); assert.equal(o.review, undefined);
    assert.equal(o.accessibility.review, undefined);
    assert.ok(o.targets.every(t => cibles.includes(t)), o.id);
    assert.equal(schemas.get(o.type)(o), true, JSON.stringify(schemas.get(o.type).errors));
    const issues = [];
    await preparerSources({ objet: o }, lecteur, (_e, rule) => issues.push(rule));
    assert.deepEqual(issues, [], o.id);
  }
});

test("pilote échecs : vingt leçons et 37 exercices gardent leur ordre, consignes et clés locales", () => {
  for (const l of P.grades.flatMap(g => g.lecons)) {
    const guide = index.get("experience.jeux.echecs-lecon-" + l.id);
    const explication = index.get(guide.components[0].id);
    assert.equal(explication.objective, l.texte);
    const attendus = l.exercices.map((ex, i) => ({ id: "experience.jeux.echecs-exercice-" + l.id + "-" + (i + 1), version: 1 }));
    assert.deepEqual(guide.components.slice(1), attendus);
    for (const [i, ref] of attendus.entries()) {
      const o = index.get(ref.id), ex = l.exercices[i];
      assert.equal(o.objective, ex.consigne || ex.question);
      assert.equal(o.task.parameters?.anchor || o.task.prompt.anchor, ex.experienceId);
      if (ex.type === "coup") assert.equal(o.task.prepared.id, "chess-sequence");
      else { assert.equal(o.task.format, "qcm"); assert.equal(o.task.prepared, undefined); }
    }
  }
  assert.equal(inventaire.units.filter(u => u.type === "qcm").length, 16);
  assert.equal(inventaire.units.filter(u => u.type === "coup").length, 21);
  assert.ok(inventaire.units.every(u => u.s7TargetGap === true && u.legacyEventId === null));
  assert.equal(new Set(inventaire.units.map(u => u.legacyStorageId)).size, 37);
});

test("pilote échecs : quatre énigmes typées comme exercices, sans reclassification silencieuse", async () => {
  assert.equal(inventaire.puzzles.length, 4);
  assert.equal(inventaire.pendingPuzzles, undefined);
  assert.equal(objets.filter(o => o.type === "mission").length, 0);
  for (const e of inventaire.puzzles) {
    const o = index.get(e.experience.id);
    assert.equal(o.type, "exercise");
    assert.equal(o.task.prepared.id, "chess-mate-puzzle");
    assert.equal(e.s7TargetGap, true);
    const source = await lecteur.source(o.task.parameters, inventaire.sourceClosure);
    assert.equal(source.titre, e.title);
    assert.ok(source.fen && source.indice && source.explication);
  }
  const lab = objets.find(o => o.type === "lab");
  assert.equal(lab.version, 2);
  assert.ok(inventaire.puzzles.every(p => lab.components.some(r => r.id === p.experience.id && r.version === p.experience.version)));
  const f = await lecteur.fermeture(inventaire.sourceClosure);
  assert.equal(f.sourceRevision, inventaire.preparedRevision);
  await assert.rejects(lecteur.fermeture({ id: "chess-runtime", version: 1 }), /archiv/);
  const ancien = await lecteur.fermeture({ id: "chess-runtime", version: 1 }, { archiveOnly: true });
  assert.match(ancien.lire("catalogue/echecs/page.html"), /"version": "1\.1\.1"/);
  assert.notEqual(ancien.signature, f.signature);
});
