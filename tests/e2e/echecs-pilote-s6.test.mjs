import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ouvrir, servir, navigateur, racine } from "./outils.mjs";
import { appliquerCsp } from "../../scripts/lib/catalogue.mjs";

const html = await readFile(new URL("../../catalogue/echecs/page.html", import.meta.url), "utf8");
let serveur, nav;
before(async () => { serveur = await servir(racine); nav = await navigateur(); });
after(async () => { await nav?.close(); await serveur?.fermer(); });
for (const width of [1280, 360]) test(`pilote échecs : cartes V0 et identité après inversion à ${width}px`, async () => {
  const url = `${serveur.url}/catalogue/echecs/page.html`;
  const { page, contexte, erreurs } = await ouvrir(nav, url, { viewport: { width, height: 800 }, isMobile: width === 360, hasTouch: width === 360 });
  try {
    const externes = [];
    page.on("request", r => { if (new URL(r.url()).origin !== serveur.url) externes.push(r.url()); });
    await contexte.addInitScript(() => {
      if (localStorage.getItem("kermiclab:echecs:academie") === null) localStorage.setItem("kermiclab:echecs:academie", JSON.stringify({
        version: 1, xp: 70, lecons: { valeurs: { etoiles: 3, jour: "2026-11-20" } }, cartes: { "valeurs/1": { boite: 2, prochaine: "2099-12-31" } }
      }));
    });
    const inverse = appliquerCsp(html.replace(/(<script type="application\/json" id="parcours-echecs">)([\s\S]*?)(<\/script>)/, (_m, a, b, c) => {
      const p = JSON.parse(b); p.grades[0].lecons.find(l => l.id === "valeurs").exercices.reverse();
      return a + JSON.stringify(p) + c;
    }));
    await page.route("**/catalogue/echecs/page.html", r => r.fulfill({ contentType: "text/html", body: inverse }));
    await page.goto(url); await page.locator("#onglet-academie").click();
    const academie = page.locator("#panneau-academie");
    const avant = await page.evaluate(() => window.kermiclab.academie.etat());
    assert.equal(avant.lecons.valeurs.etoiles, 3);
    assert.deepEqual(avant.cartes["valeurs/1"], { boite: 2, prochaine: "2099-12-31" });
    await academie.locator('[data-lecon="valeurs"]').click();
    await academie.locator('[data-case="d4"]').click(); await academie.locator('[data-case="d8"]').click();
    assert.match(await academie.locator('[data-sortie="retour"]').textContent(), /Parfait/);
    const apresCoup = await page.evaluate(() => window.kermiclab.academie.etat());
    assert.equal(apresCoup.cartes["valeurs/1"].boite, 3, "La carte d'origine suit le coup, devenu premier exercice.");
    assert.equal(apresCoup.cartes["valeurs/0"], undefined, "Le QCM déplacé n'a pas encore été répondu.");
    await academie.locator('[data-action="suivant"]').click();
    await academie.locator('[data-choix="2"]').click();
    const apres = await page.evaluate(() => window.kermiclab.academie.etat());
    assert.equal(apres.cartes["valeurs/0"].boite, 1);
    assert.equal(apres.cartes["valeurs/1"].boite, 3);
    await page.reload();
    assert.deepEqual(await page.evaluate(() => window.kermiclab.academie.etat()), apres);
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(k => /attempt|evaluation|journal/i.test(k))), []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(externes, []); assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});
