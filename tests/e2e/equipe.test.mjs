import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { servir, navigateur, ouvrir, racine, simulerApiKermiclab } from "./outils.mjs";

let serveur, nav;
before(async () => {
  serveur = await servir(`${racine}dist`);
  nav = await navigateur();
});
after(async () => { await nav?.close(); await serveur?.fermer(); });

const NOMS = ["Émile Grok", "Inès Grok", "Chloé Grok", "Paul Grok", "Hugo Grok", "Manon Grok"];

test("équipe : six agents, texte fidèle, ancres et aucun débordement, sans JavaScript", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, {
    javaScriptEnabled: false, viewport: { width: 1280, height: 900 }
  });
  await page.goto(`${serveur.url}/equipe.html`);
  assert.equal(await page.locator("h1").textContent(), "L'équipe");
  assert.match(await page.locator(".equipe-chapo").textContent(), /Les six membres de l'équipe présentés ici sont des agents d'intelligence artificielle\. Ils travaillent/);
  assert.match(await page.locator(".equipe-cartes").first().textContent(), /Auditrice d'agents/);
  assert.equal(await page.locator(".equipe-cartes").first().locator("li").count(), 6);
  for (const nom of NOMS) assert.equal(await page.getByRole("heading", { name: nom, level: 2 }).count(), 1);
  const ancres = await page.locator('a[href^="#"]').evaluateAll((liens) => liens.map((lien) => lien.getAttribute("href").slice(1)));
  for (const id of ancres) assert.equal(await page.locator(`[id="${id}"]`).count(), 1, `ancre valide : ${id}`);
  assert.equal(await page.locator("iframe").count(), 0);
  // Équipe professorale (ADR 0046) : 22 portraits locaux par langue, uniquement dans sa section, générée au build.
  assert.equal(await page.locator("img").count(), 44);
  assert.equal(await page.locator(".equipe-profs img").count(), 44);
  assert.equal(await page.locator('img:not([src^="equipe/prof-"])').count(), 0);
  assert.equal(await page.getByRole("heading", { name: "L'équipe professorale", level: 2 }).count(), 1);
  assert.equal(await page.getByRole("heading", { name: "The teaching team", level: 3 }).count(), 1);
  assert.equal(await page.locator("#equipe-professorale .equipe-profs-cartes li").count(), 22);
  assert.match(await page.locator("#equipe-professorale").textContent(), /Lina, CM2[\s\S]*Leurs portraits sont des dessins|Leurs portraits sont des dessins[\s\S]*Lina, CM2/);
  assert.ok(!(await page.content()).includes("<!-- equipe-professorale"), "marques du build remplacées");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "pas de débordement");
  await page.setViewportSize({ width: 360, height: 800 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "pas de débordement mobile");
  assert.equal(await page.locator(".equipe-cartes").first().evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length), 1);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

async function entrer(page) {
  const api = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")).apiUrl || serveur.url;
  await simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette: "<!doctype html><title>maquette</title>" });
  await page.goto(serveur.url);
  const pseudo = page.locator("#dialogue-pseudo");
  await pseudo.waitFor({ state: "visible" });
  await page.fill("#pseudo", "Visiteur");
  await page.click("#formulaire-pseudo button[type=submit]");
  await pseudo.waitFor({ state: "hidden" });
}

test("équipe : « À propos », dans la barre latérale, mène à la page", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
  await entrer(page);
  await page.locator('.barre-laterale [data-nav="apropos"]').click();
  await page.locator('#apropos a[href="equipe.html"]').click();
  await page.waitForURL(/equipe\.html$/);
  assert.equal(await page.locator("h1").textContent(), "L'équipe");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("équipe : le pied de page ouvre la page sur mobile", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, {
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "fr-FR"
  });
  await entrer(page);
  const lien = page.locator('footer.pied a[href="equipe.html"]');
  await lien.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await lien.click();
  await page.waitForURL(/equipe\.html$/);
  assert.equal(await page.locator(".equipe-cartes").first().locator("li").count(), 6);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("équipe professorale : Éducation, étapes repliées, fiche d'un professeur et ses notions, puis « Ma classe »", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
  await page.addInitScript(() => { try { sessionStorage.setItem("kermiclab:pseudo", "Testeur"); } catch { /* iframe sandboxée */ } });
  const api = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")).apiUrl || serveur.url;
  await simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette: "<!doctype html><title>maquette</title>" });
  await page.goto(serveur.url);
  await page.locator(".barre-laterale [data-nav=education]").click();
  const section = page.locator("#equipe-professorale");
  await section.waitFor({ state: "visible" });
  assert.match(await section.textContent(), /Ce sont des programmes informatiques, pas des personnes\. Leurs portraits sont des dessins\./);
  // Sans classe choisie : trois étapes repliées, aucune carte visible.
  assert.equal(await section.locator(".accordeon-bouton").count(), 3);
  assert.equal(await section.locator(".equipe-carte:visible").count(), 0);
  await section.getByRole("button", { name: /Collège/ }).click();
  assert.equal(await section.locator(".equipe-carte:visible").count(), 9);
  const carte = section.locator('[data-professeur="prof-college-physique-chimie"]');
  assert.equal(await carte.locator("img").evaluate((img) => img.complete && img.naturalWidth > 0), true, "portrait chargé");
  await carte.click();
  const fiche = page.locator("#equipe-fiche");
  await fiche.waitFor({ state: "visible" });
  assert.equal(await carte.getAttribute("aria-expanded"), "true");
  assert.equal(await page.evaluate(() => document.activeElement?.id), "equipe-fiche", "le focus va sur la fiche");
  assert.match(await fiche.textContent(), /Professeur numérique/);
  assert.match(await fiche.textContent(), /1 notion\(s\) à explorer/);
  assert.match(await fiche.textContent(), /Bientôt, tu pourras poser tes questions/);
  assert.ok(await fiche.locator('[data-notion="electricite"]').count() >= 1);
  await fiche.getByRole("button", { name: "Fermer la fiche du professeur" }).click();
  assert.equal(await fiche.isHidden(), true);
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.professeur), "prof-college-physique-chimie", "le focus revient sur la carte");
  // « Ma classe » : les professeurs de la terminale passent en tête.
  await page.locator('#ma-classe [data-classe="terminale"]').click();
  const pourMoi = section.locator("#equipe-groupes > .equipe-grille");
  await pourMoi.waitFor({ state: "visible" });
  assert.match(await section.textContent(), /Pour ta classe/);
  assert.equal(await pourMoi.locator('[data-professeur="prof-lycee-philosophie"]').count(), 1);
  assert.equal(await pourMoi.locator('[data-professeur="prof-lycee-francais"]').count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "pas de débordement");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
