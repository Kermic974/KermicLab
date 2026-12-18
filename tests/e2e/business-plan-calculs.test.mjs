import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { once } from "node:events";

const { chromium } = createRequire(import.meta.url)("playwright");
const source = process.env.KERMICLAB_BUSINESS_PLAN_HTML ||
  new URL("../../Sample/lab/business-plan.html", import.meta.url);
const html = await readFile(source);
const proche = (reel, attendu) => assert.ok(Math.abs(reel - attendu) < 0.00001, `${reel} ≠ ${attendu}`);

test("Business Plan : les flux et les résultats se réconcilient de M0 à M36", async (t) => {
  const serveur = createServer((_, reponse) => reponse.writeHead(200, {
    "content-type": "text/html;charset=utf-8"
  }).end(html));
  serveur.listen(0, "127.0.0.1");
  await once(serveur, "listening");
  let navigateur;
  try {
    navigateur = await chromium.launch(process.env.KERMICLAB_CHROMIUM
      ? { executablePath: process.env.KERMICLAB_CHROMIUM }
      : {});
    const base = `http://127.0.0.1:${serveur.address().port}/`;
    const ouvrir = async () => {
      const page = await navigateur.newPage({ acceptDownloads: true });
      page.setDefaultTimeout(5000);
      const erreurs = [];
      page.on("pageerror", e => erreurs.push(e.message));
      page.on("console", m => {
        if (m.type() === "error" && m.text().includes("Content Security Policy")) erreurs.push(m.text());
      });
      await page.goto(base);
      await page.locator("#v16-status").filter({ hasText: "organisations adaptées" }).waitFor();
      return {page, erreurs};
    };
    const modifier = (page, valeurs) => page.evaluate((valeurs) => {
      for (const [id, valeur] of Object.entries(valeurs)) {
        const champ = document.getElementById(id);
        champ.value = valeur;
        champ.dispatchEvent(new Event("input", { bubbles: true }));
      }
      window.__KLMaster.recalc();
    }, valeurs);
    const lire = (page) => page.evaluate(() => ({
      pnl: window.__KLMaster.getPnl(), cash: window.__KLMaster.getCash(),
      produits: window.__KLProduct.getProjection(), nom: document.getElementById("offerName").value
    }));

    await t.test("M0 isole les flux de démarrage et le cumul annuel correspond au résultat", async () => {
      const {page, erreurs} = await ouvrir();
      try {
        await modifier(page, {finInitialCash: 7500, finEquity: 10000, finLoan: 2000, finGrant: 0, finCapex: 4000, finInitialStock: 500});
        const { pnl, cash, produits } = await lire(page);
        assert.equal(pnl.length, 37);
        assert.equal(cash[0].opening, 7500);
        assert.equal(cash[0].net, 7500);
        assert.equal(cash[0].closing, 15000);
        for (const k of ["revenue","net","payroll","interest","tax"]) assert.equal(pnl[0][k], 0);
        for (let m=1; m<=36; m++) {
          const c=cash[m],p=pnl[m];
          proche(c.opening,cash[m-1].closing);
          proche(c.net,c.collections+c.financing-c.suppliers-c.payroll-c.opex-c.vat-c.tax-c.debt);
          proche(c.closing,c.opening+c.net);
          proche(c.tax,p.tax);
          proche(p.revenue,produits[m].total);
          proche(p.net,p.ebit-p.interest-p.tax);
        }
        assert.deepEqual(erreurs,[]);
      } finally { await page.close(); }
    });

    await t.test("capacité et délais intermédiaires affectent les ventes et les bons mois, sans facture M0", async () => {
      const {page} = await ouvrir();
      try {
        await modifier(page, {monthlyCapacity: 80, finCustomerDays: 15, finSupplierDays: 60});
        const { pnl, cash } = await lire(page);
        assert.ok(pnl.slice(1).every(p=>p.customers<=80));
        assert.equal(pnl[1].customers,80);
        proche(cash[1].collections,(pnl[1].revenue+pnl[1].tvaVentes)/2);
        proche(cash[2].collections,(pnl[2].revenue+pnl[2].tvaVentes+pnl[1].revenue+pnl[1].tvaVentes)/2);
        assert.equal(cash[1].suppliers,0);
        assert.equal(cash[2].suppliers,0);
        const tva = await page.locator("#finVatRate").inputValue();
        proche(cash[3].suppliers,pnl[1].cogs*(1+Number(tva)/100));
        await modifier(page,{finCustomerDays:120});
        const apres=await lire(page);
        assert.deepEqual(apres.cash.slice(1,5).map(c=>c.collections),[0,0,0,0]);
        assert.ok(apres.cash[5].collections>0);
        proche(apres.pnl[12].net,pnl[12].net);
      } finally { await page.close(); }
    });

    await t.test("depuis Scénario, changer de métier remplace le café et son volume", async () => {
      const {page, erreurs} = await ouvrir();
      try {
        await page.locator('[data-activity="kljob3"]').click();
        await page.locator("#assistantTitle").filter({hasText:"Développement logiciel"}).waitFor();
        await page.waitForFunction(()=>document.getElementById("offerName").value==="Développeur Web");
        const avant = await lire(page);
        assert.equal(await page.locator("#monthlyCapacity").inputValue(),"90");
        assert.ok(avant.pnl.slice(1).every(p=>p.customers<=90));
        assert.ok(await page.locator('#productLines input[data-p="name"]').evaluateAll(es=>es.some(e=>e.value.includes("Développement de site vitrine"))));
        await page.locator('[data-ux="dashboard"]').click();
        assert.equal(await page.locator("#feas-context").textContent(),"Développeur Web");
        assert.deepEqual(erreurs,[]);
      } finally { await page.close(); }
    });

    await t.test("l’export Trésorerie contient M0–M36 et la réserve fragile a son propre verdict", async () => {
      const {page} = await ouvrir();
      try {
        // Réduit la capacité seulement dans les tests qui l'exigent : ici, part
        // d'une offre positive et calibre la réserve à exactement un euro.
        await page.locator('[data-activity="kljob3"]').click();
        await page.waitForFunction(()=>document.getElementById("offerName").value==="Développeur Web");
        const ref=await lire(page);
        const pointBas=Math.min(...ref.cash.map(c=>c.closing));
        const apport=Number(await page.locator("#finEquity").inputValue());
        await modifier(page,{finEquity:apport-pointBas+1});
        await page.locator('[data-ux="dashboard"]').click();
        assert.equal(await page.locator("#feas-verdict").textContent(),"GO fragile");
        await page.locator('[data-ux="cash"]').click();
        const telechargement=page.waitForEvent("download");
        await page.locator("#export").click();
        const fichier=await telechargement;
        assert.equal(fichier.suggestedFilename(),"business-plan-previsionnel-36-mois.csv");
        const csv=(await readFile(await fichier.path(),"utf8")).replace(/^\uFEFF/,"").trim().split("\n");
        assert.equal(csv.length,38);
        assert.match(csv[1],/^M0;/);
        assert.match(csv.at(-1),/^M36;/);
        const {cash}=await lire(page);
        const m21=Number(csv[22].split(";").at(-1).replace(",","."));
        assert.ok(Math.abs(m21-cash[21].closing)<0.0051);
      } finally { await page.close(); }
    });
  } finally { await navigateur?.close(); await new Promise(resolve=>serveur.close(resolve)); }
});
