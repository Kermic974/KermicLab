import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { genererRecetteCitationsV2 } from "../../scripts/recette-citations-v2.mjs";
import { navigateur } from "./outils.mjs";

for (const [ecran, viewport] of [["ordinateur", { width: 1280, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
  test(`Citations V2 : rendu hors réseau sur ${ecran}`, { timeout: 60000 }, async (t) => {
    const dossier = await mkdtemp(join(tmpdir(), "recette-citations-"));
    t.after(() => rm(dossier, { recursive: true, force: true }));
    const chemin = join(dossier, "citations-v2.html");
    await writeFile(chemin, await genererRecetteCitationsV2());
    const nav = await navigateur();
    t.after(() => nav.close());
    const page = await nav.newPage({ viewport, locale: "fr-FR", offline: true });
    const externes = [];
    const erreurs = [];
    page.on("request", (r) => { if (/^https?:/i.test(r.url())) externes.push(r.url()); });
    page.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text()); });
    await page.goto(pathToFileURL(chemin).href);
    assert.equal(await page.title(), "Citations V2 · Recette KermicLab");
    const disposition = await page.locator(".grille").evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(" ").length);
    assert.equal(disposition, ecran === "ordinateur" ? 2 : 1, "la mise en page CSS est appliquée");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    for (const agent of ["lia", "professeur"]) {
      const parcours = page.locator(`[data-agent="${agent}"]`);
      const autorise = parcours.locator('[data-cas="autorise"]');
      const reponse = await autorise.locator(".reponse").innerText();
      assert.equal(await autorise.locator(".complement li").count(), 1);
      assert.match(await autorise.locator(".complement").innerText(), /Atelier de partage[\s\S]*Éditeur fictif[\s\S]*2026-12-01/);
      assert.equal(await autorise.locator("a").count(), 0, "l'adresse fictive ne doit pas être ouverte");
      for (const cas of ["refus", "revocation"]) {
        const refuse = parcours.locator(`[data-cas="${cas}"]`);
        assert.equal(await refuse.locator(".absence").isVisible(), false);
        const commande = refuse.locator("summary");
        if (ecran === "ordinateur") {
          await commande.focus();
          await commande.press("Enter");
        } else {
          await commande.click();
        }
        assert.equal(await refuse.locator(".absence").isVisible(), true);
        assert.equal(await refuse.locator(".reponse").innerText(), reponse);
        assert.equal(await refuse.locator(".complement").count(), 0);
      }
    }
    assert.deepEqual(externes, []);
    assert.deepEqual(erreurs, []);
  });
}
