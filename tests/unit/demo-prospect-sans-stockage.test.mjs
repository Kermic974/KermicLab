import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const code = readFileSync(new URL("../../worker/recette/recette.js", import.meta.url), "utf8");
const modele = readFileSync(new URL("../../worker/recette/ressources/maquette-parcours/prospect.js", import.meta.url), "utf8");
const start = code.indexOf("async function prospectCreateRecette(");
const end = code.indexOf("\nasync function adminStripeRecette(", start);
const c = {
  module: { exports: {} },
  document: { readyState: "loading", addEventListener() {} },
  Response,
  lirePetitJson: (request) => request.json(),
  personaJson: (body, status = 200) => Response.json(body, { status }),
};
runInNewContext(modele, c);
const handler = runInNewContext(code.slice(start, end) + "\nprospectCreateRecette", c);
const env = new Proxy({}, { get: (_, property) => assert.fail("Liaison lue en Démo : " + property) });
const url = new URL("https://preprod.example.invalid/maquette-parcours/prospect-recette");
const ref = "784ff919-504a-479d-98e8-c5eae5747d83";
const data = { profil:"solo", offre:"solo-base", cycle:"mensuel", enfants:0, requete:ref };
function make(body, {method = "POST", origin = url.origin} = {}) {
  return new Request(url, { method, headers: { origin, "content-type":"application/json" }, ...(method === "POST" ? {body:JSON.stringify(body)} : {}) });
}

test("un devis Solo reste simulé, sans liaison, persistance, paiement ni cache", async () => {
  const r = await handler(make(data), env, url);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("Cache-Control"), "no-store");
  const x = await r.json();
  assert.equal(x.reference, ref);
  assert.equal(x.simulation, true);
  assert.equal(x.conserve, false);
  assert.equal(x.prix.cents, 99);
  assert.equal(x.essai.jours, 7);
  assert.equal(x.essai.prelevement, false);
  assert.equal(Date.parse(x.essai.fin)-Date.parse(x.essai.debut), 7*86400000);
});

test("l'offre Gratuite reste simulée et ne crée pas d’essai", async () => {
  const x = await (await handler(make({...data, offre:"gratuit"}), env, url)).json();
  assert.equal(x.prix.cents, 0);
  assert.equal(x.essai, null);
  assert.equal(x.conserve, false);
});

test("aucune confirmation côté élève et les garde-fous existants restent en place", async () => {
  assert.equal((await handler(make({...data, profil:"eleve"}), env, url)).status,400);
  assert.equal((await handler(make(data, {method:"GET"}), env, url)).status,405);
  assert.equal((await handler(make(data, {origin:"https://other.invalid"}), env, url)).status,403);
});
