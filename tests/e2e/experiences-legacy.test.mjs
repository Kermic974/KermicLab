import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { genererPage } from "../../scripts/lib/gabarit.mjs";
import { appliquerCsp, lireFrontMatter } from "../../scripts/lib/catalogue.mjs";
import { navigateur } from "./outils.mjs";

test("migration S6 : une étoile suit l'unité réordonnée et les pages anciennes gardent leurs IDs", async () => {
  const c = JSON.parse(await readFile(new URL("../../catalogue/pythagore/contenu.json", import.meta.url), "utf8"));
  const fiche = lireFrontMatter(await readFile(new URL("../../catalogue/pythagore/fiche.md", import.meta.url), "utf8"));
  const nav = await navigateur();
  try {
    for (const ancien of [false, true]) {
      const contenu = structuredClone(c);
      if (ancien) for (const ex of [...contenu.application.exercices, ...contenu.situation.etapes]) delete ex.legacyEventId;
      let html = appliquerCsp(await genererPage({ fiche, contenu }));
      const contexte = await nav.newContext(), page = await contexte.newPage(), erreurs = [];
      page.on("pageerror", e => erreurs.push(e.message));
      page.on("console", m => { if (m.type() === "error") erreurs.push(m.text()); });
      await page.route("http://pilote.invalid/**", r => r.fulfill({ contentType: "text/html", body: html }));
      await page.addInitScript(() => localStorage.setItem("kermiclab:pythagore:etoiles", JSON.stringify(["app-1"])));
      await page.goto("http://pilote.invalid/");
      await page.click("#onglet-application");
      assert.equal(await page.locator('[data-exercice="app-1"].deja').count(), 1);
      if (!ancien) {
        contenu.application.exercices.reverse();
        html = appliquerCsp(await genererPage({ fiche, contenu }));
        await page.reload();
        await page.click("#onglet-application");
        const cartes = page.locator("#panneau-application [data-exercice]");
        assert.equal(await cartes.last().getAttribute("data-exercice"), "app-1");
        assert.equal(await cartes.last().evaluate(n => n.classList.contains("deja")), true);
        assert.equal(await cartes.first().evaluate(n => n.classList.contains("deja")), false);
        assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("kermiclab:pythagore:etoiles"))), ["app-1"]);
      } else assert.equal(await page.locator("#panneau-application [data-exercice]").first().getAttribute("data-exercice"), "app-1");
      assert.deepEqual(erreurs, []);
      await contexte.close();
    }
  } finally { await nav.close(); }
});
