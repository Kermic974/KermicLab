import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { navigateur, ouvrir, racine, servir, simulerApiKermiclab, surchargerConfig } from "./outils.mjs";
import { gererApiCompteLocal } from "../../worker/src/compte-local.js";
import { creerD1Complet } from "../helpers/d1-complet.mjs";

let serveur, nav, api, env;
before(async () => {
  serveur = await servir(`${racine}dist`);
  nav = await navigateur();
  api = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")).apiUrl || serveur.url;
  env = { DB: creerD1Complet(), COMPTES_LOCAUX_SECRET: "c".repeat(40) };
});
after(async () => { await nav?.close(); await serveur?.fermer(); env?.DB.sqlite.close(); });

async function appareil(active, recette = false) {
  const { page, contexte } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  const apiCompte = recette ? serveur.url : api;
  await simulerApiKermiclab(page, { origine: serveur.url, api: apiCompte, htmlMaquette: "", llmActif: false });
  if (recette) await page.route(`${serveur.url}/`, async (route) => {
    const reponse = await route.fetch();
    const html = (await reponse.text()).replace("</head>", '<meta name="kermiclab-compte-pilote" content="recette"></head>');
    await route.fulfill({ response: reponse, body: html });
  });
  if (active) await surchargerConfig(page, serveur.url, { experienceNouvelleActive: true,
    ...(recette ? { apiUrl: "", experienceNouvelleRecetteActive: true } : {}) });
  const demandes = [];
  await page.route(`${apiCompte}/api/compte-local/**`, async (route) => {
    const req = route.request();
    const cors = { "access-control-allow-origin": serveur.url,
      "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET, POST" };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const res = await gererApiCompteLocal(new Request(req.url(), { method: req.method(), headers: req.headers(),
      body: req.postData() ?? undefined }), env);
    if (req.url().endsWith("/souscription")) demandes.push(res.status);
    return route.fulfill({ status: res.status, headers: { ...Object.fromEntries(res.headers), ...cors }, body: await res.text() });
  });
  return { page, contexte, demandes };
}

test("un lien direct ne contourne ni la désactivation par défaut ni la connexion", async () => {
  for (const active of [false, true]) {
    const { page, contexte, demandes } = await appareil(active);
    try {
      await page.goto(`${serveur.url}/#nouvelle`);
      await page.waitForURL("**/#accueil");
      assert.equal(await page.locator("#bascule-experience-nouvelle").isHidden(), true);
      assert.equal(await page.locator("#nouvelle").isHidden(), true);
      assert.deepEqual(demandes, []);
    } finally { await contexte.close(); }
  }
});

for (const recette of [false, true]) test(`la bascule opt-in utilise la vraie API du compte, retour direct et refus après révocation (${recette ? "recette privée" : "standard"})`, async () => {
  const { page, contexte, demandes } = await appareil(true, recette);
  try {
    await page.goto(`${serveur.url}/#compte`);
    await page.locator("#compte-creation").waitFor();
    const identifiant = recette ? "pilote.recette" : "pilote.nouvelle";
    await page.fill("#compte-identifiant", identifiant);
    await page.fill("#compte-mdp", "Grand-Hibou-77");
    await page.fill("#compte-mdp2", "Grand-Hibou-77");
    await page.check("#liaison-creer-d1");
    await page.click("#formulaire-compte-creer button[type=submit]");
    await page.locator("#compte-ouvert").waitFor();
    await page.waitForFunction(() => document.querySelector("#souscription-actuelle").textContent.length > 0);
    const offreClassique = await page.locator("#souscription-actuelle").textContent();
    const rolesClassique = await page.locator("#souscription-roles").textContent();
    await page.click("#bascule-experience-nouvelle");
    await page.locator("#nouvelle-details").waitFor();
    assert.equal(await page.locator("#nouvelle-identifiant").textContent(), identifiant);
    assert.ok(offreClassique.includes(await page.locator("#nouvelle-offre").textContent()));
    assert.ok(rolesClassique.includes(await page.locator("#nouvelle-roles").textContent()));
    assert.equal(new URL(page.url()).hash, "#nouvelle");
    await page.click("#bascule-experience-classique");
    await page.waitForURL("**/#accueil");
    assert.equal(await page.locator("#nouvelle-identifiant").textContent(), "");
    assert.ok(demandes.filter((statut) => statut === 200).length >= 2);
    // Révoquer la session côté serveur ; les caches navigateur et le jeton local restent en place.
    env.DB.sqlite.prepare("DELETE FROM sessions_locales").run();
    await page.goto(`${serveur.url}/#nouvelle`);
    await page.waitForURL("**/#accueil");
    assert.equal(await page.locator("#nouvelle-details").isHidden(), true);
    assert.ok(demandes.includes(401));
  } finally { await contexte.close(); }
});
