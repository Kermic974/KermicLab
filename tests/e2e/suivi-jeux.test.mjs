import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { servir, navigateur, ouvrir, racine, simulerApiKermiclab, NAVIGATION_RACCOURCIS, surchargerConfig } from "./outils.mjs";
import { creerD1Complet } from "../helpers/d1-complet.mjs";
import worker, { _reinitialiser } from "../../worker/src/index.js";
import { sha256Hex } from "../../web/compte-local.js";
import { VERSION_CONSENTEMENT } from "../../web/comptes.js";
import { VERSION_ACCORD_ELEVE } from "../../web/professeur.js";
import { injecterOriginesParent } from "../../worker/src/origines-pages.js";
import { classificationJeu } from "../../web/contrat-jeux.js";

let serveur, nav, api;
before(async () => {
  serveur = await servir(`${racine}dist`);
  nav = await navigateur();
  api = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")).apiUrl || serveur.url;
});
after(async () => { await nav?.close(); await serveur?.fermer(); });
const suivi = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements"))?.jeux ?? {});

async function demarrer() {
  const session = await ouvrir(nav, serveur.url, { locale: "fr-FR" });
  const { page } = session;
  await page.addInitScript(() => { try { sessionStorage.setItem("kermiclab:pseudo", "Testeur"); } catch { /* sandbox */ } });
  const jeux = [
    { id: "sudoku", titre: "Sudoku", categorie: "calcul" },
    { id: "2048", titre: "2048", categorie: "calcul" },
    { id: "echecs", titre: "Échecs", categorie: "strategie" },
    { id: "pendu", titre: "Le pendu", categorie: "mots" }
  ].map((jeu) => ({ ...jeu, matiere: "jeux", classification: classificationJeu(jeu.id) }));
  await simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette: "", jeux });
  await page.route(`${api}/maquettes/**`, async (r) => {
    const id = new URL(r.request().url()).pathname.split("/").at(-1);
    const html = await readFile(`${racine}catalogue/${id}/page.html`, "utf8");
    return r.fulfill({ contentType: "text/html", body: injecterOriginesParent(html, [serveur.url]) });
  });
  await page.goto(serveur.url);
  await page.click(".barre-laterale [data-nav=jeux]");
  await page.locator("[data-jeu=sudoku]").waitFor();
  return session;
}

test("Jeux : filtre, suivi réel Sudoku avec aides, KPI affichés et aucun acquis scolaire", async () => {
  const { page, contexte, erreurs } = await demarrer();
  try {
    await page.click("[data-categorie-jeu=calcul]");
    assert.equal(await page.locator(".jeu-carte").count(), 2);
    await page.selectOption("#famille-jeu", "nombres");
    assert.equal(await page.locator(".jeu-carte").count(), 1);
    await page.click("[data-categorie-jeu=mots]");
    assert.equal(await page.locator(".jeu-carte").count(), 0, "la famille et la catégorie se combinent");
    await page.click("[data-categorie-jeu=tous]");
    await page.selectOption("#famille-jeu", "logique");
    await page.click("[data-jeu=sudoku]");
    const cadre = page.frameLocator("#bulle-cadre");
    await cadre.getByRole("grid", { name: "Grille de Sudoku" }).waitFor();
    assert.deepEqual(await suivi(page), {}, "ouvrir et restaurer ne fabriquent pas de tentative");
    const indice = cadre.getByRole("button", { name: "💡 Indice", exact: true });
    for (let i = 0; i < 81; i++) {
      if ((await cadre.locator('#panneau-application [data-sortie="message"]').textContent()).includes("Grille résolue")) break;
      await indice.click();
    }
    await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements"))?.jeux?.sudoku?.tentatives?.[0]?.resultat === "reussite");
    const journal = await suivi(page);
    assert.equal(journal.sudoku.tentatives.length, 1);
    assert.ok(journal.sudoku.tentatives[0].indices > 0);
    assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements")).notions.sudoku), undefined);
    await page.click("#fermer-bulle");
    await page.click(".barre-laterale [data-nav=progression]");
    await page.click("[aria-controls=decouvertes-jeux]");
    const details = page.locator('#decouvertes [data-suivi-jeu="sudoku"]');
    await details.locator(":scope > summary").click();
    assert.match(await details.textContent(), /1 \/ 1 \(100 %\)/);
    assert.deepEqual(await details.locator('[data-i18n="jeuAutonomie"] + dd').allTextContents(), ["0 / 1 (0 %)", "0 / 1 (0 %)"]);
    assert.match(await details.textContent(), /64 dernières tentatives/);
    assert.match(await details.textContent(), /ne mesurent pas la maîtrise scolaire/);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("Sudoku : vérifier une grille partielle correcte préserve l'autonomie globale et par activité", async () => {
  const { page, contexte, erreurs } = await demarrer();
  try {
    await page.click("[data-jeu=sudoku]");
    const jeu = page.frameLocator("#bulle-cadre").locator("#panneau-application");
    await jeu.getByRole("gridcell").first().waitFor();
    // À partir des seuls chiffres affichés, choisir à chaque case le chiffre qui garde une solution.
    const coups = await jeu.getByRole("gridcell").evaluateAll((cases) => {
      const grille = cases.map((c) => Number(c.textContent));
      const coups = [];
      for (let i = 0; i < grille.length; i++) {
        if (grille[i]) continue;
        for (let n = 1; n <= 9; n++) {
          grille[i] = n;
          if (!MoteurSudoku.compterSolutions(grille, 1)) continue;
          coups.push([i, n]);
          break;
        }
      }
      return coups;
    });
    assert.ok(coups.length > 1);
    for (const [rang, [i, n]] of coups.entries()) {
      await jeu.locator(`[data-index="${i}"]`).click();
      await jeu.getByRole("button", { name: `Choisir ${n}`, exact: true }).click();
      if (rang === 0) await jeu.locator('[data-action="verifier"]').click();
    }
    await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements"))?.jeux?.sudoku?.tentatives?.[0]?.resultat === "reussite");
    const tentative = (await suivi(page)).sudoku.tentatives[0];
    assert.equal(tentative.erreurs, 0);
    assert.equal(tentative.indices, 0);
    await page.click("#fermer-bulle");
    await page.click(".barre-laterale [data-nav=progression]");
    await page.click("[aria-controls=decouvertes-jeux]");
    const details = page.locator('#decouvertes [data-suivi-jeu="sudoku"]');
    await details.locator(":scope > summary").click();
    await details.locator(":scope > details > summary").click();
    assert.deepEqual(await details.locator('[data-i18n="jeuAutonomie"] + dd').allTextContents(), ["1 / 1 (100 %)", "1 / 1 (100 %)"]);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

for (const sortie of ["fermeture", "retrait"]) test(`Jeux : ${sortie} du cadre et rechargement ne comptent ni victoire ni double tentative`, async () => {
  const { page, contexte, erreurs } = await demarrer();
  try {
    await page.click("[data-jeu='2048']");
    const cadre = page.frameLocator("#bulle-cadre");
    await cadre.getByRole("grid", { name: "Plateau de 2048" }).waitFor();
    // Une des deux directions opposées est toujours possible sur la grille initiale.
    await cadre.locator('[data-direction="left"]').click();
    await cadre.locator('[data-direction="right"]').click();
    await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements"))?.jeux?.["2048"]?.tentatives?.length === 1);
    if (sortie === "fermeture") await page.click("#fermer-bulle");
    else await page.evaluate(() => document.getElementById("bulle-cadre").remove());
    await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements"))?.jeux?.["2048"]?.tentatives?.[0]?.resultat === "abandon");
    await page.reload();
    await page.locator("#entree-jeux").waitFor({ state: "attached" });
    const journal = await suivi(page);
    assert.equal(journal["2048"].tentatives.length, 1);
    assert.equal(journal["2048"].tentatives[0].resultat, "abandon");
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("Académie : erreurs et réussite observées dans le cadre, sans XP ni maîtrise scolaires", async () => {
  const { page, contexte, erreurs } = await demarrer();
  try {
    await page.click("[data-jeu=echecs]");
    const cadre = page.frameLocator("#bulle-cadre");
    await cadre.locator("#onglet-academie").click();
    const academie = cadre.locator("#panneau-academie");
    await academie.locator('[data-action="conseil"]').click();
    const xp = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:progression")).xp);
    await academie.locator('[data-choix="1"]').click();
    await academie.locator('[data-choix="2"]').click();
    await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements"))?.jeux?.echecs?.tentatives?.[0]?.resultat === "reussite");
    const t = (await suivi(page)).echecs.tentatives[0];
    assert.equal(t.mode, "lecon"); assert.equal(t.erreurs, 1); assert.equal(t.reponses, 2);
    assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:progression")).xp), xp);
    assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements")).notions.echecs), undefined);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("Pendu : les mots et réponses personnels ne quittent pas le cadre", async () => {
  const { page, contexte, erreurs } = await demarrer();
  try {
    await page.click("[data-jeu=pendu]");
    const cadre = page.frameLocator("#bulle-cadre");
    await cadre.getByRole("tab", { name: "Mes mots", exact: true }).click();
    await cadre.getByLabel("Liste de mots à apprendre").fill("cabri");
    await cadre.getByRole("button", { name: "Commencer le test", exact: true }).click();
    await cadre.getByRole("button", { name: "Cacher et répondre", exact: true }).click();
    await cadre.locator('#reponse-mot').fill("chèvre");
    await cadre.locator('[data-action="verifier-mot"]').click();
    await cadre.locator('[data-action="mot-suivant"]').click();
    await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements"))?.jeux?.pendu?.tentatives?.[0]?.resultat === "echec");
    const journal = await suivi(page);
    assert.equal(journal.pendu.tentatives[0].activite, "mes-mots");
    assert.equal(journal.pendu.tentatives[0].mode, "orthographe");
    assert.doesNotMatch(JSON.stringify(journal), /cabri|chèvre/);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

// Les parcours d'invitation sont testés dans famille-locale et professeur. Ici les trois comptes
// fictifs sont déjà rattachés, avec accord, et le vrai Worker lit et écrit leurs bilans dans D1 en mémoire.
test("Jeux : le parent voit les deux jeux et le professeur de maths uniquement 2048, y compris dans Progression", async (t) => {
  _reinitialiser();
  const DB = creerD1Complet();
  const env = { DB, COMPTES_LOCAUX_SECRET: "s".repeat(40), ORIGINES_AUTORISEES: serveur.url };
  const sessions = [];
  t.after(async () => {
    await Promise.all(sessions.map((s) => s.contexte.close()));
    DB.sqlite.close();
  });
  const sql = (requete, ...valeurs) => DB.sqlite.prepare(requete).run(...valeurs);
  const comptes = { eleve: crypto.randomUUID(), parent: crypto.randomUUID(), prof: crypto.randomUUID() };
  const jetons = { eleve: "E".repeat(43), parent: "P".repeat(43), prof: "M".repeat(43) };
  for (const [role, id] of Object.entries(comptes)) {
    sql("INSERT INTO comptes_locaux (id, identifiant_hmac, mdp_sel, mdp_hash, mdp_iterations) VALUES (?, ?, 'sel', 'hash', 1000)", id, role);
    sql("INSERT INTO sessions_locales (jeton_hash, compte_id, expire_a) VALUES (?, ?, 9999999999)", await sha256Hex(jetons[role]), id);
    if (role !== "eleve") sql("INSERT INTO attributions_roles (type_compte, compte_id, role_id) VALUES ('compte-local', ?, ?)", id, role);
  }
  sql("INSERT INTO familles_liens (enfant_id, parent_id, prenom, tranche_age, consentement_version, origine) VALUES (?, ?, 'Noé', '11-14', ?, 'invitation')", comptes.eleve, comptes.parent, VERSION_CONSENTEMENT);
  sql(`INSERT INTO professeurs_profils (compte_id, nom_affiche, matieres, niveaux) VALUES (?, 'M. Martin', '["mathematiques"]', '["4e"]')`, comptes.prof);
  sql("INSERT INTO professeurs_eleves (prof_id, eleve_id, pseudo, accord_version) VALUES (?, ?, 'Noé', ?)", comptes.prof, comptes.eleve, VERSION_ACCORD_ELEVE);

  async function appareil(role) {
    const session = await demarrer();
    sessions.push(session);
    const { page } = session;
    await surchargerConfig(page, serveur.url, { navigation: NAVIGATION_RACCOURCIS });
    await page.route((url) => url.origin === new URL(api).origin && /^\/api\/(compte-local|famille|professeur)\//.test(url.pathname), async (route) => {
      const r = route.request();
      const reponse = await worker.fetch(new Request(r.url(), { method: r.method(), headers: await r.allHeaders(), body: r.postData() ?? undefined }), env, { waitUntil: () => {} });
      await route.fulfill({ status: reponse.status, headers: Object.fromEntries(reponse.headers), body: Buffer.from(await reponse.arrayBuffer()) });
    });
    await page.evaluate(({ identifiant, jeton }) => {
      sessionStorage.setItem("kermiclab:compte-local", JSON.stringify({ v: 1, identifiant, sel: "c2Vs", verificateur: "dmVy", iterations: 100000, serveur: true }));
      sessionStorage.setItem("kermiclab:compte-local:session", JSON.stringify({ identifiant, serveur: { jeton, expire: Date.now() / 1000 + 3600 } }));
    }, { identifiant: role, jeton: jetons[role] });
    return page;
  }

  const eleve = await appareil("eleve");
  const cadre = eleve.frameLocator("#bulle-cadre");
  await eleve.click('[data-jeu="2048"]');
  await cadre.locator('[data-direction="left"]').click();
  await cadre.locator('[data-direction="right"]').click();
  await eleve.waitForFunction(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements"))?.jeux?.["2048"]?.tentatives.length);
  await eleve.click("#fermer-bulle");
  await eleve.click("[data-jeu=sudoku]");
  await cadre.locator('[data-action="indice"]').click();
  await eleve.waitForFunction(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements"))?.jeux?.sudoku?.tentatives.length);
  await eleve.click("#fermer-bulle");
  await eleve.waitForFunction(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements")).jeux.sudoku.tentatives[0].resultat === "abandon");

  // L'ouverture du compte envoie un bilan immédiat aux deux espaces.
  const bilans = ["famille", "professeur"].map((espace) => eleve.waitForResponse((r) =>
    r.url().endsWith(`/api/${espace}/bilan`) && r.request().method() === "PUT"));
  await eleve.reload();
  for (const reponse of await Promise.all(bilans)) {
    assert.equal(reponse.status(), 204);
    const { jeux } = reponse.request().postDataJSON().bilan;
    assert.deepEqual(Object.keys(jeux.jeux), ["2048", "sudoku"]);
    assert.doesNotMatch(JSON.stringify(jeux), /tentatives|activite|reponses/);
  }
  for (const [role, lien, carte, attendus] of [
    ["parent", "#nav-famille", ".ef-enfant", ["2048", "Sudoku"]],
    ["prof", "#nav-eleves", "[data-eleve]", ["2048"]]
  ]) {
    const page = await appareil(role);
    await page.reload();
    await page.click(lien);
    for (const zone of [carte, "#progression-suivie"]) {
      if (zone !== carte) {
        await page.click(".barre-laterale [data-nav=progression]");
        await page.selectOption("#progression-compte-choix", { label: "Noé" });
      }
      const bloc = page.locator(`${zone} [data-bilan-jeux]`);
      await bloc.locator(":scope > summary").click();
      const titres = bloc.locator(":scope > details > summary");
      assert.deepEqual(await titres.allTextContents(), attendus);
      await titres.first().click();
      assert.equal(await bloc.locator('[data-i18n="jeuAbandons"] + dd').first().textContent(), "1");
    }
  }
  for (const session of sessions) assert.deepEqual(session.erreurs, []);
});
