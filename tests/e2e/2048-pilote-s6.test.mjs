import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { ouvrir, navigateur, racine, servir } from "./outils.mjs";

let serveur, nav;
before(async () => { serveur = await servir(`${racine}catalogue/2048`); nav = await navigateur(); });
after(async () => { await nav?.close(); await serveur?.fermer(); });
for (const width of [1280, 360]) test(`pilote 2048 : objectifs, trois commandes et sauvegarde V0 à ${width}px`, async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width, height: 850 } });
  try {
    const externes = [];
    page.on("request", r => { if (new URL(r.url()).origin !== serveur.url) externes.push(r.url()); });
    await contexte.addInitScript(() => {
      Math.random = () => 0;
      localStorage.setItem("kermiclab:2048", JSON.stringify({ debloque: 4, record: 9999, meilleureTuile: 2048 }));
    });
    await page.goto(`${serveur.url}/page.html`);
    assert.equal(await page.getByRole("tab").count(), 4);
    assert.equal(await page.getByRole("gridcell").count(), 16);
    const niveaux = page.locator("#panneau-application .niveaux button");
    for (const [i, cible] of [16, 32, 64, 128, 2048].entries()) {
      await niveaux.nth(i).click();
      assert.match(await page.locator('[data-sortie="objectif"]').textContent(), new RegExp(`tuile ${cible}\\.`));
    }
    await niveaux.first().click();
    const utilises = new Set();
    for (let tour = 0; tour < 60; tour++) {
      if ((await page.locator('[data-sortie="message"]').textContent()).includes("Objectif 16 atteint")) break;
      // Qualification du moteur dans un contexte synthétique : le modèle choisit une commande,
      // puis seul le vrai contrôle UI fait évoluer la partie affichée.
      const direction = await page.evaluate(t => {
        const grille = Array.from(document.querySelectorAll(".tuile"), n => Number(n.dataset.valeur || 0));
        const dirs = ["left", "down", "right", "up"], candidats = [];
        for (let i = 0; i < 4; i++) {
          const d = dirs[(i + t) % 4], copie = { grille: [...grille], score: 0, terminee: false };
          const resultat = Moteur2048.deplacer(copie, d, () => 0);
          if (resultat.deplace) candidats.push({ d, fusion: resultat.fusionne });
        }
        return candidats.sort((a, b) => b.fusion - a.fusion)[0]?.d;
      }, tour);
      assert.ok(direction, "La fixture doit permettre de poursuivre jusqu'à 16.");
      const mode = tour % 3; utilises.add(mode);
      if (mode === 0) await page.locator(`[data-direction="${direction}"]`).click();
      else if (mode === 1) {
        await page.locator("#panneau-application").focus();
        await page.keyboard.press({ left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown" }[direction]);
      } else {
        const plateau = page.getByRole("grid"); await plateau.scrollIntoViewIfNeeded();
        const b = await plateau.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
        const [dx, dy] = { left: [-60, 0], right: [60, 0], up: [0, -60], down: [0, 60] }[direction];
        await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 3 }); await page.mouse.up();
      }
    }
    assert.equal(utilises.size, 3);
    assert.match(await page.locator('[data-sortie="message"]').textContent(), /Objectif 16 atteint/);
    await page.getByRole("button", { name: "Nouvelle partie", exact: true }).click();
    assert.equal(await page.locator('[data-sortie="score"]').textContent(), "0");
    await page.getByRole("tab", { name: "Académie" }).click();
    assert.match(await page.locator('[data-sortie="progression"]').textContent(), /5 \/ 5/);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("kermiclab:2048"))), { debloque: 4, record: 9999, meilleureTuile: 2048 });
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(k => /attempt|evaluation|journal/i.test(k))), []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(externes, []); assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});
