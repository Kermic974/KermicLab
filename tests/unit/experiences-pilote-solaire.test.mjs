import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chargerSchemasExperiences } from "../../scripts/lib/experiences-structure.mjs";
import { creerLecteurSources, preparerSources } from "../../scripts/lib/experiences-sources.mjs";
import { verifierIntegriteExperiences } from "../../scripts/lib/experiences-integrite.mjs";

const root = new URL("../../", import.meta.url);
const lire = path => readFile(new URL(path, root), "utf8").then(JSON.parse);

test("pilote solaire S6 : les 46 candidats et leurs sources réelles passent les contrats sans état individuel", async () => {
  const inventaire = await lire("docs/experiences/inventaire-pilote-solaire-s6.json");
  const annexe = (await lire("experiences/perimetre-migration-v1.json")).entries.find(e => e.id === "systeme-solaire");
  const schemas = await chargerSchemasExperiences();
  const lecteur = creerLecteurSources(fileURLToPath(root));
  assert.equal(inventaire.units.length, 46);
  assert.equal(new Set(inventaire.units.map(u => u.experience.id)).size, 46);
  const types = new Map(), problemes = [], entrees = [];
  for (const unite of inventaire.units) {
    const o = await lire("experiences/objets/pilote/" + unite.experience.id + ".json");
    assert.equal(schemas.get(o.type)(o), true, o.id);
    assert.equal(o.status, "review");
    assert.equal(o.version, unite.experience.version);
    assert.deepEqual(o.targets, unite.targets);
    assert.ok(o.targets.every(cible => annexe.allowedTargets.includes(cible)));
    types.set(o.type, (types.get(o.type) || 0) + 1);
    const entree = await preparerSources({ objet: o, location: o.id }, lecteur, (e, code, message) => problemes.push({ id: e.objet.id, code, message }));
    entrees.push(entree);
    assert.equal(entree.revueValide, false, "aucune attestation humaine fabriquée");
    assert.equal(entree.accessibiliteValide, false, "revue d'accessibilité encore requise");
    assert.equal(Object.hasOwn(o, "review"), false);
    assert.equal(Object.hasOwn(o, "obtainedScore"), false);
  }
  assert.deepEqual(problemes, []);
  const cibles = new Map(await Promise.all(annexe.allowedTargets.map(async id => [id, await lire("referentiel/objets/v0.5/svt/" + id + ".json")])));
  const integrite = [];
  verifierIntegriteExperiences(entrees, cibles, [], (e, rule, message, severity = "ERROR") => integrite.push({ rule, message, severity }));
  assert.deepEqual(integrite.filter(i => i.severity === "ERROR"), []);
  const lab = entrees.find(e => e.objet.type === "lab").objet;
  const guide = entrees.find(e => e.objet.type === "guided-activity").objet;
  assert.ok(lab.components.some(ref => ref.id === guide.id && ref.version === guide.version), "la séquence guidée reste dans le lab");
  assert.equal(types.get("exercise"), 5);
  assert.equal(types.get("lab"), 1);
  assert.equal(inventaire.units.filter(u => u.s7TargetGap).length, 4);
  assert.ok(inventaire.excluded.some(e => e.source === "self-test"));
});
