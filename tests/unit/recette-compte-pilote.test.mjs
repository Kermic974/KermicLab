import test from "node:test";
import assert from "node:assert/strict";
import { servirComptePilote } from "../../worker/recette/compte-pilote.mjs";
const origine = "https://kermiclab-recette.kermic.workers.dev";
const token = "A".repeat(43);
const id = "01234567-89ab-cdef-0123-456789abcdef";
const appels = [];
const app = { fetch(r) {
  const path = new URL(r.url).pathname; appels.push(path);
  return Response.json(path.endsWith("inscription") ? { jeton: token } : path.endsWith("compte-local/moi")
    ? { id, donneesPrivees: 1 } : { roles: ["visiteur"], familles: 1 });
} };
const courriel = "test.technique@recette.kermiclab.online";
const db = { prepare(sql) { return { bind() { return { async run() {}, async first() { return sql.startsWith("SELECT 1") ? null : { courriel }; } }; } }; } };
function requete(path, { base = origine, identifiant, method = "GET", origin, jeton, email = courriel } = {}) {
  const url = new URL(path, base), headers = new Headers();
  if (origin) headers.set("origin", origin);
  if (jeton) headers.set("authorization", "Bearer " + jeton);
  if (identifiant) headers.set("content-type", "application/json");
  const r = new Request(url, { method, headers, body: identifiant ? JSON.stringify({ identifiant, courriel: email }) : undefined });
  return servirComptePilote(r, url, { DB: db }, {}, app, {});
}
test("fermé hors pré-prod/recette ou hors liste exacte", async () => {
  assert.equal(await requete("/api/compte-local/etat", { base: "https://www.kermiclab.online" }), null);
  assert.equal(await requete("/api/compte-local/compte/supprimer"), null);
});
test("inscription réservée aux identifiants techniques, même origine", async () => {
  const path = "/api/compte-local/inscription";
  assert.equal((await requete(path, { method: "POST", identifiant: "prenom", origin: origine })).status, 400);
  assert.equal((await requete(path, { method: "POST", identifiant: "test-technique", origin: "https://www.kermiclab.online" })).status, 403);
  assert.equal((await requete(path, { method: "POST", identifiant: "test-technique", origin: origine, email: "" })).status, 400);
  assert.equal((await requete(path, { method: "POST", identifiant: "test-technique", origin: origine, email: "test.technique@preprod.kermiclab.online" })).status, 400);
  assert.equal((await requete(path, { method: "POST", identifiant: "test-technique", origin: origine })).status, 200);
});
test("sans jeton aucun appel applicatif ; avec jeton projection minimale", async () => {
  const path = "/recette/session-compte", nb = appels.length;
  assert.equal((await requete(path)).status, 401);
  assert.equal(appels.length, nb);
  assert.deepEqual(await (await requete(path, { jeton: token })).json(),
    { connecte: true, id, roles: ["visiteur"], environnement: "recette", courriel });
});
