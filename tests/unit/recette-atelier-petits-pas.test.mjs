import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { integrerPetitsPasAtelier } from "../../worker/recette/atelier-petits-pas.mjs";
const ressources = { "/maquette-parcours/contenu-remediation-tdah.html": ["text/html; charset=utf-8", gzipSync("<body>2.4.7</body>").toString("base64")] };
const fragment = readFileSync(new URL("../../worker/recette/generated/colle.js.fragment", import.meta.url), "utf8").replace("__HOTE_RECETTE__", "recette.example");
const source = "const K2=" + JSON.stringify(ressources).slice(0, -1) + integrerPetitsPasAtelier(fragment) +
  "\nasync function accesRecetteAutorise(_r, t) { return t.access === true; }";
const worker = (await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"))).default;
const entree = "/maquette-parcours/labo-remediation-tdah";
const direct = "/maquette-parcours/contenu-remediation-tdah.html";
const requete = (path, method = "GET", access = true) => worker.fetch(new Request("https://recette.example" + path, { method }), {}, { access });
test("l’Atelier ouvre le labo autonome sans transférer de paramètres", async () => {
  const res = await requete(entree + "?externe=https://example.com");
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("location"), direct + "?depuis=atelier");
  assert.equal(res.headers.get("cache-control"), "no-store");
});
test("la protection est maintenue avant redirection, et le fichier direct est préservé", async () => {
  assert.equal((await requete(entree, "GET", false)).status, 403);
  assert.equal((await requete(direct + "?depuis=atelier", "GET", false)).status, 403);
  assert.equal((await requete(entree, "POST")).status, 404);
  assert.equal((await requete(direct)).headers.get("content-encoding"), "gzip");
  assert.equal((await requete(direct + "?depuis=atelier", "HEAD")).status, 200);
});
