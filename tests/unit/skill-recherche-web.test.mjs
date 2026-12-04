import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../../worker/src/index.js";
import index from "../../worker/src/web-research-index.js";
import { configurationAdmin, configurationPublique } from "../../worker/src/configuration.js";
import { executerRechercheWeb } from "../../worker/src/skills/recherche-web.js";
import { preparerScenarioExtraits } from "../helpers/web-extraits-scenario.mjs";

const HOTE = "www.lumni.fr";
const COMPTE = "00000000-0000-4000-8000-000000000221";

async function preparer(t) {
  const { db } = await preparerScenarioExtraits();
  t.after(() => db.sqlite.close());
  db.sqlite.exec("DELETE FROM web_research_listes; INSERT INTO web_research_listes VALUES ('global','www.lumni.fr','validee');");
  db.sqlite.exec("INSERT INTO reglages (cle,valeur) VALUES ('param:WEB_RESEARCH_APPELS_JOUR','1')");
  let requetes = 0, appelsIA = 0, incident = "";
  t.mock.method(globalThis, "fetch", async (url) => {
    requetes++;
    const u = new URL(url);
    assert.equal(u.origin, "https://api.search.brave.com");
    assert.equal(u.searchParams.get("q"), "site:www.lumni.fr fractions");
    if (incident === "consentement") db.sqlite.exec("UPDATE familles_liens SET recherche_web=0");
    if (incident === "session") db.sqlite.exec("DELETE FROM sessions_locales");
    if (incident === "resultats") return Response.json({ web: { results: [
      { url: "https://lumni.fr/racine" }, { url: "https://education.example.org/hors-perimetre" },
      { url: "https://www.lumni.fr/une-ressource" }, { url: "https://www.lumni.fr/autre-ressource" }
    ] } });
    if (incident === "panne") return new Response(null, { status: 502 });
    return Response.json({ web: { results: [{ url: `https://${HOTE}/ressource-test`, description: "extrait-fictif-autorise" }] } });
  });
  const env = { DB: db, LLM_ACTIF: "false",
    AI: { async run() { appelsIA++; throw Error("modèle indisponible"); } },
    WEB_RESEARCH_INDEX: { fetch(r) { return index.fetch(r, { WEB_RESEARCH_BRAVE_TOKEN: "test-fictif", WEB_RESEARCH_MODE: env.WEB_RESEARCH_MODE }); } },
  };
  async function demander(extra = {}) {
    const rep = await worker.fetch(new Request("https://api.kermiclab.test/api/lia", {
      method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${"F".repeat(43)}` },
      body: JSON.stringify({ message: "Enrichis le sujet des fractions avec Brave.", langue: "fr", notion: "fractions",
        rechercheWeb: true, destinataires: ["prof-college-maths"], ...extra }),
    }), env, { waitUntil() {} });
    return { statut: rep.status, donnees: await rep.json() };
  }
  return { db, env, demander, compteurs: () => [requetes, appelsIA], incident: (v) => { incident = v; } };
}

test("demande explicite : recherche autonome, aucun modèle ni quota IA, quota Web conservé", async (t) => {
  const { db, demander, compteurs } = await preparer(t);
  const r = await demander();
  assert.equal(r.statut, 200);
  assert.equal(r.donnees.type, "recherche-web");
  assert.equal(r.donnees.skill.prompt, "recherche-web-v1");
  assert.deepEqual(r.donnees.destinataires.consultes, []);
  assert.deepEqual(r.donnees.destinataires.encadrementWeb, ["prof-college-maths"]);
  assert.deepEqual(r.donnees.sourcesWeb.map((s) => s.domaine), [HOTE]);
  assert.equal(r.donnees.avis, undefined);
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM equipe_llm_v2").get().n, 0);
  assert.deepEqual((await demander()).donnees.sourcesWeb, [], "le quota Web empêche un deuxième appel");
  assert.deepEqual(compteurs(), [1, 0]);
  assert.doesNotMatch(JSON.stringify(db.toutLeTexte()), /ressource-test|extrait-fictif-autorise/);
});

test("l'encadrement reste bloquant sans génération et un refus ne déclenche pas Brave", async (t) => {
  const { db, demander, compteurs } = await preparer(t);
  assert.deepEqual((await demander({ rechercheWeb: false })).donnees.sourcesWeb, []);
  db.sqlite.exec("UPDATE web_research_agents SET internet=0 WHERE agent='prof-college-maths'");
  assert.deepEqual((await demander()).donnees.sourcesWeb, []);
  db.sqlite.exec("UPDATE web_research_agents SET internet=1 WHERE agent='prof-college-maths'; UPDATE familles_liens SET recherche_web=0");
  assert.deepEqual((await demander()).donnees.sourcesWeb, []);
  assert.deepEqual(compteurs(), [0, 0]);
});

test("la session révoquée pendant l’appel rend le lien non restituable", async (t) => {
  const { demander, compteurs, incident } = await preparer(t);
  incident("session");
  assert.deepEqual((await demander()).donnees.sourcesWeb, []);
  assert.deepEqual(compteurs(), [1, 0]);
});

test("le skill est réutilisable avec un autre agent et peut être coupé sans solliciter l’index", async (t) => {
  const { env, compteurs } = await preparer(t);
  const params = { demandee: true, compteId: COMPTE, agentId: "prof-college-maths", sujet: "fractions", langue: "fr",
    verifierSession: async () => true };
  const vide = await executerRechercheWeb({ ...env, SKILLS_ACTIFS: "lia-orchestratrice" }, params);
  assert.deepEqual(vide.sourcesWeb, []);
  assert.deepEqual(compteurs(), [0, 0]);
  const autorise = await executerRechercheWeb(env, params);
  assert.deepEqual(autorise.sourcesWeb.map((s) => s.domaine), [HOTE]);
  assert.deepEqual(compteurs(), [1, 0]);
});

test("502 fournisseur : ni relance automatique, ni appel modèle", async (t) => {
  const { demander, compteurs, incident } = await preparer(t);
  incident("panne");
  const r = await demander();
  assert.equal(r.donnees.type, "recherche-web");
  assert.deepEqual(r.donnees.sourcesWeb, []);
  assert.deepEqual(compteurs(), [1, 0]);
});

test("l’activation d’un skill déterministe n’expose pas le réglage privé", () => {
  const env = { LLM_ACTIF: "false", WEB_RESEARCH_ACTIF: "true" };
  const skills = (c) => c.modules.flatMap((m) => m.skills);
  assert.equal(skills(configurationPublique(env)).some((s) => s.id === "recherche-web"), false);
  assert.equal(skills(configurationAdmin(env)).find((s) => s.id === "recherche-web").actif, true);
});

test("pilote : compte absent, incorrect ou non configuré, zéro appel et aucun quota", async (t) => {
  const { db, env, demander, compteurs } = await preparer(t);
  env.WEB_RESEARCH_MODE = "pilote-lumni";
  assert.deepEqual((await demander()).donnees.sourcesWeb, []);
  env.WEB_RESEARCH_PILOTE_COMPTE = "00000000-0000-4000-8000-000000000222";
  assert.deepEqual((await demander()).donnees.sourcesWeb, []);
  env.WEB_RESEARCH_PILOTE_COMPTE = COMPTE;
  env.WEB_RESEARCH_MODE = "inconnu";
  assert.deepEqual((await demander()).donnees.sourcesWeb, []);
  assert.deepEqual(compteurs(), [0, 0]);
  assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM web_research_quotas").get().n, 0);
});

test("pilote : une demande Lia, un appel Lumni exact, même si d’autres domaines et un quota supérieur sont autorisés", async (t) => {
  const { db, env, demander, compteurs, incident } = await preparer(t);
  env.WEB_RESEARCH_MODE = "pilote-lumni";
  env.WEB_RESEARCH_PILOTE_COMPTE = COMPTE;
  db.sqlite.exec("UPDATE reglages SET valeur='5' WHERE cle='param:WEB_RESEARCH_APPELS_JOUR'; INSERT INTO web_research_listes VALUES ('global','education.example.org','validee');");
  assert.deepEqual((await demander({ rechercheWeb: false })).donnees.sourcesWeb, []);
  incident("resultats");
  const r = await demander();
  assert.equal(r.donnees.type, "recherche-web");
  assert.deepEqual(r.donnees.destinataires.consultes, []);
  assert.deepEqual(r.donnees.destinataires.encadrementWeb, ["prof-college-maths"]);
  assert.deepEqual(r.donnees.sourcesWeb.map((s) => s.url), ["https://www.lumni.fr/une-ressource", "https://www.lumni.fr/autre-ressource"]);
  assert.deepEqual((await demander()).donnees.sourcesWeb, [], "un seul appel par jour sur le compte pilote");
  assert.deepEqual(compteurs(), [1, 0]);
});

test("pilote : Lumni absent de la liste effective ou délégation refusée, zéro appel", async (t) => {
  const { db, env, demander, compteurs } = await preparer(t);
  env.WEB_RESEARCH_MODE = "pilote-lumni";
  env.WEB_RESEARCH_PILOTE_COMPTE = COMPTE;
  db.sqlite.exec("DELETE FROM web_research_listes; INSERT INTO web_research_listes VALUES ('global','lumni.fr','validee');");
  assert.deepEqual((await demander()).donnees.sourcesWeb, []);
  db.sqlite.exec("INSERT INTO web_research_listes VALUES ('global','www.lumni.fr','validee'); UPDATE web_research_agents SET internet=0 WHERE agent='prof-college-maths';");
  assert.deepEqual((await demander()).donnees.sourcesWeb, []);
  assert.deepEqual(compteurs(), [0, 0]);
});

test("pilote : consentement retiré pendant l’appel, rien affiché ni rappelé", async (t) => {
  const { env, demander, compteurs, incident } = await preparer(t);
  env.WEB_RESEARCH_MODE = "pilote-lumni";
  env.WEB_RESEARCH_PILOTE_COMPTE = COMPTE;
  incident("consentement");
  assert.deepEqual((await demander()).donnees.sourcesWeb, []);
  assert.deepEqual((await demander()).donnees.sourcesWeb, []);
  assert.deepEqual(compteurs(), [1, 0]);
});

test("index privé du pilote : une liste non exacte est refusée avant le fournisseur", async (t) => {
  const { compteurs } = await preparer(t);
  for (const domaines of [[], ["lumni.fr"], ["www.lumni.fr", "education.example.org"], ["www.lumni.fr", "www.lumni.fr"]]) {
    const r = await index.fetch(new Request("https://index.invalid/recherche", { method: "POST",
      body: JSON.stringify({ sujet: "fractions", langue: "fr", limite: 4, domaines })
    }), { WEB_RESEARCH_MODE: "pilote-lumni", WEB_RESEARCH_BRAVE_TOKEN: "test-fictif" });
    assert.equal(r.status, 400);
  }
  assert.deepEqual(compteurs(), [0, 0]);
});

test("pilote : prof direct et recherche Lia sans vérification de session ne peuvent appeler l’index", async (t) => {
  const { env, compteurs } = await preparer(t);
  env.WEB_RESEARCH_MODE = "pilote-lumni";
  env.WEB_RESEARCH_PILOTE_COMPTE = COMPTE;
  const commun = { compteId: COMPTE, sujet: "fractions", langue: "fr", demandee: true };
  const direct = await executerRechercheWeb(env, { ...commun, agentId: "prof-college-maths", verifierSession: async () => true });
  assert.deepEqual(direct.sourcesWeb, []);
  const sansSession = await executerRechercheWeb(env, { ...commun, agentId: "lia" });
  assert.deepEqual(sansSession.sourcesWeb, []);
  assert.deepEqual(compteurs(), [0, 0]);
});
