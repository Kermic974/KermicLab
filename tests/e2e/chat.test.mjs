import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { servir, navigateur, ouvrir, racine, simulerApiKermiclab, capturer, surchargerConfig } from "./outils.mjs";

let serveur, nav, htmlMaquette, api;
before(async () => {
  serveur = await servir(`${racine}dist`, { headers: { "referrer-policy": "no-referrer" } });
  nav = await navigateur();
  htmlMaquette = await readFile(`${racine}catalogue/trigo-cercle/page.html`, "utf8");
  // L'URL d'API est celle que le build a réellement écrite (Worker kermiclab-api, localhost en CI, ou même origine).
  const { apiUrl } = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8"));
  api = apiUrl || serveur.url;
});
after(async () => { await nav?.close(); await serveur?.fermer(); });

/** Simule l'API et entre un pseudo de session (fenêtre de premier lancement déjà passée). */
async function simulerApi(page, { pseudo = "Testeur", jeux = false, llmActif = true } = {}) {
  // Le script s'exécute aussi dans les iframes sandboxées des maquettes, sans accès au stockage : on l'ignore alors.
  if (pseudo) await page.addInitScript((p) => { try { if (!sessionStorage.getItem("kermiclab:pseudo")) sessionStorage.setItem("kermiclab:pseudo", p); } catch { /* iframe sandboxée */ } }, pseudo);
  return simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette, jeux, llmActif });
}

async function ouvrirConfiguration(page) {
  if (await page.locator("#panneau-chat").isVisible()) await page.click("#fermer-chat");
  await page.locator(".profil-carte[data-action=profil]:visible").first().click();
}

test("démarrage : l’accueil ne charge pas un ancien module Lia sans empreinte", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR" });
  try {
    await simulerApi(page);
    const demandes = [];
    let ancien = 0;
    await page.route((url) => url.pathname === "/continuite-lia.js", async (route) => {
      const url = new URL(route.request().url());
      demandes.push(url.searchParams.get("v"));
      if (url.searchParams.has("v")) return route.continue();
      // Même nom de fichier et ancienne API : reproduit le module périmé servi par un cache navigateur.
      ancien++;
      return route.fulfill({ contentType: "text/javascript", body: "export const MAX_TOURS_LIA = 6;" });
    });
    await page.goto(serveur.url);
    assert.ok(ancien === 0, "une URL sans version réutilise le module incompatible");
    await page.locator("#depart-titre", { hasText: "Par où commencer" }).waitFor({ timeout: 8000 });
    const entree = await page.locator('script[src^="app.js"]').getAttribute("src");
    const version = new URL(entree, serveur.url).searchParams.get("v");
    assert.match(version, /^[a-f0-9]{10}$/);
    assert.deepEqual(demandes, [version]);
    await page.locator("#ouvrir-chat").click();
    assert.equal(await page.locator("#panneau-chat").isVisible(), true);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("avatar : chat replié, accessible au clavier sur chaque écran, conversation et brouillon conservés", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  const requetes = await simulerApi(page);
  await page.goto(serveur.url);
  await page.locator("#entree-education", { hasText: "notions" }).waitFor();
  const avatar = page.locator("#ouvrir-chat");
  const panneau = page.locator("#panneau-chat");
  assert.equal(await panneau.isVisible(), false);
  assert.equal(await avatar.getAttribute("aria-expanded"), "false");
  assert.equal(await avatar.locator(".avatar-robot").count(), 1);
  await avatar.focus();
  await page.keyboard.press("Enter");
  assert.equal(await panneau.isVisible(), true);
  assert.equal(await avatar.getAttribute("aria-expanded"), "true");
  assert.equal(await page.locator("#question").evaluate((n) => n === document.activeElement), true);
  const boite = await panneau.boundingBox();
  assert.ok(boite.x > 1280 / 2 && boite.x + boite.width <= 1280 && boite.y >= 0);
  await page.fill("#question", "bonjour");
  await page.keyboard.press("Enter");
  await page.locator("#fil li", { hasText: "Réponse simple." }).waitFor();
  await page.fill("#question", "Mon brouillon");
  await page.keyboard.press("Escape");
  assert.equal(await panneau.isVisible(), false);
  assert.equal(await avatar.evaluate((n) => n === document.activeElement), true);
  assert.equal(await avatar.getAttribute("aria-expanded"), "false");
  for (const ecran of ["education", "jeux", "progression", "profil"]) {
    await page.click(ecran === "profil" ? ".barre-laterale .profil-carte[data-action=profil]" : `.barre-laterale [data-nav="${ecran}"]`);
    await avatar.click();
    assert.equal(new URL(page.url()).hash, `#${ecran}`, "ouvrir le chat ne change pas d’écran");
    assert.equal(await panneau.isVisible(), true);
    assert.equal(await page.inputValue("#question"), "Mon brouillon");
    assert.equal(await page.locator("#fil .moi").count(), 1);
    await avatar.click();
    assert.equal(await panneau.isVisible(), false);
  }
  await page.click(".barre-laterale [data-nav=accueil]");
  await avatar.click();
  assert.equal(await panneau.isVisible(), true);
  await page.click("#fermer-chat");
  assert.equal(await avatar.evaluate((n) => n === document.activeElement), true);
  await page.click("#suggestion button");
  await page.locator("#bulle-lab[open]").waitFor();
  await page.click("#bulle-question");
  await panneau.waitFor({ state: "visible" });
  await page.waitForFunction(() => document.activeElement.id === "question");
  assert.equal(await panneau.isVisible(), true);
  assert.equal(await page.locator("#bulle-lab").isVisible(), false);
  assert.equal(await page.locator("#question").evaluate((n) => n === document.activeElement), true);
  await page.click(".barre-laterale [data-nav=education]");
  assert.equal(new URL(page.url()).hash, "#education", "Éducation est une destination, comme les autres");
  assert.equal(await page.locator("#catalogue").isVisible(), true);
  assert.equal(requetes.length, 1, "ouvrir ou fermer ne déclenche aucun échange");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("première visite mobile : ouvrir une activité sans choisir de pseudo", async () => {
  const { page, contexte } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 390, height: 844 } });
  try {
    await simulerApi(page, { pseudo: null });
    await page.goto(serveur.url);
    await page.locator("#choisir-pseudo").waitFor();
    assert.equal(await page.locator("#dialogue-pseudo").isVisible(), false);
    await page.locator("#suggestion .encart button").click();
    await page.locator("#bulle-lab[open]").waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:pseudo")), null);
    assert.equal(await page.locator("#aide-mobile #ouvrir-chat").count(), 1);
  } finally { await contexte.close(); }
});

test("recherche : une notion commune à plusieurs classes ne figure qu’une fois", async () => {
  const { page, contexte } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 390, height: 844 } });
  try {
    await simulerApi(page);
    await page.route(`${api}/api/catalogue`, (route) => route.fulfill({
      json: { notions: [{ id: "fractions", titre: "Les fractions", niveau: "college", matiere: "mathematiques", classes: ["6e", "5e"] }] },
      headers: { "access-control-allow-origin": "*" }
    }));
    await page.goto(`${serveur.url}/#education`);
    // Un parent masqué n’indique pas que le catalogue a fini de charger.
    await page.waitForFunction(() => document.getElementById("catalogue-chargement")?.hidden === true);
    await page.fill("#recherche-notion", "fractions");
    const resultats = page.locator(".resultats-notions");
    const fractions = resultats.locator("[data-notion=fractions]");
    await fractions.first().waitFor({ state: "visible" });
    assert.equal(await fractions.count(), 1);
    assert.match(await resultats.textContent(), /6e.*5e/);
  } finally { await contexte.close(); }
});

test("Discussions : la question saisie ou choisie obtient sa réponse incrustée sous le champ, sans ouvrir le panneau du chat", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  const requetes = await simulerApi(page);
  await page.goto(`${serveur.url}/#conversations`); // Discussions (ADR 0050 §8)
  const panneau = page.locator("#panneau-chat");
  const incruste = page.locator("#fil-accueil");
  await page.locator("#puces-accueil .puce", { hasText: "C'est quoi le sinus ?" }).waitFor();
  assert.match(await page.locator("#question-accueil-titre").textContent(), /comprendre/);
  assert.equal(await incruste.isVisible(), false);
  await page.fill("#question-accueil", "   ");
  await page.press("#question-accueil", "Enter");
  assert.equal(await incruste.isVisible(), false, "une question vide n'affiche rien");
  await page.fill("#question-accueil", "bonjour");
  await page.press("#question-accueil", "Enter");
  await page.locator("#fil-accueil #fil li", { hasText: "Réponse simple." }).waitFor();
  assert.equal(await panneau.isVisible(), false, "le panneau flottant reste fermé");
  assert.equal(await page.inputValue("#question-accueil"), "", "le champ de l'accueil est vidé");
  assert.equal(await page.locator("#fil .moi").count(), 1);
  assert.equal(await page.locator("#fil .bienvenue").isVisible(), false, "le message de bienvenue du panneau n'est pas répété");
  await page.locator("#puces-accueil .puce", { hasText: "C'est quoi le sinus ?" }).click();
  await page.locator("#fil-accueil #fil .carte-maquette iframe").waitFor();
  assert.equal(await panneau.isVisible(), false, "une question d'exemple reste aussi dans l'accueil");
  assert.equal(requetes.length, 2);

  // Le bouton du chat flottant s'efface dans Discussions ; depuis l'accueil, le panneau reprend le même fil, puis
  // Discussions le reprend à la question suivante (et replie le panneau).
  assert.equal(await page.locator("#ouvrir-chat").isVisible(), false);
  await page.click(".barre-laterale nav [data-nav=accueil]");
  await page.click("#ouvrir-chat");
  assert.equal(await page.locator("#panneau-chat #fil .moi").count(), 2);
  assert.equal(await incruste.isVisible(), false);
  await page.click(".barre-laterale nav [data-nav=conversations]");
  assert.equal(await panneau.isVisible(), false, "Discussions replie le panneau flottant");
  await page.fill("#question-accueil", "bonjour");
  await page.press("#question-accueil", "Enter");
  await page.locator("#fil-accueil #fil .moi").nth(2).waitFor();
  assert.equal(await panneau.isVisible(), false);

  await page.click("#nouvelle-conversation-accueil");
  assert.equal(await incruste.isVisible(), false, "« Nouvelle » replie le fil de l'accueil");
  assert.equal(await page.locator("#fil .moi").count(), 0);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("avatar mobile : panneau borné à l’écran, saisie visible et fil défilant au-dessus de la navigation", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, {
    locale: "fr-FR", viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true
  });
  await simulerApi(page);
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil li").first().waitFor();
  const avatar = await page.locator("#ouvrir-chat").boundingBox();
  const navigation = await page.locator(".nav-mobile").boundingBox();
  const panneau = await page.locator("#panneau-chat").boundingBox();
  const formulaire = await page.locator("#formulaire").boundingBox();
  assert.ok(avatar.y + avatar.height <= navigation.y);
  assert.ok(panneau.x >= 0 && panneau.x + panneau.width <= 360 && panneau.y >= 0);
  assert.ok(panneau.y + panneau.height <= navigation.y);
  assert.ok(formulaire.y >= panneau.y && formulaire.y + formulaire.height <= panneau.y + panneau.height);
  assert.equal(await page.locator("#fil").evaluate((n) => getComputedStyle(n).overflowY), "auto");
  await page.fill("#question", "c'est quoi le sinus ?");
  await page.keyboard.press("Enter");
  await page.locator("li[data-maquette=trigo-cercle] iframe").waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.click("#fermer-chat");
  await page.click(".nav-mobile [data-nav=education]");
  await page.click("#ouvrir-chat");
  assert.equal(new URL(page.url()).hash, "#education");
  assert.equal(await page.locator("li[data-maquette=trigo-cercle]").count(), 1);
  await page.setViewportSize({ width: 667, height: 375 });
  const paysage = await page.locator("#panneau-chat").boundingBox();
  const saisie = await page.locator("#formulaire").boundingBox();
  assert.ok(paysage.y >= 0 && paysage.y + paysage.height <= 375);
  assert.ok(saisie.y >= paysage.y && saisie.y + saisie.height <= paysage.y + paysage.height);
  assert.ok((await page.locator("#fil").boundingBox()).height >= 100, "le fil reste lisible en paysage");
  await page.click("#fermer-chat");
  assert.equal(await page.locator("#panneau-chat").isVisible(), false);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("chat replié : une réponse en cours arrive sans rouvrir le panneau ni déplacer la page", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 720 } });
  await simulerApi(page);
  let repondre;
  const suite = new Promise((resolve) => { repondre = resolve; });
  await page.route(`${api}/api/chat`, async (route) => {
    await suite;
    await route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
      body: JSON.stringify({ type: "reponse", texte: "Réponse différée." })
    });
  });
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.fill("#question", "bonjour");
  const demande = page.waitForRequest(`${api}/api/chat`);
  await page.keyboard.press("Enter");
  await demande;
  await page.click("#fermer-chat");
  await page.evaluate(() => window.scrollTo(0, 300));
  // Ce que l'élève regarde ne bouge pas (l'ancrage du défilement peut compenser un contenu mis à jour plus haut).
  const repere = () => page.locator(".entrees-accueil").evaluate((n) => Math.round(n.getBoundingClientRect().top));
  const position = await repere();
  repondre();
  await page.locator("#fil li", { hasText: "Réponse différée." }).waitFor({ state: "attached" });
  assert.equal(await page.locator("#panneau-chat").isVisible(), false);
  assert.ok(Math.abs(await repere() - position) <= 1, "aucun déplacement visible");
  await page.click("#ouvrir-chat");
  assert.equal(await page.locator("#fil li", { hasText: "Réponse différée." }).isVisible(), true);
  const barre = await page.locator(".barre-laterale").boundingBox();
  const chat = await page.locator("#panneau-chat").boundingBox();
  assert.ok(chat.y >= barre.y + barre.height, "le chat flottant laisse les contrôles de navigation accessibles");
  await page.click(".barre-laterale [data-nav=apropos]");
  await page.click("#apropos [data-nav=aide]");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#signalement").isVisible(), false);
  assert.equal(await page.locator("#panneau-chat").isVisible(), true, "Échap respecte la priorité du dialogue modal");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("chat : une question sur le sinus affiche la maquette dans le fil", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR" });
  const requetes = await simulerApi(page);
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil li").first().waitFor();
  assert.match(await page.locator("#fil li").first().textContent(), /Je suis Lia/);
  assert.equal(await page.locator("#entree-famille").isVisible(), false);
  await page.fill("#question", "c'est quoi le sinus ?");
  await page.keyboard.press("Enter");
  const cadre = page.locator("li[data-maquette=trigo-cercle] iframe");
  await cadre.waitFor();
  assert.equal(requetes[0].langue, "fr");
  const onglets = page.frameLocator("li[data-maquette=trigo-cercle] iframe").locator("[role=tab]");
  await onglets.first().waitFor();
  assert.equal(await onglets.count(), 3);
  await onglets.first().focus();
  await page.keyboard.press("Escape");
  await page.locator("#panneau-chat").waitFor({ state: "hidden" });
  assert.equal(await page.locator("#panneau-chat").isVisible(), false);
  assert.equal(await page.locator("#ouvrir-chat").evaluate((n) => n === document.activeElement), true);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("i18n : détection automatique de l'anglais et sélecteur manuel", async () => {
  const { page, contexte } = await ouvrir(nav, serveur.url, { locale: "en-US" });
  const requetes = await simulerApi(page);
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil li").first().waitFor();
  assert.equal(await page.locator("#formulaire button").textContent(), "Send");
  assert.equal(await page.locator("#llm-actif").isChecked(), false);
  await page.selectOption("#langue", "fr");
  await page.waitForFunction(() => document.documentElement.lang === "fr");
  assert.equal(await page.locator("#formulaire button").textContent(), "Envoyer");
  await page.fill("#question", "bonjour");
  await page.click("#formulaire button");
  await page.locator("#fil li", { hasText: "Réponse simple." }).waitFor();
  assert.equal(requetes[0].langue, "fr");
  await contexte.close();
});

test("chat mobile : aucun défilement horizontal", async () => {
  const { page, contexte } = await ouvrir(nav, serveur.url, { viewport: { width: 360, height: 740 }, isMobile: true });
  await simulerApi(page);
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil li").first().waitFor();
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(debord <= 0, `déborde de ${debord}px`);
  await contexte.close();
});

test("progression : suggestions cliquables, XP et badges gardés pour la session (sans cookie)", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR" });
  await simulerApi(page);
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator(".bienvenue .puce").first().click();
  await page.locator("li[data-maquette=trigo-cercle] iframe").waitFor();
  await page.locator(".relances .puce").first().waitFor();
  assert.equal(await page.locator("#pastille-serie").textContent(), "1");
  const stocke = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:progression")));
  assert.equal(await page.evaluate(() => localStorage.getItem("kermiclab:progression")), null, "rien dans le stockage local sans cookie");
  assert.equal(stocke.questions, 1);
  assert.deepEqual(stocke.notions, ["trigo-cercle"]);
  await page.click("#fermer-chat");
  await page.click("#ouvrir-progres");
  assert.equal(new URL(page.url()).hash, "#progression");
  assert.equal(await page.locator("#liste-badges .badge.obtenu").count(), 2);
  await page.click(".barre-laterale [data-nav=accueil]");
  assert.equal(await page.locator("#progres").isVisible(), false);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("hors catalogue : propose des questions qui marchent et ne rapporte pas d'XP", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR" });
  await simulerApi(page);
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#puces-bienvenue .puce", { hasText: "Je ne comprends pas les radians" }).waitFor();
  await page.fill("#question", "parle-moi des volcans");
  await page.keyboard.press("Enter");
  const relance = page.locator("li.hors-catalogue .relances .puce");
  await relance.waitFor();
  // Afficher un écran est une découverte (sans récompense) : aucune XP, aucune question ni notion comptée.
  const stocke = JSON.parse(await page.evaluate(() => sessionStorage.getItem("kermiclab:progression")) ?? "{}");
  assert.equal(stocke.xp ?? 0, 0);
  assert.equal(stocke.questions ?? 0, 0);
  assert.deepEqual(stocke.notions ?? [], []);
  await relance.click();
  await page.locator("li[data-maquette=trigo-cercle] iframe").waitFor();
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("IA : sources et métadonnées en fin de réponse, requête avec cookie sans historique", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 360, height: 800 } });
  await simulerApi(page);
  await page.addInitScript(() => {
    const fetchOrigine = window.fetch;
    window.fetch = (url, options) => {
      if (String(url).endsWith("/api/chat")) window.credentialsChat = options.credentials;
      return fetchOrigine(url, options);
    };
  });
  let demande;
  await page.route(`${api}/api/chat`, (route) => {
    demande = route.request().postDataJSON();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
      body: JSON.stringify({
        type: "reponse", texte: "Le sinus donne la hauteur du point.",
        suggestions: ["Donne-moi un exemple"],
        sources: [{
          id: "trigo-cercle", titre: "Le cercle trigonométrique",
          url: `${api}/maquettes/trigo-cercle?lang=fr`,
          description: "Le cercle trigonométrique — mathematiques/trigonometrie · v1.0.0"
        }],
        llm: {
          fournisseur: "cloudflare-workers-ai", modele: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
          harness: { nom: "KermicLab", version: "1.0.0", prompt: "tuteur-catalogue-v1", perimetre: "catalogue-kermiclab", acces: "gratuit-provisoire" },
          quota: { limite: 1000, consommes: 180, restants: 820 }, repli: false,
          appels: [{ fournisseur: "cloudflare-workers-ai", modele: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", tokensSortie: 180, comptage: "fournisseur" }]
        }
      })
    });
  });
  await page.goto(serveur.url);
  await ouvrirConfiguration(page);
  await page.locator("#llm-actif").check();
  await page.click("#ouvrir-chat");
  await page.fill("#question", "Explique plus simplement");
  await page.keyboard.press("Enter");
  const fin = page.locator(".references-llm");
  await fin.waitFor();
  const credentials = await page.evaluate(() => window.credentialsChat);
  assert.equal(credentials, "include");
  assert.deepEqual(demande, { message: "Explique plus simplement", langue: "fr", utiliserLlm: true });
  assert.equal(await fin.locator("a").getAttribute("href"), `${api}/maquettes/trigo-cercle?lang=fr`);
  assert.match(await fin.locator(".source-description").textContent(), /trigonometrie · v1.0.0/);
  const details = fin.locator("details.details-llm");
  assert.equal(await details.evaluate((n) => n.open), false, "métadonnées repliées par défaut");
  assert.equal(await fin.locator(".metadonnees-llm").isVisible(), false);
  assert.equal(await fin.locator("a").isVisible(), true, "les sources restent visibles");
  await capturer(page, "chat-ia-details-replies");
  await details.locator("summary").click();
  assert.equal(await fin.locator(".metadonnees-llm").isVisible(), true);
  await capturer(page, "chat-ia-details-ouverts");
  assert.match(await fin.textContent(), /tuteur-catalogue-v1/);
  assert.match(await fin.textContent(), /180 \/ 1000/);
  assert.match(await fin.textContent(), /@cf\/meta\/llama-3.3/);
  assert.equal(await fin.evaluate((n) => n === n.parentElement.lastElementChild), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.selectOption("#langue", "en");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  assert.match(await fin.textContent(), /KermicLab sources consulted/);
  assert.match(await fin.textContent(), /Temporarily free/);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("conversation : bonjour suivi de relances cliquables, puis nouvelle conversation", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR" });
  const requetes = await simulerApi(page);
  await page.route(`${api}/api/chat`, (route) => {
    const { message } = route.request().postDataJSON();
    requetes.push(message);
    const aide = /sais-tu faire/.test(message);
    const agents = /agents/.test(message);
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
      body: JSON.stringify({
        type: "conversation", intention: agents ? "agents" : aide ? "aide" : "salutation",
        texte: agents ? "Je suis Lia et je coordonne Mehdi, Clara, le Conseiller accessibilité et les professeurs." : aide ? "Je connais 6 notions." : "Bonjour ! Je suis Kermiclab.",
        suggestions: agents ? ["Qui peut m'aider à m'orienter ?", "Qui peut m'aider à mieux lire ?"] : aide ? ["C'est quoi le sinus ?"] : ["Que sais-tu faire ?", "C'est quoi le sinus ?"]
      })
    });
  });
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil li.bienvenue").waitFor();
  await page.fill("#question", "bonjour");
  await page.keyboard.press("Enter");
  const reponse = page.locator("#fil li.conversation");
  await reponse.waitFor();
  assert.match(await reponse.textContent(), /Bonjour ! Je suis Kermiclab/);
  assert.match(await reponse.locator(".relances .puces-titre").textContent(), /Je te propose/);
  await capturer(page, "chat-politesse-relances");
  await reponse.locator(".puce", { hasText: "Que sais-tu faire ?" }).click();
  await page.locator("#fil li.conversation", { hasText: "Je connais 6 notions." }).waitFor();
  assert.deepEqual(requetes, ["bonjour", "Que sais-tu faire ?"]);
  assert.equal(await page.locator("#fil .relances").count(), 1, "seules les dernières relances restent proposées");
  await page.fill("#question", "quels agents sont disponibles ?");
  await page.keyboard.press("Enter");
  const equipe = page.locator("#fil li.conversation", { hasText: "je coordonne Mehdi" });
  await equipe.waitFor();
  assert.match(await equipe.locator(".relances .puces-titre").textContent(), /Je te propose/);
  assert.doesNotMatch(await equipe.textContent(), /ESSAIE PLUTÔT|Je n'ai pas encore de page/);

  const bouton = page.locator("#nouvelle-conversation");
  assert.equal(await bouton.getAttribute("aria-label"), "Nouvelle conversation");
  await page.fill("#question", "brouillon");
  await bouton.click();
  assert.equal(await page.locator("#fil li").count(), 1);
  assert.equal(await page.locator("#fil li.bienvenue").count(), 1);
  assert.equal(await page.locator("#puces-bienvenue .puce").count() > 0, true);
  assert.equal(await page.inputValue("#question"), "");
  assert.equal(await page.locator("#question").evaluate((n) => n === document.activeElement), true);
  assert.equal(requetes.length, 3, "repartir de zéro n'appelle pas l'API");
  await capturer(page, "chat-nouvelle-conversation");
  await page.selectOption("#langue", "en");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  assert.equal(await bouton.getAttribute("aria-label"), "New conversation");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("conversation : bouton « Nouvelle conversation » visible et sans débordement sur mobile", async () => {
  const { page, contexte } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await simulerApi(page);
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  const bouton = await page.locator("#nouvelle-conversation").boundingBox();
  const panneau = await page.locator("#panneau-chat").boundingBox();
  await page.waitForTimeout(300);
  assert.ok(bouton.width >= 36 && bouton.x >= panneau.x && bouton.x + bouton.width <= panneau.x + panneau.width);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await contexte.close();
});

test("IA : opt-in de session, désactivée si le site la coupe globalement", async () => {
  const { page, contexte } = await ouvrir(nav, serveur.url, { locale: "fr-FR" });
  await simulerApi(page, { llmActif: false });
  await page.goto(serveur.url);
  await ouvrirConfiguration(page);
  const toggle = page.locator("#llm-actif");
  await toggle.waitFor();
  assert.equal(await toggle.isDisabled(), true);
  assert.match(await page.locator("#llm-etat").textContent(), /désactivée ou indisponible/);
  await contexte.close();
});

test("IA : l’opt-in individuel reste désactivé par défaut et peut être mémorisé par session", async () => {
  const { page, contexte } = await ouvrir(nav, serveur.url);
  const requetes = await simulerApi(page);
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil li").first().waitFor();
  const toggle = page.locator("#llm-actif");
  assert.equal(await toggle.isChecked(), false);
  await page.fill("#question", "c'est quoi le sinus ?");
  await page.keyboard.press("Enter");
  await page.locator("li[data-maquette=trigo-cercle] iframe").waitFor();
  assert.equal(requetes[0].utiliserLlm, false);
  await ouvrirConfiguration(page);
  await toggle.check();
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:llm:actif")), "true");
  await page.reload();
  await page.locator("#llm-actif").waitFor();
  await page.waitForFunction(() => !document.querySelector("#llm-actif").disabled);
  assert.equal(await page.locator("#llm-actif").isChecked(), true);
  await contexte.close();
});

test("IA : un lien non issu du catalogue n'est pas rendu comme source cliquable", async () => {
  const { page, contexte } = await ouvrir(nav, serveur.url, { locale: "fr-FR" });
  await simulerApi(page);
  await page.route(`${api}/api/chat`, (route) => route.fulfill({
    contentType: "application/json",
    headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
    body: JSON.stringify({
      type: "reponse", texte: "Une explication.",
      sources: [{ titre: "Source non autorisée", url: "javascript:alert(1)", description: "Lien à refuser." }],
      llm: { fournisseur: "test", modele: "test", harness: { nom: "KermicLab", version: "1.0.0", prompt: "tuteur-catalogue-v1", perimetre: "catalogue-kermiclab" }, quota: { consommes: 100, limite: 1000 }, appels: [] }
    })
  }));
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil li").first().waitFor();
  await page.fill("#question", "un exemple");
  await page.keyboard.press("Enter");
  await page.locator(".references-llm").waitFor();
  assert.equal(await page.locator(".references-llm a").count(), 0);
  await contexte.close();
});

test("Lia (V1) : cartes de repérage cliquables et sources citées sur chaque réponse, y compris un refus", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 360, height: 800 } });
  await simulerApi(page);
  const source = (id, titre) => ({ type: "maquette", id, titre, version: "1.0.0", langue: "fr", description: `${titre} — mathematiques/${id} · v1.0.0`, url: `${api}/maquettes/${id}?lang=fr` });
  await page.route(`${api}/api/chat`, (route) => {
    const { message } = route.request().postDataJSON();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
      body: JSON.stringify(/pythagore/i.test(message)
        ? {
          type: "maquette", texte: "Voici la page « Le théorème de Pythagore ».", suggestions: [],
          maquette: { id: "pythagore", titre: "Le théorème de Pythagore", version: "1.0.0", langue: "fr", url: `${api}/maquettes/pythagore?lang=fr` },
          cartes: [
            { type: "lieu", id: "pythagore", titre: "Le théorème de Pythagore", version: "1.0.0", onglets: 4, duree: 25, classes: ["4e"], relue: "2026-11-30" },
            { type: "tu-es-ici", amont: [{ id: "fractions", titre: "Les fractions" }], aval: [{ id: "trigo-cercle", titre: "Le cercle trigonométrique" }] },
            { type: "entrainement", sens: "jeux", liens: [{ id: "<script>", titre: "Injection" }] }
          ],
          sources: [source("pythagore", "Le théorème de Pythagore"), source("fractions", "Les fractions"), source("trigo-cercle", "Le cercle trigonométrique")]
        }
        : {
          type: "refus", texte: "Attention : ne partage jamais ton nom.",
          sources: [
            { type: "kermiclab", id: "confidentialite", titre: "Règles de l'assistant et confidentialité", description: "Ce que l'assistant accepte.", chemin: "confidentialite.html" },
            { type: "kermiclab", id: "pirate", titre: "Page pirate", description: "À refuser.", chemin: "https://exemple.invalid/x.html" }
          ]
        })
    });
  });
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil li").first().waitFor();
  await page.fill("#question", "c'est quoi pythagore ?");
  await page.keyboard.press("Enter");
  const bulle = page.locator("#fil > li.maquette").last();
  await bulle.locator(".cartes-guide").waitFor();
  assert.equal(await bulle.locator(".carte-lieu").textContent(), "25 min · 4 onglets · 4eRelue par l'équipe le 30 nov. 2026");
  assert.equal(await bulle.locator(".carte-tu-es-ici h3").textContent(), "Tu es ici");
  assert.equal(await bulle.locator("[data-guide-notion]").count(), 2, "identifiant invalide ignoré");
  assert.equal(await bulle.locator(".carte-entrainement").count(), 0, "carte sans lien valide masquée");
  const sources = bulle.locator(".references-guide");
  assert.equal(await sources.locator("summary").textContent(), "Sources citées (3)");
  assert.equal(await sources.locator("details").evaluate((n) => n.open), false, "repliées au-delà de deux sources");
  await sources.locator("summary").click();
  assert.equal(await sources.locator("a").first().getAttribute("href"), `${api}/maquettes/pythagore?lang=fr`);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await capturer(page, "chat-lia-cartes-sources");
  await bulle.locator("[data-guide-notion=fractions]").click();
  await page.locator("#bulle-lab[open]").waitFor();
  assert.equal(await page.locator("#bulle-titre").textContent(), "Les fractions");
  await page.click("#fermer-bulle");
  await page.fill("#question", "une question hors sujet");
  await page.keyboard.press("Enter");
  const refus = page.locator("#fil > li").last().locator(".references-guide");
  await refus.waitFor();
  assert.equal(await refus.locator("details").evaluate((n) => n.open), true);
  assert.equal(await refus.locator("a").count(), 1, "chemin hors liste fermée refusé");
  assert.equal(await refus.locator("summary").textContent(), "Sources citées (1)", "seules les sources affichées sont comptées");
  assert.equal(new URL(await refus.locator("a").getAttribute("href"), serveur.url).pathname, "/confidentialite.html");
  assert.deepEqual(erreurs.filter((e) => !/source non autorisée/.test(e)), []);
  await contexte.close();
});

test("Lia (V2) : avatar, notion ouverte transmise, expédition suivie et trophées d'explorateur", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 360, height: 800 } });
  await simulerApi(page);
  const demandes = [];
  const source = (id, titre) => ({ type: "maquette", id, titre, version: "1.0.0", langue: "fr", description: `${titre} · v1.0.0`, url: `${api}/maquettes/${id}?lang=fr` });
  await page.route(`${api}/api/chat`, (route) => {
    const corps = route.request().postDataJSON();
    demandes.push(corps);
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
      body: JSON.stringify(/pythagore/i.test(corps.message)
        ? {
          type: "maquette", texte: "Voici la page « Le théorème de Pythagore ».", suggestions: ["Lance une expédition"],
          maquette: { id: "pythagore", titre: "Le théorème de Pythagore", version: "1.0.0", langue: "fr", url: `${api}/maquettes/pythagore?lang=fr` },
          sources: [source("pythagore", "Le théorème de Pythagore")]
        }
        : {
          type: "conversation", intention: "guide-expedition", texte: "Expédition vers « Le théorème de Pythagore » : 3 étapes.",
          cartes: [{ type: "expedition", cible: { id: "pythagore", titre: "Le théorème de Pythagore" }, etapes: [
            { id: "fractions", titre: "Les fractions" }, { id: "trigo-cercle", titre: "Le cercle trigonométrique" }, { id: "pythagore", titre: "Le théorème de Pythagore" }] }],
          suggestions: ["Et après ?"], sources: [source("pythagore", "Le théorème de Pythagore"), source("fractions", "Les fractions")]
        })
    });
  });
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil > li").first().waitFor();
  assert.equal(await page.locator("#fil > li .avatar-lia svg").first().count(), 1, "visage de Lia dans le fil");
  assert.equal(await page.locator("#fil > li .auteur").first().textContent(), "Lia");
  await page.fill("#question", "c'est quoi pythagore ?");
  await page.keyboard.press("Enter");
  await page.locator("#fil > li.maquette").waitFor();
  // Barre d'actions de Lia (lot D) : six formules fermées sous la page, envoyées telles quelles.
  const barre = page.locator("#fil > li.maquette .barre-lia").last();
  assert.deepEqual(await barre.locator("button").allTextContents(), ["Qu'est-ce que je dois savoir avant ?", "Et après ?", "À quoi ça sert ?", "Lance une expédition", "Une énigme", "Une chasse aux sources", "Me positionner"]);
  await barre.locator("[data-action-lia=liaActionExpedition]").click();
  const carte = page.locator("#fil .carte-expedition").last();
  await carte.waitFor();
  assert.equal(demandes.at(-1).notion, "pythagore", "la notion ouverte accompagne la demande de repérage");
  assert.equal(demandes.at(-1).message, "Lance une expédition");
  assert.equal(demandes[0].notion, undefined, "aucune notion avant d'en ouvrir une");
  assert.equal(await carte.locator("h3").textContent(), "Expédition vers « Le théorème de Pythagore »");
  assert.equal(await carte.locator(".etapes-expedition li").count(), 3);
  assert.equal(await carte.locator(".etape-prochaine").count(), 1);
  assert.match(await carte.textContent(), /0 \/ 3 étapes maîtrisées/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await capturer(page, "chat-lia-expedition");
  const suivre = carte.locator("[data-suivre-expedition]");
  await suivre.click();
  assert.equal(await suivre.isDisabled(), true);
  const lia = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:trophees")).lia);
  assert.deepEqual(lia.etat.expeditions, { pythagore: ["fractions", "trigo-cercle", "pythagore"] });
  assert.deepEqual(lia.badges.map((b) => b.id), ["lia-enqueteur", "lia-cartographe", "lia-eclaireur", "lia-visionnaire", "lia-sphinx", "lia-detective", "lia-boussole"]);
  // Une source citée ouverte compte pour le trophée Enquêteur (une seule fois par source).
  const references = page.locator("#fil > li").last().locator(".references-guide");
  await references.locator("a").first().click({ modifiers: ["Control"] });
  await references.locator("a").first().click({ modifiers: ["Control"] });
  const sources = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:trophees")).lia.etat.sources);
  assert.deepEqual(sources, ["pythagore"]);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Lia (V3) : « À quoi ça sert ? » ouvre le métier ; profil adulte envoyé et repère national affiché", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  await simulerApi(page);
  const demandes = [];
  await page.route(`${api}/api/chat`, (route) => {
    const corps = route.request().postDataJSON();
    demandes.push(corps);
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
      body: JSON.stringify({
        type: "conversation", intention: "guide-a-quoi-ca-sert", texte: "« Les fractions » sert dans de vrais métiers !",
        cartes: [
          { type: "destination", notion: { id: "fractions", titre: "Les fractions" }, metiers: [
            { id: "data-analyst", nom: "Data Analyst", discipline: "Statistiques", geste: "Requêtage SQL", proposition: true },
            { id: "<x>", nom: "Invalide" }] },
          { type: "repere", taux: 38.7, niveau: "CM2", competence: "Comparer des fractions", annee: "2025", proposition: true }
        ],
        suggestions: [],
        sources: [
          { type: "donnees-ouvertes", id: "onisep-ideo-fiches-metiers", titre: "Onisep — Idéo-Fiches métiers", description: "Licence ODbL 1.0 · extrait du 2026-11-24", url: "https://www.data.gouv.fr/datasets/ideo-fiches-metiers" },
          { type: "donnees-ouvertes", id: "piege", titre: "Faux portail", description: "À refuser", url: "https://exemple.invalid/x" }
        ]
      })
    });
  });
  await page.goto(serveur.url);
  await ouvrirConfiguration(page);
  await page.locator("#lia-adulte").check();
  await page.click("#ouvrir-chat");
  await page.locator("#fil > li").first().waitFor();
  await page.fill("#question", "À quoi ça sert ?");
  await page.keyboard.press("Enter");
  const bulle = page.locator("#fil > li").last();
  await bulle.locator(".carte-destination").waitFor();
  assert.equal(demandes[0].profil, "adulte");
  assert.equal(await bulle.locator("[data-guide-metier]").count(), 1, "identifiant de métier invalide ignoré");
  assert.match(await bulle.locator(".carte-destination").textContent(), /Requêtage SQL · Statistiques.*lien à relire/);
  assert.match(await bulle.locator(".carte-repere").textContent(), /CM2 2025 : 38,7 % des élèves maîtrisent « Comparer des fractions »/);
  assert.equal(await bulle.locator(".references-guide a").count(), 1, "portail hors liste refusé");
  assert.equal(await bulle.locator(".references-guide a").getAttribute("href"), "https://www.data.gouv.fr/datasets/ideo-fiches-metiers");
  await capturer(page, "chat-lia-destination");
  await bulle.locator("[data-guide-metier=data-analyst]").click();
  await page.waitForFunction(() => location.hash === "#metiers");
  const detail = page.locator("#metiers-detail");
  await detail.waitFor({ state: "visible" });
  assert.equal(await detail.locator("h3").textContent(), "Data Analyst");
  const lia = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:trophees")).lia);
  assert.deepEqual(lia.etat.metiers, ["data-analyst"]);
  assert.deepEqual(erreurs.filter((e) => !/source non autorisée/.test(e)), []);
  await contexte.close();
});

test("Lia (V4) : réponse du tuteur annotée [1] [2], sources numérotées par passage", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 360, height: 800 } });
  await simulerApi(page);
  const passage = (note, id, titre, lieu) => ({ type: "maquette", id, titre, version: "1.2.0", langue: "fr", note, passage: `P${note}`, onglet: "explication", description: `${lieu} — v1.2.0`, url: `${api}/maquettes/${id}?lang=fr` });
  await page.route(`${api}/api/chat`, (route) => route.fulfill({
    contentType: "application/json",
    headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
    body: JSON.stringify({
      type: "reponse", texte: "Le grand côté s'appelle l'hypoténuse. Il fait face à l'angle droit.",
      segments: [{ texte: "Le grand côté s'appelle l'hypoténuse.", notes: [1] }, { texte: "Il fait face à l'angle droit.", notes: [1, 2] }],
      suggestions: ["Relie à la vraie vie", "Pose-moi une question piège"],
      sources: [passage(1, "pythagore", "Le théorème de Pythagore", "Explication · Le théorème"), passage(2, "pythagore", "Le théorème de Pythagore", "S'entraîner · Vocabulaire")],
      llm: {
        fournisseur: "cloudflare-workers-ai", modele: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        harness: { nom: "KermicLab", version: "2.0.0", prompt: "tuteur-catalogue-v2", perimetre: "catalogue-kermiclab" },
        quota: { limite: 1000, consommes: 220, restants: 780 }, repli: false, appels: []
      }
    })
  }));
  await page.goto(serveur.url);
  await ouvrirConfiguration(page);
  await page.locator("#llm-actif").check();
  await page.click("#ouvrir-chat");
  await page.fill("#question", "Explique plus simplement");
  await page.keyboard.press("Enter");
  const bulle = page.locator("#fil > li").last();
  await bulle.locator(".references-llm").waitFor();
  assert.deepEqual(await bulle.locator(".texte .note-source").allTextContents(), ["[1]", "[1]", "[2]"]);
  assert.equal(await bulle.locator(".texte").textContent(), "Le grand côté s'appelle l'hypoténuse.[1] Il fait face à l'angle droit.[1][2]");
  assert.deepEqual(await bulle.locator(".references-llm .numero-source").allTextContents(), ["[1] ", "[2] "]);
  assert.match(await bulle.locator(".references-llm li").nth(1).textContent(), /S'entraîner · Vocabulaire — v1\.2\.0/);
  assert.deepEqual(await bulle.locator(".relances .puce").allTextContents(), ["Relie à la vraie vie", "Pose-moi une question piège"]);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await capturer(page, "chat-lia-tuteur-notes");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Lia (V5) : énigme vérifiée sur l'appareil, chasse aux sources verrouillée tant que la page n'est pas ouverte", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 360, height: 800 } });
  await simulerApi(page);
  const source = { type: "maquette", id: "fractions", titre: "Les fractions", version: "1.0.0", langue: "fr", description: "Les fractions · v1.0.0", url: `${api}/maquettes/fractions?lang=fr` };
  await page.route(`${api}/api/chat`, (route) => {
    const { message } = route.request().postDataJSON();
    const enigme = /énigme/.test(message);
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
      body: JSON.stringify({
        type: "conversation", intention: enigme ? "guide-enigme" : "guide-chasse", texte: enigme ? "Énigme du jour !" : "Chasse aux sources !",
        cartes: [enigme
          ? { type: "enigme", cle: "fractions-0", duJour: true, notion: { id: "fractions", titre: "Les fractions" }, onglet: "application", titre: "Q1", question: "La moitié de 1 ?", choix: ["1/2", "2"], bonne: 0, explication: "Une part sur deux." }
          : { type: "chasse", cle: "fractions-1", duJour: false, notion: { id: "fractions", titre: "Les fractions" }, onglet: "explication", phrase: "Pour additionner deux fractions, on les met au même dénominateur.", choix: ["Intuition", "Le calcul", "Nulle part sur la page"], bonne: 1 }],
        suggestions: [], sources: [source]
      })
    });
  });
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil > li").first().waitFor();
  await page.fill("#question", "Une énigme");
  await page.keyboard.press("Enter");
  const enigme = page.locator("#fil .carte-enigme").last();
  await enigme.waitFor();
  assert.equal(await enigme.locator("h3").textContent(), "Énigme du jour");
  await enigme.locator("[data-choix='1']").click();
  assert.match(await enigme.locator(".jeu-lia-retour").textContent(), /Pas tout à fait : la bonne réponse est « 1\/2 ». Une part sur deux\./);
  assert.equal(await enigme.locator("[data-choix]:not([disabled])").count(), 0, "une seule tentative");
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:trophees")), null, "pas de trophée sans réussite");
  await page.fill("#question", "Une chasse aux sources");
  await page.keyboard.press("Enter");
  const chasse = page.locator("#fil .carte-chasse").last();
  await chasse.waitFor();
  assert.equal(await chasse.locator("[data-choix]:disabled").count(), 3, "verrouillé avant d'ouvrir la source");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await capturer(page, "chat-lia-chasse-verrouillee");
  await chasse.locator("[data-chasse-ouvrir=fractions]").click();
  await page.locator("#bulle-lab[open]").waitFor();
  assert.equal(await page.locator("#bulle-titre").textContent(), "Les fractions");
  await page.click("#fermer-bulle");
  await chasse.locator("[data-choix='1']").click();
  assert.equal(await chasse.locator(".jeu-lia-retour").textContent(), "Bravo, c'est juste !");
  const lia = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:trophees")).lia.etat);
  assert.deepEqual(lia.chasses, ["fractions-1"]);
  assert.deepEqual(lia.enigmes, []);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

for (const viewport of [{ width: 360, height: 760 }, { width: 1280, height: 800 }]) {
  test(`saisie accessible sous le fil Discussions et dans le panneau (${viewport.width} px)`, async () => {
    const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport });
    await simulerApi(page);
    await page.goto(`${serveur.url}/#conversations`); // Discussions (ADR 0050 §8)
    await page.locator("#question-accueil").waitFor();
    await page.fill("#question-accueil", "c'est quoi le sinus ?");
    await page.press("#question-accueil", "Enter");
    await page.locator("#fil-accueil .carte-maquette").waitFor();
    await page.waitForTimeout(600);
    const visible = async (selecteur) => page.locator(selecteur).evaluate((n) => {
      const r = n.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight && r.height > 0;
    });
    assert.equal(await visible("#formulaire-accueil"), true, "champ de l'accueil visible après une page intégrée");
    const ordreDiscussions = await page.evaluate(() => document.querySelector(".messagerie-messages").compareDocumentPosition(document.querySelector("#formulaire-accueil")));
    assert.ok(ordreDiscussions & 4, "la saisie suit les messages dans Discussions");
    await page.locator(".messagerie-messages").evaluate((n) => { n.scrollTop = n.scrollHeight; });
    assert.equal(await visible("#formulaire-accueil"), true, "champ accessible pendant le défilement du fil");
    await capturer(page, `saisie-collee-accueil-${viewport.width}`);
    // Le panneau flottant s'ouvre depuis les autres écrans (son bouton s'efface dans Discussions).
    await page.goto(`${serveur.url}/#accueil`);
    await page.click("#ouvrir-chat");
    const ordre = await page.evaluate(() => document.querySelector("#panneau-chat .zone-saisie").compareDocumentPosition(document.querySelector("#fil")));
    assert.ok(ordre & 4, "dans le panneau, la saisie précède le fil (DOCUMENT_POSITION_FOLLOWING)");
    assert.equal(await visible("#formulaire"), true);
    assert.deepEqual(erreurs, []);
    await contexte.close();
  });
}

test("Lia (lot G) : énigme à réponse numérique corrigée sur l'appareil, saisie illisible sans tentative perdue", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 360, height: 800 } });
  await simulerApi(page);
  await page.route(`${api}/api/chat`, (route) => route.fulfill({
    contentType: "application/json",
    headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
    body: JSON.stringify({
      type: "conversation", intention: "guide-enigme", texte: "Énigme !",
      cartes: [{ type: "enigme", format: "nombre", cle: "pythagore-1", duJour: false, traduite: true, notion: { id: "pythagore", titre: "Le théorème de Pythagore" },
        onglet: "application", titre: "Hypoténuse", question: "9 et 12 : combien mesure l'hypoténuse ?", reponse: 15, unite: "cm", solution: "√225 = 15 cm." }],
      suggestions: [], sources: [{ type: "maquette", id: "pythagore", titre: "Le théorème de Pythagore", version: "1.0.0", langue: "fr", description: "v1.0.0", url: `${api}/maquettes/pythagore?lang=fr` }]
    })
  }));
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.locator("#fil > li").first().waitFor();
  await page.fill("#question", "Une énigme");
  await page.keyboard.press("Enter");
  const carte = page.locator("#fil .carte-enigme").last();
  await carte.waitFor();
  const champ = carte.locator(".jeu-lia-nombre input");
  await champ.fill("quinze");
  await carte.locator(".jeu-lia-nombre button").click();
  assert.equal(await carte.locator(".jeu-lia-retour").textContent(), "Écris un nombre, par exemple 4,5 ou 3/4.");
  assert.equal(await champ.isDisabled(), false, "saisie illisible : nouvelle tentative possible");
  await champ.fill("15,0");
  await carte.locator(".jeu-lia-nombre button").click();
  assert.equal(await carte.locator(".jeu-lia-retour").textContent(), "Bravo, c'est juste ! √225 = 15 cm.");
  assert.equal(await champ.isDisabled(), true);
  const lia = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:trophees")).lia.etat);
  assert.deepEqual(lia.enigmes, ["pythagore-1"]);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("positionnement (ADR 0048) : cible, questions du catalogue, carte, consentement ; rien n'est envoyé sans accord", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 390, height: 844 } });
  const requetes = await simulerApi(page);
  const envois = [];
  page.on("request", (r) => { if (/\/api\/(compte-local|famille)/.test(r.url())) envois.push(r.url()); });
  await page.goto(serveur.url);
  await page.locator("#mon-cap button[data-cap=positionner]").waitFor();
  await page.locator("#mon-cap button[data-cap=positionner]").click();
  await page.waitForFunction(() => location.hash === "#positionnement");
  const corps = page.locator("#positionnement-corps");
  await corps.locator("[data-cible='classes:4e']").click();
  await corps.locator("[data-cible='matieres:mathematiques']").click();
  await corps.locator("[data-duree=court]").click();
  assert.match(await corps.locator(".positionnement-resume").textContent(), /notions ciblées|notion\(s\) ciblée\(s\)/);
  assert.equal(await corps.locator(".positionnement-donnees").evaluate((n) => n.open), false);
  await capturer(page, "positionnement-configurateur");
  await corps.locator("#positionnement-commencer").click();
  for (let i = 0; i < 12; i += 1) {
    await corps.locator(".reponse, .jeu-lia-nombre input, .positionnement-resultat").first().waitFor();
    if (await corps.locator(".positionnement-resultat").count()) break;
    if (i === 0) {
      assert.match(await corps.locator(".defi-haut").textContent(), /Étape 1 · Balayage/);
      await capturer(page, "positionnement-question");
    }
    if (await corps.locator(".reponse").count()) await corps.locator(".reponse").first().click();
    else { await corps.locator(".jeu-lia-nombre input").fill("1"); await corps.locator(".jeu-lia-nombre button").click(); }
    await corps.locator("#positionnement-suivant").click();
    await corps.locator("#positionnement-suivant").waitFor({ state: "detached" });
  }
  await corps.locator(".positionnement-resultat").waitFor();
  assert.match(await corps.locator(".positionnement-resultat .score").textContent(), /^\d+\/\d+$/);
  assert.ok(await corps.locator(".references-guide li").count() > 0, "les pages des questions sont citées");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await capturer(page, "positionnement-carte", { pleinePage: true });
  const donnees = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:positionnement")));
  assert.equal(donnees.tests.length, 1);
  assert.equal(donnees.tests[0].termine, true);
  assert.ok(donnees.tests[0].items.every((i) => !("reponse" in i)), "la saisie n'est jamais gardée");
  assert.equal(donnees.consentement.synchro, false);
  // Consentement explicite : enregistré sur l'appareil, versionné.
  await corps.locator(".positionnement-donnees summary").click();
  await corps.locator("#positionnement-synchro").check();
  const consenti = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:positionnement")).consentement);
  assert.equal(consenti.version, "cgu-donnees-v1");
  assert.equal(consenti.synchro, true);
  assert.deepEqual(envois, [], "aucune synchronisation sans compte déverrouillé");
  assert.ok(!requetes.some((r) => /positionnement/i.test(JSON.stringify(r))), "rien envoyé au chat");
  await page.locator(".nav-mobile [data-nav=progression]").click();
  await page.locator("#bloc-positionnement:not([hidden]) li").first().waitFor();
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("notions sans nouvel onglet : une source s'ouvre dans la bulle, navigation Avant / Après et retour", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  await simulerApi(page);
  const source = (id, titre) => ({ type: "maquette", id, titre, version: "1.0.0", langue: "fr", description: `${titre} · v1.0.0`, url: `${api}/maquettes/${id}?lang=fr` });
  await page.route(`${api}/api/chat`, (route) => route.fulfill({
    contentType: "application/json",
    headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
    body: JSON.stringify({ type: "conversation", intention: "guide-avant", texte: "Avant Pythagore…", sources: [source("fractions", "Les fractions")] })
  }));
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.fill("#question", "Qu'est-ce que je dois savoir avant ?");
  await page.keyboard.press("Enter");
  await page.locator("#fil .references-guide a").first().click();
  const bulle = page.locator("#bulle-lab[open]");
  await bulle.waitFor();
  assert.equal(await page.locator("#bulle-titre").textContent(), "Les fractions");
  assert.equal(contexte.pages().length, 1, "aucun nouvel onglet");
  await page.locator("#bulle-navigation [data-bulle-vers=pythagore]").click();
  await page.locator("#bulle-lab[data-notion=pythagore]").waitFor();
  assert.equal(await page.locator("#bulle-titre").textContent(), "Le théorème de Pythagore");
  assert.match(await page.locator("#bulle-retour").textContent(), /← Les fractions/);
  await capturer(page, "bulle-navigation");
  await page.click("#bulle-retour");
  await page.locator("#bulle-lab[data-notion=fractions]").waitFor();
  assert.equal(await page.locator("#bulle-retour").count(), 0, "retour au début de l'historique");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Lia : « Me positionner pour devenir infirmier » prépare le test avec la cible repérée", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  await simulerApi(page);
  await page.route(`${api}/api/chat`, (route) => route.fulfill({
    contentType: "application/json",
    headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
    body: JSON.stringify({
      type: "conversation", intention: "positionnement", texte: "Je te prépare un test de positionnement.",
      cartes: [{ type: "positionnement", cible: { matieres: [], classes: ["4e"], disciplines: [], metiers: ["infirmier"], notions: [] }, noms: { metiers: [{ id: "infirmier", nom: "Infirmier" }], disciplines: [], notions: [] } }],
      sources: [{ type: "kermiclab", id: "confidentialite", titre: "Règles", description: "…", chemin: "confidentialite.html" }]
    })
  }));
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.fill("#question", "Test de positionnement pour devenir infirmier en 4e");
  await page.keyboard.press("Enter");
  const carte = page.locator("#fil .carte-positionnement").last();
  await carte.waitFor();
  assert.deepEqual(await carte.locator(".pastille").allTextContents(), ["4e", "Infirmier"]);
  await carte.locator("[data-positionnement=ouvrir]").click();
  await page.waitForFunction(() => location.hash === "#positionnement");
  const corps = page.locator("#positionnement-corps");
  await corps.locator("[data-cible='classes:4e'][aria-pressed=true]").waitFor();
  assert.equal(await corps.locator("[data-cible='metiers:infirmier']").textContent(), "Infirmier ×");
  assert.match(await corps.locator(".positionnement-resume").textContent(), /ciblée/);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("première réponse : aperçu de la notion d'abord, page chargée seulement à l'ouverture", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 390, height: 844 } });
  await simulerApi(page);
  await page.route(`${api}/api/chat`, (route) => route.fulfill({
    contentType: "application/json",
    headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
    body: JSON.stringify({
      type: "maquette", texte: "Voici l'essentiel sur « Le cercle trigonométrique ». Pour aller plus loin, ouvre la notion.",
      apercu: { texte: "Imagine une grande roue de rayon 1 : le cosinus dit de combien la nacelle est à droite du centre.", titre: "Intuition", onglet: "explication" },
      maquette: { id: "trigo-cercle", titre: "Le cercle trigonométrique", version: "1.0.0", langue: "fr", url: `${api}/maquettes/trigo-cercle?lang=fr` },
      suggestions: [], sources: [{ type: "maquette", id: "trigo-cercle", titre: "Le cercle trigonométrique", version: "1.0.0", langue: "fr", description: "v1.0.0", url: `${api}/maquettes/trigo-cercle?lang=fr` }]
    })
  }));
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.fill("#question", "c'est quoi le cosinus ?");
  await page.keyboard.press("Enter");
  const bulle = page.locator("#fil > li.maquette").last();
  await bulle.locator(".apercu-notion").waitFor();
  assert.match(await bulle.locator(".apercu-notion").textContent(), /^IntuitionImagine une grande roue/);
  const cadre = bulle.locator(".carte-maquette iframe");
  assert.equal(await cadre.isHidden(), true, "la page n'est pas affichée d'emblée");
  assert.equal(await cadre.getAttribute("src"), null, "ni chargée");
  await capturer(page, "chat-apercu-notion");
  const ouvrirNotion = bulle.locator(".carte-maquette .carte-actions button");
  assert.equal(await ouvrirNotion.textContent(), "Ouvrir la notion");
  await ouvrirNotion.click();
  assert.match(await cadre.getAttribute("src"), /\/maquettes\/trigo-cercle\?lang=fr$/);
  await page.frameLocator("#fil > li.maquette iframe").locator("[role=tab]").first().waitFor();
  assert.equal(await ouvrirNotion.textContent(), "Réduire");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Éducation : Niveau > Matière > Notions en accordéons fermés, recherche sans accents, ouverture directe", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 800 } });
  const requetes = await simulerApi(page);
  await page.goto(serveur.url);
  const ecran = page.locator("#catalogue");
  await page.locator("#entree-education", { hasText: "notions" }).waitFor();
  assert.equal(await ecran.isVisible(), false, "masqué tant qu'on n'ouvre pas Éducation");
  await page.click("#ouvrir-catalogue");
  await ecran.locator(".accordeon-bouton").first().waitFor();
  assert.equal(await page.locator("#ouvrir-catalogue").getAttribute("aria-current"), "page");
  assert.equal(new URL(page.url()).hash, "#education");
  assert.equal(await page.locator("#salut").textContent(), "Éducation");
  assert.equal(await page.locator("#accueil").isVisible(), false);
  await capturer(page, "education-ecran");
  // Premier niveau : les niveaux scolaires réels, tous fermés, sur de vrais boutons reliés à leur panneau.
  const niveaux = ecran.locator("#catalogue-liste > .accordeon > .accordeon-titre > .accordeon-bouton");
  assert.deepEqual(await niveaux.locator(".accordeon-libelle").allTextContents(), ["Collège", "Seconde", "Première", "Terminale"]);
  for (const bouton of await niveaux.all()) {
    assert.equal(await bouton.getAttribute("aria-expanded"), "false");
    assert.equal(await page.locator(`#${await bouton.getAttribute("aria-controls")}`).isHidden(), true);
  }
  assert.equal(await ecran.locator(".notion:visible").count(), 0, "rien n'est ouvert par défaut");
  assert.match(await page.locator("#catalogue-compteur").textContent(), /0 \/ 6 notions explorées/);
  // Clavier : Entrée ouvre le niveau, puis la matière ; les associations viennent des métadonnées.
  await niveaux.first().focus();
  await page.keyboard.press("Enter");
  assert.equal(await niveaux.first().getAttribute("aria-expanded"), "true");
  const matieres = page.locator("#edu-college .accordeon-bouton");
  assert.deepEqual(await matieres.locator(".accordeon-libelle").allTextContents(), ["Maths", "Physique-chimie"]);
  await matieres.nth(1).click();
  assert.deepEqual(await page.locator("#edu-college-physique-chimie .notion").allTextContents(), ["Circuits électriques et loi d'Ohm"]);
  await page.fill("#recherche-notion", "theoreme");
  assert.deepEqual(await ecran.locator(".notion:visible").allTextContents(), ["Le théorème de Pythagore"], "une recherche ouvre les groupes concernés");
  await page.fill("#recherche-notion", "volcan");
  assert.equal(await page.locator("#catalogue-vide").isVisible(), true);
  await page.fill("#recherche-notion", "trigo");
  await ecran.locator(".notion", { hasText: "Le cercle trigonométrique" }).click();
  await page.locator("#bulle-lab[open][data-notion=trigo-cercle] #bulle-cadre").waitFor();
  assert.equal(requetes.length, 0, "aucun appel au chat : la page est ouverte directement");
  assert.equal(await page.locator("#fil li[data-maquette]").count(), 0, "ouverte dans une bulle, pas dans le fil");
  await page.keyboard.press("Escape");
  await page.locator("#bulle-lab").waitFor({ state: "hidden" });
  assert.equal(await ecran.isVisible(), true, "Éducation reste affiché sous la bulle");
  assert.equal(await page.inputValue("#recherche-notion"), "trigo", "la recherche reste en place au retour");
  const bouton = ecran.locator("[data-notion=trigo-cercle]");
  assert.equal(await bouton.getAttribute("aria-current"), "page");
  assert.match(await bouton.textContent(), /✓/);
  assert.match(await page.locator("#catalogue-compteur").textContent(), /1 \/ 6/);
  await page.fill("#recherche-notion", "");
  // Les accordéons ouverts restent ouverts après un rendu (ici, le changement de langue), et sont traduits.
  await page.selectOption("#langue", "en");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  // Le rendu traduit suit le changement d'attribut : on attend le libellé plutôt que de le lire aussitôt.
  await page.waitForFunction(() => [...document.querySelectorAll("#edu-college .accordeon-libelle")].some((e) => e.textContent === "Physics & chemistry"));
  assert.equal(await niveaux.first().getAttribute("aria-expanded"), "true");
  assert.deepEqual(await page.locator("#edu-college .accordeon-libelle").allTextContents(), ["Maths", "Physics & chemistry"]);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
test("navigation : 7 entrées latérales (Discussions, ADR 0050 §8 ; Métiers, ADR 0041) (tableau de bord fusionné avec l'Accueil), jeux absents d'Éducation, retour arrière", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 800 } });
  const requetes = await simulerApi(page, { jeux: true });
  await page.goto(serveur.url);
  const destinations = page.locator(".barre-laterale nav [data-nav]:not([hidden])") // sans rôle : l'entrée Contributions reste masquée (ADR 0023);
  assert.deepEqual(await destinations.evaluateAll((b) => b.map((n) => n.dataset.nav)), ["accueil", "conversations", "education", "labs", "metiers", "jeux", "progression"]);
  assert.equal(await page.locator(".barre-laterale [aria-current=page]").count(), 1);
  const education = page.locator(".barre-laterale [data-nav=education]");
  const jeux = page.locator(".barre-laterale [data-nav=jeux]");
  await education.click();
  assert.equal(await page.locator("#catalogue").isVisible(), true);
  assert.equal(await page.locator("#accueil").isVisible(), false);
  assert.equal(await page.locator("#ecran-jeux").isVisible(), false);
  assert.equal(await education.getAttribute("aria-current"), "page");
  assert.equal(await page.locator("#salut").evaluate((n) => n === document.activeElement), true, "le focus suit le changement d'écran");
  // Éducation ne lance plus le Lab du cercle : sa carte renvoie vers la section Labs, qui porte les trois modes.
  assert.equal(await page.locator("#catalogue .outil a").count(), 0);
  await page.click("#rebond-labs");
  assert.equal(await page.locator("#ecran-labs").isVisible(), true);
  assert.equal(await page.locator("#catalogue").isVisible(), false);
  assert.equal(await page.locator(".barre-laterale [data-nav=labs]").getAttribute("aria-current"), "page");
  assert.equal(await page.locator("#salut").textContent(), "Labs");
  await page.locator("#lab-systeme-solaire").waitFor();
  assert.deepEqual(await page.locator("#ecran-labs .outil a").evaluateAll((liens) => liens.map((l) => l.getAttribute("href"))), [
    "#labs/quantique", "#labs/atomes", "#labs/titrage", "#labs/systeme-solaire", "#labs/cercle",
    "#labs/cercle?mode=learn", "#labs/cercle?mode=play", "#labs/business-plan", "#labs/marche-ses", "#labs/remediation-tdah"
  ]);
  await page.click("#lab-atomes [data-lab-notion=atomes-et-molecules]");
  await page.locator("#bulle-lab[open][data-notion=atomes-et-molecules]").waitFor();
  assert.equal(await page.locator("#bulle-labs-associes a").getAttribute("href"), "#labs/atomes");
  await page.click("#bulle-labs-associes a");
  await page.locator("#labo-cadre").waitFor();
  assert.equal(await page.locator("#bulle-lab").isVisible(), false);
  assert.equal(await page.locator(".barre-laterale [data-nav=labs]").getAttribute("aria-current"), "page");
  await page.goBack();
  await page.locator("#labos-catalogue").waitFor();
  await page.click("#ecran-labs [data-nav=education]");
  assert.equal(await page.locator("#catalogue").isVisible(), true);
  await page.fill("#recherche-notion", "echecs");
  assert.equal(await page.locator("#catalogue-vide").isVisible(), true, "un jeu n'est pas une notion scolaire");
  await page.fill("#recherche-notion", "");
  await jeux.click();
  assert.equal(await page.locator("#ecran-jeux").isVisible(), true);
  assert.equal(await page.locator("#catalogue").isVisible(), false);
  assert.deepEqual(await page.locator("#grille-jeux h3").allTextContents(), ["Les échecs"]);
  assert.equal(await education.getAttribute("aria-current"), null);
  assert.equal(await jeux.getAttribute("aria-current"), "page");
  await page.fill("#recherche-jeu", "echecs");
  assert.equal(await page.locator("#grille-jeux article").count(), 1, "recherche sans accents");
  await page.fill("#recherche-jeu", "fractions");
  assert.equal(await page.locator("#grille-jeux article").count(), 0);
  assert.equal(await page.locator("#jeux-vide").isVisible(), true);
  await page.fill("#recherche-jeu", "");
  assert.equal(await page.locator("#grille-jeux [data-jeu=echecs]").textContent(), "Jouer");
  await page.click("[data-jeu=echecs]");
  await page.locator("#bulle-lab[open][data-notion=echecs]").waitFor();
  assert.equal(requetes.length, 0, "l'ouverture ne passe pas par le chat");
  await page.click("#fermer-bulle");
  await page.waitForFunction(() => document.activeElement?.dataset.jeu === "echecs");
  assert.match(await page.locator("#grille-jeux").textContent(), /Déjà lancé/);
  await page.click("#ouvrir-catalogue");
  assert.equal(await page.locator("#ecran-jeux").isVisible(), false, "Éducation remplace l'écran courant");
  await page.goBack();
  await page.locator("#ecran-jeux").waitFor({ state: "visible" });
  assert.equal(await page.locator("#catalogue").isVisible(), false, "le retour arrière ramène à l'écran précédent");
  await page.locator(".barre-laterale [data-nav=progression]").click();
  assert.equal(await page.locator("#ecran-progression").isVisible(), true);
  assert.equal(await page.locator("#ecran-jeux").isVisible(), false);
  assert.equal(await page.locator("#accueil").isVisible(), false);
  await page.locator(".barre-laterale [data-nav=accueil]").click();
  assert.equal(await page.locator("#accueil").isVisible(), true);
  assert.equal(await page.locator("#salut").textContent(), "Bonjour Testeur 👋");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
test("navigation : liens directs, rechargement, historique et traduction des écrans", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 800 } });
  await simulerApi(page, { jeux: true });
  // Lien direct #labs : la section Labs, qui contient le Lab du cercle.
  await page.goto(`${serveur.url}/#labs`);
  await page.locator("#ecran-labs").waitFor();
  assert.equal(await page.locator(".barre-laterale [data-nav=labs]").getAttribute("aria-current"), "page");
  assert.equal(await page.locator("#catalogue").isVisible(), false);
  assert.equal(await page.locator("#accueil").isVisible(), false);
  await page.locator(".evitement").focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => location.hash === "#contenu");
  assert.equal(await page.locator("#ecran-labs").isVisible(), true, "le lien d'évitement ne change pas d'écran");
  await page.goBack();
  await page.locator(".barre-laterale [data-nav=jeux]").click();
  assert.equal(new URL(page.url()).hash, "#jeux");
  await page.goBack();
  await page.locator("#ecran-labs").waitFor();
  await page.goForward();
  await page.locator("#ecran-jeux").waitFor();
  await page.reload();
  await page.locator("#ecran-jeux").waitFor();
  assert.equal(await page.locator(".barre-laterale [data-nav=jeux]").getAttribute("aria-current"), "page");
  await page.selectOption("#langue", "en");
  await page.waitForFunction(() => document.querySelector("#salut").textContent === "Games");
  assert.match(await page.locator("#accroche").textContent(), /Choose a game/);
  assert.equal(await page.locator("#recherche-jeu").getAttribute("placeholder"), "Search a game…");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("jeux : états vides explicites sans bloquer Éducation", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 800 } });
  await simulerApi(page);
  await page.goto(`${serveur.url}/#jeux`);
  await page.locator("#ecran-jeux").waitFor();
  assert.equal(await page.locator("#jeux-vide").textContent(), "Aucun jeu disponible pour le moment.");
  await page.route(`${api}/api/catalogue`, (route) => route.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ notions: [] })
  }));
  await page.reload();
  await page.locator("#ecran-jeux").waitFor();
  assert.match(await page.locator("#jeux-vide").textContent(), /catalogue/i);
  await page.locator(".barre-laterale [data-nav=education]").click();
  assert.equal(await page.locator("#catalogue-indisponible").isVisible(), true);
  await page.locator(".barre-laterale [data-nav=labs]").click();
  assert.equal(await page.locator("#lab-cercle a").count(), 3, "le Lab du cercle reste accessible hors ligne");
  assert.equal(await page.locator("#lab-systeme-solaire a").getAttribute("href"), "#labs/systeme-solaire", "le Lab du système solaire aussi");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("navigation : défi (sous Éducation), Profil et Progression remplacent l'accueil sans panneau modal", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 800 } });
  await simulerApi(page);
  await page.goto(`${serveur.url}/#defi`);
  await page.locator("#defi .reponse").first().waitFor();
  assert.equal(await page.locator("#accueil").isVisible(), false);
  assert.equal(await page.locator("#defi").evaluate((n) => n.closest("main") !== null && n.tagName === "SECTION"), true);
  assert.equal(await page.locator(".barre-laterale [data-nav=education]").getAttribute("aria-current"), "page", "le défi appartient à Éducation");
  await page.locator("#defi .reponse").nth(1).click();
  await page.selectOption("#langue", "en");
  await page.waitForFunction(() => document.querySelector("#salut").textContent === "Quick challenge");
  assert.match(await page.locator("#defi-retour").textContent(), /Correct/);
  assert.ok((await page.locator("#defi .reponse").first().isDisabled()), "changer de langue ne permet pas de répondre deux fois");
  await page.locator(".barre-laterale .profil-carte[data-action=profil]").click();
  assert.equal(await page.locator("#profil").isVisible(), true);
  assert.equal(await page.locator("#defi").isVisible(), false);
  assert.equal(await page.locator("#configuration-titre").textContent(), "Configuration");
  assert.equal(await page.locator("#llm-actif").isVisible(), true);
  assert.equal(await page.locator("#profil-pseudo").isVisible(), true, "le pseudo se modifie dans l'écran, sans fenêtre");
  await page.locator(".barre-laterale [data-nav=progression]").click();
  assert.equal(await page.locator("#ecran-progression").isVisible(), true);
  assert.equal(await page.locator("#profil").isVisible(), false);
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await page.reload();
  await page.locator("#ecran-progression").waitFor();
  assert.equal(await page.locator(".barre-laterale [data-nav=progression]").getAttribute("aria-current"), "page");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Éducation mobile : depuis la navigation du bas, une colonne, sans débordement", async () => {
  const { page, contexte } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 360, height: 740 }, isMobile: true });
  await simulerApi(page);
  await page.goto(serveur.url);
  const education = page.locator(".nav-mobile [data-nav=education]");
  await education.waitFor({ state: "visible" });
  assert.equal(await page.locator("#catalogue").isVisible(), false, "masqué sur l'accueil");
  await education.click();
  await page.locator("#catalogue .accordeon-bouton", { hasText: "Collège" }).click();
  await page.locator("#edu-college .accordeon-bouton", { hasText: "Maths" }).click();
  assert.equal(await education.getAttribute("aria-current"), "page");
  await capturer(page, "education-mobile");
  await page.locator("#catalogue .notion", { hasText: "Les fractions" }).click();
  await page.locator("#bulle-lab[open][data-notion=fractions] #bulle-cadre").waitFor();
  await page.click("#fermer-bulle");
  assert.equal(await page.locator("#catalogue").isVisible(), true, "retour à la liste après la bulle");
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(debord <= 0, `déborde de ${debord}px`);
  await contexte.close();
});
test("navigation : « Mon tableau de bord » remis par la configuration, une seule page courante sur une vue personnelle (ADR 0039)", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 800 } });
  await simulerApi(page);
  await surchargerConfig(page, serveur.url, { navigation: ["accueil", "tableau-de-bord", "education", "labs", "jeux", "progression"] });
  await page.goto(`${serveur.url}/#compte`);
  await page.locator("#compte").waitFor({ state: "visible" });
  const courants = page.locator(".barre-laterale [aria-current=page]");
  assert.equal(await courants.count(), 1, "l'entrée et l'avatar ne sont pas marqués tous les deux");
  assert.equal(await courants.getAttribute("data-nav"), "tableau-de-bord");
  // Sur le Profil, l'avatar (qui l'ouvre) est la seule page courante, comme avant la refonte.
  await page.click(".barre-pied .profil-carte");
  await page.locator("#profil").waitFor({ state: "visible" });
  assert.equal(await courants.count(), 1);
  assert.equal(await courants.getAttribute("data-action"), "profil");
  // Sans l'entrée (ordre par défaut), c'est l'avatar « Mon espace » qui porte la page courante.
  await surchargerConfig(page, serveur.url, { navigation: ["accueil", "education", "labs", "jeux", "progression"] });
  await page.reload();
  await page.locator("#profil").waitFor({ state: "visible" });
  assert.equal(await courants.count(), 1);
  assert.equal(await courants.getAttribute("data-action"), "profil");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("navigation mobile : 7 destinations tactiles (dont Discussions et Métiers), libellés visibles, sans débordement (320 px)", async () => {
  const { page, contexte } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 320, height: 740 }, isMobile: true });
  await simulerApi(page, { jeux: true });
  await page.goto(serveur.url);
  await page.locator(".nav-mobile [data-nav=jeux]").click();
  await page.locator("#ecran-jeux").waitFor();
  assert.deepEqual(await page.locator("#grille-jeux h3").allTextContents(), ["Les échecs"]);
  assert.equal(await page.locator("#catalogue").isVisible(), false);
  await page.locator(".nav-mobile [data-nav=education]").click();
  assert.equal(await page.locator("#catalogue").isVisible(), true);
  assert.equal(await page.locator("#ecran-jeux").isVisible(), false);
  await page.locator(".nav-mobile [data-nav=labs]").click();
  assert.equal(await page.locator("#ecran-labs").isVisible(), true);
  assert.equal(await page.locator("#catalogue").isVisible(), false);
  await page.locator(".nav-mobile [data-nav=progression]").click();
  assert.equal(await page.locator("#ecran-progression").isVisible(), true);
  await page.locator(".nav-mobile [data-nav=accueil]").click();
  assert.equal(await page.locator("#accueil").isVisible(), true);
  assert.deepEqual(await page.locator(".nav-mobile .nav-mobile-bouton:not([hidden])").allTextContents(), ["Accueil", "Éducation", "Labs", "Métiers", "Jeux", "Progrès", "Discuter"]);
  assert.deepEqual(await page.locator(".nav-mobile [aria-current=page]").allTextContents(), ["Accueil"]);
  const boutons = await page.locator(".nav-mobile .nav-mobile-bouton:not([hidden])").evaluateAll((elements) => elements.map((n) => {
    const r = n.getBoundingClientRect();
    return { largeur: r.width, hauteur: r.height, droite: r.right, bas: r.bottom };
  }));
  assert.ok(boutons.every((b) => b.largeur >= 44 && b.hauteur >= 44 && b.droite <= 320 && b.bas <= 740), "les sept entrées restent visibles et tactiles");
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(debord <= 0, `déborde de ${debord}px`);
  await contexte.close();
});
test("chat : bascule plein écran et retour, sur ordinateur et mobile", async () => {
  for (const options of [{ viewport: { width: 1280, height: 800 } }, { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }]) {
    const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", ...options });
    await simulerApi(page);
    await page.goto(serveur.url);
    await page.click("#ouvrir-chat");
    const panneau = page.locator("#panneau-chat");
    const bouton = page.locator("#plein-ecran-chat");
    assert.equal(await bouton.getAttribute("aria-pressed"), "false");
    assert.equal(await bouton.getAttribute("aria-label"), "Afficher le chat en plein écran");
    await page.waitForTimeout(300); // fin de l'animation d'ouverture
    const avant = await panneau.boundingBox();
    await bouton.click();
    await page.waitForTimeout(300);
    const { width, height } = options.viewport;
    const apres = await panneau.boundingBox();
    assert.equal(await bouton.getAttribute("aria-pressed"), "true");
    assert.equal(await bouton.getAttribute("aria-label"), "Quitter le plein écran");
    assert.ok(apres.width >= width - 32 && apres.height >= height - 32, `panneau ${apres.width}×${apres.height}`);
    assert.ok(apres.x >= 0 && apres.y >= 0 && apres.x + apres.width <= width && apres.y + apres.height <= height);
    const saisie = await page.locator("#formulaire").boundingBox();
    assert.ok(saisie.y + saisie.height <= height, "la saisie reste visible");
    assert.equal(await page.locator("body > .boite-idees-flottante").isVisible(), false, "aucun bouton flottant par-dessus");
    await capturer(page, `chat-plein-ecran-${width}`);
    await page.fill("#question", "c'est quoi le sinus ?");
    await page.keyboard.press("Enter");
    await page.locator("li[data-maquette=trigo-cercle] iframe").waitFor();
    await bouton.click();
    await page.waitForTimeout(300);
    const retour = await panneau.boundingBox();
    assert.ok(Math.abs(retour.width - avant.width) < 2, "retour à la taille d'origine");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(erreurs, []);
    await contexte.close();
  }
});

test("assistant : progression résumée sur l'appareil et boutons vers les écrans", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 800 } });
  await simulerApi(page);
  await page.route(`${api}/api/chat`, (route) => route.fulfill({
    contentType: "application/json",
    headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
    body: JSON.stringify({
      type: "conversation", intention: "progression", resume: "progression",
      texte: "Voici où tu en es.", suggestions: ["Quels jeux as-tu ?"],
      actions: ["progression", "badges", "inconnu", "defi"]
    })
  }));
  await page.goto(serveur.url);
  await page.click("#ouvrir-chat");
  await page.fill("#question", "Où j'en suis ?");
  await page.keyboard.press("Enter");
  const resume = page.locator("#fil .resume-progression");
  await resume.waitFor();
  assert.match(await resume.textContent(), /NiveauNiveau 1/);
  assert.match(await resume.textContent(), /Série0 jour\(s\)/);
  assert.match(await resume.textContent(), /Badges0 \/ \d+/);
  const boutons = page.locator("#fil .actions-chat button");
  assert.deepEqual(await boutons.allTextContents(), ["Progression", "Mes badges", "Défi express"], "écran inconnu ignoré");
  await capturer(page, "chat-assistant-progression");
  await boutons.filter({ hasText: "Mes badges" }).click();
  assert.equal(new URL(page.url()).hash, "#badges", "ancienne adresse conservée");
  assert.equal(await page.locator(".barre-laterale [data-nav=progression]").getAttribute("aria-current"), "page");
  // Une conversation ne compte pas comme une question : rien à montrer encore, donc l'état vide (aucun badge grisé).
  assert.equal(await page.locator("#progression-vide").isVisible(), true);
  assert.equal(await page.locator("#progres").isVisible(), false);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("accessibilité (lot 8, ADR 0039) : contrastes des couleurs d'état, cibles du pied de page, onglets et 320 px", async () => {
  const contraste = (page, avant, fond) => page.evaluate(([avant, fond]) => {
    const rvb = (c) => { const e = document.createElement("i"); e.style.color = c; document.body.append(e); const v = getComputedStyle(e).color.match(/[\d.]+/g).slice(0, 3).map(Number); e.remove(); return v; };
    const L = (c) => rvb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const [a, b] = [L(avant), L(fond)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  }, [avant, fond]);
  for (const theme of ["light", "dark"]) {
    const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 800 }, colorScheme: theme });
    await simulerApi(page);
    await page.goto(serveur.url);
    for (const [texte, fond] of [["var(--succes)", "var(--surface)"], ["var(--chaud)", "var(--surface)"], ["var(--danger)", "var(--surface)"], ["var(--danger)", "var(--danger-doux)"], ["var(--succes)", "var(--succes-doux)"], ["var(--chaud)", "var(--chaud-doux)"]]) {
      assert.ok(await contraste(page, texte, fond) >= 4.5, `${theme} : ${texte} sur ${fond}`);
    }
    assert.ok(await contraste(page, "#fff", await page.locator(".avatar-profil").first().evaluate((n) => getComputedStyle(n).backgroundColor)) >= 4.5, `${theme} : initiale de l'avatar`);
    const hauteurs = await page.locator(".pied a, .pied button").evaluateAll((l) => l.filter((n) => n.offsetParent).map((n) => n.getBoundingClientRect().height));
    assert.ok(hauteurs.length && hauteurs.every((h) => h >= 24), `cibles du pied de page ≥ 24 px (${hauteurs})`);
    assert.deepEqual(erreurs, []);
    await contexte.close();
  }
  // Onglets en haut : une seule ligne à 1 024 px, sans défilement de la barre.
  const large = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1024, height: 768 } });
  await simulerApi(large.page);
  await large.page.goto(serveur.url);
  assert.equal(await large.page.locator(".barre-laterale .nav").evaluate((n) => n.scrollWidth <= n.clientWidth), true);
  assert.ok(await large.page.locator(".barre-laterale").evaluate((n) => n.getBoundingClientRect().height) < 90, "barre sur une ligne");
  await large.contexte.close();
  // Barre collante : la colonne « Pour s'entraîner » (collante à partir de 1 200 px) et les ancres restent sous la barre.
  const ecran = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 600 } });
  await simulerApi(ecran.page);
  await ecran.page.goto(`${serveur.url}/#education`);
  await ecran.page.locator(".outils-education").waitFor();
  await ecran.page.evaluate(() => { document.querySelector(".education-principal").style.minHeight = "3000px"; scrollTo(0, 1500); });
  await ecran.page.waitForTimeout(100);
  const bas = await ecran.page.locator(".barre-laterale").evaluate((n) => n.getBoundingClientRect().bottom);
  const haut = await ecran.page.locator(".outils-education").evaluate((n) => n.getBoundingClientRect().top);
  assert.ok(haut >= bas, `colonne collante sous la barre (haut ${haut}, barre ${bas})`);
  assert.ok(await ecran.page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) >= bas, "défilement vers une ancre sous la barre");
  await ecran.contexte.close();
  // 320 px : aucun défilement horizontal sur les destinations principales.
  const etroit = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 320, height: 640 }, isMobile: true });
  await simulerApi(etroit.page, { jeux: true });
  for (const ecran of ["accueil", "education", "labs", "jeux", "progression", "profil"]) {
    await etroit.page.goto(`${serveur.url}/#${ecran}`);
    await etroit.page.waitForTimeout(150);
    const debord = await etroit.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(debord <= 0, `${ecran} déborde de ${debord} px à 320 px`);
  }
  await etroit.contexte.close();
});

test("@mentions : liste au clavier, destinataires affichés et envoyés, texte sans mentions, note de Lia", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  await simulerApi(page);
  const corps = [];
  // Le serveur valide et renvoie les destinataires ; tant que la consultation n'est pas ouverte, consultes est vide.
  await page.route(`${api}/api/chat`, async (route) => {
    const c = route.request().postDataJSON();
    corps.push(c);
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
      body: JSON.stringify({ type: "reponse", texte: "Réponse simple.",
        ...(c.destinataires ? { destinataires: { agents: c.destinataires.filter((d) => d !== "avenir"), groupes: c.destinataires.filter((d) => d === "avenir"), consultes: [] } } : {}) })
    });
  });
  await page.goto(serveur.url);
  await page.locator("#entree-education", { hasText: "notions" }).waitFor();
  await page.click("#ouvrir-chat");
  const champ = page.locator("#question");
  assert.equal(await champ.getAttribute("role"), "combobox");
  await champ.pressSequentially("Bonjour @li");
  const liste = page.locator("#panneau-chat .mentions-liste");
  await liste.waitFor();
  assert.equal(await champ.getAttribute("aria-expanded"), "true");
  assert.equal(await liste.locator("[role=option]").first().getAttribute("data-mention"), "lia");
  await page.keyboard.press("ArrowDown");
  const choisie = await liste.locator("[aria-selected=true]").getAttribute("data-mention");
  assert.equal(choisie, "lina", "Lina (CM2) après Lia");
  assert.equal(await champ.getAttribute("aria-activedescendant"), await liste.locator("[aria-selected=true]").getAttribute("id"));
  await page.keyboard.press("Enter");
  assert.equal(await liste.isVisible(), false, "Entrée choisit sans envoyer");
  assert.equal(await champ.inputValue(), "Bonjour @lina ");
  assert.equal(corps.length, 0);
  await champ.pressSequentially("et @aven");
  await page.keyboard.press("Tab");
  await champ.pressSequentially("comment réviser ?");
  const rangee = page.locator("#panneau-chat .mentions-destinataires");
  assert.equal(await rangee.locator(".mention-pastille").count(), 2);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#panneau-chat").isVisible(), false, "Échap sans liste ouverte ferme le panneau");
  await page.click("#ouvrir-chat");
  await page.keyboard.press("Enter");
  await page.locator("#fil li", { hasText: "Réponse simple." }).waitFor();
  assert.deepEqual(corps[0].destinataires, ["prof-cm2", "avenir"]);
  assert.equal(corps[0].message, "Bonjour et comment réviser ?");
  assert.match(await page.locator("#fil .moi").last().textContent(), /@lina et @avenir/);
  const note = page.locator("#fil .note-equipe").last();
  assert.match(await note.textContent(), /Lina.*Métiers et orientation.*je réponds seule/s);
  assert.equal(await note.locator("img").count(), 1);
  assert.equal(await rangee.isHidden(), true);
  // Une mention seule vaut une salutation ; sans mention, aucun destinataire n'est envoyé.
  // Une perte de focus suivie d’un retour immédiat ne doit pas refermer la nouvelle liste.
  await champ.evaluate(async (input) => {
    input.blur();
    input.focus();
    input.value = "@metiers";
    input.setSelectionRange(input.value.length, input.value.length);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise((ok) => setTimeout(ok, 150));
  });
  assert.equal(await liste.isVisible(), true, "le retour du focus conserve les suggestions");
  await champ.press("Escape");
  assert.equal(await liste.isVisible(), false, "Échap ferme la liste");
  assert.equal(await page.locator("#panneau-chat").isVisible(), true, "Échap ferme d'abord la liste, pas le panneau");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelectorAll("#fil .moi").length === 2);
  await page.waitForTimeout(50);
  assert.equal(corps[1].message, "Bonjour !");
  assert.deepEqual(corps[1].destinataires, ["metiers"]);
  await champ.fill("bonjour");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelectorAll("#fil .moi").length === 3);
  await page.waitForTimeout(50);
  assert.equal("destinataires" in corps[2], false);
  await capturer(page, "chat-mentions");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Discussions : le bouton @ et la saisie adressent le message aux agents choisis", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  try {
    const requetes = await simulerApi(page);
    await page.goto(`${serveur.url}/#conversations`);
    const ecran = page.locator("#conversations");
    const champ = ecran.locator("#question-accueil");
    const suggestions = ecran.locator("#formulaire-accueil .mentions-liste");
    await champ.waitFor();
    await page.waitForLoadState("networkidle");
    assert.equal(await ecran.locator("select").count(), 0, "le choix d'agent se fait dans la saisie");

    await ecran.locator("#discussions-mention").click();
    await suggestions.waitFor();
    assert.equal(await champ.inputValue(), "@");
    await champ.pressSequentially("professeurs");
    await suggestions.locator("[data-mention=professeurs]").click();
    await champ.pressSequentially("et @ori");
    await suggestions.locator("[data-mention=orientation]").waitFor();
    await champ.press("Enter");
    assert.equal(await champ.inputValue(), "@professeurs et @orientation ");
    assert.equal(requetes.length, 0, "Entrée choisit la mention sans envoyer");

    await champ.pressSequentially("comment réviser ?");
    await champ.press("Enter");
    await ecran.locator("#fil li", { hasText: "Réponse simple." }).waitFor();
    assert.deepEqual(requetes[0].destinataires, ["orientation", "professeurs"]);
    assert.equal(requetes[0].message, "et comment réviser ?");
    await ecran.locator(".fil-entree[data-fil=lia]").click();
    assert.deepEqual(await ecran.locator(".fil-messages .moi .mention-texte").allTextContents(), ["@professeurs", "@orientation"]);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("Modérateur : bulle à son nom, numéros d'aide en liens d'appel, silencieux sinon", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 390, height: 844 } });
  await simulerApi(page);
  await page.route(`${api}/api/chat`, (route) => route.fulfill({
    contentType: "application/json",
    headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
    body: JSON.stringify(/mourir/.test(route.request().postDataJSON().message)
      ? { type: "moderation", agent: "moderateur", intervention: "detresse", texte: "Ce que tu ressens compte. Appelle le 3114.",
        ressources: [{ numero: "3114", libelle: "prevention-suicide" }, { numero: "119", libelle: "enfance-en-danger" }, { numero: "<b>", libelle: "x" }],
        sources: [] }
      : { type: "reponse", texte: "Réponse simple." })
  }));
  await page.goto(`${serveur.url}/#conversations`); // Discussions (ADR 0050 §8)
  await page.locator("#question-accueil").waitFor();
  await page.waitForLoadState("networkidle");
  await page.fill("#question-accueil", "je veux mourir");
  await page.press("#question-accueil", "Enter");
  const bulle = page.locator("#fil li.agent-moderateur");
  await bulle.waitFor();
  assert.equal(await bulle.locator(".auteur").textContent(), "Modérateur");
  assert.equal(await bulle.locator("img.avatar-agent").getAttribute("src"), "agents/moderateur.svg");
  assert.deepEqual(await bulle.locator(".ressources-aide a").evaluateAll((l) => l.map((a) => a.getAttribute("href"))), ["tel:3114", "tel:119"]);
  await page.fill("#question-accueil", "bonjour");
  await page.press("#question-accueil", "Enter");
  await page.locator("#fil li", { hasText: "Réponse simple." }).waitFor();
  assert.equal(await page.locator("#fil li.agent-moderateur").count(), 1);
  await capturer(page, "chat-moderateur");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Mes conversations : fil de Lia avec trace d'audit, reprise de l'équipe, export et effacement", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  // Historique d'un professeur tenu avant l'onglet (ADR 0047) : repris comme un fil.
  await page.addInitScript(() => {
    try { if (!sessionStorage.getItem("kermiclab:equipe:prof-cm2")) sessionStorage.setItem("kermiclab:equipe:prof-cm2", JSON.stringify([{ de: "eleve", texte: "Bonjour Lina" }, { de: "professeur", texte: "Bonjour ! Que veux-tu travailler ?" }])); } catch { /* iframe */ }
  });
  await simulerApi(page);
  await page.goto(`${serveur.url}/#conversations`); // Discussions (ADR 0050 §8)
  await page.locator("#question-accueil").waitFor();
  await page.waitForLoadState("networkidle");
  await page.fill("#question-accueil", "c'est quoi le sinus ?");
  await page.press("#question-accueil", "Enter");
  await page.locator("#fil li.maquette").waitFor({ state: "attached" });
  // La question et le journal sont côte à côte ; l'équipe est accessible dans la colonne du journal.
  const ecran = page.locator("#conversations");
  await ecran.waitFor();
  assert.equal(new URL(page.url()).hash, "#conversations");
  const equipe = ecran.locator("#hub-lia");
  await equipe.waitFor();
  const [boiteListe, boiteChat] = await Promise.all([
    ecran.locator("#messagerie-fils").boundingBox(), ecran.locator(".discussions-tete").boundingBox()
  ]);
  assert.ok(boiteListe.x + boiteListe.width <= boiteChat.x, "le journal est à gauche du chat");
  assert.ok(Math.abs(boiteListe.y - boiteChat.y) <= 1, "le journal et le chat sont sur la même rangée");
  assert.equal(await ecran.locator("#messagerie-fils #hub-lia").count(), 1);
  assert.equal(await equipe.evaluate((panneau) => panneau.open), false, "l'équipe est repliée au départ");
  const fils = ecran.locator(".fil-entree");
  assert.deepEqual(await fils.evaluateAll((l) => l.map((b) => b.dataset.fil)), ["lia", "prof-cm2"], "Lia reste épinglée");
  assert.equal(await fils.first().getAttribute("aria-current"), "true");
  const messages = ecran.locator(".fil-messages > li");
  assert.equal(await messages.count(), 2);
  assert.match(await messages.nth(1).textContent(), /Le cercle trigonométrique/);
  const echange = ecran.locator("#discussions-onglet-echange");
  const ressources = ecran.locator("#discussions-onglet-ressources");
  await ressources.click();
  assert.equal(await ressources.getAttribute("aria-selected"), "true");
  await ecran.locator("#discussions-ressources-corps").getByText("Le cercle trigonométrique", { exact: true }).waitFor();
  await ressources.press("ArrowLeft");
  assert.equal(await echange.getAttribute("aria-selected"), "true");
  const audit = messages.nth(1).locator("details.audit");
  const archive = ecran.locator(".messagerie-archive");
  if (!await archive.evaluate((panneau) => panneau.open)) await archive.locator(":scope > summary").click();
  await audit.locator("summary").click();
  assert.match(await audit.textContent(), /Page du catalogue/);
  assert.match(await audit.textContent(), /Aucun : réponse tirée des pages/);
  assert.equal(await audit.locator(".audit-sources button").count() >= 1, true, "source cliquable");
  await fils.nth(1).click();
  assert.match(await ecran.locator(".fil-entete h3").textContent(), /Lina/);
  assert.equal(await ecran.locator(".fil-messages > li").count(), 2);
  // « Continuer » reste dans Discussions : la mention du professeur entre dans la question, sans chat flottant.
  await ecran.locator(".fil-entete .bouton").click();
  assert.match(await page.inputValue("#question-accueil"), /^@\S+ /);
  assert.equal(await page.locator("#panneau-chat").isVisible(), false);
  await page.fill("#question-accueil", "");
  // Export du journal (JSON) : format et fils.
  await ecran.locator(".conversations-donnees summary").click();
  const [telechargement] = await Promise.all([page.waitForEvent("download"), page.click("#conversations-exporter")]);
  const journal = JSON.parse(await (await import("node:fs/promises")).readFile(await telechargement.path(), "utf8"));
  assert.equal(journal.format, "kermiclab-conversations");
  assert.deepEqual(journal.fils.map((f) => f.id), ["lia", "prof-cm2"]);
  assert.equal(journal.consentement.synchro, false, "pas de synchronisation sans consentement");
  // Effacer un fil (double confirmation) retire aussi l'historique du professeur.
  await page.click("#conversations-effacer-fil");
  await page.click("#conversations-effacer-fil");
  assert.deepEqual(await ecran.locator(".fil-entree").evaluateAll((l) => l.map((b) => b.dataset.fil)), ["lia"]);
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:equipe:prof-cm2")), null);
  await capturer(page, "conversations-1280");
  await page.setViewportSize({ width: 360, height: 760 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "pas de débordement à 360 px");
  assert.equal(await equipe.isHidden(), true, "la colonne de gauche est repliée pendant la lecture");
  await capturer(page, "conversations-360");
  await page.click("#messagerie-retour");
  assert.equal(await ecran.locator(".discussions-tete").isHidden(), true, "le journal mobile s'affiche seul");
  assert.equal(await equipe.isVisible(), true);
  await ecran.locator("#nouvelle-conversation-accueil").click();
  await ecran.locator("#question-accueil").waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.id), "question-accueil");
  await page.click("#messagerie-retour");
  await fils.first().click();
  await ecran.locator(".fil-entete h3").waitFor();
  await page.click("#messagerie-retour");
  await ecran.locator(".conversations-donnees summary").click().catch(() => {});
  await page.click("#conversations-effacer-tout");
  await page.click("#conversations-effacer-tout");
  assert.equal(await ecran.locator(".fil-entree").count(), 0);
  assert.equal(await ecran.getByText("Aucun fil pour l’instant.").isVisible(), true);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Lia orchestratrice : réponse citée, avis des agents consultés avec avatar, rappel d'orientation, journal", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  const JETON = "L".repeat(43);
  await page.addInitScript((jeton) => {
    try {
      sessionStorage.setItem("kermiclab:pseudo", "Testeur");
      sessionStorage.setItem("kermiclab:llm:actif", "true");
      sessionStorage.setItem("kermiclab:compte-local", JSON.stringify({ v: 1, identifiant: "eleve-test", sel: "c2Vs", verificateur: "dmVy", iterations: 100000, serveur: true }));
      sessionStorage.setItem("kermiclab:compte-local:session", JSON.stringify({ identifiant: "eleve-test", serveur: { jeton, expire: Date.now() / 1000 + 3600 } }));
    } catch { /* iframe sandboxée */ }
  }, JETON);
  await simulerApi(page, { pseudo: null });
  await page.route(`${api}/api/llm/status`, (route) => route.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ actif: true, defi: { ia: false, generationsParJour: 0 }, cahiers: { ia: false, generationsParJour: 0 }, skills: {},
      equipe: { ia: false, agents: [], historiqueMax: 6, saisieMaxPetits: 120 }, lia: { ia: true, agents: ["metiers", "orientation"], consultations: 2 } })
  }));
  // Requêtes annexes d'un compte connecté (souscription, famille) : sans objet ici.
  for (const chemin of ["/api/compte-local/souscription", "/api/famille/moi", "/api/professeur/moi", "/api/professeur/mes-professeurs"]) {
    await page.route(`${api}${chemin}`, (route) => route.fulfill({ status: 404, contentType: "application/json", headers: { "access-control-allow-origin": serveur.url }, body: "{}" }));
  }
  const appels = [];
  let sansSource = false;
  let echecLia = false;
  await page.route(`${api}/api/lia`, (route) => {
    appels.push({ corps: route.request().postDataJSON(), autorisation: route.request().headers().authorization });
    if (echecLia) return route.fulfill({
      status: 503, contentType: "application/json", headers: { "access-control-allow-origin": serveur.url },
      body: JSON.stringify({ erreur: "lia-indisponible" })
    });
    if (appels.at(-1).corps.rechercheWeb === true) return route.fulfill({
      contentType: "application/json", headers: { "access-control-allow-origin": serveur.url },
      body: JSON.stringify({ type: "recherche-web", agent: "lia", sourcesWeb: [
        { url: "https://www.lumni.fr/ressource-test", domaine: "www.lumni.fr", consulteLe: "2026-12-04" }
      ] })
    });
    if (appels.at(-1).corps.historiqueResume) return route.fulfill({
      contentType: "application/json", headers: { "access-control-allow-origin": serveur.url },
      body: JSON.stringify({ type: "lia", agent: "lia", texte: "On a abordé le métier de data analyst.",
        questionsOuvertes: appels.at(-1).corps.historiqueResume.filter((tour) => tour.etat === "ouvert").map((tour) => tour.question),
        destinataires: { consultes: [] } })
    });
    if (sansSource) return route.fulfill({
      contentType: "application/json", headers: { "access-control-allow-origin": serveur.url },
      body: JSON.stringify({
        type: "conversation", intention: "lia-sans-source", code: "lia-sans-source", clarification: "orientation",
        destinataires: { agents: ["conseiller-dys"], groupes: [], consultes: [], indisponibles: [], horsPerimetre: ["conseiller-dys"] },
        redirections: ["orientation", "metiers"], rappelOrientation: true
      })
    });
    return route.fulfill({
      contentType: "application/json", headers: { "access-control-allow-origin": serveur.url },
      body: JSON.stringify({
        type: "lia", agent: "lia", texte: "Un data analyst transforme des données en indicateurs. Mehdi t'invite à regarder les statistiques.",
        segments: [{ texte: "Un data analyst transforme des données en indicateurs.", notes: [1] }, { texte: "Mehdi t'invite à regarder les statistiques.", notes: [2] }],
        sources: [
          { type: "metier", id: "data-analyst", titre: "Data Analyst", note: 1, description: "Fiche métier — ONISEP, France Travail" },
          { type: "avis", id: "A1", agent: "metiers", titre: "Mehdi, expert des métiers", note: 2, description: "…" },
          { type: "avis", id: "A2", agent: "orientation", titre: "Clara", note: 3, description: "…" }
        ],
        avis: [{ id: "A1", agent: "metiers", nom: "Mehdi", texte: "Les statistiques et l'informatique sont les disciplines clés." },
          { id: "A2", agent: "orientation", nom: "Clara", texte: "L'élève peut se demander s'il aime chercher dans des données." }],
        destinataires: { agents: [], groupes: ["avenir"], consultes: ["metiers", "orientation"], indisponibles: [] }, rappelOrientation: true,
        actions: [{ type: "metier", id: "data-analyst", texte: "" }, { type: "objectif", id: "", texte: "Découvrir les statistiques cette semaine" }],
        quota: { limite: 20, utilisees: 1, restantes: 19 }, llm: { fournisseur: "cloudflare-ai-gateway", modele: "custom/haiku", appels: 3, harness: { prompt: "lia-orchestratrice-v1", version: "1.0.0" } }
      })
    });
  });
  await page.goto(`${serveur.url}/#conversations`); // Discussions (ADR 0050 §8)
  await page.locator("#question-accueil").waitFor();
  await page.waitForLoadState("networkidle");
  await page.fill("#question-accueil", "@avenir je veux devenir data analyst");
  await page.press("#question-accueil", "Escape");
  await page.press("#question-accueil", "Enter");
  const reponse = page.locator("#fil li.reponse-lia");
  await reponse.waitFor();
  assert.equal(appels.length, 1, "mention explicite : Lia directement, sans passer par /api/chat");
  assert.equal(appels[0].autorisation, `Bearer ${JETON}`);
  assert.deepEqual(appels[0].corps.destinataires, ["avenir"]);
  assert.equal(appels[0].corps.message, "je veux devenir data analyst");
  assert.equal(await reponse.locator(".note-source").count(), 2);
  assert.equal(await reponse.locator(".lia-paragraphes > p").count(), 2);
  const avis = reponse.locator(".avis-agent");
  assert.deepEqual(await avis.evaluateAll((l) => l.map((f) => f.dataset.agent)), ["metiers", "orientation"]);
  assert.equal(await avis.first().locator("img").getAttribute("src"), "agents/metiers.svg");
  assert.match(await avis.first().textContent(), /Mehdi[\s\S]*\[2\][\s\S]*statistiques/);
  assert.match(await reponse.locator(".rappel-orientation").textContent(), /professeur principal/);
  assert.equal(await reponse.locator('.sources-lia [data-guide-metier="data-analyst"]').count(), 1);
  // Journal : la réponse de Lia est notée avec les agents consultés.
  const journal = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:conversations")));
  const audit = journal.fils[0].messages[1].audit;
  assert.equal(audit.type, "lia");
  assert.deepEqual(audit.consultes, ["metiers", "orientation"]);
  assert.equal(await page.locator("#discussions-quota").textContent(), "19 / 20 échanges Lia restants aujourd'hui");
  assert.equal(await page.locator("#discussions-quota").isVisible(), true);
  // Mauvais agent : pas de faux avis, une clarification courte et des redirections directement actionnables.
  sansSource = true;
  await page.fill("#question-accueil", "Conseiller accessibilité : conseille-moi pour devenir ingénieur");
  await page.press("#question-accueil", "Enter");
  await page.waitForTimeout(500);
  assert.equal(appels.length, 2, await page.locator("#fil").textContent());
  const redirection = page.locator("#fil li.reponse-lia").last();
  await page.waitForTimeout(100);
  assert.equal(await redirection.locator('[data-redirection-agent="orientation"]').count(), 1, await redirection.innerHTML());
  assert.deepEqual(appels[1].corps.destinataires, ["conseiller-dys"]);
  assert.equal(appels[1].corps.message, "conseille-moi pour devenir ingénieur");
  assert.match(await redirection.textContent(), /quel métier, quelle formation ou quelle matière/);
  assert.match(await redirection.textContent(), /Aucun agent n’a été consulté/);
  const dernier = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:conversations")).fils[0].messages.at(-1));
  assert.match(dernier.texte, /Pour préciser ton orientation/, "le journal reprend la clarification affichée");

  assert.match(await redirection.textContent(), /je n’ai pas consulté.*Conseiller accessibilité/i);
  assert.equal(await redirection.locator(".avis-agent").count(), 0);
  assert.equal(await redirection.locator("text=ESSAIE PLUTÔT").count(), 0);
  assert.equal(audit.llm.modele, "custom/haiku");
  // Lot 9 : actions de suivi proposées, ajoutées d'un clic, annulables, notées au journal et visibles dans Mon cap.
  const actions = reponse.locator(".actions-suivi li");
  assert.equal(await actions.count(), 2);
  assert.match(await actions.first().textContent(), /Suivre le métier « Data Analyst »/);
  await actions.nth(1).locator("button").click();
  assert.equal(await actions.nth(1).locator("button").getAttribute("aria-pressed"), "true");
  const suivi = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:suivi")));
  assert.deepEqual(suivi.actions.map((a) => [a.type, a.texte, a.agent, a.etat]), [["objectif", "Découvrir les statistiques cette semaine", "lia", "active"]]);
  assert.match(await page.locator('#mon-cap [data-cap="suivi"]').first().evaluate((b) => b.closest("li").textContent), /Objectif : Découvrir les statistiques/);
  await capturer(page, "chat-lia-consultations");
  // Un nouveau fil ne réutilise ni la réponse sans source, ni l'ancienne discussion.
  sansSource = false;
  await page.fill("#question-accueil", "@avenir je veux devenir data analyst");
  await page.press("#question-accueil", "Escape");
  await page.press("#question-accueil", "Enter");
  await page.waitForFunction(() => document.querySelectorAll("#fil li.reponse-lia").length === 3);
  assert.equal(appels[2].corps.historique, undefined);
  await page.fill("#question-accueil", "Un autre exemple ?");
  await page.press("#question-accueil", "Enter");
  await page.waitForFunction(() => document.querySelectorAll("#fil li.reponse-lia").length === 4);
  assert.equal(appels[3].corps.historique[0].question, "je veux devenir data analyst");
  assert.match(appels[3].corps.historique[0].reponse, /transforme des données/);
  // Ici la relance suivante échoue ; le chat retombe sur son chemin catalogue sans rappeler Lia une seconde fois.
  echecLia = true;
  await page.route(`${api}/api/chat`, (route) => route.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": serveur.url, "access-control-allow-credentials": "true" },
    body: JSON.stringify({ type: "hors-catalogue", texte: "Essaie une notion du catalogue." })
  }));
  await page.fill("#question-accueil", "Pourquoi tu as choisi cet exemple ?");
  await page.press("#question-accueil", "Enter");
  await page.locator("#fil").getByText("Essaie une notion du catalogue.").waitFor();
  assert.equal(appels.length, 5, "une seule tentative Lia par tour");
  assert.equal(appels[4].corps.historique.length, 2);
  assert.ok(appels.slice(0, 5).every((a) => a.corps.rechercheWeb === false));
  echecLia = false;
  await page.fill("#question-accueil", "Enrichis le sujet avec Brave.");
  await page.press("#question-accueil", "Enter");
  await page.getByText("Voici des ressources Web à explorer sur ce sujet.").waitFor();
  assert.equal(await page.locator(".reponse-recherche-web a").count(), 1);
  assert.equal(appels[5].corps.rechercheWeb, true);
  assert.equal(appels[5].corps.historiqueResume, undefined);
  await page.fill("#question-accueil", "Fais-moi un résumé complet de notre discussion.");
  await page.press("#question-accueil", "Enter");
  await page.waitForFunction(() => document.querySelectorAll("#fil li.reponse-lia").length === 6);
  assert.equal(appels[6].corps.rechercheWeb, false);
  assert.ok(appels[6].corps.historiqueResume.some((tour) => tour.question === "Un autre exemple ?"));
  assert.ok(appels[6].corps.historiqueResume.every((tour) => !tour.question.includes("Brave")));
  assert.ok(appels[6].corps.historiqueResume.some((tour) => tour.etat === "ouvert" && tour.question === "Pourquoi tu as choisi cet exemple ?" && tour.reponse === ""));
  const recap = page.locator("#fil li.reponse-lia").last();
  assert.match(await recap.locator(".recap-questions-ouvertes").textContent(), /Pourquoi tu as choisi cet exemple/);
  assert.equal(await recap.locator(".avis-agent, .reponse-recherche-web").count(), 0);

  assert.deepEqual(erreurs.filter((e) => !/status of (404|503)/.test(e)), []);
  await contexte.close();
});

test("labs (ADR 0050, branche B) : « Tester dans le lab » sur une notion pratiquée, mission guidée sur l'écran Labs", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  const requetes = await simulerApi(page);
  await page.goto(`${serveur.url}/#conversations`); // Discussions (ADR 0050 §8)
  await page.locator("#question-accueil").waitFor();
  await page.waitForLoadState("networkidle");
  await page.fill("#question-accueil", "c'est quoi le sinus ?");
  await page.press("#question-accueil", "Enter");
  const lien = page.locator('#fil li.maquette .barre-lia a[href="#labs/cercle"]');
  await lien.waitFor({ state: "attached" });
  assert.match(await lien.textContent(), /Tester dans le lab/);
  await lien.click();
  await page.waitForURL(`${serveur.url}/#labs/cercle`);
  await page.click(".barre-laterale [data-nav=labs]");
  const mission = page.locator('#lab-cercle [data-mission-lab="cercle"]');
  await mission.waitFor();
  await mission.click();
  await page.waitForFunction((n) => n.length >= 2, requetes);
  assert.equal(requetes.at(-1).message, "Lance une expédition");
  assert.equal(requetes.at(-1).notion, "trigo-cercle");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
