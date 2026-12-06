import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validerContenu } from "../../scripts/lib/gabarit.mjs";

test("gabarit : les IDs historiques persistés restent uniques après réordonnancement", async () => {
  const c = JSON.parse(await readFile(new URL("../../catalogue/pythagore/contenu.json", import.meta.url), "utf8"));
  assert.equal(validerContenu(c), c);
  c.application.exercices.reverse();
  assert.equal(validerContenu(c), c);
  for (const valeur of [null, "app/1", "app-1\n", "a".repeat(41), 1]) {
    const copie = structuredClone(c); copie.application.exercices[0].legacyEventId = valeur;
    assert.throws(() => validerContenu(copie), /legacyEventId/);
  }
  const collision = structuredClone(c);
  collision.application.exercices[0].legacyEventId = collision.situation.etapes[0].legacyEventId;
  assert.throws(() => validerContenu(collision), /dupliqués/);
  const repli = structuredClone(c);
  delete repli.application.exercices[0].legacyEventId;
  repli.application.exercices[1].legacyEventId = "app-1";
  assert.throws(() => validerContenu(repli), /dupliqués/);
  const ancien = structuredClone(c);
  for (const ex of [...ancien.application.exercices, ...ancien.situation.etapes]) delete ex.legacyEventId;
  assert.equal(validerContenu(ancien), ancien);
});
