import test from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";
import { FONCTION, MARQUEUR_EQUIPE, MARQUEUR_JETON_QA } from "../../worker/recette/correctifs/acces-jeton-service.mjs";

test("la nouvelle lecture de démo exige la bonne identité signée, l’audience et l’hôte QA ; aucune écriture", async () => {
  const hote = "kermiclab-recette.kermic.workers.dev";
  const audience = "audience-de-test";
  const equipe = "example-test.cloudflareaccess.com";
  const client = "01".repeat(16) + ".access";
  const algo = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
  const { privateKey, publicKey } = await webcrypto.subtle.generateKey(algo, true, ["sign", "verify"]);
  const jwk = { ...await webcrypto.subtle.exportKey("jwk", publicKey), kid: "fixture" };
  const b64 = v => Buffer.from(JSON.stringify(v)).toString("base64url");
  const jwt = async extras => {
    const payload = { iss: "https://" + equipe, aud: [audience], common_name: client, exp: Math.floor(Date.now() / 1000) + 60, ...extras };
    const start = b64({ alg: "RS256", kid: jwk.kid }) + "." + b64(payload);
    const signature = await webcrypto.subtle.sign(algo, privateKey, new TextEncoder().encode(start));
    return start + "." + Buffer.from(signature).toString("base64url");
  };
  const source = FONCTION.replace(MARQUEUR_JETON_QA, client).replace(MARQUEUR_EQUIPE, equipe).replace("__HOTE_RECETTE__", hote);
  const { autorise, demoQA } = runInNewContext(source + "\n({autorise:accesRecetteAutorise,demoQA:lecturesPetitsPasDemoQA})", {
    URL, TextEncoder, TextDecoder, atob, crypto: webcrypto, async fetch(url) {
      assert.equal(url, "https://" + equipe + "/cdn-cgi/access/certs");
      return { ok: true, json: async () => ({ keys: [jwk] }) };
    }
  });
  const signed = await jwt({});
  const ctx = { access: { aud: audience, getIdentity: async () => null } };
  const call = (path, method, token, host = hote) => new Request("https://" + host + path, { method, headers: token ? { "cf-access-jwt-assertion": token } : {} });
  const atelier = "/maquette-parcours/atelier";
  const entree = "/maquette-parcours/labo-remediation-tdah";
  const doc = "/maquette-parcours/contenu-remediation-tdah.html";
  const demo = doc + "?depuis=atelier&demo=1";
  for (const path of [atelier, "/maquette-parcours/apprendre", "/maquette-parcours/modules.js?v=nav-20261206", entree, demo]) {
    const req = call(path, "GET", signed);
    assert.equal(await autorise(req, ctx), true, path);
    assert.equal(demoQA.has(req), path === entree || path === demo);
    assert.equal(await autorise(call(path, "POST", signed), ctx), false, path);
  }
  for (const path of [atelier+"/autre", entree+"?mode=personnel", doc, doc+"?depuis=atelier", demo+"&demo=0",
    "/admin/", "/api/stripe/checkout", "/api/compte-local/inscription", "/maquette-parcours/discuter", "/labs/remediation-tdah/"]) {
    assert.equal(await autorise(call(path, "GET", signed), ctx), false, path);
  }
  for (const token of ["", signed.slice(0, signed.lastIndexOf(".") + 1) + "AA", await jwt({aud:["autre"]}), await jwt({exp:1})]) {
    const req = call(demo, "GET", token);
    assert.equal(await autorise(req, ctx), false);
    assert.equal(demoQA.has(req), false);
  }
  assert.equal(await autorise(call(demo,"GET",signed,"kermiclab.online"),ctx),false);
  assert.equal(await autorise(call(demo,"GET",signed,"kermiclab-preprod.kermic.workers.dev"),ctx),false);
});
