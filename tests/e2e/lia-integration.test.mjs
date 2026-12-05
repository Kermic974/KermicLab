import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import worker, { _reinitialiser } from "../../worker/src/index.js";
import { sha256Hex } from "../../web/compte-local.js";
import { creerD1Complet } from "../helpers/d1-complet.mjs";
import { COMPLEMENT_V2, verifierComplementNonConserve } from "../helpers/complement-v2.mjs";
import { servir, navigateur, ouvrir, racine } from "./outils.mjs";

const COMPTE = "00000000-0000-4000-8000-000000000003";
const JETON = "T".repeat(43);

for (const [ecran, viewport] of [["ordinateur", { width: 1280, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
  test(`Lia intégrée (${ecran}) : navigateur, vrai Worker, compte fictif et modèle simulé`, { timeout: 60000 }, async (t) => {
    _reinitialiser();
    const DB = creerD1Complet();
    t.after(() => DB.sqlite.close());
    DB.sqlite.prepare("INSERT INTO comptes_locaux (id, identifiant_hmac, mdp_sel, mdp_hash, mdp_iterations) VALUES (?, ?, ?, ?, ?)").run(COMPTE, "hmac", "sel", "hash", 1000);
    DB.sqlite.prepare("INSERT INTO sessions_locales (jeton_hash, compte_id, expire_a) VALUES (?, ?, ?)").run(await sha256Hex(JETON), COMPTE, 9999999999);
    DB.sqlite.prepare("INSERT INTO attributions_roles (type_compte, compte_id, role_id, roles, niveau) VALUES (?, ?, ?, ?, ?)").run("compte-local", COMPTE, "visiteur", '["visiteur"]', "solo");

    const serveur = await servir(`${racine}dist`);
    t.after(() => serveur.fermer());
    const nav = await navigateur();
    t.after(() => nav.close());
    const { page, contexte } = await ouvrir(nav, serveur.url, { viewport, locale: "fr-FR", isMobile: ecran === "mobile" });
    t.after(() => contexte.close());
    const config = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8"));
    const memeOrigine = ecran === "mobile";
    const api = memeOrigine ? serveur.url : config.apiUrl || serveur.url;
    if (memeOrigine) await page.route(`${serveur.url}/config.json`, (route) => route.fulfill({ json: { ...config, apiUrl: api } }));
    await contexte.addCookies([{ name: "recette_acces", value: "fictif", url: serveur.url }]);
    // Un cookie du domaine de l'API ne doit pas être joint sur le parcours inter-origines.
    if (!memeOrigine && api !== serveur.url) await contexte.addCookies([{ name: "recette_acces", value: "fictif", url: api, sameSite: "None", secure: true }]);
    const executions = [];
    const demandes = [];
    const attentes = [];
    let invalide = false;
    let ajouterComplement = false;
    const env = {
      DB, ORIGINES_AUTORISEES: serveur.url, LLM_ACTIF: "true", LIA_IA_ACTIVE: "true",
      AGENTS_ACTIFS: "orientation,metiers,conseiller-dys",
      AI: { async run(_modele, parametres) {
        const nom = parametres.response_format.json_schema.name;
        const message = JSON.parse(parametres.messages[1].content);
        executions.push({ nom, message });
        const contenu = nom === "avis_agent" ? { avis: "Commence par dessiner les parts.", citations: ["P1"] }
          : { intention: "apprendre", segments: [{ texte: message.notion_ouverte === "pythagore"
            ? "Dans un triangle rectangle, le carré de l’hypoténuse est la somme des deux autres carrés."
            : "Une fraction exprime une part. Par exemple, une part sur quatre donne un quart.", citations: [invalide ? "P999" : "P1"] }] };
        return { choices: [{ message: { content: JSON.stringify(contenu) }, finish_reason: "stop" }], usage: { completion_tokens: 70, prompt_tokens: 800 } };
      } }
    };
    // Séparer la page locale des ressources externes. Le vrai Worker reçoit les requêtes pertinentes,
    // via un pont de test en mémoire ; aucune donnée ne sort vers le service en ligne.
    await contexte.route("**/*", (route) => {
      const url = new URL(route.request().url());
      return url.origin === serveur.url ? route.continue() : route.abort();
    });
    const racines = new Set(["/auth/me", "/api/catalogue", "/api/suggestions", "/api/llm/status", "/api/chat", "/api/lia"]);
    await page.route((url) => url.origin === new URL(api).origin && (racines.has(url.pathname)
      || /^\/(?:api\/(?:compte-local|famille|professeur|relectures|theme|version)|maquettes)(?:\/|$)/.test(url.pathname)), async (route) => {
      const r = route.request();
      const url = new URL(r.url());
      const corps = r.postData();
      const headers = await r.allHeaders();
      if (corps && ["/api/lia", "/api/chat"].includes(url.pathname)) {
        demandes.push({ route: url.pathname, corps: JSON.parse(corps), cookie: headers.cookie });
      }
      const response = await worker.fetch(new Request(url, { method: r.method(), headers, ...(corps ? { body: corps } : {}) }),
        env, { waitUntil: (p) => attentes.push(Promise.resolve(p).catch(() => {})) });
      if (ajouterComplement && url.pathname === "/api/lia" && response.ok) {
        ajouterComplement = false;
        return route.fulfill({
          status: response.status, headers: Object.fromEntries(response.headers),
          json: { ...await response.json(), complementV2: COMPLEMENT_V2 },
        });
      }
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: Buffer.from(await response.arrayBuffer()) });
    });
    await page.addInitScript((jeton) => {
      sessionStorage.setItem("kermiclab:pseudo", "Test Lia");
      sessionStorage.setItem("kermiclab:llm:actif", "true");
      sessionStorage.setItem("kermiclab:compte-local", JSON.stringify({ v: 1, identifiant: "eleve-test", sel: "c2Vs", verificateur: "dmVy", iterations: 100000, serveur: true }));
      sessionStorage.setItem("kermiclab:compte-local:session", JSON.stringify({ identifiant: "eleve-test", serveur: { jeton, expire: Date.now() / 1000 + 300 } }));
    }, JETON);
    await page.goto(`${serveur.url}/#conversations`);
    await page.waitForLoadState("networkidle");
    const champ = page.locator("#question-accueil");
    const nouvelleDiscussion = async () => {
      if (ecran === "mobile") await page.locator("#messagerie-retour").click();
      await page.locator("#nouvelle-conversation-accueil").click();
    };
    const envoyer = async (texte, attendu) => {
      const reponses = page.locator("#fil .reponse-lia");
      const avant = await reponses.count();
      await champ.fill(texte);
      if (texte === "@maths") await champ.press("Tab"); // Accepter la suggestion, puis envoyer la mention.
      await champ.press("Enter");
      const reponse = reponses.nth(avant);
      await reponse.locator(".texte", { hasText: attendu }).waitFor();
      return reponse;
    };

    let reponse = await envoyer("Clara, j’hésite après la troisième", /formation ou quelle matière/);
    assert.deepEqual(demandes[0].corps.destinataires, ["orientation"]);
    assert.equal((demandes[0].cookie ?? "").includes("recette_acces=fictif"), memeOrigine || api === serveur.url);
    assert.match(await reponse.textContent(), /Aucun agent n’a été consulté/);
    assert.equal(executions.length, 0);
    assert.equal(DB.sqlite.prepare("SELECT count(*) AS n FROM equipe_llm_v2").get().n, 0);

    ajouterComplement = true;
    reponse = await envoyer("Lia, explique-moi les fractions", /une part sur quatre/);
    assert.equal(await reponse.locator(".note-source").count(), 1);
    const complement = reponse.getByRole("region", { name: "Complément avec sources citées" });
    assert.match(await complement.innerText(), /Atelier de partage[\s\S]*Éditeur fictif · Consulté le 2026-12-01/);
    assert.match(await complement.innerText(), /<b>Texte brut<\/b>/);
    assert.equal(await complement.locator("a, b").count(), 0);
    await verifierComplementNonConserve(page);

    // Cette relance doit emprunter /api/lia avant le catalogue et transporter la notion et le contexte.
    await envoyer("Un autre exemple ?", /une part sur quatre/);
    assert.equal(await page.locator("#fil .complement-web-v2").count(), 0);
    const relance = demandes.at(-1);
    assert.doesNotMatch(JSON.stringify(relance.corps), /sources-recette|Texte brut/);
    assert.equal(relance.route, "/api/lia");
    assert.equal(relance.corps.notion, "fractions");
    assert.equal(relance.corps.historique[0].question, "explique-moi les fractions");

    await nouvelleDiscussion();
    await envoyer("Lia, un autre exemple ?", /pas encore assez de contexte/);
    assert.equal(demandes.at(-1).corps.historique, undefined);
    assert.equal(demandes.at(-1).corps.notion, undefined);
    // Le même groupe doit suivre deux notions différentes, et ne rien reprendre après remise à zéro.
    for (const [question, notion] of [["Le théorème de Pythagore", "pythagore"], ["Les fractions", "fractions"]]) {
      await champ.fill(question);
      await champ.press("Enter");
      await page.locator(`#fil [data-maquette="${notion}"]`).waitFor();
      const debut = executions.length;
      const relais = await envoyer("@maths", notion === "pythagore" ? /triangle rectangle/ : /une part sur quatre/);
      assert.equal(demandes.at(-1).route, "/api/lia");
      assert.equal(demandes.at(-1).corps.mentionSeule, true);
      assert.equal(demandes.at(-1).corps.notion, notion);
      assert.equal(demandes.at(-1).corps.historique, undefined);
      assert.match(await relais.textContent(), /Maths, collège/);
      assert.match(await relais.locator(".sources-lia a").first().getAttribute("href"), new RegExp(`/maquettes/${notion}\\b`));
      assert.deepEqual(executions.slice(debut).map(({ nom }) => nom), ["avis_agent", "reponse_lia"]);
    }
    await nouvelleDiscussion();
    const appels = executions.length;
    await envoyer("@maths", /pas encore assez de contexte/);
    assert.equal(demandes.at(-1).corps.notion, undefined);
    assert.equal(executions.length, appels);

    await envoyer("Lia, explique-moi les fractions", /une part sur quatre/);
    invalide = true;
    reponse = await envoyer("Un autre exemple ?", /pas pu préparer une réponse fiable/);
    assert.equal(await reponse.locator(".note-source").count(), 0, "la synthèse invalide ne doit pas être rendue");
    assert.match(await reponse.locator(".sources-lia").textContent(), /fraction/i);
    await Promise.all(attentes);
    assert.ok(!JSON.stringify(DB.toutLeTexte()).includes("j’hésite après la troisième"), "pas de conservation du texte dans D1");
  });
}
