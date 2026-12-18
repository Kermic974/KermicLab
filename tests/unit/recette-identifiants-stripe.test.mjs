import { test } from "node:test";
import assert from "node:assert/strict";
import { MARQUEUR_ABONNEMENT, corrigerRecette } from "../../worker/recette/correctifs/identifiants-stripe.mjs";

// Correctif de recette : sandbox Stripe distinctes entre préproduction et recette (worker/recette/README.md).
test("l'abonnement de la sandbox de la préproduction est remplacé par un marqueur, partout et une seule fois", () => {
  const source = 'refs.add("sub_1AbCdEfGhIjKlMnOpQ");\n[key==="a"?"sub_1AbCdEfGhIjKlMnOpQ":null]';
  const r = corrigerRecette(source);
  assert.ok(!r.includes("sub_1AbCdEfGhIjKlMnOpQ"));
  assert.equal(r.split(MARQUEUR_ABONNEMENT).length - 1, 2);
  assert.equal(corrigerRecette(r), r, "idempotent");
  assert.equal(corrigerRecette("rien"), "rien");
  assert.throws(() => corrigerRecette('"sub_1AbCdEfGhIjKlMnOpQ" "sub_9ZyXwVuTsRqPoNmLkJ"'), /plusieurs abonnements/);
});
