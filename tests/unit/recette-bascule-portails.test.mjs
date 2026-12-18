import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

const glue = readFileSync(new URL("../../worker/recette/generated/colle.js.fragment", import.meta.url), "utf8")
  .replace("__HOTE_RECETTE__", "preprod.example.org");
const html = (label) => ["text/html; charset=utf-8", gzipSync(label).toString("base64")];
const resources = { "/index.html": html("historique"), "/maquette-parcours": html("refonte"), "/maquette-parcours/famille": html("famille") };
async function loadWorker(files) {
  const bundle = "const K2=" + JSON.stringify(files).slice(0, -1) + glue + `
    async function accesRecetteAutorise(_r, ctx) { return ctx.access === true; }
    function servePersonas() { return new Response("personas"); }
  `;
  return (await import("data:text/javascript;base64," + Buffer.from(bundle).toString("base64"))).default;
}
const worker = await loadWorker(resources);
const request = (path, mode, opts = {}) => (opts.worker ?? worker).fetch(
  new Request("https://" + (opts.host ?? "preprod.example.org") + path, { method: opts.method ?? "GET" }),
  { PORTAIL_ACTIF: mode },
  { access: opts.access ?? true },
);
const body = async (res) => gunzipSync(Buffer.from(await res.arrayBuffer())).toString("utf8");

test("accueil historique par défaut puis bascule et retour arrière", async () => {
  for (const [mode, expected] of [[undefined, "historique"], ["autre", "historique"], ["refonte", "refonte"], ["historique", "historique"]]) {
    const home = await request("/", mode);
    assert.equal(home.status, 200);
    assert.equal(await body(home), expected);
    assert.equal(await body(await request("/old/", mode)), "historique");
  }
});

test("l’alias new conserve la requête et évite les redirections permanentes", async () => {
  for (const [mode, target] of [["historique", "/maquette-parcours"], ["refonte", "/"]]) {
    for (const path of ["/new", "/new/"]) {
      const res = await request(path + "?source=guide", mode);
      assert.equal(res.status, 302);
      assert.equal(res.headers.get("location"), target + "?source=guide");
      assert.equal(res.headers.get("cache-control"), "no-store");
      assert.equal(res.headers.get("x-robots-tag"), "noindex, nofollow");
    }
  }
});

test("Access, méthodes et liens directs restent inchangés", async () => {
  for (const path of ["/", "/old", "/new", "/maquette-parcours/famille"]) {
    assert.equal((await request(path, "refonte", { access: false })).status, 403);
    assert.equal((await request(path, "refonte", { host: "wrong.example.org" })).status, 403);
  }
  assert.equal((await request("/new", "refonte", { method: "POST" })).status, 404);
  assert.equal((await request("/new/nested", "refonte")).status, 404);
  const head = await request("/old", "refonte", { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  assert.equal(await body(await request("/maquette-parcours/famille", "refonte")), "famille");
  assert.equal(await (await request("/recette/personas", "refonte")).text(), "personas");
});

test("une refonte absente ne remplace jamais l’accueil historique", async () => {
  const sansRefonte = await loadWorker({ "/index.html": resources["/index.html"] });
  assert.equal(await body(await request("/", "refonte", { worker: sansRefonte })), "historique");
});
