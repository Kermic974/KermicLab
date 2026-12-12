import { test } from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { FONCTION, actualiserAccesRecette, corrigerColle, corrigerRecette } from "../../worker/recette/correctifs/acces-jeton-service.mjs";

// Correctif d'accès de la recette (worker/recette/README.md) : propriétaire ou jeton de service vérifié.
const CLIENT = "0123456789abcdef0123456789abcdef.access", EQUIPE = "equipe-test.cloudflareaccess.com", AUD = "aud-recette";
const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");

const QA_CLIENT = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.access", QA_HOST = "kermiclab-recette.kermic.workers.dev";
async function contexte({ client = CLIENT, clientQA = "", equipe = EQUIPE, hote = QA_HOST } = {}) {
  const paire = await webcrypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await webcrypto.subtle.exportKey("jwk", paire.publicKey)), kid: "cle-1" };
  const appels = [];
  const faux = async (url, options = {}) => { if (!["follow", "manual"].includes(options.redirect)) throw new TypeError("Invalid redirect value"); appels.push(url); return new Response(JSON.stringify({ keys: [jwk] }), { status: 200 }); };
  const source = FONCTION.replaceAll("__JETON_SERVICE_RECETTE__", client).replaceAll("__JETON_SERVICE_QA__", clientQA).replaceAll("__HOTE_RECETTE__", hote).replaceAll("__EQUIPE_ACCESS__", equipe).replaceAll("__PROPRIETAIRE_RECETTE__", "proprietaire@example.org");
  const autorise = new Function("fetch", source + "\nreturn accesRecetteAutorise;")(faux);
  const signer = async (charge, entete = { alg: "RS256", kid: "cle-1" }) => {
    const corps = b64(entete) + "." + b64(charge);
    const signature = await webcrypto.subtle.sign("RSASSA-PKCS1-v1_5", paire.privateKey, new TextEncoder().encode(corps));
    return corps + "." + Buffer.from(signature).toString("base64url");
  };
  return { autorise, signer, appels };
}
const maintenant = () => Math.floor(Date.now() / 1000);
const charge = (x = {}) => ({ common_name: CLIENT, iss: "https://" + EQUIPE, aud: [AUD], exp: maintenant() + 600, nbf: maintenant() - 5, type: "app", ...x });
const requete = (jwt) => ({ headers: new Headers(jwt ? { "cf-access-jwt-assertion": jwt } : {}) });
const ctx = (identite = null, aud = AUD) => ({ access: { aud, getIdentity: async () => identite } });

test("le correctif remplace le contrôle d'identité de la colle une seule fois et ajoute la fonction à recette.js", () => {
  const colle = 'if(n.hostname!==V8||!t.access||(await t.access.getIdentity())?.email?.toLowerCase()!=="__PROPRIETAIRE_RECETTE__")return new Response("x",{status:403});';
  const c = corrigerColle(colle);
  assert.ok(c.includes("!(await accesRecetteAutorise(e,t))") && !c.includes("getIdentity"));
  assert.throws(() => corrigerColle(c), /déjà corrigée/);
  assert.throws(() => corrigerColle("rien"), /0 occurrence/);
  const r = corrigerRecette("function recette(){}\n");
  assert.ok(r.includes("async function accesRecetteAutorise(requete, ctx)"));
  assert.throws(() => corrigerRecette(r), /déjà corrigé/);
});

test("accès accordé au propriétaire et au seul jeton de service vérifié", async () => {
  const { autorise, signer, appels } = await contexte();
  assert.equal(await autorise(requete(), ctx({ email: "Proprietaire@Example.org" })), true, "propriétaire");
  assert.equal(await autorise(requete(), ctx({ email: "autre@example.org" })), false, "autre adresse");
  assert.equal(await autorise(requete(await signer(charge())), ctx()), true, "jeton de service valide");
  assert.equal(appels[0], "https://" + EQUIPE + "/cdn-cgi/access/certs");
  assert.equal(await autorise(requete(await signer(charge({ common_name: "ffffffffffffffffffffffffffffffff.access" }))), ctx()), false, "autre jeton");
  assert.equal(await autorise(requete(await signer(charge({ aud: ["autre-application"] }))), ctx()), false, "autre audience");
  assert.equal(await autorise(requete(await signer(charge({ iss: "https://autre.cloudflareaccess.com" }))), ctx()), false, "autre émetteur");
  assert.equal(await autorise(requete(await signer(charge({ exp: maintenant() - 1 }))), ctx()), false, "expiré");
  assert.equal(await autorise(requete(await signer(charge(), { alg: "none", kid: "cle-1" })), ctx()), false, "algorithme refusé");
  const valide = await signer(charge());
  const [e, , s] = valide.split(".");
  assert.equal(await autorise(requete(e + "." + b64(charge({ common_name: CLIENT, exp: maintenant() + 9999 })) + "." + s), ctx()), false, "charge modifiée");
  assert.equal(await autorise(requete(valide), { access: undefined }), false, "Access absent");
  assert.equal(await autorise(requete(), ctx()), false, "sans jeton ni adresse");
});

test("sans identifiant de jeton ou sans équipe à la construction, la voie du jeton reste fermée", async () => {
  for (const options of [{ client: "" }, { equipe: "" }, { client: "__JETON_SERVICE_RECETTE__" }]) {
    const { autorise, signer } = await contexte(options);
    assert.equal(await autorise(requete(await signer(charge())), ctx()), false, JSON.stringify(options));
  }
});

test("le jeton QA signé reste limité à son hôte de test et au parcours autorisé", async () => {
  const { autorise, signer } = await contexte({ clientQA: QA_CLIENT });
  const jwt = await signer(charge({ common_name: QA_CLIENT }));
  const r = (url, method = "GET") => new Request(url, { method, headers: { "cf-access-jwt-assertion": jwt } });
  assert.equal(await autorise(r("https://" + QA_HOST + "/new"), ctx()), true);
  assert.equal(await autorise(r("https://" + QA_HOST + "/recette/devoirs-qa", "POST"), ctx()), true);
  assert.equal(await autorise(r("https://" + QA_HOST + "/api/admin/comptes"), ctx()), false);
  assert.equal(await autorise(r("https://" + QA_HOST + "/recette/modules-compte", "POST"), ctx()), false);
  assert.equal(await autorise(r("https://kermiclab-preprod.kermic.workers.dev/new"), ctx()), false);
  assert.equal(await autorise(r("https://" + QA_HOST + "/new"), ctx(null, "autre-app")), false);
});

test("le constructeur actualise seulement le bloc de contrôle d’accès", () => {
  const r = "const anterieur = 1;\n" + FONCTION.replace("__JETON_SERVICE_QA__", "ancienne-valeur") + "\nconst suivant = 2;";
  const actualise = actualiserAccesRecette(r);
  assert.ok(actualise.startsWith("const anterieur = 1;") && actualise.endsWith("const suivant = 2;"));
  assert.match(actualise, /__JETON_SERVICE_QA__/);
  assert.doesNotMatch(actualise, /ancienne-valeur/);
  assert.throws(() => actualiserAccesRecette("sans fonction"), /absent ou ambigu/);
});

test("navigation QA : seuls les écrans, ressources et lectures de compte listés, en GET", async () => {
  const { autorise, signer } = await contexte({ clientQA: QA_CLIENT });
  const jwt = await signer(charge({ common_name: QA_CLIENT }));
  const r = (url, method = "GET", headers = true) => new Request("https://" + QA_HOST + url, {
    method, headers: headers ? { "cf-access-jwt-assertion": jwt } : {},
  });
  for (const chemin of ["/maquette-parcours", "/new/compte", "/maquette-parcours/agenda",
    "/maquette-parcours/bureau", "/maquette-parcours/espaces", "/maquette-parcours/progression",
    "/maquette-parcours/compte-module.js?v=test", "/api/compte-local/moi", "/recette/session-compte.css"]) {
    assert.equal(await autorise(r(chemin), ctx()), true, chemin);
    assert.equal(await autorise(r(chemin, "POST"), ctx()), false, chemin + " POST");
    assert.equal(await autorise(r(chemin, "GET", false), ctx()), false, chemin + " sans identité");
  }
  for (const chemin of ["/", "/old", "/index.html", "/admin", "/api/admin/comptes", "/maquette-parcours/admin.js",
    "/maquette-parcours/discuter", "/api/discussions", "/recette/discussions-compte", "/api/compte-local/inscription",
    "/recette/stripe-achat-qa", "/api/stripe/checkout", "/recette/gestion-compte-qa", "/api/compte-local/moi/autre",
    "/maquette-parcours/%63ompte-module.js", "/maquette-parcours/nope.css"]) {
    assert.equal(await autorise(r(chemin), ctx()), false, chemin);
  }
  assert.equal(await autorise(r("/maquette-parcours/compte", "PUT"), ctx()), false);
});


test("la lecture Mon compte QA exige un jeton vérifié et reste propre à la recette", async () => {
  const cible = "/recette/session-compte";
  const { autorise, signer } = await contexte({ clientQA: QA_CLIENT });
  const jwt = await signer(charge({ common_name: QA_CLIENT }));
  const r = (hote, method, assertion) => new Request("https://" + hote + cible, {
    method, headers: assertion ? { "cf-access-jwt-assertion": assertion } : {},
  });
  assert.equal(await autorise(r(QA_HOST, "GET", jwt), ctx()), true);
  assert.equal(await autorise(r(QA_HOST, "POST", jwt), ctx()), false);
  assert.equal(await autorise(r(QA_HOST, "GET"), ctx()), false);
  const preprod = "kermiclab-preprod.kermic.workers.dev";
  const pre = await contexte({ clientQA: QA_CLIENT, hote: preprod });
  assert.equal(await pre.autorise(r(preprod, "GET", await pre.signer(charge({ common_name: QA_CLIENT }))), ctx()), false);
});
