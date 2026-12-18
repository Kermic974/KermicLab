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

test("Classique intègre le même HTML 2.4.7 sur son chemin historique", async () => {
  for (const chemin of ["/labs/remediation-tdah", "/labs/remediation-tdah/", "/labs/remediation-tdah/index.html"]) {
    const res = await requete(chemin);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("location"), null);
    assert.equal(res.headers.get("content-type"), ressources[direct][0]);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(await res.text(), "<body>2.4.7</body>");
  }
});

test("l’alias Classique préserve le contrôle Access et la réponse HEAD", async () => {
  const classique = "/labs/remediation-tdah/";
  assert.equal((await requete(classique, "GET", false)).status, 403);
  assert.equal((await requete(classique, "HEAD", false)).status, 403);
  assert.equal((await requete(classique, "POST")).status, 404);
  assert.equal((await requete(classique + "autre.html")).status, 404);
  const head = await requete(classique, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("x-content-type-options"), "nosniff");
  assert.equal(await head.text(), "");
});
