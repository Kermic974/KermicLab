import { test } from "node:test";
import assert from "node:assert/strict";
import { jouerRecetteProfesseurV1 } from "../helpers/web-v1-professeur-scenario.mjs";

test("recette 02 : professeur direct, vraie route et vrai index V1, fournisseur exclusivement simulé", async () => {
  const bilan = await jouerRecetteProfesseurV1();
  assert.equal(bilan.length, 11);
  assert.equal(bilan.filter(({ liens }) => liens > 0).length, 2);
});
