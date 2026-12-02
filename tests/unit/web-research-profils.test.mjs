import { test } from "node:test";
import assert from "node:assert/strict";
import { preferencesWebValides, enregistrerProfilWeb, proposerSourceWeb, lireProfilWeb } from "../../worker/src/web-research-profils.js";

test("préférences strictes et agents connus", () => {
  const p = preferencesWebValides({ internet: true, agents: { lia: false } }, ["lia"]);
  assert.equal(p.agents.lia, false);
  assert.throws(() => preferencesWebValides({ internet: "true", agents: {} }, ["lia"]));
  assert.throws(() => preferencesWebValides({ internet: true, agents: { inconnu: true } }, ["lia"]));
});

test("activation interdite sans consentement serveur", async () => {
  await assert.rejects(enregistrerProfilWeb(null, "a", { internet: true, agents: {} }, ["lia"]), /consentement-requis/);
});

test("source personnelle insérée sans statut fourni par le client", async () => {
  const appels = [];
  const db = { prepare(sql) { return { bind(...args) { appels.push({ sql, args }); return { async run() {} }; } }; } };
  await proposerSourceWeb(db, "a", "LUMNI.FR");
  assert.deepEqual(appels[0].args, ["a", "lumni.fr"]);
  assert.match(appels[0].sql, /DO NOTHING/);
  await assert.rejects(proposerSourceWeb(db, "a", "https://lumni.fr"), /domaine-invalide/);
});

test("profil absent : refus par défaut", async () => {
  const db = { prepare() { return { bind() { return { async first() { return null; }, async all() { return { results: [] }; } }; } }; } };
  assert.deepEqual(await lireProfilWeb(db, "a"), { internet: false, agents: {}, sources: [] });
});
