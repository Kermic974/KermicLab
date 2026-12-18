import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Script } from "node:vm";
import { gzipSync } from "node:zlib";
import { integrerPetitsPasAtelier, servirPetitsPasAtelier } from "../../worker/recette/atelier-petits-pas.mjs";
const ressources = { "/maquette-parcours/contenu-remediation-tdah.html": ["text/html; charset=utf-8", gzipSync("<body>2.4.7</body>").toString("base64")] };
const fragment = readFileSync(new URL("../../worker/recette/generated/colle.js.fragment", import.meta.url), "utf8").replace("__HOTE_RECETTE__", "recette.example");
const source = "const K2=" + JSON.stringify(ressources).slice(0, -1) + integrerPetitsPasAtelier(fragment) +
  "\nconst lecturesPetitsPasDemoQA = new WeakSet();\nasync function accesRecetteAutorise(_r, t) { return t.access === true; }";
const worker = (await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"))).default;
const entree = "/maquette-parcours/labo-remediation-tdah";
const direct = "/maquette-parcours/contenu-remediation-tdah.html";
const requete = (path, method = "GET", access = true, env = {}) => worker.fetch(new Request("https://recette.example" + path, { method }), env, { access });
test("l’Atelier ouvre le labo autonome sans transférer de paramètres", async () => {
  const res = await requete(entree + "?externe=https://example.com");
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("location"), direct + "?depuis=atelier");
  assert.equal(res.headers.get("cache-control"), "no-store");
});
test("la démo dépend d’un réglage explicite, sans affaiblir Access", async () => {
  const env = { PETITS_PAS_DEMO_ATELIER: "true" };
  assert.equal((await requete(entree, "GET", true, env)).headers.get("location"), direct + "?depuis=atelier&demo=1");
  assert.equal((await requete(entree, "GET", false, env)).status, 403);
  assert.equal((await requete(entree, "GET", true, { PETITS_PAS_DEMO_ATELIER: "false" })).headers.get("location"), direct + "?depuis=atelier");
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

test("pré-prod : ouvrir le labo en démo par défaut, espace personnel seulement sur choix explicite", () => {
  const origine="https://qa.example";
  const servir=path=>servirPetitsPasAtelier(new Request(origine+path),new URL(path,origine),ressources,{},true);
  assert.equal(servir(entree).headers.get("location"),direct+"?depuis=atelier&demo=1");
  assert.equal(servir(entree+"?mode=personnel").headers.get("location"),direct+"?depuis=atelier");
});

test("pré-prod : démo volatile, authentique CSP et aucun repli sur le stockage personnel", async () => {
  const html=readFileSync(new URL("../../Sample/lab/remediation-tdah.html",import.meta.url),"utf8");
  const source={ [direct]:["text/html; charset=utf-8",gzipSync(html).toString("base64")]};
  const origine="https://qa.example";
  const servir=(path,assets=source)=>servirPetitsPasAtelier(new Request(origine+path),new URL(path,origine),assets,{},true);
  const dem=await servir(direct+"?depuis=atelier&demo=1");
  assert.equal(dem.status,200);
  const doc=await dem.text();
  assert.match(doc,/Mode démo[\s\S]*Un rechargement efface tes changements/);
  const script=[...doc.matchAll(/<script>([\s\S]*?)<\/script>/gi)].find(m=>m[1].includes("const DEMO=true"))?.[1];
  assert.ok(script);
  assert.doesNotThrow(()=>new Script(script));
  assert.ok(doc.includes("sha256-"+createHash("sha256").update(script).digest("base64")));
  assert.doesNotMatch(script,/localStorage\.|sessionStorage\./);
  assert.match(script,/importFile'\)\.disabled=true/);
  const personal=await (await servir("/labs/remediation-tdah/")).text();
  assert.equal(personal,html);
  assert.equal((await servir(direct+"?depuis=atelier&demo=1",ressources)).status,503);
});

test("la démo reconnaît les balises script de casse mixte et recalcule la CSP", async () => {
  const html = readFileSync(new URL("../../Sample/lab/remediation-tdah.html", import.meta.url), "utf8")
    .replaceAll("<script>", "<ScRiPt>").replaceAll("</script>", "</sCrIpT>");
  const assets = { [direct]: ["text/html; charset=utf-8", gzipSync(html).toString("base64")] };
  const url = new URL(direct + "?depuis=atelier&demo=1", "https://qa.example");
  const res = await servirPetitsPasAtelier(new Request(url), url, assets, {}, true);
  assert.equal(res.status, 200);
  const doc = await res.text();
  const script = [...doc.matchAll(/<script>([\s\S]*?)<\/script>/gi)]
    .find((match) => match[1].includes("const DEMO=true"))?.[1];
  assert.ok(script);
  assert.ok(doc.includes("sha256-" + createHash("sha256").update(script).digest("base64")));
});

test("QA : le labo refuse tout repli personnel ou toute ressource non disponible", () => {
  const origine = "https://qa.example";
  const servir = (path, active, assets = ressources) => {
    const url = new URL(path, origine);
    return servirPetitsPasAtelier(new Request(url), url, assets, {}, active, true);
  };
  assert.equal(servir(entree, true).headers.get("location"), direct + "?depuis=atelier&demo=1");
  for (const chemin of [entree + "?mode=personnel", direct, direct + "?depuis=atelier", "/labs/remediation-tdah/"]) {
    assert.equal(servir(chemin, true).status, 403);
  }
  for (const chemin of [entree, direct + "?depuis=atelier&demo=1"]) {
    assert.equal(servir(chemin, false).status, 403);
    assert.equal(servir(chemin, true, {}).status, 503);
  }
});
