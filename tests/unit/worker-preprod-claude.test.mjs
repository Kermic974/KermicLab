import assert from "node:assert/strict";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { creerWorkerPreprodClaude } from "../../worker/preprod/routeur-preprod-claude.js";

const origine = "https://preprod.example.invalid";
const proprietaire = "proprietaire@example.invalid";
const env = { ORIGINE_RECETTE: origine, PROPRIETAIRE_RECETTE: proprietaire };
const ctx = { access: { async getIdentity() { return { email: proprietaire.toUpperCase() }; } } };
const routes = {
  "/maquettes/fractions": { id: "fractions", version: "1.1.0" },
  "/labs/systeme-solaire/": { id: "systeme-solaire", version: "1.1.0" }
};
const pageRecette = gzipSync("<html>Copie S7</html>");
const pageHistorique = gzipSync("<html>Site historique</html>");

function banc({ recetteS7 = { origine, routes }, copieAbsente = false } = {}) {
  const appelsApplication = [];
  const appelsSite = [];
  const worker = creerWorkerPreprodClaude({
    recetteS7,
    application: {
      async fetch(requete, environnement, contexte) {
        appelsApplication.push({ requete, environnement, contexte });
        return new Response("Application", { statusText: "Application de test" });
      }
    },
    servirSite(requete, { exact = false } = {}) {
      const { pathname } = new URL(requete.url);
      appelsSite.push({ pathname, methode: requete.method, exact });
      if (exact && (copieAbsente || !["/recette-s7/fractions/", "/recette-s7/systeme-solaire/"].includes(pathname)))
        return new Response(null, { status: 404 });
      return new Response(exact ? pageRecette : pageHistorique, {
        headers: {
          "content-encoding": "gzip",
          "content-type": "text/html; charset=utf-8",
          "content-security-policy": "default-src 'self'"
        }
      });
    }
  });
  function appeler(chemin, { base = origine, identite = ctx, environnement = env, ...init } = {}) {
    return worker.fetch(new Request(base + chemin, init), environnement, identite);
  }
  return { appeler, appelsApplication, appelsSite };
}

test("les modes Claude et S7 exigent l’identité du propriétaire retournée par Access", async () => {
  for (const recetteS7 of [null, { origine, routes }]) {
    const { appeler, appelsApplication, appelsSite } = banc({ recetteS7 });
    for (const options of [
      { identite: {}, headers: { "cf-access-authenticated-user-email": proprietaire } },
      { identite: { access: { async getIdentity() { return { email: "autre@example.invalid" }; } } } },
      { identite: { access: { async getIdentity() { throw new Error("Access indisponible"); } } } },
      { base: "https://autre.example.invalid" }
    ]) {
      assert.equal((await appeler("/api/sante", options)).status, 403);
      assert.equal((await appeler("/recette-s7/fractions/", options)).status, 403);
    }
    assert.deepEqual(appelsApplication, []);
    assert.deepEqual(appelsSite, []);
  }
});

test("la recette S7 exige une origine d’artefact, de requête et d’environnement identique", async () => {
  const { appeler, appelsApplication, appelsSite } = banc({ recetteS7: { origine: "https://autre.example.invalid", routes } });
  assert.equal((await appeler("/maquettes/fractions")).status, 403);
  assert.equal((await appeler("/api/sante")).status, 403);
  assert.deepEqual(appelsApplication, []);
  assert.deepEqual(appelsSite, []);

  const recette = banc();
  assert.equal((await recette.appeler("/style.css", { base: origine.replace("https:", "http:") })).status, 403);
  assert.deepEqual(recette.appelsSite, []);
});

test("les URL naturelles et directes servent les copies S7 exactes avec leur gzip et la CSP", async () => {
  const { appeler, appelsApplication, appelsSite } = banc();
  for (const [chemin, id, methode] of [
    ["/maquettes/fractions", "fractions", "GET"],
    ["/maquettes/fractions?lang=fr", "fractions", "GET"],
    ["/labs/systeme-solaire/?mode=explore", "systeme-solaire", "HEAD"],
    ["/recette-s7/fractions/", "fractions", "GET"]
  ]) {
    const reponse = await appeler(chemin, { method: methode });
    assert.equal(reponse.status, 200);
    assert.equal(reponse.headers.get("cache-control"), "private, no-store");
    assert.equal(reponse.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.equal(reponse.headers.get("content-security-policy"), "frame-ancestors 'self'");
    assert.equal(reponse.headers.get("content-encoding"), "gzip");
    assert.equal(reponse.headers.get("content-type"), "text/html; charset=utf-8");
    if (chemin.startsWith("/maquettes/")) assert.equal(reponse.headers.get("x-kermiclab-maquette"), "fractions@1.1.0");
    assert.deepEqual(Buffer.from(await reponse.arrayBuffer()), methode === "HEAD" ? Buffer.alloc(0) : pageRecette);
    assert.deepEqual(appelsSite.at(-1), { pathname: "/recette-s7/" + id + "/", methode, exact: true });
  }
  assert.deepEqual(appelsApplication, []);
});

test("une copie S7 absente ne bascule pas sur la page d’accueil ni sur l’application", async () => {
  const { appeler, appelsApplication, appelsSite } = banc({ copieAbsente: true });
  assert.equal((await appeler("/maquettes/fractions?lang=fr")).status, 404);
  assert.equal((await appeler("/recette-s7/introuvable/")).status, 404);
  assert.deepEqual(appelsApplication, []);
  assert.deepEqual(appelsSite, [
    { pathname: "/recette-s7/fractions/", methode: "GET", exact: true },
    { pathname: "/recette-s7/introuvable/", methode: "GET", exact: true }
  ]);
});

test("la recette délègue les fiches hors pilote en français et en anglais, avec des API en lecture seule", async () => {
  const { appeler, appelsApplication, appelsSite } = banc();
  const delegations = ["/maquettes/fractions?lang=en", "/maquettes/antiquite?lang=fr", "/api/sante"];
  for (const chemin of delegations) assert.equal(await (await appeler(chemin)).text(), "Application");
  assert.deepEqual(appelsApplication.map(appel => appel.requete.url), delegations.map(chemin => origine + chemin));
  assert.equal((await appeler("/api/compte-local")).status, 404);
  for (const chemin of ["/api/chat", "/maquettes/fractions", "/recette-s7/fractions/", "/style.css"]) {
    const refus = await appeler(chemin, { method: "POST" });
    assert.equal(refus.status, 405);
    assert.equal(refus.headers.get("allow"), "GET, HEAD");
  }
  assert.equal(appelsApplication.length, delegations.length);
  assert.deepEqual(appelsSite, []);
});

test("le mode Claude historique conserve les appels API et la desserte statique ordinaire", async () => {
  const { appeler, appelsApplication, appelsSite } = banc({ recetteS7: null });
  const campagne = { ...env, CAMPAGNE_RECETTE: "test" };
  const reponseApi = await appeler("/api/professeur/resultats", { environnement: campagne, method: "POST", body: "exemple" });
  assert.equal(reponseApi.status, 200);
  assert.equal(reponseApi.statusText, "Application de test");
  assert.equal(reponseApi.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(await reponseApi.text(), "Application");
  assert.equal(appelsApplication.length, 1);
  assert.equal(appelsApplication[0].environnement, campagne);
  assert.equal(appelsApplication[0].contexte, ctx);
  assert.equal(appelsApplication[0].requete.method, "POST");
  assert.equal(await appelsApplication[0].requete.text(), "exemple");

  const reponseSite = await appeler("/maquettes/fractions?lang=fr");
  assert.equal(reponseSite.headers.get("content-security-policy"), "default-src 'self'");
  assert.equal(reponseSite.headers.get("content-encoding"), "gzip");
  assert.deepEqual(Buffer.from(await reponseSite.arrayBuffer()), pageHistorique);
  assert.deepEqual(appelsSite, [{ pathname: "/maquettes/fractions", methode: "GET", exact: false }]);
});
