import { test } from "node:test";
import assert from "node:assert/strict";
import { TAILLE_LOT, lots, plan } from "../../worker/recette/aligner-d1.mjs";

// Alignement de la D1 de recette (worker/recette/README.md) : lots sous la limite de taille de D1.
test("les instructions sont regroupées en lots sous la limite, une ligne trop longue part seule en requête paramétrée", () => {
  const objets = [{ type: "table", name: "t", sql: "CREATE TABLE t (id INTEGER, doc TEXT)" }];
  const lignes = { t: [{ id: 1, doc: "x".repeat(10) }, { id: 2, doc: "é'".repeat(TAILLE_LOT) }, ...Array.from({ length: 3000 }, (_, i) => ({ id: i + 3, doc: "y".repeat(100) }))] };
  const instructions = plan(objets, lignes, { parametres: true });
  const grosse = instructions.find((i) => typeof i !== "string");
  assert.deepEqual(grosse.params[0], 2);
  assert.equal(grosse.sql, 'INSERT INTO "t" ("id","doc") VALUES (?,?)');
  const l = lots(instructions);
  for (const lot of l) if (Array.isArray(lot)) assert.ok(lot.join("\n").length <= TAILLE_LOT);
  assert.equal(l.flat().length, instructions.length, "aucune instruction perdue");
  assert.ok(plan(objets, lignes).every((i) => typeof i === "string"), "sans parametres, le plan reste textuel");
});
