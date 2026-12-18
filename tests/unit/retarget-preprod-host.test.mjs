import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync, gunzipSync } from "node:zlib";
import { retargetPreprod } from "../../scripts/retarget-preprod-host.mjs";

const old = "kermiclab-lia-recette.demo.workers.dev";
const current = "kermiclab-preprod.demo.workers.dev";
const page = '<a href="https://' + old + '/compte">Compte</a>';
const originalZip = gzipSync("texte intact").toString("base64");
const msg = "Accès Cloudflare requis pour la recette Lia.";
const gate = 'if(n.hostname!==V8||!t.access||(await t.access.getIdentity())?.email?.toLowerCase()!=="owner@example.invalid") return new Response("' + msg + '",{status:403});';
const source = 'var K2={"/page":["text/html","' + gzipSync(page).toString("base64") + '"],"/intact":["text/plain","' + originalZip + '"]},Y2={};var V8="' + old + '";async function fetch(e,r,t){let n=new URL(e.url);' + gate + '}';
const pack = (code) => '--b\r\nContent-Disposition: form-data; name="recette.mjs"; filename="recette.mjs"\r\nContent-Type: application/javascript+module\r\n\r\n'+code+'\r\n--b--\r\n';
test("actualise le contrôle d’hôte et le lien embarqué sans toucher à Access", async () => {
  const fix = await retargetPreprod(pack(source), "demo");
  assert.equal(fix.codeHits, 1);
  assert.equal(fix.resourceHits, 1);
  assert.equal(fix.resources, 2);
  assert.match(fix.module, new RegExp(current.replaceAll(".", "\\.")));
  assert.ok(fix.module.includes(gate));
  assert.ok(fix.module.includes(originalZip));
  assert.ok(!fix.module.includes(old));
  let base = fix.module.match(/"\/page":\["text\/html","([^"]+)"\]/)[1];
  assert.equal(gunzipSync(Buffer.from(base, "base64")).toString(), page.replaceAll(old, current));
});
test("refuse un module inattendu, une cible étrangère et une carte partielle", async () => {
  await assert.rejects(() => retargetPreprod(pack(source).replace('filename="recette.mjs"','filename="other.mjs"'),"demo"), /multipart/);
  await assert.rejects(() => retargetPreprod(source,"other"), /non reconnue/);
  await assert.rejects(() => retargetPreprod(source.replace(',"/intact"',',, "/intact"'),"demo"), /inattendue/);
});
