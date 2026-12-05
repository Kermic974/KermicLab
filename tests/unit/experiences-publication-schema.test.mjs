import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import Ajv2020 from "ajv/dist/2020.js";

const lire = async p => JSON.parse(await readFile(new URL("../../" + p, import.meta.url), "utf8"));
const ajv = new Ajv2020({ strict: true, strictRequired: false, allErrors: true });
ajv.addSchema(await lire("referentiel/schemas/primitives.schema.json"));
ajv.addSchema(await lire("experiences/schemas/primitives.schema.json"));
const valider = ajv.compile(await lire("experiences/schemas/publication.schema.json"));
const doc = { path: "docs/fixture.md", anchor: "publication" }, revision = "a".repeat(40);
const exemple = () => ({ formatVersion: 1, sourceRevision: revision, adoption: { status: "proposed", source: doc },
  entries: [{ kind: "fiche", id: "test", units: [{ experience: { id: "experience.maths.test", version: 1 }, mode: "legacy-review",
    definitionSha256: "a".repeat(64), sourceSignature: "b".repeat(64), justification: doc }], exclusions: [] }] });

test("manifeste S6 : proposition structurée, adoption documentée, unités et exclusions distinctes", () => {
  const x = exemple(); assert.equal(valider(x), true, JSON.stringify(valider.errors));
  x.adoption = { status: "adopted", source: doc, revision };
  x.entries[0].exclusions.push({ source: { path: "catalogue/test/contenu.json", anchor: "source", format: "catalogue-json" }, reason: "Métadonnée de navigation, pas une unité pédagogique.", review: { source: doc, revision } });
  assert.equal(valider(x), true, JSON.stringify(valider.errors));
  x.entries[0].units = [];
  assert.equal(valider(x), true, JSON.stringify(valider.errors));
  x.entries = [];
  assert.equal(valider(x), true);
});

test("manifeste S6 : aucun état individuel, booléen de permission ou périmètre implicite", () => {
  for (const changer of [
    x => { x.allowDraft = true; },
    x => { x.adoption.status = "validated"; },
    x => { x.adoption.status = "adopted"; },
    x => { x.adoption.revision = revision; },
    x => { x.sourceRevision = "main"; },
    x => { x.entries[0].units = []; },
    x => { x.entries[0].kind = "all"; },
    x => { x.entries[0].units[0].mode = "draft"; },
    x => { delete x.entries[0].units[0].justification; },
    x => { delete x.entries[0].units[0].definitionSha256; },
    x => { x.entries[0].units[0].sourceSignature = "a".repeat(40); },
    x => { x.entries[0].units[0].experience.version = "latest"; },
    x => { x.entries[0].units[0].learnerAnswer = "saisie synthétique"; },
    x => { x.entries[0].exclusions = [{ reason: "Tout le reste" }]; },
    x => { x.adoption.source = { path: "catalogue-prive/test/fiche.md", anchor: "publication" }; }
  ]) { const x = exemple(); changer(x); assert.equal(valider(x), false, JSON.stringify(x)); }
});
