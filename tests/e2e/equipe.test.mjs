import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { COMPLEMENT_V2 } from "../helpers/complement-v2.mjs";
import { servir, navigateur, ouvrir, racine, simulerApiKermiclab } from "./outils.mjs";

let serveur, nav;
before(async () => {
  serveur = await servir(`${racine}dist`);
  nav = await navigateur();
});
after(async () => { await nav?.close(); await serveur?.fermer(); });

/** Compte local simulé : ses autres routes (souscription, famille, professeur) répondent « indisponible », hors du sujet de ces tests. */
async function simulerCompteLocal(page, api, origine) {
  const echapper = (t) => t.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  await page.route(new RegExp(`^${echapper(api)}/api/(compte-local|famille|professeur)/`), (route) => route.fulfill({
    status: 503, contentType: "application/json", headers: { "access-control-allow-origin": origine }, body: JSON.stringify({ erreur: "synchro-indisponible" })
  }));
}
const sansCompteLocal = (erreurs) => erreurs.filter((e) => !/status of 503/.test(e));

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
  // Équipe professorale (ADR 0047) : 22 portraits locaux par langue, uniquement dans sa section, générée au build.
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
  await page.locator("#choisir-pseudo").click();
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
  // Portrait chargé (chargement différé : on attend l'image plutôt que de la lire tout de suite).
  await carte.locator("img").evaluate((img) => (img.complete && img.naturalWidth > 0) || new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; }));
  assert.ok(await carte.locator("img").evaluate((img) => img.naturalWidth > 0), "portrait chargé");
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

test("équipe professorale, phase 1 : conversation d'un abonné, notion proposée, quota, erreurs et effacement", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
  const JETON = "J".repeat(43);
  await page.addInitScript((jeton) => {
    try {
      sessionStorage.setItem("kermiclab:pseudo", "Testeur");
      sessionStorage.setItem("kermiclab:compte-local", JSON.stringify({ v: 1, identifiant: "eleve-test", sel: "c2Vs", verificateur: "dmVy", iterations: 100000, serveur: true }));
      sessionStorage.setItem("kermiclab:compte-local:session", JSON.stringify({ identifiant: "eleve-test", serveur: { jeton, expire: Date.now() / 1000 + 3600 } }));
    } catch { /* iframe sandboxée */ }
  }, JETON);
  const api = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")).apiUrl || serveur.url;
  await simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette: "<!doctype html><title>maquette</title>" });
  await simulerCompteLocal(page, api, serveur.url);
  // Statut du Worker : conversation ouverte pour le professeur de physique-chimie du collège.
  await page.route(`${api}/api/llm/status`, (route) => route.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ actif: true, defi: { ia: false, generationsParJour: 0 }, cahiers: { ia: false, generationsParJour: 0 }, skills: {},
      equipe: { ia: true, agents: ["prof-college-physique-chimie"], historiqueMax: 6, saisieMaxPetits: 120 } })
  }));
  const requetes = [];
  await page.route(`${api}/api/equipe-professorale`, (route) => {
    requetes.push({ corps: route.request().postDataJSON(), autorisation: route.request().headers().authorization });
    const premiere = requetes.length === 1;
    const refus = requetes.length === 2;
    return route.fulfill({
      status: refus ? 403 : 200, contentType: "application/json", headers: { "access-control-allow-origin": serveur.url },
      body: JSON.stringify(premiere
        ? { reponse: "Que sais-tu déjà de l'intensité ? <b>pas de HTML</b>", type: "question", indiceNiveau: 0, notions: ["electricite"],
          action: { type: "notion", id: "electricite" }, passageA: null, choix: ["Je ne sais pas", "Un peu"], quota: { limite: 20, utilisees: 1, restantes: 19 },
          complementV2: COMPLEMENT_V2 }
        : refus ? { erreur: "abonnement-requis" }
          : { reponse: "Réponse sans citation valide.", type: "explication",
            complementV2: { ...COMPLEMENT_V2, citations: [{ ...COMPLEMENT_V2.citations[0], url: "mailto:recette@example.org" }] } })
    });
  });
  await page.goto(serveur.url);
  await page.locator(".barre-laterale [data-nav=education]").click();
  const section = page.locator("#equipe-professorale");
  await section.waitFor({ state: "visible" });
  await section.getByRole("button", { name: /Collège/ }).click();
  await section.locator('[data-professeur="prof-college-physique-chimie"]').click();
  const fiche = page.locator("#equipe-fiche");
  await fiche.getByRole("heading", { name: "Pose ta question" }).waitFor();
  assert.equal(await fiche.locator(".equipe-bientot").count(), 0, "l'annonce « Bientôt » laisse place à la conversation");
  assert.match(await fiche.textContent(), /il peut se tromper/);
  await fiche.getByLabel("Ta question au professeur").fill("C'est quoi un ampère ?");
  await fiche.getByRole("button", { name: "Envoyer" }).click();
  const reponse = fiche.locator(".equipe-message.professeur");
  await reponse.waitFor();
  assert.match(await reponse.textContent(), /Que sais-tu déjà de l'intensité \? <b>pas de HTML<\/b>/, "texte brut, jamais interprété");
  assert.equal(await reponse.locator("b").count(), 0);
  const complement = reponse.getByRole("region", { name: "Complément avec sources citées" });
  assert.match(await complement.innerText(), /Atelier de partage[\s\S]*Éditeur fictif · Consulté le 2026-12-01/);
  assert.equal(await complement.locator("a, b").count(), 0);
  assert.equal(await page.evaluate(() => JSON.stringify([Object.entries(sessionStorage), Object.entries(localStorage)]).includes("sources-recette.example.org")), false);
  assert.deepEqual(requetes[0], {
    corps: { agent: "prof-college-physique-chimie", langue: "fr", message: "C'est quoi un ampère ?", historique: [], notion: "" },
    autorisation: `Bearer ${JETON}`
  });
  assert.match(await fiche.locator(".equipe-etat").textContent(), /19 échange\(s\) restant\(s\)/);
  assert.equal(await reponse.getByRole("button", { name: "Ouvrir la notion : Circuits électriques et loi d'Ohm" }).count(), 1);
  // Choix proposés : un clic les envoie ; ici le compte n'a plus d'abonnement.
  await reponse.getByRole("button", { name: "Un peu" }).click();
  await page.waitForFunction(() => /abonnement/.test(document.querySelector("#equipe-fiche .equipe-etat")?.textContent ?? ""));
  assert.deepEqual(requetes[1].corps.historique, [
    { de: "eleve", texte: "C'est quoi un ampère ?" }, { de: "professeur", texte: "Que sais-tu déjà de l'intensité ? <b>pas de HTML</b>" }
  ]);
  assert.equal(await fiche.locator(".equipe-message").count(), 2, "la question sans réponse ne reste pas dans le fil");
  assert.equal(await fiche.getByLabel("Ta question au professeur").inputValue(), "Un peu", "elle revient dans le champ");
  assert.equal(await fiche.locator(".complement-web-v2").count(), 0, "le complément du tour précédent est retiré");
  await fiche.getByRole("button", { name: "Envoyer" }).click();
  await fiche.getByText("Réponse sans citation valide.").waitFor();
  assert.equal(await fiche.locator(".complement-web-v2").count(), 0, "une citation invalide ne doit pas être rendue");
  // Effacement : le fil et le stockage local sont vidés.
  await fiche.getByRole("button", { name: "Effacer la conversation" }).click();
  assert.equal(await fiche.locator(".equipe-message").count(), 0);
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:equipe:prof-college-physique-chimie")), null);
  // Seul le 403 voulu (abonnement requis) apparaît dans la console.
  assert.deepEqual(sansCompteLocal(erreurs).filter((e) => !/status of 403/.test(e)), []);
  await contexte.close();
});

test("équipe professorale, phase 1 : sans compte connecté, aucune requête et une invitation à se connecter", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 390, height: 844 }, locale: "fr-FR" });
  await page.addInitScript(() => { try { sessionStorage.setItem("kermiclab:pseudo", "Testeur"); } catch { /* iframe sandboxée */ } });
  const api = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")).apiUrl || serveur.url;
  await simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette: "<!doctype html><title>maquette</title>" });
  await page.route(`${api}/api/llm/status`, (route) => route.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ actif: true, skills: {}, equipe: { ia: true, agents: ["prof-college-physique-chimie"], historiqueMax: 6, saisieMaxPetits: 120 } })
  }));
  let appels = 0;
  await page.route(`${api}/api/equipe-professorale`, (route) => { appels += 1; return route.abort(); });
  await page.goto(`${serveur.url}/#education`);
  const section = page.locator("#equipe-professorale");
  await section.waitFor({ state: "visible" });
  await section.getByRole("button", { name: /Collège/ }).click();
  await section.locator('[data-professeur="prof-college-physique-chimie"]').click();
  const fiche = page.locator("#equipe-fiche");
  await fiche.getByRole("button", { name: "Un indice" }).click();
  assert.match(await fiche.locator(".equipe-etat").textContent(), /Connecte-toi avec ton compte/);
  assert.equal(appels, 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "pas de débordement mobile");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("équipe professorale, phases 2 et 3 : « Demander au professeur » depuis une notion, lien profond, lecture à voix haute", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
  await page.addInitScript(() => {
    try { sessionStorage.setItem("kermiclab:pseudo", "Testeur"); } catch { /* iframe sandboxée */ }
    // Synthèse vocale observée sans son.
    window.__lus = [];
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speaking: false, cancel() {}, speak: (e) => window.__lus.push({ texte: e.text, langue: e.lang }) } });
    window.SpeechSynthesisUtterance = class { constructor(texte) { this.text = texte; } };
  });
  const api = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")).apiUrl || serveur.url;
  await simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette: "<!doctype html><title>maquette</title>" });
  // Lien profond donné par un enseignant : la fiche s'ouvre, l'adresse est nettoyée.
  await page.goto(`${serveur.url}/?professeur=prof-lycee-philosophie#education`);
  const fiche = page.locator("#equipe-fiche");
  await fiche.waitFor({ state: "visible" });
  assert.match(await fiche.locator("h3").textContent(), /Philosophie, lycée/);
  assert.equal(new URL(page.url()).search, "", "paramètre retiré de l'adresse");
  assert.equal(new URL(page.url()).hash, "#education");
  // Notion ouverte depuis la fiche : la bulle propose de revenir au professeur qui la couvre.
  await fiche.locator('[data-notion="art"]').first().click();
  const bouton = page.locator("#bulle-professeur");
  await bouton.waitFor({ state: "visible" });
  assert.equal(await bouton.getAttribute("aria-label"), "Demander à Philosophie, lycée");
  await bouton.click();
  await page.locator("#bulle-lab").waitFor({ state: "hidden" });
  await fiche.waitFor({ state: "visible" });
  await page.waitForFunction(() => document.activeElement?.id === "equipe-fiche");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("équipe professorale, phase 3 : « Écouter » lit la réponse du professeur avec la voix du navigateur", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { viewport: { width: 390, height: 844 }, locale: "fr-FR" });
  const JETON = "J".repeat(43);
  await page.addInitScript((jeton) => {
    try {
      sessionStorage.setItem("kermiclab:pseudo", "Testeur");
      sessionStorage.setItem("kermiclab:compte-local", JSON.stringify({ v: 1, identifiant: "eleve-test", sel: "c2Vs", verificateur: "dmVy", iterations: 100000, serveur: true }));
      sessionStorage.setItem("kermiclab:compte-local:session", JSON.stringify({ identifiant: "eleve-test", serveur: { jeton, expire: Date.now() / 1000 + 3600 } }));
    } catch { /* iframe sandboxée */ }
    window.__lus = [];
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speaking: false, cancel() {}, speak: (e) => window.__lus.push({ texte: e.text, langue: e.lang, vitesse: e.rate }) } });
    window.SpeechSynthesisUtterance = class { constructor(texte) { this.text = texte; } };
  }, JETON);
  const api = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")).apiUrl || serveur.url;
  await simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette: "<!doctype html><title>maquette</title>" });
  await simulerCompteLocal(page, api, serveur.url);
  await page.route(`${api}/api/llm/status`, (route) => route.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ actif: true, skills: {}, equipe: { ia: true, agents: ["prof-cp"], historiqueMax: 6, saisieMaxPetits: 120 } })
  }));
  await page.route(`${api}/api/equipe-professorale`, (route) => route.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": serveur.url },
    body: JSON.stringify({ reponse: "Bravo ! Lis ce mot avec moi.", type: "question", indiceNiveau: 0, notions: [], action: { type: "aucune" }, passageA: null, choix: ["Chat", "Chien"], quota: { limite: 20, utilisees: 1, restantes: 19 } })
  }));
  await page.goto(`${serveur.url}/?professeur=prof-cp#education`);
  const fiche = page.locator("#equipe-fiche");
  await fiche.getByRole("heading", { name: "Pose ta question" }).waitFor();
  assert.equal(await fiche.locator("#equipe-saisie").getAttribute("maxlength"), "120", "saisie courte au CP");
  await fiche.getByRole("button", { name: "Un indice" }).click();
  const reponse = fiche.locator(".equipe-message.professeur");
  await reponse.waitFor();
  assert.deepEqual(await reponse.locator(".equipe-choix button").allTextContents(), ["Chat", "Chien"]);
  await reponse.getByRole("button", { name: "Écouter" }).click();
  assert.deepEqual(await page.evaluate(() => window.__lus), [{ texte: "Bravo ! Lis ce mot avec moi.", langue: "fr-FR", vitesse: 0.85 }]);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "pas de débordement mobile");
  assert.deepEqual(sansCompteLocal(erreurs), []);
  await contexte.close();
});
