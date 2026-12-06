import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { creerLecteurSources, preparerSources } from "../../scripts/lib/experiences-sources.mjs";
import { chargerSchemasExperiences } from "../../scripts/lib/experiences-structure.mjs";
import { sourceHistoriqueConservee } from "../../scripts/lib/experiences-conservation.mjs";
import { appliquerCsp } from "../../scripts/lib/catalogue.mjs";

const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root);
const lire = async p => JSON.parse(await readFile(new URL(p, root), "utf8"));
const inventaire = await lire("docs/experiences/inventaire-pilote-2048-s6.json");
const objets = await Promise.all(inventaire.definitions.map(r => lire("experiences/objets/pilote/" + r.id + ".json")));
const index = new Map(objets.map(o => [o.id, o])), lecteur = creerLecteurSources(cwd);

test("pilote 2048 : dix-neuf candidats, sources exactes et cibles de jeu autorisées", async () => {
  const schemas = await chargerSchemasExperiences();
  const annexe = await lire("experiences/perimetre-migration-v1.json");
  const autorisees = annexe.entries.find(e => e.id === "2048").allowedTargets;
  assert.equal(objets.length, 19); assert.equal(index.size, 19);
  assert.equal(objets.filter(o => o.type === "exercise").length, 0);
  assert.equal(objets.filter(o => o.type === "mission").length, 5);
  assert.equal(objets.filter(o => o.type === "deepening-resource").length, 5);
  for (const o of objets) {
    assert.equal(schemas.get(o.type)(o), true, JSON.stringify(schemas.get(o.type).errors));
    assert.equal(o.status, "review"); assert.equal(o.review, undefined);
    assert.equal(o.accessibility.review, undefined);
    assert.ok(o.targets.every(t => autorisees.includes(t)));
    assert.ok(!o.targets.includes("notion.mathematiques.puissances"), "L'association éditoriale ne vaut pas évaluation mathématique.");
    const issues = [];
    await preparerSources({ objet: o }, lecteur, (_e, rule) => issues.push(rule));
    assert.deepEqual(issues, [], o.id);
  }
});

test("pilote 2048 : cinq objectifs et conseils réels, aucune tentative ou maîtrise reconstruite", async () => {
  assert.deepEqual(inventaire.units.map(u => u.targetTile), [16, 32, 64, 128, 2048]);
  for (const u of inventaire.units) {
    const mission = index.get(u.mission.id), guide = index.get(u.guide.id);
    const grade = await lecteur.source({ path: "catalogue/2048/page.html", format: "html", anchor: u.sourceAnchor }, inventaire.sourceClosure);
    assert.equal(grade.id, u.gradeId); assert.equal(grade.cible, u.targetTile);
    assert.equal(guide.objective, grade.description);
    assert.ok(mission.objective.includes(String(grade.cible)));
    assert.equal(mission.successCriteria[0].anchor, "jeu-2048-controle-application:rendu");
    assert.equal(index.get(mission.components[0].id).type, "manipulation");
    assert.equal(u.s7TargetGap, true);
    assert.equal(u.legacyEventId, null); assert.equal(u.legacyStorageId, null);
  }
  const sauvegarde = inventaire.excluded.find(e => e.kind === "aggregate");
  assert.equal(sauvegarde.key, "kermiclab:2048");
  assert.deepEqual(sauvegarde.fields, ["debloque", "record", "meilleureTuile"]);
  const controleInactif = await lecteur.source({ path: "catalogue/2048/page.html", format: "html", anchor: "jeu-2048-controle-self-test" }, inventaire.sourceClosure);
  assert.equal(controleInactif.actif, false);
});

test("pilote 2048 : conservation de la page entière, refus d'une modification de fusion ou d'objectif", async () => {
  const path = "catalogue/2048/page.html";
  const avant = execFileSync("git", ["show", inventaire.sourceRevision + ":" + path], { cwd, encoding: "utf8" });
  const apres = await readFile(new URL(path, root), "utf8");
  assert.equal(sourceHistoriqueConservee(path, avant, apres), true);
  for (const modifie of [apres.replace("const fusion = valeurs[i] * 2", "const fusion = valeurs[i] * 4"), apres.replace("cible: 2048", "cible: 4096")])
    assert.equal(sourceHistoriqueConservee(path, avant, appliquerCsp(modifie)), false);
  const fermeture = await lecteur.fermeture(inventaire.sourceClosure);
  assert.equal(fermeture.sourceRevision, inventaire.preparedRevision);
  assert.equal(fermeture.adoption.status, "proposed");
});
