import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import vm from "node:vm";
import { libelleSouscriptionSandbox, integrerComptePilote, servirComptePilote, servirPageComptePilote } from "../../worker/recette/compte-pilote.mjs";
const origine = "https://recette.exemple.workers.dev";
const configRecette = { hote: new URL(origine).hostname, mode: "recette" };
const configPreprod = { hote: "preprod.exemple.workers.dev", mode: "preprod" };
const token = "A".repeat(43);
const id = "01234567-89ab-cdef-0123-456789abcdef";
const appels = [];
const app = { fetch(r) {
  const path = new URL(r.url).pathname; appels.push(path);
  return Response.json(path.endsWith("inscription") ? { jeton: token } : path.endsWith("compte-local/moi")
    ? { id, donneesPrivees: 1 } : path.endsWith("compte-local/souscription")
    ? { roles: [{ id: "visiteur" }], actuelle: { libelle: "Gratuite" }, historique: ["non exposé"] }
    : { roles: ["visiteur"], familles: 1 });
} };
const courriel = "test.technique@recette.kermiclab.online";
const db = { prepare(sql) { return { bind() { return { async run() {}, async first() { return sql.startsWith("SELECT 1") ? null : { courriel }; } }; } }; } };
function requete(path, { base = origine, identifiant, method = "GET", origin, jeton, email = courriel, config = configRecette, baseQa = db } = {}) {
  const url = new URL(path, base), headers = new Headers();
  if (origin) headers.set("origin", origin);
  if (jeton) headers.set("authorization", "Bearer " + jeton);
  if (identifiant) headers.set("content-type", "application/json");
  const r = new Request(url, { method, headers, body: identifiant ? JSON.stringify({ identifiant, courriel: email }) : undefined });
  return servirComptePilote(r, url, { DB: baseQa }, {}, app, {}, config);
}
test("fermé hors pré-prod/recette ou hors liste exacte", async () => {
  assert.equal(await requete("/api/compte-local/etat", { base: "https://www.kermiclab.online" }), null);
  assert.equal(await requete("/api/compte-local/compte/supprimer"), null);
});
test("module sans mode pilote inactif ; seuls les deux modes prévus sont acceptés", () => {
  assert.equal(integrerComptePilote("inchangé"), "inchangé");
  assert.throws(() => integrerComptePilote("", "production"), /Mode de compte pilote invalide/);
});
test("pré-prod : même hôte configuré et domaine de contact distinct", async () => {
  const path = "/api/compte-local/inscription";
  const base = "https://" + configPreprod.hote;
  const options = { base, origin: base, method: "POST", identifiant: "test-technique", config: configPreprod };
  assert.equal(await requete(path, { ...options, config: null }), null);
  assert.equal(await requete(path, { ...options, config: configRecette }), null);
  assert.equal((await requete(path, options)).status, 400);
  assert.equal((await requete(path, { ...options, email: "test.technique@preprod.kermiclab.online" })).status, 200);
});
test("inscription réservée aux identifiants techniques, même origine", async () => {
  const path = "/api/compte-local/inscription";
  assert.equal((await requete(path, { method: "POST", identifiant: "prenom", origin: origine })).status, 400);
  assert.equal((await requete(path, { method: "POST", identifiant: "test-technique", origin: "https://www.kermiclab.online" })).status, 403);
  assert.equal((await requete(path, { method: "POST", identifiant: "test-technique", origin: origine, email: "" })).status, 400);
  assert.equal((await requete(path, { method: "POST", identifiant: "test-technique", origin: origine, email: "test.technique@preprod.kermiclab.online" })).status, 400);
  assert.equal((await requete(path, { method: "POST", identifiant: "test-technique", origin: origine })).status, 200);
});
test("sans jeton aucun appel applicatif ; avec jeton projection minimale", async () => {
  const path = "/recette/session-compte", nb = appels.length;
  assert.equal((await requete(path)).status, 401);
  assert.equal(appels.length, nb);
  assert.deepEqual(await (await requete(path, { jeton: token })).json(),
    { connecte: true, id, roles: ["visiteur"], environnement: "recette", courriel, offre: "Gratuite", etatOffre: "disponible" });
});

test("lectures du profil et de l’abonnement : session requise, aucune écriture", async () => {
  for (const route of ["moi", "souscription"]) {
    const chemin = "/api/compte-local/" + route;
    const avant = appels.length;
    const anonyme = await requete(chemin);
    assert.equal(anonyme.status, 401);
    assert.equal((await anonyme.json()).erreur, "non-connecte");
    assert.equal(appels.length, avant);
    assert.equal(await requete(chemin, { base: "https://www.kermiclab.online", jeton: token }), null);
    assert.equal((await requete(chemin, { method: "POST", jeton: token, origin: origine })).status, 405);
    assert.equal(appels.length, avant);
    assert.equal((await requete(chemin, { jeton: token })).status, 200);
    assert.equal(appels.at(-1), chemin);
  }
});

test("liens visibles dans les deux accueils de recette uniquement", async () => {
  const rewriter = globalThis.HTMLRewriter;
  const cas = [
    ["/index.html", "/new", "Passer à Nouvelle", configRecette, origine],
    ["/maquette-parcours", "/old", "Revenir à Classique", configRecette, origine],
    ["/maquette-parcours/compte", null, null, configRecette, origine],
    ["/index.html", null, null, configPreprod, "https://" + configPreprod.hote],
  ];
  try {
    for (const [page, destination, libelle, config, base] of cas) {
      const insertions = [];
      globalThis.HTMLRewriter = class {
        on(tag, handler) {
          if (tag === "body") handler.element({
            prepend: (texte) => insertions.push(texte), append() {},
          });
          return this;
        }
        transform(reponse) { return reponse; }
      };
      const url = new URL(page, base);
      const html = gzipSync("<html><head></head><body></body></html>").toString("base64");
      const reponse = servirPageComptePilote(new Request(url), url, page, "text/html", html, {}, config);
      assert.equal(reponse.status, 200);
      await reponse.text();
      if (destination) {
        assert.equal(insertions.length, 1);
        assert.ok(insertions[0].includes('href="' + destination + '">' + libelle + "</a>"));
      } else {
        assert.deepEqual(insertions, []);
      }
    }
  } finally {
    if (rewriter === undefined) delete globalThis.HTMLRewriter;
    else globalThis.HTMLRewriter = rewriter;
  }
});

test("Nouvelle ajoute le formulaire sans toucher au compte existant ni à la production", async () => {
  const script = (await (await requete("/recette/session-compte.js")).text()).trimEnd();
  function inspect(mode, path, local, session) {
    const champs = [];
    let ajout = null;
    const ancre = { before: (n) => { ajout = n; }, querySelector: () => null };
    const titreScenario = { textContent: 'Créer mon compte' };
    vm.runInNewContext(script.replace(/afficherSessionPilote\("recette"\);$/, "afficherSessionPilote(mode);"), {
      mode,
      location: { pathname: path },
      window: { addEventListener() {} },
      sessionStorage: { getItem: () => session },
      localStorage: { getItem: () => local },
      document: {
        readyState: "complete", documentElement: { lang: "fr" },
        querySelector: () => null,
        getElementById: (key) => key === "creer-un-compte" ? ancre : key === "kp-titre" ? titreScenario : null,
        createElement(tag) {
          const n = { tag, enfants: [], append(...enfants) { this.enfants.push(...enfants); }, setAttribute() {}, addEventListener() {} };
          if (tag === "input") champs.push(n);
          return n;
        },
      },
    });
    return { ajout, champs, titreScenario };
  }
  for (const mode of ["preprod", "recette"]) {
    const r = inspect(mode, "/maquette-parcours/compte", null, null);
    assert.equal(r.ajout?.id, "inscription-serveur-nouvelle");
    assert.equal(r.ajout.tag, "section");
    assert.equal(r.ajout.enfants[0].textContent, "Créer mon compte ou me connecter");
    assert.deepEqual(Array.from(r.ajout.enfants[2].enfants, n => n.tag), ["form", "form"]);
    assert.equal(r.titreScenario.textContent, "Tester mon compte");
    assert.equal(r.champs.find((c) => c.name === "courriel")?.placeholder, "prenom.nom@" + mode + ".kermiclab.online");
    assert.equal(inspect(mode, "/maquette-parcours/compte", "compte-existant", null).ajout, null);
    assert.equal(inspect(mode, "/maquette-parcours/compte", null, "{}").ajout, null);
    assert.equal(inspect(mode, "/maquette-parcours/agenda", null, null).ajout, null);
  }
  assert.equal(inspect("production", "/maquette-parcours/compte", null, null).ajout, null);
});


test("la carte sépare l’accès applicatif du cycle réel de la souscription de test", async () => {
  const etat = (etat) => ({ etat });
  const disponible = etat("disponible");
  const montrer = (achat, essai = disponible) => libelleSouscriptionSandbox({ achat, essai });
  assert.match(montrer(etat("mensuel")), /active : Solo sans IA · mensuel/);
  assert.match(montrer(etat("annuel")), /active : Solo sans IA · annuel/);
  assert.match(montrer(etat("changement")), /annuel non confirmé/);
  assert.match(montrer(etat("demande")), /souscription non confirmée/);
  assert.match(montrer(etat("annule")), /souscription Stripe Sandbox annulée/i);
  assert.match(montrer(disponible, { etat: "essai", offre: "parent", cycle: "year" }), /actif : Parent · annuel/);
  assert.match(montrer(disponible, etat("annule")), /essai Stripe Sandbox annulé/i);
  assert.match(montrer(disponible), /aucune souscription Stripe Sandbox active/i);
  assert.match(montrer(etat("indisponible")), /statut Stripe Sandbox indisponible/i);
  assert.match(montrer(undefined), /vérification/i);
  assert.match(libelleSouscriptionSandbox({ achat: etat("annuel") }, false), /Stripe Sandbox subscription: Solo without AI · annual/);
  const navigateur = (await (await requete("/recette/session-compte.js")).text()).trimEnd();
  assert.match(navigateur, /function libelleSouscriptionSandbox/);
  assert.match(navigateur, /Offre applicative : /);
  assert.match(navigateur, /les droits du compte ne changent pas/);
});

test("Mon compte QA exige une session et un contact fictif du miroir recette", async () => {
  const path = "/recette/session-compte";
  const config = { ...configRecette, lectureSessionCompteQA: true };
  assert.equal((await requete(path, { config })).status, 401);
  assert.equal((await requete(path, { config, jeton: token })).status, 403);
  const baseQa = { prepare() { return { bind() { return { async first() {
    return { courriel: "qa.pv12b-solo@recette.kermiclab.online" };
  } }; } }; } };
  const rep = await requete(path, { config, jeton: token, baseQa });
  assert.equal(rep.status, 200);
  assert.equal((await rep.json()).offre, "Gratuite");
});
