import assert from "node:assert/strict";
import test from "node:test";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { creerWorkerRecetteS7 } from "../../worker/src/recette-s7.js";

const origine = "https://recette.example.invalid";
const issuer = "https://equipe-fictive.cloudflareaccess.com";
const audience = "audience-recette";
const configurationStatique = { origineRecette: origine, apiUrl: "", mesureGoogle: "", testRolesTemporaire: false };
const { privateKey, publicKey } = await generateKeyPair("RS256", { extractable: true });
const autreCle = (await generateKeyPair("RS256")).privateKey;
const jeuCles = createLocalJWKSet({ keys: [{ ...await exportJWK(publicKey), kid: "recette", alg: "RS256" }] });
const maintenant = Math.floor(Date.now() / 1000);
const claims = { iss: issuer, aud: [audience], exp: maintenant + 600, nbf: maintenant - 60 };
const signer = (contenu, cle = privateKey) => new SignJWT(contenu).setProtectedHeader({ alg: "RS256", kid: "recette" }).sign(cle);
const valide = await signer(claims);

function banc({ chargerCles, configuration = configurationStatique } = {}) {
  const clesDemandees = [], assets = [];
  const worker = creerWorkerRecetteS7({ configurationStatique: configuration, chargerCles: url => {
    clesDemandees.push(url.href);
    return chargerCles ? chargerCles(url) : jeuCles;
  } });
  const appeler = (path, { jeton = valide, methode = "GET", headers: ajout = {}, base = origine, env: surcharge = {} } = {}) => {
    const headers = new Headers(ajout);
    if (jeton) headers.set("Cf-Access-Jwt-Assertion", jeton);
    const env = {
      RECETTE_ORIGINE: origine, RECETTE_ACCESS_ISSUER: issuer, RECETTE_ACCESS_AUD: audience,
      ASSETS: { fetch(requete) {
        assets.push(requete);
        return new Response("Asset de test", { headers: { "cache-control": "public, max-age=60" } });
      } },
      ...surcharge
    };
    return worker.fetch(new Request(base + path, { method: methode, headers }), env, {});
  };
  return { appeler, assets, clesDemandees };
}

test("l'origine de recette, les réglages Access et le jeton sont requis avant toute lecture", async () => {
  const { appeler, assets, clesDemandees } = banc();
  const cas = [
    { jeton: null, headers: { cookie: `CF_Authorization=${valide}` } },
    { env: { RECETTE_ORIGINE: undefined } },
    { env: { RECETTE_ACCESS_AUD: "" } },
    { env: { RECETTE_ACCESS_ISSUER: "https://recette.example.invalid" } },
    { env: { RECETTE_ACCESS_ISSUER: issuer + "/" } },
    { base: "https://essai.kermiclab.pages.dev" },
    { headers: { origin: "https://autre.example.invalid" } }
  ];
  for (const options of cas) {
    for (const chemin of ["/recette-s7/systeme-solaire/", "/style.css", "/api/sante"]) {
      const refus = await appeler(chemin, options);
      assert.equal(refus.status, 403);
      assert.equal(await refus.text(), "");
      assert.equal(refus.headers.get("cache-control"), "private, no-store");
    }
  }
  assert.deepEqual(assets, []);
  assert.deepEqual(clesDemandees, []);
  assert.equal((await banc({ configuration: { ...configurationStatique, apiUrl: "https://api.example.invalid" } }).appeler("/style.css")).status, 403);
  const publique = "https://kermiclab.online";
  assert.equal((await banc({ configuration: { ...configurationStatique, origineRecette: publique } })
    .appeler("/style.css", { base: publique, env: { RECETTE_ORIGINE: publique } })).status, 403);
});

test("Access écarte une mauvaise signature, audience, émission, validité ou indisponibilité des clés", async () => {
  const { appeler, assets, clesDemandees } = banc();
  const { exp, ...sansExpiration } = claims;
  const invalides = await Promise.all([
    signer(claims, autreCle), signer({ ...claims, aud: ["audience-autre"] }),
    signer({ ...claims, iss: "https://autre-equipe.cloudflareaccess.com" }), signer(sansExpiration),
    signer({ ...claims, exp: maintenant - 1 }), signer({ ...claims, nbf: maintenant + 600 }),
    new SignJWT(claims).setProtectedHeader({ alg: "HS256", kid: "recette" }).sign(new Uint8Array(32))
  ]);
  for (const jeton of ["invalide", ...invalides]) assert.equal((await appeler("/style.css", { jeton })).status, 403);
  assert.deepEqual(assets, []);
  assert.deepEqual(clesDemandees, [issuer + "/cdn-cgi/access/certs"]);
  const panne = banc({ chargerCles: () => { throw new Error("Échec de résolution JWKS"); } });
  assert.equal((await panne.appeler("/api/sante")).status, 403);
});

test("le jeton valide ouvre la lecture réelle et les assets demandés sur la même origine", async () => {
  const { appeler, assets } = banc();
  const sante = await appeler("/api/sante");
  assert.equal(sante.status, 200);
  const { ok, maquettes } = await sante.json();
  assert.equal(ok, true);
  assert.ok(maquettes > 0);
  let lectures = 0;
  const catalogue = await appeler("/api/catalogue", { env: { DB: { prepare() { lectures++; throw new Error("D1 appelé"); } } } });
  assert.equal(catalogue.status, 200);
  assert.equal(lectures, 0);
  assert.ok((await catalogue.json()).notions.some(n => n.id === "fractions"));
  const statut = await appeler("/api/llm/status", { env: { AI: { run() { throw new Error("IA appelée"); } } } });
  assert.equal(statut.status, 200);
  assert.equal((await statut.json()).actif, false);
  assert.deepEqual(await (await appeler("/api/parcours")).json(), { parcours: [] });
  const page = await appeler("/maquettes/fractions?lang=fr");
  assert.match(page.headers.get("x-kermiclab-maquette"), /^fractions@/);
  assert.match(await page.text(), /"allowedParentOrigins":\s*\[\s*"https:\/\/recette\.example\.invalid"/);
  assert.equal(await (await appeler("/maquettes/fractions", { methode: "HEAD" })).text(), "");

  const copie = await appeler("/recette-s7/systeme-solaire/", { headers: {
    "cf-access-authenticated-user-email": "jeton-de-test", cookie: "session=synthetique", authorization: "Bearer faux"
  } });
  assert.equal(copie.headers.get("content-security-policy"), "frame-ancestors 'self'");
  assert.equal(copie.headers.get("cache-control"), "private, no-store");
  assert.equal(copie.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(await copie.text(), "Asset de test");
  assert.equal(assets.length, 1);
  assert.deepEqual([...assets[0].headers], []);
  assert.equal((await appeler("/api/compte-local")).status, 404);
  assert.equal((await appeler("/api/labos")).status, 404);
  assert.equal((await appeler("/api/chat", { methode: "POST" })).status, 405);
  assert.equal(assets.length, 1, "aucune route hors liste ne bascule vers les assets");
});

test("les ouvertures usuelles du catalogue et du labo chargent les copies de recette exactes", async () => {
  const configuration = { ...configurationStatique, routesRecetteS7: {
    "/maquettes/fractions": { id: "fractions", version: "1.1.0" },
    "/labs/systeme-solaire/": { id: "systeme-solaire", version: "1.1.0" }
  } };
  const { appeler, assets } = banc({ configuration });
  assert.equal((await appeler("/maquettes/fractions?lang=fr", { jeton: null })).status, 403);
  assert.equal(assets.length, 0);

  const fr = await appeler("/maquettes/fractions?lang=fr");
  assert.equal(fr.status, 200);
  assert.equal(fr.headers.get("x-kermiclab-maquette"), "fractions@1.1.0");
  assert.equal(fr.headers.get("content-security-policy"), "frame-ancestors 'self'");
  assert.equal(await fr.text(), "Asset de test");
  const labo = await appeler("/labs/systeme-solaire/?mode=explore");
  assert.equal(labo.headers.get("content-security-policy"), "frame-ancestors 'self'");
  assert.equal(await labo.text(), "Asset de test");
  assert.deepEqual(assets.map(r => new URL(r.url).pathname), ["/recette-s7/fractions/", "/recette-s7/systeme-solaire/"]);

  const autreLangue = await appeler("/maquettes/fractions?lang=en");
  assert.doesNotMatch(await autreLangue.text(), /kermiclab-recette-s7/);
  assert.equal(assets.length, 2);
});
