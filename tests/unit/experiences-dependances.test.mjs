import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { auditerDependancesModules } from "../../scripts/lib/experiences-dependances.mjs";

const audit = (sources, racines = ["src/pedagogy/a.js"], cheminsAutorises = Object.keys(sources)) =>
  auditerDependancesModules({ racines, cheminsAutorises, lire: async p => {
    if (!Object.hasOwn(sources, p)) throw new Error("Fichier absent.");
    return sources[p];
  } });

test("dépendances S6 : une règle importée transitivement modifie la fermeture sans exécuter le code", async () => {
  const sources = { "src/pedagogy/a.js": "import {b} from '../core/b.js'; throw Error('interdit'); export const a=c=>b(c);",
    "src/core/b.js": "export {limite as b} from './c.js';", "src/core/c.js": "export const limite=1;" };
  const a = await audit(sources);
  assert.equal(a.modules.length, 3);
  const b = await audit({ ...sources, "src/core/c.js": "export const limite=2;" });
  assert.notEqual(a.closureSha256, b.closureSha256);
  assert.equal(a.modules.find(m => m.path.endsWith("a.js")).astSha256, b.modules.find(m => m.path.endsWith("a.js")).astSha256);
  assert.equal(JSON.stringify(a).includes("interdit"), false);
});

test("dépendances S6 : ordre stable, cycles et commentaires sans faux changement sémantique", async () => {
  const sources = { "src/pedagogy/a.js": "import '../core/b.js'; export const a=1;",
    "src/core/b.js": "import '../pedagogy/a.js'; export const b=2;" };
  const a = await audit(sources), b = await audit({ "src/core/b.js": sources["src/core/b.js"],
    "src/pedagogy/a.js": "// Commentaire\r\n" + sources["src/pedagogy/a.js"] });
  assert.equal(a.closureSha256, b.closureSha256);
  assert.notEqual(a.modules.find(m => m.path.endsWith("a.js")).sha256LF, b.modules.find(m => m.path.endsWith("a.js")).sha256LF);
  assert.equal(a.modules.length, 2);
});

test("dépendances S6 : refus d'une fermeture incomplète, dynamique ou externe", async () => {
  for (const code of ["import '../core/absent.js';", "import 'ailleurs';", "import '/src/a.js';",
    "import('ailleurs');", "require('./ailleurs.js');", "export * from '../../../../secret.js';",
    "export * from 'https://example.invalid/a.js';", "export {x} from './a.js?version=1';"])
    await assert.rejects(audit({ "src/pedagogy/a.js": code }));
  await assert.rejects(audit({ "src/pedagogy/a.js": "import '../core/b.js';", "src/core/b.js": "export const b=1;" },
    undefined, ["src/pedagogy/a.js"]), /périmètre/);
  await assert.rejects(audit({ "src/pedagogy/a.js": "import '../core/b.js';" }, undefined,
    ["src/pedagogy/a.js", "src/core/b.js"]), /absent/);
  for (const p of ["../secret.js", "/secret.js", "src//a.js", "src/../a.js", "src/a.js\n"])
    await assert.rejects(audit({ [p]: "export const a=1;" }, [p]), /invalide/);
});

test("dépendances S6 : les deux modules pédagogiques réels ferment six sources préparées", async () => {
  const cheminsAutorises = ["src/pedagogy/lessons.js", "src/pedagogy/challenges.js", "src/core/angle.js",
    "src/core/exact-values.js", "src/core/engine.js", "src/core/format.js"];
  const resultat = await auditerDependancesModules({ racines: cheminsAutorises.slice(0, 2), cheminsAutorises,
    lire: p => readFile(new URL("../../" + p, import.meta.url), "utf8") });
  assert.deepEqual(resultat.modules.map(m => m.path), [...cheminsAutorises].sort());
  assert.match(resultat.closureSha256, /^[a-f0-9]{64}$/);
  assert.equal(resultat.modules.some(m => /store|state|ui/.test(m.path)), false);
});
