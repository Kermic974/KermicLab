import { test } from "node:test";
import assert from "node:assert/strict";
import { jouerRecetteCinqBrave } from "../helpers/lia-cinq-brave.mjs";

test("Lia + 4 professeurs : le lien Brave et le corpus V2 coexistent sans changer la réponse", async () => {
  const traces = await jouerRecetteCinqBrave();
  assert.deepEqual(traces.map(({ id, appels, liens, corpus, tours }) => [id, appels, liens, corpus, tours.length]), [
    ["sans-web", 0, 0, 0, 8], ["accord", 1, 1, 1, 8], ["sans-accord", 0, 0, 0, 8],
    ["revocation", 1, 0, 0, 8], ["indisponible", 1, 0, 1, 8],
  ]);
});
