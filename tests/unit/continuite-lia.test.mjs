import { test } from "node:test";
import assert from "node:assert/strict";
import { actionDeFilLia } from "../../web/continuite-lia.js";

test("le fil distingue une demande explicite d'une simple mention du Web", () => {
  for (const q of ["Enrichis le sujet des fractions avec Brave.", "Peux-tu chercher des liens externes ?", "Please search online for more examples."]) {
    assert.equal(actionDeFilLia(q), "web", q);
  }
  for (const q of ["Fais-moi un résumé complet de notre discussion.", "Résume notre fil.", "Can you summarize the thread?"]) {
    assert.equal(actionDeFilLia(q), "resume", q);
  }
  for (const q of ["Brave est-il un navigateur ?", "Ne cherche pas sur Internet.", "Et pourquoi prends-tu la racine carrée ?"]) {
    assert.equal(actionDeFilLia(q), null, q);
  }
});
