import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { servir, navigateur, ouvrir, racine, simulerApiKermiclab, capturer } from "./outils.mjs";
import { CATALOGUE } from "../../worker/src/generated/catalogue.js";

// Progression, temps actif et découvertes génériques, dans le vrai tableau de bord et avec de vraies pages servies
// (pages du catalogue compilé : boîte à idées et signal d'activité injectés comme en production).
let serveur, nav, api;
const CATALOGUE_TEST = [
  { id: "pythagore", titre: "Le théorème de Pythagore", version: "1.0.0", niveau: "college", matiere: "mathematiques" },
  { id: "trigo-cercle", titre: "Le cercle trigonométrique", version: "1.0.0", niveau: "seconde", matiere: "mathematiques" },
  { id: "la-cellule", titre: "La cellule", version: "1.1.0", niveau: "seconde", matiere: "svt" },
  { id: "demineur", titre: "Démineur", version: "1.1.0", niveau: "autres", matiere: "jeux", resume: "Révèle les cases sans mine." },
  { id: "echecs", titre: "Les échecs", version: "1.1.0", niveau: "autres", matiere: "jeux" }
];
const MINUTE = 60_000;

before(async () => {
  serveur = await servir(`${racine}dist`);
  nav = await navigateur();
  ({ apiUrl: api } = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")));
  api ||= serveur.url;
});
after(async () => { await nav?.close(); await serveur?.fermer(); });

/** Tableau de bord avec un pseudo, le catalogue de test, et, si demandé, une progression déjà enregistrée. */
async function demarrer({ viewport = { width: 1280, height: 900 }, progression, horloge = false } = {}) {
  const session = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport });
  const { page } = session;
  if (horloge) await page.clock.install({ time: new Date("2026-11-06T10:00:00") });
  await page.addInitScript((p) => {
    try {
      if (sessionStorage.getItem("init")) return;
      sessionStorage.setItem("init", "1");
      sessionStorage.setItem("kermiclab:pseudo", "Testeur");
      if (p) sessionStorage.setItem("kermiclab:progression", JSON.stringify(p));
    } catch { /* iframe sandboxée */ }
  }, progression ?? null);
  await simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette: "" });
  await page.route(`${api}/api/catalogue`, (r) => r.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ notions: CATALOGUE_TEST })
  }));
  await page.route(`${api}/maquettes/**`, (r) => {
    const id = new URL(r.request().url()).pathname.split("/").at(-1);
    return r.fulfill({ contentType: "text/html", body: CATALOGUE.pages[id].fr });
  });
  await page.goto(serveur.url);
  await page.locator("#entree-education", { hasText: "notions" }).waitFor();
  return session;
}

const progressionStockee = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:progression")));

test("temps actif : compté seulement pendant l'activité, en pause après une minute, affiché sans secondes", async () => {
  const { page, contexte, erreurs } = await demarrer({ horloge: true });
  // 5 interactions espacées de 30 s : 2 min entre la première et la dernière, puis 1 min de fenêtre d'activité.
  for (let i = 0; i < 5; i++) {
    // Clic sur un texte neutre (l'accroche de l'en-tête) : un point fixe de l'écran peut tomber sur un lien selon la mise en page.
    await page.locator("#accroche").click();
    await page.clock.runFor(30_000);
  }
  // Dix minutes sans aucune interaction : le compteur ne bouge plus.
  await page.clock.runFor(10 * MINUTE);
  const p = await progressionStockee(page);
  // 2 min d'interactions + 1 min de fenêtre, rien pendant l'inactivité (à quelques ms près : durée des clics simulés).
  const proche = (valeur, attendu) => valeur >= attendu && valeur - attendu < 1000;
  assert.ok(proche(p.tempsActif.total, 3 * MINUTE), `total ${p.tempsActif.total}`);
  assert.equal(p.tempsActif.sections.accueil, p.tempsActif.total, "attribué à la section courante");
  assert.equal(p.jours["2026-11-06"].s, p.tempsActif.total);
  assert.equal(await page.locator("#apercu-progression-texte").textContent(), "3 min d'activité");
  await page.click(".barre-laterale [data-nav=progression]");
  assert.equal(await page.locator('[data-compteur="compteurTemps"] dd').textContent(), "3 min");
  assert.doesNotMatch(await page.locator("#ecran-progression").textContent(), /\d+ s\b|NaN|undefined/);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("intégration jeu réel : le Démineur servi signale l'activité, le temps lui est attribué, aucune statistique avant", async () => {
  const { page, contexte, erreurs } = await demarrer({ horloge: true });
  await page.click(".barre-laterale [data-nav=progression]");
  assert.equal(await page.locator("#progression-vide").isVisible(), true, "Démineur jamais lancé : aucune statistique");
  assert.equal(await page.locator("#decouvertes").isVisible(), false);

  await page.click(".barre-laterale [data-nav=jeux]");
  assert.equal(await page.locator(".jeu-carte", { hasText: "Démineur" }).locator("p").textContent(), "Révèle les cases sans mine.");
  await page.click("[data-jeu=demineur]");
  const jeu = page.frameLocator("#bulle-cadre");
  const premiere = jeu.locator('#panneau-application .case[data-index="0"]');
  await premiere.waitFor();
  // Les clics ont lieu DANS la page du jeu (iframe sandboxée) : seul son signal prolonge le temps actif.
  for (let i = 0; i < 4; i++) {
    await jeu.locator(`#panneau-application .case[data-index="${i * 9}"]`).click();
    await page.clock.runFor(30_000);
  }
  await page.clock.runFor(5 * MINUTE);
  await page.click("#fermer-bulle");
  const p = await progressionStockee(page);
  assert.ok(p.tempsActif.experiences["jeu:demineur"] >= 2 * MINUTE, `temps attribué au Démineur : ${p.tempsActif.experiences["jeu:demineur"]}`);
  assert.ok(p.tempsActif.experiences["jeu:demineur"] <= p.tempsActif.total, "ventilation sans double comptage");
  assert.deepEqual(p.notions, [], "un jeu n'est pas une notion");
  assert.equal(p.decouvertes.jeu.demineur.ouvertures, 1);
  assert.equal(p.decouvertes.jeu.echecs, undefined, "un jeu jamais lancé n'est pas découvert");

  await page.click(".barre-laterale [data-nav=progression]");
  assert.equal(await page.locator("#bloc-matieres").isVisible(), false, "Jeux seulement : pas de progression par matière");
  assert.equal(await page.locator('[data-compteur="compteurJeux"] dd').textContent(), "1");
  assert.equal(await page.locator('[data-compteur="statNotions"]').count(), 0);
  await page.click("[aria-controls=decouvertes-jeux]");
  const ligne = page.locator('#decouvertes .experience[data-type="jeu"]');
  assert.deepEqual(await ligne.locator("strong").allTextContents(), ["Démineur"]);
  assert.match(await ligne.textContent(), /Ouvert 1 fois · \d+ min/);
  await capturer(page, "progression-jeu");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("découverte générique : sections, matières, notions et jeux, avec plusieurs identifiants", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await page.click(".barre-laterale [data-nav=education]");
  await page.click("[aria-controls=edu-seconde]");
  await page.click("[aria-controls=edu-seconde-svt]");
  await page.click("[data-notion=la-cellule]");
  await page.click("#fermer-bulle");
  await page.click("[aria-controls=edu-seconde-mathematiques]");
  await page.click("[data-notion=trigo-cercle]");
  await page.click("#fermer-bulle");
  await page.click(".barre-laterale [data-nav=jeux]");
  for (const id of ["echecs", "demineur", "echecs"]) {
    await page.click(`[data-jeu=${id}]`);
    await page.click("#fermer-bulle");
  }
  const { decouvertes, derniere } = await progressionStockee(page);
  assert.deepEqual(Object.keys(decouvertes.section).sort(), ["accueil", "education", "jeux"]);
  assert.deepEqual(Object.keys(decouvertes.matiere).sort(), ["mathematiques", "svt"]);
  assert.deepEqual(Object.keys(decouvertes.notion).sort(), ["la-cellule", "trigo-cercle"]);
  assert.deepEqual(Object.fromEntries(Object.entries(decouvertes.jeu).map(([id, d]) => [id, d.ouvertures])), { echecs: 2, demineur: 1 });
  assert.ok(Object.values(decouvertes).every((liste) => Object.values(liste).every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.premiere))));
  assert.deepEqual(derniere, { type: "jeu", id: "echecs" });
  // Progression : Éducation et Jeux ensemble, sans pourcentage, avec un dénominateur issu du catalogue.
  await page.click(".barre-laterale [data-nav=progression]");
  assert.deepEqual(await page.locator("#progression-matieres li").allTextContents(), ["Maths1 / 2 explorées", "SVT1 / 1 explorées"]);
  assert.doesNotMatch(await page.locator("#ecran-progression").textContent(), /%/);
  await page.click("[aria-controls=decouvertes-education]");
  await page.click("[aria-controls=decouvertes-svt]");
  assert.deepEqual(await page.locator("#decouvertes-svt .experience strong").allTextContents(), ["La cellule"]);
  await page.click(".barre-laterale [data-nav=accueil]");
  assert.match(await page.locator("#reprendre").textContent(), /Jeux.*Les échecs/s);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("migration : une progression v1 contenant un jeu est reclassée sans perte d'XP, de badge ni de reprise", async () => {
  const v1 = {
    version: 1, questions: 2, xp: 75, notions: ["pythagore", "echecs"], serie: 1, serieMax: 4, dernierJour: "2026-11-05",
    badges: ["premier-pas", "explorateur"], jours: { "2026-11-05": { q: 2, n: 2, xp: 75 } }, derniereNotion: "echecs", defiJour: null
  };
  const { page, contexte, erreurs } = await demarrer({ progression: v1 });
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("kermiclab:progression")).version === 2);
  const p = await progressionStockee(page);
  assert.deepEqual(p.notions, ["pythagore"]);
  assert.deepEqual(p.decouvertes.jeu, { echecs: { premiere: null, ouvertures: 0 } }, "aucune date ni ouverture inventée");
  assert.deepEqual(p.derniere, { type: "jeu", id: "echecs" });
  for (const cle of ["xp", "questions", "serieMax", "badges", "jours", "derniereNotion"]) assert.deepEqual(p[cle], v1[cle], cle);
  assert.match(await page.locator("#reprendre").textContent(), /Les échecs/);
  await page.click(".barre-laterale [data-nav=progression]");
  assert.equal(await page.locator('[data-compteur="statNotions"] dd').textContent(), "1");
  assert.equal(await page.locator('[data-compteur="compteurJeux"] dd').textContent(), "1");
  await page.click("[aria-controls=decouvertes-jeux]");
  assert.doesNotMatch(await page.locator('#decouvertes .experience[data-type="jeu"]').textContent(), /Ouvert|min/, "aucune statistique inconnue affichée");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("migration : données absentes, corrompues ou partielles ne cassent rien et n'affichent jamais NaN", async () => {
  for (const brut of [null, { version: 9, tempsActif: "x", decouvertes: [], jours: 3 }, { xp: "12", notions: "pythagore", derniere: { type: "jeu" } }]) {
    const { page, contexte, erreurs } = await demarrer({ progression: brut });
    await page.click(".barre-laterale [data-nav=progression]");
    assert.equal(await page.locator("#progression-vide").isVisible(), true);
    assert.doesNotMatch(await page.locator("main").textContent(), /NaN|undefined|null/);
    assert.equal(await page.locator("#reprendre").isVisible(), false, "aucune reprise inventée");
    assert.deepEqual(erreurs, []);
    await contexte.close();
  }
});

test("accessibilité : navigation au clavier, une seule page courante, accordéons reliés, sans mouvement imposé", async () => {
  const { page: p, contexte, erreurs } = await demarrer();
  await p.emulateMedia({ reducedMotion: "reduce" });
  // Clavier : une destination s'active avec Entrée, comme un bouton.
  await p.locator(".barre-laterale [data-nav=education]").focus();
  await p.keyboard.press("Enter");
  assert.equal(new URL(p.url()).hash, "#education");
  assert.deepEqual(await p.locator("[aria-current=page]").evaluateAll((n) => n.map((b) => b.dataset.nav)), ["education", "education"], "desktop et mobile, une seule destination");
  const bouton = p.locator("[aria-controls=edu-college]");
  assert.equal(await bouton.evaluate((b) => b.tagName), "BUTTON");
  assert.equal(await bouton.evaluate((b) => b.parentElement.tagName), "H3");
  await bouton.focus();
  await p.keyboard.press("Space");
  assert.equal(await bouton.getAttribute("aria-expanded"), "true");
  assert.equal(await p.locator("#edu-college").isVisible(), true);
  assert.ok(parseFloat(await p.locator("[aria-controls=edu-college] .chevron").evaluate((n) => getComputedStyle(n).transitionDuration)) <= 0.001, "aucune animation perceptible");
  await p.keyboard.press("Enter");
  assert.equal(await bouton.getAttribute("aria-expanded"), "false");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("écran d'arrivée unifié : rien avant la première activité, puis chiffres clés et journal des découvertes (ADR 0039)", async () => {
  const vierge = await demarrer({ horloge: true });
  assert.equal(await vierge.page.locator("#chiffres-accueil").isHidden(), true, "aucun zéro affiché à la première visite");
  assert.equal(await vierge.page.locator("#accueil-indicateurs").isHidden(), true);
  assert.equal(await vierge.page.locator("#journal-accueil").isHidden(), true);
  assert.deepEqual(vierge.erreurs, []);
  await vierge.contexte.close();

  const { page, contexte, erreurs } = await demarrer({ horloge: true, progression: {
    version: 1, questions: 3, xp: 140, notions: ["pythagore", "la-cellule"], serie: 2, serieMax: 4, dernierJour: "2026-11-06",
    badges: [], jours: {
      "2026-10-07": { q: 1, n: 1, xp: 80 },
      "2026-10-08": { q: 1, n: 1, xp: 20 },
      "2026-11-06": { q: 1, n: 0, xp: 40 },
    }, derniereNotion: "pythagore", defiJour: null,
    decouvertes: {
      notion: { pythagore: { premiere: "2026-11-05", ouvertures: 2 }, "la-cellule": { premiere: "2026-11-02", ouvertures: 1 } },
      jeu: { demineur: { premiere: "2026-11-06", ouvertures: 1 } },
    },
  } });
  await page.locator("#chiffres-accueil").waitFor();
  assert.equal(await page.locator("#accueil-xp").textContent(), "140");
  assert.equal(await page.locator("#accueil-notions").textContent(), "2");
  assert.equal(await page.locator("#accueil-notions-aide").textContent(), "sur 3 au catalogue");
  assert.equal(await page.locator("#accueil-serie").textContent(), "2 j");
  assert.equal(await page.locator("#accueil-serie-aide").textContent(), "record : 4 j");
  await page.locator("#accueil-indicateurs").waitFor();
  assert.deepEqual(await page.locator("#accueil-indicateurs dd").allTextContents(), ["60", "2", "40"]);
  const lignes = page.locator("#journal-liste .journal-entree");
  assert.equal(await lignes.count(), 3);
  assert.deepEqual(await page.locator("#journal-liste strong").allTextContents(), ["Démineur", "Le théorème de Pythagore", "La cellule"], "du plus récent au plus ancien");
  assert.deepEqual((await page.locator("#journal-liste .journal-quand").allTextContents()).slice(0, 2), ["aujourd'hui", "hier"]);
  // Accès rapides : Éducation, Jeux, Labs et Défi express.
  assert.deepEqual(await page.locator(".entrees-accueil [data-nav]").evaluateAll((b) => b.map((x) => x.dataset.nav)), ["education", "jeux", "labs", "defi"]);
  await capturer(page, "accueil-unifie");
  // Progression (lot 3) : anneau d'XP du niveau en cours et filtre par niveau des matières (collège et lycée explorés).
  await page.click(".barre-laterale [data-nav=progression]");
  assert.equal(await page.locator("#progres-niveau-num").evaluate((n) => n.style.getPropertyValue("--part")), "0.4", "140 XP : 40 % du niveau 2");
  assert.deepEqual(await page.locator("#filtre-niveau-matieres button").allTextContents(), ["Tout", "Collège", "Lycée"]);
  assert.equal(await page.locator('[data-groupe-niveau="tous"]').getAttribute("aria-pressed"), "true");
  await page.click('[data-groupe-niveau="lycee"]');
  assert.deepEqual(await page.locator("#progression-matieres .nom").allTextContents(), ["SVT"], "seule la cellule (seconde) est au lycée");
  assert.equal(await page.locator('[data-groupe-niveau="lycee"]').getAttribute("aria-pressed"), "true");
  await page.click('[data-groupe-niveau="college"]');
  assert.deepEqual(await page.locator("#progression-matieres .nom").allTextContents(), ["Maths"]);
  await page.click(".barre-laterale [data-nav=accueil]");
  // Changement de langue : chiffres et journal, calculés hors data-i18n, suivent la langue.
  await page.selectOption("#langue", "en");
  await page.waitForFunction(() => document.querySelector("#accueil-serie-aide")?.textContent === "best: 4 d");
  assert.equal(await page.locator("#accueil-serie").textContent(), "2 d");
  assert.deepEqual((await page.locator("#journal-liste .journal-quand").allTextContents()).slice(0, 2), ["today", "yesterday"]);
  await page.selectOption("#langue", "fr");
  await page.waitForFunction(() => document.querySelector("#accueil-serie-aide")?.textContent === "record : 4 j");
  // Une ligne du journal rouvre l'expérience.
  await lignes.nth(1).click();
  await page.locator("#bulle-lab[open]").waitFor();
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("accueil adaptatif : la reprise ne laisse pas de colonne vide sur grand écran", async () => {
  const vierge = await demarrer({ viewport: { width: 1440, height: 900 } });
  try {
    assert.equal(await vierge.page.locator("#suggestion").isVisible(), true);
    assert.equal(await vierge.page.locator(".accueil-activites").evaluate((g) =>
      getComputedStyle(g).gridTemplateColumns.split(" ").length), 3);
  } finally {
    await vierge.contexte.close();
  }

  const { page, contexte, erreurs } = await demarrer({
    viewport: { width: 1440, height: 900 },
    progression: { version: 1, notions: ["pythagore"], derniere: { type: "notion", id: "pythagore" } },
  });
  try {
    await page.locator("#reprendre").waitFor();
    assert.equal(await page.locator("#suggestion").isHidden(), true);
    const grille = page.locator(".accueil-activites");
    assert.equal(await grille.evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(" ").length), 2);
    const raccourcis = await page.locator(".entrees-accueil").boundingBox();
    const discussions = await page.locator("#entree-discussions").boundingBox();
    const espace = await grille.boundingBox();
    assert.ok(raccourcis.width > espace.width / 2);
    assert.ok(discussions.x - (raccourcis.x + raccourcis.width) < 30, "pas de colonne vide entre les deux blocs");
    await page.setViewportSize({ width: 390, height: 844 });
    const raccourcisMobile = await page.locator(".entrees-accueil").boundingBox();
    const discussionsMobile = await page.locator("#entree-discussions").boundingBox();
    assert.ok(discussionsMobile.y >= raccourcisMobile.y + raccourcisMobile.height, "blocs empilés sur mobile");
    assert.deepEqual(erreurs, []);
  } finally {
    await contexte.close();
  }
});

test("progression par matière : affichée aussi pour des notions hors primaire, collège et lycée (niveau « autres »)", async () => {
  const { page, contexte, erreurs } = await demarrer({ progression: {
    version: 1, questions: 1, xp: 30, notions: ["culture-g"], serie: 1, serieMax: 1, dernierJour: "2026-11-06",
    badges: [], jours: {}, derniereNotion: "culture-g", defiJour: null,
    decouvertes: { notion: { "culture-g": { premiere: "2026-11-06", ouvertures: 1 } } },
  } });
  await page.route(`${api}/api/catalogue`, (r) => r.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ notions: [...CATALOGUE_TEST, { id: "culture-g", titre: "Culture générale", version: "1.0.0", niveau: "autres", matiere: "philosophie" }] })
  }));
  await page.reload();
  await page.locator("#entree-education", { hasText: "notions" }).waitFor();
  await page.click(".barre-laterale [data-nav=progression]");
  await page.locator("#bloc-matieres").waitFor({ state: "visible" });
  assert.equal(await page.locator("#progression-matieres li").count(), 1);
  assert.equal(await page.locator("#filtre-niveau-matieres").isHidden(), true, "aucun groupe de niveaux à filtrer");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
