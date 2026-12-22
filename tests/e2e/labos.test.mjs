import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import worker from "../../worker/src/index.js";
import { creerD1Complet } from "../helpers/d1-complet.mjs";
import { capturer, navigateur, ouvrir, racine, servir, simulerApiKermiclab } from "./outils.mjs";

let serveur, nav, api;
before(async () => {
  serveur = await servir(`${racine}dist`);
  nav = await navigateur();
  api = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")).apiUrl || serveur.url;
});
after(async () => { await nav?.close(); await serveur?.fermer(); });

async function session({ viewport }) {
  const resultat = await ouvrir(nav, serveur.url, { viewport, locale: "fr-FR" });
  const { page } = resultat;
  await page.addInitScript(() => { try { sessionStorage.setItem("kermiclab:pseudo", "Camille"); } catch { /* cadre isolé */ } });
  await simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette: "" });
  return resultat;
}

async function refuserMesure(page) {
  const refuser = page.getByRole("button", { name: "Refuser", exact: true });
  if (await refuser.isVisible()) await refuser.click();
  await page.mouse.move(0, 0);
}

test("catalogue par catégories, ouverture mobile, étoile obtenue par manipulation puis reprise du lien", async () => {
  const { page, contexte, erreurs } = await session({ viewport: { width: 390, height: 844 } });
  try {
    await page.goto(`${serveur.url}/#labs`);
    await page.locator("#lab-systeme-solaire").waitFor();
    await refuserMesure(page);
    assert.deepEqual(await page.locator(".labos-categorie > h3").allTextContents(),
      ["Sciences", "Mathématiques", "Économie et gestion", "Organisation et apprentissage"]);
    assert.equal(await page.locator("#labos-categories article").count(), 9);
    await capturer(page, "catalogue-mobile");
    const lien = page.locator('#lab-atomes a[href="#labs/atomes"]');
    await lien.click();
    await page.waitForURL(`${serveur.url}/#labs/atomes`);
    await page.locator("#labo-chargement").waitFor({ state: "hidden" });
    const cadre = page.frameLocator("#labo-cadre");
    await cadre.locator('[data-atom-preset="6,6,6"]').click();
    await cadre.locator('[data-atom-preset="6,8,6"]').click();
    await page.locator("#labo-avancement", { hasText: "1 / 3 étoiles" }).waitFor();
    assert.equal(await page.locator('.nav-mobile [data-nav="labs"]').getAttribute("aria-current"), "page");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.locator("#labo-vue").evaluate((n) => n.scrollIntoView({ block: "start" }));
    await capturer(page, "atomes-mobile");
    await page.goBack();
    await lien.waitFor();
    assert.equal(await page.locator("#labo-cadre").count(), 0);
    await page.goForward();
    await page.locator("#labo-avancement", { hasText: "1 / 3 étoiles" }).waitFor();
    await page.reload();
    await page.locator("#labo-avancement", { hasText: "1 / 3 étoiles" }).waitFor();
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("Atomes : une liaison manuelle valide le défi du constructeur", async () => {
  const { page, contexte, erreurs } = await session({ viewport: { width: 1280, height: 900 } });
  try {
    await page.goto(`${serveur.url}/#labs/atomes`);
    const cadre = page.frameLocator("#labo-cadre");
    await cadre.locator('[data-module="molecules"]').click();
    await cadre.locator("#btn-clear-mol").click();
    await cadre.locator('[data-add-atom="H"]').click();
    await cadre.locator('[data-add-atom="H"]').click();
    const toile = cadre.locator("#sim-canvas");
    const centre = await toile.evaluate((n) => ({
      x: n.width / devicePixelRatio / 2,
      y: n.height / devicePixelRatio / 2
    }));
    // Le premier atome apparaît au centre, le second sur un rayon de 100 pixels à 2,1 radians.
    await toile.click({ position: centre });
    await toile.click({ position: { x: centre.x + Math.cos(2.1) * 100, y: centre.y + Math.sin(2.1) * 100 } });
    assert.equal(await cadre.locator("#m1-val").textContent(), "H2");
    await page.locator("#labo-avancement", { hasText: "1 / 3 étoiles" }).waitFor();
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("physique quantique : le montage et les deux mesures donnent chacun une étoile", async () => {
  const { page, contexte, erreurs } = await session({ viewport: { width: 320, height: 720 } });
  try {
    await page.goto(`${serveur.url}/#labs/quantique`);
    const cadre = page.frameLocator("#labo-cadre");
    const documentCadre = cadre.locator("html");
    const tientDansLeCadre = () => documentCadre.evaluate((n) => n.scrollWidth <= n.clientWidth);
    const outils = cadre.getByRole("button").and(cadre.locator(".tool"));
    await outils.first().waitFor();
    assert.equal(await tientDansLeCadre(), true);
    assert.equal(await outils.count(), 4);
    for (const outil of await outils.all()) await outil.click();
    await page.locator("#labo-avancement", { hasText: "1 / 3 étoiles" }).waitFor();
    await cadre.getByTestId("tab-tunnel").click();
    await cadre.locator("#btn-tunnel-pulse").click();
    await page.locator("#labo-avancement", { hasText: "2 / 3 étoiles" }).waitFor();
    await cadre.getByTestId("tab-bloch").click();
    await cadre.locator("#btn-measure-qubit").click();
    await page.locator("#labo-avancement", { hasText: "3 / 3 étoiles" }).waitFor();
    assert.equal(await tientDansLeCadre(), true);
    await documentCadre.evaluate((n) => n.style.setProperty("--font-sans", "Verdana, sans-serif"));
    assert.equal(await tientDansLeCadre(), true, "Le titre de Bloch tient aussi avec une police plus large.");
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("Business Plan : les défis correspondent aux commandes visibles du prévisionnel", async () => {
  const { page, contexte, erreurs } = await session({ viewport: { width: 1280, height: 900 } });
  try {
    await page.goto(`${serveur.url}/#labs/business-plan`);
    const cadre = page.frameLocator("#labo-cadre");
    await cadre.locator('[data-activity="baker"]').click();
    await page.locator("#labo-avancement", { hasText: "1 / 3 étoiles" }).waitFor();
    const variante = cadre.locator("#v16-variants .v16-choice").filter({ hasText: "Dirigeant seul" });
    await variante.click();
    await page.locator("#labo-avancement", { hasText: "2 / 3 étoiles" }).waitFor();
    await cadre.locator('[data-ux="objectives"]').click();
    await cadre.locator('#obj-form input[type="number"]').first().fill("5000");
    await cadre.locator('#obj-form button[type="submit"]').click();
    await page.locator("#labo-avancement", { hasText: "3 / 3 étoiles" }).waitFor();
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("l'administrateur importe, vérifie et publie le HTML, puis le lecteur gagne son étoile", async () => {
  const { page, contexte, erreurs } = await session({ viewport: { width: 1440, height: 1000 } });
  const DB = creerD1Complet();
  const cle = "a".repeat(40);
  const env = { DB, BACKOFFICE_JETON: cle, ORIGINES_AUTORISEES: serveur.url };
  await page.addInitScript((jeton) => { if (location.pathname.startsWith("/admin/")) sessionStorage.setItem("kermiclab:admin:cle", jeton); }, cle);
  await page.route((url) => url.href.startsWith(`${api}/api/labos`) || url.href.startsWith(`${api}/api/admin/`), async (route) => {
    const r = route.request();
    const response = await worker.fetch(new Request(r.url(), { method: r.method(), headers: r.headers(), body: r.postData() ?? undefined }), env, { waitUntil() {} });
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
  });
  try {
    await page.goto(`${serveur.url}/admin/#labos`);
    await page.getByLabel("Titre", { exact: true }).fill("Levier et équilibre");
    await page.getByLabel("Identifiant dans l’adresse").fill("levier");
    await page.getByLabel("Description du labo").fill("Déplace la charge pour observer son effet sur la balance.");
    await page.getByLabel("Question", { exact: true }).fill("Quand la balance est-elle à l’équilibre ?");
    await page.getByLabel("Réponse 1", { exact: true }).fill("Quand les effets des deux charges se compensent.");
    await page.getByLabel("Réponse 2", { exact: true }).fill("Uniquement quand la charge est à gauche.");
    await page.getByLabel("Réponse 3", { exact: true }).fill("Dès qu’une charge est posée.");
    await page.getByLabel("Fichier HTML autonome").setInputFiles({
      name: "levier.html", mimeType: "text/html",
      buffer: Buffer.from(`<!doctype html><html lang="fr"><head><title>Levier</title></head><body>
        <h1>Levier et équilibre</h1><label>Position <input type="range" min="1" max="9" value="2"></label>
        <p id="mesure">Tourne à gauche</p><script>
        document.querySelector("input").addEventListener("input", (e) => {
          document.getElementById("mesure").textContent = e.target.value === "5" ? "À l’équilibre" : "Déséquilibre";
        });</script></body></html>`)
    });
    await capturer(page, "import-administration");
    await page.getByRole("button", { name: "Importer en brouillon" }).click();
    await page.getByText("Brouillon importé", { exact: false }).waitFor();
    await page.getByRole("button", { name: "Aperçu", exact: true }).click();
    const apercu = page.frameLocator(".admin-apercu-labo");
    await apercu.getByRole("slider").fill("5");
    assert.equal(await apercu.locator("#mesure").textContent(), "À l’équilibre");
    await page.getByRole("button", { name: "Publier", exact: true }).click();
    await page.getByRole("link", { name: "Voir dans Labs" }).click();
    await page.locator("#labo-titre", { hasText: "Levier et équilibre" }).waitFor();
    await refuserMesure(page);
    assert.equal(await page.locator("#labo-cadre").getAttribute("sandbox"), "allow-scripts allow-downloads");
    await page.frameLocator("#labo-cadre").getByRole("slider").fill("5");
    await page.locator('#labo-quiz input[value="1"]').check();
    await page.getByRole("button", { name: "Vérifier ma réponse" }).click();
    await page.getByText("Observe à nouveau", { exact: false }).waitFor();
    assert.equal(await page.locator("#labo-avancement").textContent(), "0 / 1 étoile");
    await page.locator('#labo-quiz input[value="0"]').check();
    await page.getByRole("button", { name: "Vérifier ma réponse" }).click();
    await page.locator("#labo-avancement", { hasText: "1 / 1 étoile" }).waitFor();
    await page.locator('.barre-laterale [data-nav="progression"]').click();
    const trophee = page.locator('[data-trophee-module="lab-levier"]');
    assert.equal(await trophee.locator("h4").textContent(), "Levier et équilibre");
    assert.equal(await trophee.getByRole("link").getAttribute("href"), "#labs/levier");
    if (await trophee.isVisible()) {
      await trophee.scrollIntoViewIfNeeded();
      await capturer(page, "progression-labos");
    }
    await page.reload();
    await trophee.getByRole("heading", { name: "Levier et équilibre" }).waitFor();
    assert.equal(await trophee.getByRole("link").getAttribute("href"), "#labs/levier");
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); DB.sqlite.close(); }
});

test("Fournaise : le labo autonome reconnaît uniquement les deux réponses correctes sur mobile", async () => {
  const { page, contexte, erreurs } = await session({ viewport: { width: 360, height: 800 } });
  try {
    await page.goto(`${serveur.url}/#labs`);
    const lien = page.locator('#lab-fournaise a[href="#labs/fournaise"]');
    await lien.waitFor();
    await refuserMesure(page);
    await lien.click();
    await page.waitForURL(`${serveur.url}/#labs/fournaise`);
    await page.locator("#labo-chargement").waitFor({ state: "hidden" });
    const cadre = page.frameLocator("#labo-cadre");
    await cadre.locator("#statut-chargement").waitFor({ state: "hidden" });
    assert.equal(await cadre.locator("#erreur-chargement").isVisible(), false);
    assert.deepEqual(await cadre.locator("#temps5 meter").evaluateAll((barres) => barres.map((n) => n.value)), [548, 569, 44, 70]);
    const champ = cadre.locator("#fournaise-ecart");
    const verifier = cadre.locator("#fournaise-verifier");
    await champ.fill("21");
    await verifier.click();
    await page.locator("#labo-avancement", { hasText: "0 / 2 étoiles" }).waitFor();
    await champ.fill("26");
    await verifier.click();
    await page.locator("#labo-avancement", { hasText: "1 / 2 étoiles" }).waitFor();
    await cadre.locator("#fournaise-limite").selectOption("non");
    await cadre.locator("#fournaise-limite-verifier").click();
    await page.locator("#labo-avancement", { hasText: "2 / 2 étoiles" }).waitFor();
    assert.equal(await cadre.locator("html").evaluate((n) => n.scrollWidth <= n.clientWidth), true);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});
