import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { servir, navigateur, ouvrir, racine, simulerApiKermiclab, defisIa, capturer } from "./outils.mjs";
import { prochainesVacances } from "../../web/cahier-vacances.js";

// Tableau de bord élève (accueil) : pseudo au premier lancement, mémorisation par cookie local, données de la session.
let serveur, nav, htmlMaquette, api;
before(async () => {
  serveur = await servir(`${racine}dist`);
  nav = await navigateur();
  htmlMaquette = await readFile(`${racine}catalogue/trigo-cercle/page.html`, "utf8");
  const { apiUrl } = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8"));
  api = apiUrl || serveur.url;
});
after(async () => { await nav?.close(); await serveur?.fermer(); });

async function demarrer(options = {}, avant, simulation = {}) {
  const session = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 }, ...options });
  session.requetes = await simulerApiKermiclab(session.page, { origine: serveur.url, api, htmlMaquette, ...simulation });
  if (avant) await avant(session.page);
  await session.page.goto(serveur.url);
  return session;
}

async function choisirPseudo(page, pseudo, { memoriser = false } = {}) {
  await page.locator("#choisir-pseudo").click();
  await page.locator("#dialogue-pseudo[open]").waitFor();
  await page.fill("#pseudo", pseudo);
  if (memoriser) await page.check("#pseudo-memoriser");
  await page.click("#formulaire-pseudo button[type=submit]");
  await page.locator("#dialogue-pseudo").waitFor({ state: "hidden" });
}

const texte = (page, s) => page.locator(s).textContent();
/** Cahier en lecture pas à pas : avance d'étape en étape jusqu'à ce que l'élément soit affiché. */
async function avancerJusqua(page, s) {
  const cible = page.locator(s).first();
  for (let i = 0; i < 40 && !(await cible.isVisible()); i += 1) await page.click("#lecture-suivant");
  assert.equal(await cible.isVisible(), true, `étape affichée : ${s}`);
}
/** Attend la fin du chargement du catalogue (entrée Éducation de l'accueil renseignée). */
const catalogueCharge = (page) => page.locator("#entree-education", { hasText: "notions" }).waitFor();
/** Le défi express est un outil d'Éducation. */
async function lancerDefi(page) {
  await page.click(".barre-laterale .nav-bouton[data-nav=education]");
  await page.click("#lancer-defi");
}

test("premier lancement : pseudo facultatif et validé, données gardées pour la session seulement", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await page.locator("#choisir-pseudo").click();
  await page.locator("#dialogue-pseudo[open]").waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#dialogue-pseudo").evaluate((d) => d.open), false, "Échap ferme le choix du pseudo");
  await page.locator("#choisir-pseudo").click();
  await page.fill("#pseudo", "Léa 0612345678");
  await page.click("#formulaire-pseudo button[type=submit]");
  assert.match(await texte(page, "#pseudo-erreur"), /numéro de téléphone/);
  assert.equal(await page.getAttribute("#pseudo", "aria-invalid"), "true");
  await page.keyboard.press("Escape");
  await choisirPseudo(page, "  Léa  ");
  assert.equal(await texte(page, "#salut"), "Bonjour Léa 👋");
  assert.equal(await texte(page, ".barre-laterale [data-profil=pseudo]"), "Léa");
  assert.deepEqual(await contexte.cookies(), [], "aucun cookie sans accord");
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:pseudo")), "Léa");
  assert.equal(await page.evaluate(() => localStorage.getItem("kermiclab:pseudo")), null);
  // Un nouvel onglet peut explorer en visiteur et ouvrir le choix du pseudo.
  const autre = await contexte.newPage();
  await simulerApiKermiclab(autre, { origine: serveur.url, api, htmlMaquette });
  await autre.goto(serveur.url);
  assert.equal(await autre.locator("#dialogue-pseudo").isVisible(), false);
  await autre.locator("#choisir-pseudo").click();
  await autre.locator("#dialogue-pseudo[open]").waitFor();
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("se souvenir de moi : cookie local sans donnée personnelle, pseudo et progression retrouvés", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await choisirPseudo(page, "Max", { memoriser: true });
  const cookies = await contexte.cookies();
  assert.deepEqual(cookies.map((c) => [c.name, c.value, c.sameSite]), [["kermiclab_memoire", "1", "Strict"]]);
  assert.ok(cookies[0].expires * 1000 > Date.now() + 300 * 24 * 3600 * 1000, "valable environ un an");
  await page.click("#ouvrir-chat");
  await page.fill("#question", "c'est quoi le sinus ?");
  await page.keyboard.press("Enter");
  await page.locator("li[data-maquette=trigo-cercle] iframe").waitFor();
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:progression")), null);
  await page.reload();
  await catalogueCharge(page);
  assert.equal(await page.locator("#dialogue-pseudo").evaluate((d) => d.open), false);
  assert.equal(await texte(page, "#salut"), "Bonjour Max 👋");
  assert.equal(await texte(page, "#pastille-serie"), "1");
  assert.match(await texte(page, "#reprendre"), /Le cercle trigonométrique/);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("accueil : une seule prochaine action, deux entrées, aperçu après usage ; progression calculée", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await choisirPseudo(page, "Nina");
  await catalogueCharge(page);
  // Premier lancement : pas de « Reprendre » inventé, une suggestion, les deux entrées, aucun aperçu vide.
  assert.equal(await page.locator("#reprendre").isVisible(), false);
  assert.match(await texte(page, "#suggestion"), /Le cercle trigonométrique/, "première suggestion : le cercle");
  assert.equal(await texte(page, "#entree-education"), "6 notions dans 3 matières");
  assert.equal(await texte(page, "#entree-jeux"), "", "aucun jeu au catalogue : aucun chiffre inventé");
  assert.equal(await page.locator("#apercu-progression").isVisible(), false);
  for (const absent of ["#grille-matieres", "#activites", "#jeux-accueil", ".parcours-v3"]) assert.equal(await page.locator(absent).count(), 0, absent);

  await page.locator("#suggestion button").click();
  await page.locator("#bulle-lab[open][data-notion=trigo-cercle]").waitFor();
  await page.click("#fermer-bulle");
  assert.match(await texte(page, "#reprendre"), /Maths.*Seconde.*Le cercle trigonométrique/s);
  assert.equal(await page.locator("#suggestion").isVisible(), false, "une seule prochaine action à la fois");
  assert.equal(await texte(page, "#apercu-progression-texte"), "1 notion(s) explorée(s)");

  await page.click("#apercu-progression [data-nav=progression]");
  assert.equal(await texte(page, '[data-compteur="statNotions"] dd'), "1");
  assert.equal(await texte(page, '[data-compteur="compteurMatieres"] dd'), "1");
  assert.equal(await page.locator('[data-compteur="compteurJeux"]').count(), 0, "un compteur nul n'est pas affiché");
  assert.equal(await texte(page, "#progression-matieres"), "Maths1 / 4 explorées");
  assert.match(await texte(page, "#chiffres-semaine"), /Questions posées0Notions découvertes1XP gagnés\+10 XP/);
  assert.equal(await page.locator("#graphique-semaine .baton.aujourdhui").count(), 1);
  assert.equal(await page.locator("#semaine-vide").isVisible(), false);
  assert.equal(await page.evaluate(() => /NaN|undefined|null/.test(document.querySelector("#ecran-progression").textContent)), false);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
test("Jeux : les notions liées (ADR 0032) s'affichent sur la carte et s'ouvrent d'un geste", async () => {
  const { page, contexte, erreurs } = await demarrer({}, null, { jeux: [
    { id: "echecs", titre: "Les échecs", version: "1.0.0", niveau: "autres", matiere: "jeux", notionsLiees: ["trigo-cercle", "inconnue"] },
    { id: "sudoku", titre: "Le Sudoku", version: "1.0.0", niveau: "autres", matiere: "jeux" }
  ] });
  await choisirPseudo(page, "Lina");
  await catalogueCharge(page);
  await page.locator(".entree[data-nav=jeux]").click();
  await page.locator("#ecran-jeux").waitFor({ state: "visible" });
  assert.deepEqual(await page.locator("#grille-jeux .jeu-notions").allTextContents(), ["Fait travailler : Le cercle trigonométrique"],
    "seulement les notions présentes au catalogue, et seulement sur le jeu qui les déclare");
  await page.click("[data-notion-liee=trigo-cercle]");
  await page.locator("#bulle-lab[open][data-notion=trigo-cercle]").waitFor();
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
test("Jeux : seulement les jeux du catalogue, résumé réel, « Jouer » puis « Déjà lancé », depuis l'accueil", async () => {
  const { page, contexte, erreurs } = await demarrer({}, null, { jeux: [
    { id: "echecs", titre: "Les échecs", version: "1.0.0", niveau: "autres", matiere: "jeux", resume: "Joue contre l'ordinateur." },
    { id: "sudoku", titre: "Le Sudoku", version: "1.0.0", niveau: "autres", matiere: "jeux" }
  ] });
  await choisirPseudo(page, "Lina");
  await catalogueCharge(page);
  assert.equal(await texte(page, "#entree-jeux"), "2 jeux");
  await page.locator(".entree[data-nav=jeux]").click();
  await page.locator("#ecran-jeux").waitFor({ state: "visible" });
  assert.equal(new URL(page.url()).hash, "#jeux");
  assert.deepEqual(await page.locator("#grille-jeux h3").allTextContents(), ["Les échecs", "Le Sudoku"]);
  assert.deepEqual(await page.locator("#grille-jeux .jeu-carte p").allTextContents(), ["Joue contre l'ordinateur."], "aucun résumé inventé");
  assert.deepEqual(await page.locator("#grille-jeux [data-jeu]").allTextContents(), ["Jouer", "Jouer"]);
  assert.equal(await page.getAttribute("[data-jeu=sudoku]", "aria-label"), "Jouer : Le Sudoku");
  assert.equal(await page.locator("#grille-jeux .pastille").count(), 0);
  await page.click("[data-jeu=sudoku]");
  await page.locator("#bulle-lab[open][data-notion=sudoku]").waitFor();
  await page.click("#fermer-bulle");
  assert.equal(await page.locator("[data-jeu=sudoku]").evaluate((n) => n.closest("article").textContent), "Le SudokuDéjà lancéJouer");
  // Un jeu n'est pas une notion : ni dans Éducation, ni dans les notions explorées.
  const stocke = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:progression")));
  assert.deepEqual(stocke.notions, []);
  assert.equal(stocke.decouvertes.jeu.sudoku.ouvertures, 1);
  await page.setViewportSize({ width: 360, height: 740 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
test("Mes cahiers : créer, retrouver et supprimer des modèles gardés dans la session", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await choisirPseudo(page, "Nina");
  // Mes cahiers : un outil d'Éducation, replié par défaut ; l'ancienne adresse #cahiers l'ouvre directement.
  await page.locator(".barre-laterale [data-nav=education]").click();
  assert.equal(await page.locator("#ecran-cahiers").isVisible(), false);
  await page.locator("[aria-controls=ecran-cahiers]").click();
  assert.equal(await page.getAttribute("[aria-controls=ecran-cahiers]", "aria-expanded"), "true");
  await page.locator("#ecran-cahiers").waitFor({ state: "visible" });
  assert.equal(await page.locator("#cahiers-vide").isVisible(), true);

  // Chaque modèle ouvre le constructeur ; sans IA consentie, le cahier est construit à partir du catalogue.
  for (const type of ["brouillon", "fiches", "vacances"]) {
    await page.locator(`[data-cahier-type="${type}"]`).click();
    // Cahier de vacances : parcours guidé (issue #188) ; le cahier libre reste accessible depuis ce parcours.
    if (type === "vacances") await page.click("#vacances-libre");
    await page.locator("#constructeur-cahier[open]").waitFor();
    if (type !== "brouillon") await page.locator("#cahier-notions label", { hasText: "Les fractions" }).click();
    await page.click("#construire-cahier");
    await page.locator("#lecture-cahier[open]").waitFor();
    await page.click("#fermer-lecture");
  }
  assert.equal(await page.locator("#liste-cahiers .cahier-enregistre").count(), 3);
  assert.deepEqual(await page.locator("#liste-cahiers h4").allTextContents(), ["Cahier de vacances", "Fiches de notes", "Brouillon"]);
  assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:cahiers")).length), 3);
  assert.equal(await page.evaluate(() => localStorage.getItem("kermiclab:cahiers")), null, "pas de persistance locale sans consentement");
  await page.click(".barre-laterale .profil-carte");
  await page.check("#profil-memoriser");
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("kermiclab:cahiers")).length), 3);
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:cahiers")), null);
  await page.uncheck("#profil-memoriser");
  assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:cahiers")).length), 3);
  assert.equal(await page.evaluate(() => localStorage.getItem("kermiclab:cahiers")), null);

  await page.goto(`${serveur.url}/#cahiers`);
  await page.reload();
  await page.locator("#liste-cahiers .cahier-enregistre").first().waitFor();
  assert.equal(await page.locator("#liste-cahiers .cahier-enregistre").count(), 3);
  await page.getByRole("button", { name: "Supprimer Cahier de vacances" }).click();
  assert.equal(await page.locator("#liste-cahiers .cahier-enregistre").count(), 2);
  assert.equal(await page.locator("#liste-cahiers button", { hasText: "{titre}" }).count(), 0, "aucune variable non remplacée");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".nav-mobile [data-nav=accueil]").click();
  await page.locator(".nav-mobile [data-nav=education]").click();
  assert.equal(await page.locator("#ecran-cahiers").isVisible(), true, "l'accordéon garde son état pendant la session");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Mes cahiers : constructeur enrichi par l'IA, notes gardées sur l'appareil, repli sur le catalogue", async () => {
  let restantes = 2;
  const { page, contexte, erreurs, requetes } = await demarrer({}, async (p) => {
    await p.addInitScript(() => { try { sessionStorage.setItem("kermiclab:llm:actif", "true"); } catch { /* iframe sandboxée */ } });
  }, {
    cahier: (corps) => {
      restantes -= 1;
      if (restantes === 0) return { source: "aucune", raison: "sortie-invalide", cahier: null, quota: { limite: 2, utilisees: 2, restantes: 0 } };
      return {
        source: "ia",
        cahier: {
          type: corps.type, longueur: corps.longueur, univers: corps.univers, objectif: corps.objectif,
          titre: "Mission Fractions", introduction: "Un cahier pour s'entraîner.", conclusion: "Mission accomplie !",
          sections: corps.notions.map((id) => ({
            notion: id, titre: id === "fractions" ? "Les fractions" : "Le théorème de Pythagore", url: `${api}/maquettes/${id}?lang=fr`,
            blocs: [
              { genre: "histoire", texte: `Le vaisseau arrive près de ${id}.` },
              { genre: "explication", texte: `Rappel sur ${id}.` },
              { genre: "exercice", niveau: 1, titre: "Premier pas", texte: `Exercice 1 sur ${id}.`, indice: "Regarde le dénominateur.", reponse: `Solution de ${id}.` }
            ]
          }))
        },
        quota: { limite: 2, utilisees: 2 - restantes, restantes },
        llm: { fournisseur: "cloudflare-ai-gateway", modele: "custom/sonnet-5-5" }
      };
    }
  });
  await choisirPseudo(page, "Iris");
  await page.locator(".barre-laterale [data-nav=education]").click();
  await page.locator("[aria-controls=ecran-cahiers]").click();
  await page.locator('[data-cahier-type="exercices"]').click();
  await page.locator("#constructeur-cahier[open]").waitFor();
  assert.equal(await texte(page, "#constructeur-titre"), "Construire : Cahier d'exercices");
  assert.equal(await page.isChecked("#cahier-ia"), true, "l'IA est proposée quand elle est consentie");
  assert.match(await texte(page, "#cahier-ia-etat"), /Il te reste 2 cahier\(s\).*custom\/sonnet-5-5/);
  // Filtre par niveau : seules les notions du collège en maths.
  await page.selectOption("#cahier-niveau", "college");
  assert.deepEqual(await page.locator("#cahier-notions label").allTextContents(), ["Les fractions", "Le théorème de Pythagore"]);
  await page.click("#construire-cahier");
  assert.equal(await texte(page, "#retour-cahier"), "Choisis au moins une notion.");
  await page.fill("#cahier-titre", "Révisions de Iris");
  await page.locator("#cahier-notions label", { hasText: "Les fractions" }).click();
  await page.locator("#cahier-notions label", { hasText: "Pythagore" }).click();
  await page.selectOption("#cahier-longueur", "complet");
  await page.selectOption("#cahier-univers", "espace");
  await page.selectOption("#cahier-objectif", "controle");
  await page.click("#construire-cahier");
  await page.locator("#lecture-cahier[open]").waitFor();
  const envoi = requetes.find((r) => r.cahier)?.cahier;
  assert.deepEqual(envoi, { type: "exercices", longueur: "complet", univers: "espace", objectif: "controle", langue: "fr", notions: ["fractions", "pythagore"], utiliserLlm: true },
    "le titre choisi par l'élève n'est jamais envoyé");
  assert.equal(await texte(page, "#lecture-titre"), "Révisions de Iris");
  assert.match(await texte(page, "#lecture-meta"), /Cahier d'exercices · Espace · .* · Enrichi par l’IA \(custom\/sonnet-5-5\)/);
  assert.match(await texte(page, "#lecture-corps .bloc-histoire >> nth=0"), /Le vaisseau arrive près de fractions/);
  assert.match(await texte(page, "#lecture-corps .bloc-exercice >> nth=0"), /Premier pas/);
  assert.equal(await texte(page, "#lecture-progression span"), "0/2 exercice(s) réussi(s)");
  // Lecture plein cadre, une étape à la fois : accueil et sommaire, puis chaque bloc, les notes et le bilan.
  assert.equal(await page.evaluate(() => { const r = document.querySelector("#lecture-cahier").getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight; }), true, "plein cadre");
  assert.equal(await page.locator("#lecture-corps .etape-cahier:visible").count(), 1, "une seule étape affichée");
  assert.match(await texte(page, "#lecture-position"), /^Étape 1 sur \d+$/);
  assert.equal(await page.isDisabled("#lecture-precedent"), true);
  assert.equal(await texte(page, "#lecture-suivant"), "Commencer");
  assert.deepEqual(await page.locator("#lecture-chapitres .pastille-titre").allTextContents(), ["Accueil", "Les fractions", "Le théorème de Pythagore", "Bilan"]);
  assert.equal(await texte(page, "#lecture-chapitres [aria-current=step]"), "Accueil");
  assert.deepEqual(await page.locator(".sommaire-cahier .sommaire-titre").allTextContents(), ["Les fractions", "Le théorème de Pythagore"]);
  await page.click("#lecture-suivant");
  assert.match(await texte(page, "#lecture-position"), /^Étape 2 sur /);
  assert.equal(await texte(page, "#lecture-suivant"), "Continuer");
  assert.equal(await texte(page, "#lecture-chapitres [aria-current=step]"), "1Les fractions");
  assert.equal(await page.locator("#lecture-corps .etape-cahier:visible").count(), 1);
  await page.keyboard.press("ArrowLeft");
  assert.match(await texte(page, "#lecture-position"), /^Étape 1 sur /, "les flèches du clavier changent d'étape");
  await page.locator(".sommaire-cahier button").nth(1).click();
  assert.equal(await texte(page, "#lecture-chapitres [aria-current=step]"), "2Le théorème de Pythagore", "le sommaire ouvre un chapitre");
  await page.locator("#lecture-chapitres .pastille-chapitre").nth(1).click();
  assert.match(await texte(page, "#lecture-position"), /^Étape 2 sur /, "une pastille ouvre son chapitre");
  await avancerJusqua(page, "#lecture-corps .indice-cahier summary");
  await page.locator("#lecture-corps .indice-cahier summary").first().click();
  assert.equal(await texte(page, "#lecture-corps .indice-cahier p >> nth=0"), "Regarde le dénominateur.");
  await avancerJusqua(page, "#lecture-corps .reussi-cahier");
  await page.locator("#lecture-corps .reussi-cahier").first().click();
  assert.equal(await texte(page, "#lecture-progression span"), "1/2 exercice(s) réussi(s)");
  assert.equal(await texte(page, "#lecture-corps .conclusion-cahier"), "Mission accomplie !");
  assert.deepEqual(await page.locator("#lecture-corps h3").allTextContents(), ["Les fractions", "Le théorème de Pythagore"]);
  assert.equal(await page.locator("#lecture-corps .reponse-cahier p").first().isVisible(), false, "la réponse est masquée");
  await avancerJusqua(page, "#lecture-corps .reponse-cahier summary");
  await page.locator("#lecture-corps .reponse-cahier summary").first().click();
  assert.equal(await texte(page, "#lecture-corps .reponse-cahier p >> nth=0"), "Solution de fractions.");
  await avancerJusqua(page, "#notes-0");
  await page.fill("#notes-0", "J'ai trouvé 3/4.");
  // Dernière étape : le bilan compte les exercices réussis et propose de reprendre ceux qui restent.
  await avancerJusqua(page, ".bilan-cahier");
  assert.equal(await texte(page, ".bilan-score"), "1/2");
  assert.match(await texte(page, ".bilan-message"), /Il te reste 1 exercice\(s\) à réussir/);
  assert.equal(await texte(page, "#lecture-suivant"), "Terminer");
  await page.click(".bilan-cahier button");
  assert.equal(await page.locator("#lecture-corps .reussi-cahier input:visible").isChecked(), false, "retour au premier exercice à refaire");
  await page.click("#fermer-lecture");
  assert.equal(await texte(page, "#liste-cahiers .cahier-enregistre h4"), "Révisions de Iris");
  assert.match(await texte(page, "#liste-cahiers .cahier-enregistre"), /Enrichi par l’IA/);
  assert.match(await texte(page, "#liste-cahiers .cahier-enregistre"), /1\/2 exercice\(s\) réussi\(s\)/);
  await page.getByRole("button", { name: "Ouvrir Révisions de Iris" }).click();
  assert.equal(await page.inputValue("#notes-0"), "J'ai trouvé 3/4.", "les notes sont gardées");
  assert.equal(await page.locator("#lecture-corps .reussi-cahier input:visible").isChecked(), false, "un cahier commencé rouvre sur l'exercice à refaire");
  await page.click("#fermer-lecture");

  // Échec de l'IA : le cahier est quand même construit à partir du catalogue, avec un message clair.
  await page.locator('[data-cahier-type="fiches"]').click();
  await page.locator("#cahier-notions label", { hasText: "Les fractions" }).click();
  await page.click("#construire-cahier");
  await page.locator("#lecture-cahier[open]").waitFor();
  assert.match(await texte(page, "#lecture-corps"), /L’IA n’a pas pu préparer ce cahier/);
  assert.match(await texte(page, "#lecture-meta"), /Construit à partir du catalogue/);
  await page.click("#fermer-lecture");
  await page.locator('[data-cahier-type="vacances"]').click();
  await page.click("#vacances-libre");
  assert.equal(await page.isDisabled("#cahier-ia"), true, "quota atteint");
  assert.match(await texte(page, "#cahier-ia-etat"), /utilisé tes cahiers enrichis/);
  await page.click("#fermer-constructeur");

  // L'écran Configuration montre le module Mes cahiers et son skill.
  await page.click(".barre-laterale .profil-carte[data-action=profil]");
  assert.equal(await texte(page, '#config-modules [data-cle="CAHIERS_GENERATIONS_JOUR"] dd'), "2 (0–250)");
  assert.match(await texte(page, '#config-modules [data-skill="constructeur-cahier"] dd'), /Actif\s+constructeur-cahier-v2 · v2\.0\.0/);
  await page.setViewportSize({ width: 360, height: 740 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("Labs : le Lab du cercle, ses trois modes et le mini-lab replié ; Éducation y renvoie", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await choisirPseudo(page, "Lina");
  await page.click(".barre-laterale [data-nav=education]");
  assert.equal(await page.locator("#minilab").isVisible(), false);
  assert.equal(await page.locator("#rebond-labs").textContent(), "Voir dans les Labs");
  await page.click("#rebond-labs");
  assert.equal(await page.evaluate(() => location.hash), "#labs");
  assert.deepEqual(await page.locator("#lab-cercle a").evaluateAll((liens) => liens.map((l) => l.getAttribute("href"))), [
    "#labs/cercle", "#labs/cercle?mode=learn", "#labs/cercle?mode=play"
  ]);
  const bascule = page.locator("[aria-controls=minilab]");
  assert.equal(await bascule.getAttribute("aria-expanded"), "false");
  assert.equal(await page.locator("#minilab").isVisible(), false, "rien n'est ouvert par défaut");
  await bascule.focus();
  await page.keyboard.press("Enter");
  assert.equal(await bascule.getAttribute("aria-expanded"), "true");
  assert.equal(await page.locator("#minilab").isVisible(), true);
  assert.equal(await page.locator("#chat-titre").textContent(), "Pose ta question");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
test("Labs : le Lab du système solaire est publié, s'ouvre depuis sa carte et fonctionne hors ligne", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await choisirPseudo(page, "Lina");
  await page.click(".barre-laterale [data-nav=labs]");
  const carte = page.locator("#lab-systeme-solaire");
  assert.equal(await carte.locator("h4").textContent(), "Le système solaire");
  assert.equal(await carte.locator("a").textContent(), "Ouvrir le labo");
  await carte.locator("a").click();
  await page.waitForURL(`${serveur.url}/#labs/systeme-solaire`);
  const integre = page.frameLocator("#labo-cadre");
  await integre.locator("#rail button", { hasText: "Terre" }).click();
  await integre.locator("#pause").click();
  await page.locator("#labo-avancement", { hasText: "1 / 3 étoiles" }).waitFor();
  assert.equal(await page.locator(".barre-laterale [data-nav=labs]").getAttribute("aria-current"), "page");
  const reseau = [];
  page.on("request", (r) => { if (!r.url().startsWith(serveur.url)) reseau.push(r.url()); });
  await page.goto(`${serveur.url}/labs/systeme-solaire/`);
  await page.evaluate(() => localStorage.removeItem("kermiclab:systeme-solaire:progression"));
  await page.reload();
  // Page autonome publiée : indexable, métadonnées du contrat, aucune requête hors du site.
  assert.equal(await page.locator('meta[name="robots"]').count(), 0);
  assert.match(await page.locator('link[rel="canonical"]').getAttribute("href"), /\/labs\/systeme-solaire\/$/);
  const meta = JSON.parse(await page.locator("#kermiclab-meta").textContent());
  assert.equal(meta.id, "systeme-solaire");
  assert.equal(meta.version, "1.1.0");
  assert.doesNotMatch(await page.locator("header.haut").textContent(), /prévisualisation/i);
  assert.deepEqual(await page.locator("[role=tab]").allTextContents(), ["Explication", "Ciel", "Mission", "Fiche", "À retenir"]);
  // Ciel : le texte (fiche de l'astre) se masque pour voir les planètes, puis revient.
  await page.locator("#rail button", { hasText: "Terre" }).click();
  assert.equal(await page.locator("#carte").isVisible(), true);
  await page.click("#texte");
  assert.equal(await page.locator("#carte").isVisible(), false);
  assert.equal(await page.locator("#texte").textContent(), "Afficher le texte");
  await page.click("#texte");
  assert.equal(await page.locator("#carte").isVisible(), true);
  // Gamification locale : la Terre en pause donne le badge « Jour et nuit ».
  await page.click("#pause");
  await page.locator("#toast", { hasText: "Jour et nuit" }).waitFor();
  // Parcours textuel complet, avec ou sans WebGL : explications détaillées, fiche, points à retenir, quiz.
  await page.click("#onglet-explication");
  assert.equal(await page.locator("#panneau-explication details").count(), 6);
  for (const resume of await page.locator("#panneau-explication summary").all()) await resume.click();
  assert.equal(await page.locator("#panneau-explication .retenir").count(), 6);
  assert.match(await page.locator("#panneau-explication").textContent(), /Mercure, Vénus, Terre, Mars, Jupiter, Saturne, Uranus, Neptune/);
  await page.click("#onglet-fiche");
  assert.equal(await page.locator("#panneau-fiche tbody tr").count(), 8);
  await page.click("#onglet-memo");
  assert.match(await page.locator("#panneau-memo").textContent(), /inclinaison de l'axe/);
  await page.click("#onglet-mise-en-situation");
  for (let i = 0; i < 5; i += 1) {
    await page.locator("#quiz .choix button").first().click();
    await page.locator("#quiz button", { hasText: /Question suivante|Voir le score/ }).click();
  }
  assert.match(await page.locator("#quiz").textContent(), /\d \/ 5\./);
  // Badges « Jour et nuit » et « Lecteur » : 40 XP au moins ; la progression reste après rechargement.
  const jauge = await page.locator("#jauge").textContent();
  assert.match(jauge, /^★ 2 \/ 5 · \d+ XP$/);
  await page.reload();
  assert.equal(await page.locator("#jauge").textContent(), jauge);
  await page.click("#onglet-mise-en-situation");
  assert.equal(await page.locator("#objectifs li.fait").count(), 2);
  assert.deepEqual(reseau, []);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("défi express : correction immédiate, 5 XP par bonne réponse une fois par jour", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await choisirPseudo(page, "Sam");
  await lancerDefi(page);
  const bonnes = [1, 0, 1, 0, 0];
  for (const [i, bonne] of bonnes.entries()) {
    await page.locator("#defi .reponse").nth(bonne).click();
    assert.match(await texte(page, "#defi-retour"), /Correct !/, `question ${i + 1}`);
    await page.locator("#defi .defi-suite .bouton").click();
  }
  assert.equal(await texte(page, "#defi .score"), "5/5");
  assert.match(await texte(page, "#defi .resultat-defi"), /\+25 XP/);
  // « Terminer » ramène à Éducation, où se trouve le défi.
  await page.click("#defi .defi-suite button:not(.secondaire-bouton)");
  assert.equal(new URL(page.url()).hash, "#education");
  await page.click("#lancer-defi");
  await page.locator("#defi .reponse").nth(0).click();
  assert.match(await texte(page, "#defi-retour"), /Pas tout à fait\./);
  assert.match(await texte(page, "#defi-sur-titre"), /Déjà fait aujourd'hui/);
  await page.click(".barre-laterale [data-nav=progression]");
  assert.match(await texte(page, "#chiffres-semaine"), /\+25 XP/);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("défi express : les révisions dues des notions passent en premier (Leitner, issue #187)", async () => {
  // Carte de Leitner de l'exercice app-1 de Pythagore, due hier (agrégat local du contrat d'événements, ADR 0025).
  const { page, contexte, erreurs } = await demarrer({}, (p) => p.addInitScript(() => {
    try {
      const jour = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
      sessionStorage.setItem("kermiclab:evenements", JSON.stringify({ v: 1, notions: { pythagore: {
        version: "1.1.0", ouvertures: 1, dernierJour: jour(-3), termine: false, validations: 0, derniereValidation: null,
        exercices: { "app-1": { reponses: 1, reussi: true, indice: 0, apresIndice: false, boite: 2, prochaine: jour(-1) } } } } }));
    } catch { /* iframe sandboxée */ }
  }));
  await choisirPseudo(page, "Sam");
  await catalogueCharge(page);
  await lancerDefi(page);
  const etiquette = page.locator("#defi .defi-etiquette");
  await etiquette.locator("[data-revision=pythagore]").waitFor();
  assert.match(await etiquette.textContent(), /Révision · .*Le théorème de Pythagore/);
  assert.equal(await texte(page, "#defi-question"), "Dans un triangle rectangle, l'hypoténuse est…");
  assert.match(await texte(page, "#defi .defi-haut"), /Question 1\/5/, "la révision prend une place parmi les 5 questions");
  await page.locator("#defi .reponse", { hasText: "le côté opposé à l'angle droit" }).click();
  assert.match(await texte(page, "#defi-retour"), /Correct !/);
  const carte = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:evenements")).notions.pythagore.exercices["app-1"]);
  assert.equal(carte.boite, 3, "réussie : boîte suivante, révision repoussée");
  await page.locator("#defi .defi-suite .bouton:not(.secondaire-bouton)").click();
  assert.equal(await page.locator("#defi .defi-etiquette [data-revision]").count(), 0, "puis les questions habituelles");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("défi express IA : 5 défis inédits via /api/defi, lot incomplet complété par la banque, quota réglé dans Configuration", async () => {
  let restantes = 3;
  const { page, contexte, erreurs, requetes } = await demarrer({}, async (p) => {
    await p.addInitScript(() => { try { sessionStorage.setItem("kermiclab:llm:actif", "true"); } catch { /* iframe sandboxée */ } });
  }, {
    defi: () => {
      restantes -= 1;
      return { source: "ia", defis: defisIa(api, restantes === 2 ? 5 : 3), quota: { limite: 3, utilisees: 3 - restantes, restantes } };
    }
  });
  await choisirPseudo(page, "Ana");
  // Configuration : réglage du défi, plafonné par le serveur (3 par jour), mémorisé sur l'appareil.
  await page.click(".barre-laterale .profil-carte[data-action=profil]");
  assert.deepEqual(await page.locator("#defi-ia-par-jour option").allTextContents(),
    ["Désactivé (questions fixes)", "1 par jour", "2 par jour", "3 par jour"]);
  assert.equal(await page.inputValue("#defi-ia-par-jour"), "3");
  assert.match(await texte(page, "#defi-ia-etat"), /Il te reste 3 défi/);
  await page.selectOption("#defi-ia-par-jour", "2");
  assert.equal(await page.evaluate(() => localStorage.getItem("kermiclab:defi:ia-par-jour")), "2");
  // Paramètres du site centralisés par module (ADR 0019) : alias, budgets min–max et skills.
  assert.deepEqual(await page.locator("#config-modules .config-module h4").allTextContents(),
    ["Général", "Tuteur IA et boîte à idées", "Défi express", "Mes cahiers", "Équipe professorale", "Lia et les agents", "Agents consultés par Lia"]);
  assert.equal(await texte(page, '#config-modules [data-cle="MODELE_DEFI"] dd'), "custom/haiku");
  assert.equal(await texte(page, '#config-modules [data-cle="MODELE_CAHIERS"] dd'), "custom/sonnet-5-5");
  assert.equal(await texte(page, '#config-modules [data-cle="MAX_TOKENS_CAHIERS"] dd'), "100000 (1000–128000)");
  assert.equal(await texte(page, '#config-modules [data-cle="LIMITE_TOKENS_SESSION"] dd'), "1000 (200–200000)");
  assert.match(await texte(page, '#config-modules [data-skill="defi-express"] dd'), /Actif\s+defi-express-v2 · v1\.1\.0/);

  await lancerDefi(page);
  // Configurateur : périmètre choisi avant la génération (niveau, matière, notion en cascade, types de défis).
  await page.locator("#defi-config").waitFor();
  assert.match(await texte(page, "#defi-source"), /Choisis ton périmètre/);
  assert.equal(await page.inputValue("#defi-matiere"), "mathematiques", "dernière matière ouverte par défaut");
  assert.deepEqual(await page.locator("#defi-niveau option").allTextContents(),
    ["Tous les niveaux", "Collège", "Seconde", "Première", "Terminale"]);
  await page.selectOption("#defi-niveau", "college");
  assert.deepEqual(await page.locator("#defi-matiere option").allTextContents(),
    ["Toutes les matières", "Maths", "Physique-chimie"], "matières du niveau choisi seulement (jeux exclus)");
  assert.deepEqual(await page.locator("#defi-notion option").allTextContents(),
    ["Toutes les notions", "Les fractions", "Le théorème de Pythagore"]);
  assert.match(await texte(page, "#defi-config-resume"), /2 notion\(s\) dans ce périmètre · 2 défi/);
  for (const c of await page.locator("#defi-config input[name=defi-format]").all()) await c.uncheck();
  await page.click("#defi-lancer");
  assert.match(await texte(page, "#defi-config-erreur"), /au moins un type/);
  assert.equal(requetes.filter((r) => r.defi).length, 0, "rien n'est envoyé sans type de défi");
  await page.check("#defi-config input[value=qcm]");
  await page.check("#defi-config input[value=vrai-faux]");
  await page.click("#defi-lancer");
  await page.locator("#defi-question").waitFor();
  assert.equal(await texte(page, "#defi-question"), "Défi inédit 1 ?");
  assert.match(await texte(page, "#defi-source"), /préparés par l’IA/);
  assert.match(await texte(page, "#defi .defi-etiquette"), /Question · Le théorème de Pythagore/);
  const envoi = requetes.find((r) => r.defi)?.defi;
  assert.deepEqual(envoi, { langue: "fr", niveau: "college", matiere: "mathematiques", notion: null, formats: ["qcm", "vrai-faux"], utiliserLlm: true });
  assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem("kermiclab:defi:perimetre"))),
    { niveau: "college", matiere: "mathematiques", notion: "", formats: ["qcm", "vrai-faux"] });
  for (const bonne of [2, 0, 2, 2, 2]) {
    await page.locator("#defi .reponse").nth(bonne).click();
    assert.match(await texte(page, "#defi-retour"), /Correct !/);
    assert.equal(await page.locator("#defi-retour button", { hasText: "Revoir la notion" }).count(), 1);
    await page.locator("#defi .defi-suite .bouton:not(.secondaire-bouton)").click();
  }
  assert.equal(await texte(page, "#defi .score"), "5/5");
  assert.match(await texte(page, "#defi .resultat-defi"), /Cinq sur cinq/);

  // Recommencer : 3 défis inédits seulement, complétés par 2 questions fixes de la banque.
  await page.click("#defi .defi-suite .secondaire-bouton");
  // Recommencer revient au configurateur, avec le périmètre mémorisé ; ici une seule notion.
  await page.locator("#defi-config").waitFor();
  assert.equal(await page.inputValue("#defi-niveau"), "college");
  await page.selectOption("#defi-notion", "fractions");
  await page.click("#defi-lancer");
  await page.locator("#defi-question").waitFor();
  assert.equal(requetes.filter((r) => r.defi).at(-1).defi.notion, "fractions");
  for (let i = 0; i < 3; i++) {
    await page.locator("#defi .reponse").nth(0).click();
    await page.locator("#defi .defi-suite .bouton:not(.secondaire-bouton)").click();
  }
  assert.equal(await texte(page, "#defi-question"), "Combien vaut cos(0°) ?");
  assert.equal(await page.locator("#defi-retour button", { hasText: "Revoir la notion" }).count(), 0);

  // Réglage à 2 par jour : la troisième ouverture n'appelle plus l'IA.
  await page.click(".barre-laterale .profil-carte[data-action=profil]");
  assert.match(await texte(page, "#defi-ia-etat"), /Il te reste 0 défi/);
  const avant = requetes.filter((r) => r.defi).length;
  await lancerDefi(page);
  await page.locator("#defi-question").waitFor();
  assert.equal(await texte(page, "#defi-question"), "Combien vaut cos(0°) ?");
  assert.match(await texte(page, "#defi-source"), /tous tes défis inédits pour aujourd’hui/);
  assert.equal(requetes.filter((r) => r.defi).length, avant);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("configuration : sans IA activée, le réglage du défi invite à l'activer et le défi reste sur la banque", async () => {
  const { page, contexte, erreurs, requetes } = await demarrer();
  await choisirPseudo(page, "Noé");
  await page.click(".barre-laterale .profil-carte[data-action=profil]");
  assert.match(await texte(page, "#defi-ia-etat"), /Active « Utiliser l’IA »/);
  await lancerDefi(page);
  assert.equal(await texte(page, "#defi-question"), "Combien vaut cos(0°) ?");
  assert.match(await texte(page, "#defi-source"), /Active « Utiliser l’IA »/);
  assert.equal(requetes.filter((r) => r.defi).length, 0, "aucun appel sans consentement IA");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("défi express : IA indisponible côté serveur, les questions fixes s'affichent avec la raison", async () => {
  const { page, contexte, erreurs } = await demarrer({}, async (p) => {
    await p.addInitScript(() => { try { sessionStorage.setItem("kermiclab:llm:actif", "true"); } catch { /* iframe sandboxée */ } });
  }, {
    defi: () => ({ source: "banque", raison: "ia-indisponible", defis: [], quota: { limite: 3, utilisees: 1, restantes: 2 } })
  });
  await choisirPseudo(page, "Lou");
  await lancerDefi(page);
  await page.click("#defi-lancer");
  await page.locator("#defi-question").waitFor();
  assert.equal(await texte(page, "#defi-question"), "Combien vaut cos(0°) ?");
  assert.match(await texte(page, "#defi-source"), /l’IA ne peut pas préparer de défis pour le moment/);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("configuration : un seul interrupteur (l'IA), dans l'écran Profil où le pseudo se modifie aussi", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await choisirPseudo(page, "Léo");
  await page.click(".barre-laterale .profil-carte[data-action=profil]");
  assert.equal(await texte(page, "#salut"), "Profil");
  assert.equal(await texte(page, "#configuration-titre"), "Configuration");
  assert.equal(await page.locator("#profil input[role=switch]").count(), 1);
  // Le bloc « Profil professeur » (ADR 0030) n'apparaît que pour le rôle Professeur : il reste masqué ici.
  assert.equal(await page.locator("#profil-prof").isHidden(), true);
  assert.deepEqual(await page.locator("#profil input:not(#profil-prof input)").evaluateAll((l) => l.map((n) => n.id)), ["profil-pseudo", "profil-memoriser", "llm-actif", "lecture-facilitee", "lecteur-vocal", "lia-adulte"], "Lia V3 et branche A : des cases (adulte, lecture facilitée, lecteur vocal), pas un second interrupteur");
  assert.deepEqual(await page.locator("#profil form:not(#profil-prof form)").evaluateAll((l) => l.map((n) => n.id)), ["formulaire-profil"], "seul le pseudo passe par un formulaire");
  assert.equal(await page.locator("#panneau-chat [role=switch]").count(), 0);
  const interrupteur = page.locator("#profil [role=switch]");
  assert.equal(await interrupteur.isChecked(), false);
  await interrupteur.focus();
  await page.keyboard.press("Space");
  assert.equal(await interrupteur.isChecked(), true);
  assert.match(await texte(page, "#llm-etat"), /activée pour cette session/);
  await page.reload();
  await page.locator("#profil").waitFor();
  assert.equal(await interrupteur.isChecked(), true);
  await interrupteur.uncheck();
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:llm:actif")), "false");
  // La carte du profil mène au même écran que l'entrée « Profil » : plus de fenêtre séparée.
  await page.click(".barre-laterale [data-nav=accueil]");
  await page.click(".barre-laterale .profil-carte");
  await page.locator("#profil").waitFor();
  assert.equal(new URL(page.url()).hash, "#profil");
  assert.equal(await page.locator("dialog[open]").count(), 0);
  assert.equal(await page.locator('.barre-laterale .profil-carte[data-action=profil]').getAttribute("aria-current"), "page");
  await page.selectOption("#langue", "en");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  assert.equal(await texte(page, "#configuration-titre"), "Configuration");
  assert.match(await texte(page, "#profil"), /Use AI/);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("écran Profil : changer de pseudo, retirer le cookie, puis tout effacer avec confirmation", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await choisirPseudo(page, "Ana", { memoriser: true });
  await page.click(".barre-laterale .profil-carte");
  await page.locator("#profil").waitFor();
  assert.equal(await page.inputValue("#profil-pseudo"), "Ana");
  assert.equal(await page.isChecked("#profil-memoriser"), true);
  await page.fill("#profil-pseudo", "Ana B");
  await page.click("#formulaire-profil button[type=submit]");
  assert.equal(await texte(page, ".barre-laterale [data-profil=pseudo]"), "Ana B");
  assert.equal(await texte(page, "#profil .identite-textes strong"), "Ana B");
  assert.equal(await page.evaluate(() => localStorage.getItem("kermiclab:pseudo")), "Ana B");
  await page.uncheck("#profil-memoriser");
  assert.deepEqual(await contexte.cookies(), []);
  assert.equal(await page.evaluate(() => localStorage.getItem("kermiclab:pseudo")), null);
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:pseudo")), "Ana B");
  await page.click("#effacer-donnees");
  assert.equal(await texte(page, "#effacer-donnees"), "Confirmer : tout effacer");
  await Promise.all([page.waitForEvent("load"), page.click("#effacer-donnees")]);
  await page.locator("#choisir-pseudo").click();
  await page.locator("#dialogue-pseudo[open]").waitFor();
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:pseudo")), null);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("recommandation (issue #186) : prérequis maîtrisés puis révision due, raison affichée, une seule prochaine action", async () => {
  // Agrégat local du contrat d'événements : « Les fractions » validée il y a `jours` jours (ADR 0025, issue #185).
  const ouvrirAvec = (jours) => demarrer({}, (p) => p.addInitScript((j) => {
    try {
      const d = new Date(); d.setDate(d.getDate() - j);
      const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      sessionStorage.setItem("kermiclab:evenements", JSON.stringify({ v: 1, notions: { fractions: {
        version: "1.0.0", ouvertures: 1, dernierJour: jour, termine: true, validations: 1, derniereValidation: jour,
        exercices: { "app-1": { reponses: 1, reussi: true, indice: 0, apresIndice: false } } } } }));
    } catch { /* iframe sandboxée */ }
  }, jours));
  {
    const { page, contexte, erreurs } = await ouvrirAvec(0);
    await choisirPseudo(page, "Inès");
    await catalogueCharge(page);
    const suggestion = page.locator("#suggestion");
    await suggestion.locator("[data-reco=recoPrerequis]").waitFor();
    assert.match(await suggestion.textContent(), /Parce que tu maîtrises « Les fractions », tu es prêt pour cette notion\./);
    assert.match(await suggestion.locator(".encart h3").textContent(), /Le théorème de Pythagore/);
    assert.equal(await page.locator("#reprendre").isVisible(), false, "une seule prochaine action");
    await suggestion.getByRole("button", { name: "Commencer" }).click();
    await page.locator("#bulle-lab[open][data-notion=pythagore]").waitFor();
    assert.deepEqual(erreurs, []);
    await contexte.close();
  }
  {
    const { page, contexte, erreurs } = await ouvrirAvec(10);
    await choisirPseudo(page, "Inès");
    await catalogueCharge(page);
    const suggestion = page.locator("#suggestion");
    await suggestion.locator("[data-reco=recoRevision]").waitFor();
    assert.match(await suggestion.textContent(), /Ta révision de « Les fractions » est prévue depuis le/);
    assert.match(await suggestion.locator(".encart h3").textContent(), /Les fractions/);
    assert.equal(await suggestion.getByRole("button", { name: "Réviser" }).isVisible(), true);
    assert.deepEqual(erreurs, []);
    await contexte.close();
  }
});

test("cahier de vacances : la zone choisie préremplit les dates des prochaines vacances (calendrier scolaire, ADR 0044)", async () => {
  const notions = [{ id: "fractions", titre: "Les fractions", niveau: "college", niveaux: ["cycle-3"], prerequis: [], matiere: "mathematiques", version: "1.0.0" }];
  const { page, contexte, erreurs } = await demarrer({}, (p) => p.route(`${api}/api/catalogue`, (r) => r.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ notions })
  })));
  await choisirPseudo(page, "Inès");
  await page.locator(".barre-laterale [data-nav=education]").click();
  await page.locator("[aria-controls=ecran-cahiers]").click();
  await page.locator('[data-cahier-type="vacances"]').click();
  await page.locator("#constructeur-vacances[open]").waitFor();
  await page.locator('#vacances-zone option[value="Zone A"]').waitFor({ state: "attached" });
  const zones = await page.locator("#vacances-zone option").allTextContents();
  assert.deepEqual(zones.slice(0, 5), ["Choisir une zone…", "Zone A", "Zone B", "Zone C", "Corse"]);
  assert.ok(zones.includes("Réunion"));
  const { periodes } = JSON.parse(await readFile(new URL("../../referentiel/sources-ouvertes/calendrier-scolaire.json", import.meta.url), "utf8"));
  const jour = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
  const attendue = prochainesVacances(periodes, "Réunion", jour);
  await page.selectOption("#vacances-zone", "Réunion");
  if (attendue) {
    assert.equal(await page.inputValue("#vacances-debut"), attendue.debut);
    assert.equal(await page.inputValue("#vacances-fin"), attendue.fin);
    const echapper = (t) => t.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
    assert.match(await texte(page, "#vacances-zone-periode"), new RegExp(`^${echapper(attendue.nom)} : du `));
  } else {
    assert.match(await texte(page, "#vacances-zone-periode"), /Aucune période de vacances à venir/);
  }
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("cahier de vacances (issue #188) : réglages, diagnostic court, planning jour par jour et journée type", async () => {
  // Catalogue avec le référentiel (niveaux, prérequis) ; les QCM du diagnostic viennent des vrais contenus publiés.
  const notions = [
    { id: "fractions", titre: "Les fractions", niveau: "college", niveaux: ["cycle-3", "cycle-4"], prerequis: [] },
    { id: "pythagore", titre: "Le théorème de Pythagore", niveau: "college", niveaux: ["cycle-4"], prerequis: ["fractions"] },
    { id: "thales", titre: "Le théorème de Thalès", niveau: "college", niveaux: ["cycle-4"], prerequis: [] }
  ].map((n) => ({ matiere: "mathematiques", version: "1.0.0", ...n }));
  const { page, contexte, erreurs } = await demarrer({}, (p) => p.route(`${api}/api/catalogue`, (r) => r.fulfill({
    contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ notions })
  })));
  await choisirPseudo(page, "Inès");
  await page.locator(".barre-laterale [data-nav=education]").click();
  await page.locator("[aria-controls=ecran-cahiers]").click();
  await page.locator('[data-cahier-type="vacances"]').click();
  await page.locator("#constructeur-vacances[open]").waitFor();
  assert.deepEqual(await page.locator("#vacances-matiere option").allTextContents(), ["Maths"]);
  assert.deepEqual(await page.locator("#vacances-niveau option").allTextContents(), ["Cycle 3 (CM1 à 6e)", "Cycle 4 (5e à 3e)"]);
  await page.selectOption("#vacances-niveau", "cycle-4");
  await page.selectOption("#vacances-rythme", "7");
  assert.match(await texte(page, "#vacances-resume"), /3 notion\(s\) à travailler, 28 séance\(s\)/);
  // Une fin avant le début est refusée avec une raison.
  const debut = await page.inputValue("#vacances-debut");
  const finParDefaut = await page.inputValue("#vacances-fin");
  await page.fill("#vacances-fin", "2000-01-01");
  await page.locator("#vacances-fin").dispatchEvent("change");
  assert.match(await texte(page, "#vacances-retour"), /date de fin doit venir après/);
  assert.equal(await page.isDisabled("#vacances-suivant"), true);
  await page.fill("#vacances-fin", debut.replace(/^(\d{4})/, (a) => String(Number(a) + 1)).slice(0, 4) + debut.slice(4));
  await page.locator("#vacances-fin").dispatchEvent("change");
  assert.match(await texte(page, "#vacances-retour"), /120 jours au plus/);
  await page.fill("#vacances-fin", finParDefaut);
  await page.locator("#vacances-fin").dispatchEvent("change");
  assert.equal(await page.isDisabled("#vacances-suivant"), false);
  await page.fill("#vacances-nom", "Mon été");
  await page.click("#vacances-suivant");

  // Diagnostic court : un QCM par notion ; Pythagore réussi sort du planning, le reste « je ne sais pas encore ».
  await page.locator("#vacances-diagnostic:not([hidden])").waitFor();
  assert.equal(await page.locator(".vacances-question").count(), 3);
  await page.locator('[data-diagnostic="pythagore"] label', { hasText: "le côté opposé à l'angle droit" }).click();
  await page.locator('[data-diagnostic="fractions"] label', { hasText: "Je ne sais pas encore" }).click();
  await page.locator('[data-diagnostic="thales"] label', { hasText: "le triangle soit rectangle" }).click();
  await page.click("#vacances-suivant");

  // Planning : séance du jour = première notion restante, dans l'ordre d'apprentissage, avec la journée type.
  await page.locator("#lecture-cahier[open]").waitFor();
  assert.match(await texte(page, "#lecture-corps"), /1 notion\(s\) déjà acquise\(s\)/);
  const planning = page.locator(".planning-vacances");
  assert.equal(await planning.getAttribute("data-planning"), "en-cours");
  assert.match(await planning.textContent(), /0 \/ 2 notion\(s\) travaillée\(s\)/);
  assert.match(await planning.textContent(), /Notion du jour : Les fractions/);
  assert.equal(await planning.locator(".vacances-etapes li").count(), 5, "révision, notion, manipulation, exercices, mini-bilan");
  assert.match(await planning.textContent(), /un jour manqué décale simplement la suite, sans pénalité/);
  await planning.locator("[data-vacances-terminer=fractions]").click();
  await page.locator(".planning-vacances .vacances-jours").waitFor();
  assert.match(await texte(page, "#lecture-corps"), /Journée terminée, bravo/);
  assert.match(await texte(page, ".planning-vacances"), /Séance du jour terminée/);
  assert.match(await texte(page, ".planning-vacances .vacances-jours li:first-child"), /Le théorème de Thalès/, "la suite commence demain");
  assert.match(await texte(page, ".planning-vacances .vacances-jours li:nth-child(2)"), /Révision/, "puis des journées de révision");
  const cahier = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:cahiers"))[0]);
  assert.equal(cahier.titre, "Mon été");
  assert.deepEqual(cahier.plan.notions, ["fractions", "thales"]);
  assert.deepEqual(cahier.plan.acquises, ["pythagore"]);
  assert.deepEqual(Object.keys(cahier.plan.faites), ["fractions"]);
  await page.click("#fermer-lecture");
  assert.match(await texte(page, "#liste-cahiers .cahier-enregistre"), /1 \/ 2 notion\(s\) travaillée\(s\)/);
  await page.setViewportSize({ width: 360, height: 740 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("changer d'appareil (issue #189) : export dans un fichier, import sur un autre navigateur, fichier invalide refusé", async () => {
  const { readFile: lire } = await import("node:fs/promises");
  // Appareil 1 : une notion ouverte, puis export.
  const premier = await demarrer();
  await choisirPseudo(premier.page, "Nina");
  await catalogueCharge(premier.page);
  await premier.page.locator("#suggestion button").click();
  await premier.page.locator("#bulle-lab[open][data-notion=trigo-cercle]").waitFor();
  await premier.page.click("#fermer-bulle");
  await premier.page.click(".barre-laterale [data-nav=progression]");
  await premier.page.click("#fichier-titre");
  const [telechargement] = await Promise.all([premier.page.waitForEvent("download"), premier.page.click("#exporter-progression")]);
  assert.match(telechargement.suggestedFilename(), /^kermiclab-progression-\d{4}-\d{2}-\d{2}\.json$/);
  // Le fichier téléchargé disparaît avec le contexte du navigateur : on garde son contenu.
  const octets = await lire(await telechargement.path());
  const fichier = JSON.parse(octets.toString("utf8"));
  assert.equal(fichier.format, "kermiclab-progression");
  assert.equal(fichier.donnees.pseudo, "Nina");
  assert.deepEqual(fichier.donnees.progression.notions, ["trigo-cercle"]);
  assert.match(await texte(premier.page, "#fichier-etat"), /Fichier enregistré/);
  assert.deepEqual(premier.erreurs, []);
  await premier.contexte.close();

  // Appareil 2 : un autre élève de passage, puis import du fichier.
  const second = await demarrer();
  const { page } = second;
  await choisirPseudo(page, "Zoé");
  await catalogueCharge(page);
  await page.click(".barre-laterale [data-nav=progression]");
  await page.click("#fichier-titre");
  await page.setInputFiles("#importer-progression", { name: "faux.json", mimeType: "application/json", buffer: Buffer.from('{"format":"autre"}') });
  await page.locator("#fichier-etat", { hasText: "pas une sauvegarde" }).waitFor();
  assert.equal(await page.locator("#confirmer-import").isVisible(), false, "rien à confirmer pour un fichier refusé");
  await page.setInputFiles("#importer-progression", { name: telechargement.suggestedFilename(), mimeType: "application/json", buffer: octets });
  await page.locator("#fichier-etat", { hasText: "prêt" }).waitFor();
  assert.equal(await page.evaluate(() => sessionStorage.getItem("kermiclab:pseudo")), "Zoé", "rien n'est remplacé avant la confirmation");
  await Promise.all([page.waitForEvent("load"), page.click("#confirmer-import")]);
  // Rechargée sur l'écran Progression : la progression importée est relue par chaque module.
  await page.locator(".barre-laterale [data-profil=pseudo]", { hasText: "Nina" }).waitFor();
  assert.equal(await page.locator("#dialogue-pseudo").evaluate((d) => d.open), false);
  assert.equal(await texte(page, ".barre-laterale [data-profil=pseudo]"), "Nina");
  assert.deepEqual(JSON.parse(await page.evaluate(() => sessionStorage.getItem("kermiclab:progression"))).notions, ["trigo-cercle"]);
  assert.deepEqual(second.erreurs, []);
  await second.contexte.close();
});

test("reprise : une progression d'une version précédente est proposée à la mémorisation", async () => {
  const ancienne = { questions: 3, xp: 30, notions: [], serie: 1, serieMax: 2, dernierJour: "2026-01-01", badges: ["premier-pas"] };
  const { page, contexte, erreurs } = await demarrer({}, (p) => p.addInitScript((a) => {
    try { if (!sessionStorage.getItem("init")) { localStorage.setItem("kermiclab:progression", JSON.stringify(a)); sessionStorage.setItem("init", "1"); } } catch { /* iframe sandboxée */ }
  }, ancienne));
  await page.locator("#choisir-pseudo").click();
  await page.locator("#dialogue-pseudo[open]").waitFor();
  assert.equal(await page.locator("#pseudo-reprise").isVisible(), true);
  assert.equal(await page.isChecked("#pseudo-memoriser"), true);
  await page.fill("#pseudo", "Yanis");
  await page.click("#formulaire-pseudo button[type=submit]");
  await page.locator("#dialogue-pseudo").waitFor({ state: "hidden" });
  assert.equal((await contexte.cookies())[0]?.name, "kermiclab_memoire");
  await page.click(".barre-laterale [data-nav=progression]");
  assert.equal(await texte(page, '[data-compteur="statQuestions"] dd'), "3", "progression d'une version précédente conservée");
  assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem("kermiclab:progression"))).questions, 3);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("thème : bascule clair/sombre mémorisée comme préférence d'affichage", async () => {
  const { page, contexte } = await demarrer({ colorScheme: "light" });
  await choisirPseudo(page, "Zoé");
  assert.equal(await page.getAttribute("#bascule-theme", "aria-pressed"), "false");
  await page.click("#bascule-theme");
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  assert.equal(await page.getAttribute("#bascule-theme", "aria-label"), "Activer le mode clair");
  await page.reload();
  await catalogueCharge(page);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  await contexte.close();
});

test("mobile : navigation inférieure, mini-lab utilisable dans Labs, aucun défilement horizontal", async () => {
  const { page, contexte, erreurs } = await demarrer({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await choisirPseudo(page, "Inès");
  assert.equal(await page.locator(".barre-laterale").isVisible(), false);
  assert.equal(await page.locator(".nav-mobile").isVisible(), true);
  assert.equal(await page.locator("#suggestion").isVisible(), true);
  await page.click(".nav-mobile [data-nav=labs]");
  await page.click("[aria-controls=minilab]");
  await page.locator("#angle-minilab").fill("90");
  assert.equal(await texte(page, '#minilab [data-sortie="sin"]'), "1,000");
  assert.equal(await texte(page, '#minilab [data-sortie="cos"]'), "0,000");
  assert.equal(await texte(page, '#minilab [data-sortie="rad"]'), "π/2 rad");
  // L'avatar « Mon espace » ouvre la vue Profil ; ses filtres mènent aux autres vues (ADR 0039).
  await page.click(".profil-mobile");
  await page.locator("#profil").waitFor();
  assert.equal(new URL(page.url()).hash, "#profil");
  assert.equal(await texte(page, "#configuration-titre"), "Configuration");
  assert.match(await texte(page, "#profil .identite-textes"), /Inès/, "l'identité reste lisible sur mobile");
  // « À propos » regroupe ce qui parle du site ; l'avatar mobile ramène à l'écran Profil.
  await page.click("#profil [data-nav=apropos]");
  await page.locator("#apropos").waitFor();
  assert.equal(await texte(page, "#salut"), "À propos");
  assert.equal(await page.locator("#apropos .lien-profil", { hasText: "Feuille de route" }).isVisible(), true);
  assert.equal(await page.locator(".profil-mobile").getAttribute("aria-current"), "page", "À propos est un sous-écran de Profil : l'avatar « Mon espace » est la page courante");
  await page.click(".profil-mobile");
  await page.locator("#profil").waitFor();
  assert.equal(await page.locator("#profil-pseudo").isVisible(), true);
  await page.click(".nav-mobile [data-nav=accueil]");
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(debord <= 0, `déborde de ${debord}px`);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
test("bulle : les pages ouvertes depuis le tableau de bord s'affichent par-dessus, hors du fil du chat", async () => {
  const { page, contexte, erreurs } = await demarrer();
  await choisirPseudo(page, "Bao");
  await page.locator("#suggestion button").click();
  const bulle = page.locator("#bulle-lab");
  await page.frameLocator("#bulle-cadre").locator("[role=tab]").first().waitFor();
  assert.equal(await texte(page, "#bulle-titre"), "Le cercle trigonométrique");
  assert.equal(await texte(page, "#bulle-contexte"), "Maths · Seconde");
  // « Agrandir » occupe tout l'écran sans ouvrir d'onglet.
  assert.equal(await page.locator("#bulle-plein-ecran").evaluate((n) => n.tagName), "BUTTON");
  await page.click("#bulle-plein-ecran");
  assert.equal(await page.locator("#bulle-lab.agrandie").count(), 1);
  assert.equal(await page.getAttribute("#bulle-plein-ecran", "aria-pressed"), "true");
  assert.equal(contexte.pages().length, 1, "aucun nouvel onglet");
  assert.equal(await page.getAttribute("#bulle-cadre", "sandbox"), "allow-scripts allow-popups allow-popups-to-escape-sandbox");
  assert.equal(await page.locator("#fil li[data-maquette]").count(), 0, "rien n'est ajouté au fil du chat");
  // Fermer décharge la page ; « Rouvrir la page » la rouvre dans la bulle.
  await page.keyboard.press("Escape");
  await bulle.waitFor({ state: "hidden" });
  await page.waitForFunction(() => !document.querySelector("#bulle-cadre").hasAttribute("src"));
  await page.locator("#reprendre button").click();
  await page.locator("#bulle-lab[open][data-notion=trigo-cercle]").waitFor();
  // « Poser une question » ferme la bulle et place le curseur dans le chat.
  await page.click("#bulle-question");
  await bulle.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement.id === "question");
  assert.equal(await page.evaluate(() => document.activeElement.id), "question");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("bulle mobile : plein écran, sans débordement", async () => {
  const { page, contexte, erreurs } = await demarrer({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await choisirPseudo(page, "Lou");
  await page.locator("#suggestion button").click();
  await page.frameLocator("#bulle-cadre").locator("[role=tab]").first().waitFor();
  // Taille de mise en page (sans l'échelle de l'animation d'ouverture).
  assert.deepEqual(await page.locator("#bulle-lab").evaluate((d) => [d.offsetWidth, d.offsetHeight]), [360, 740]);
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(debord <= 0, `déborde de ${debord}px`);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("rétention (ADR 0050, lot E3) : micro-quiz J+1 depuis Mon cap, sans le défi du jour ; radar et passeport", async () => {
  // Pythagore validée hier : son jalon J+1 est dû aujourd'hui.
  const { page, contexte, erreurs } = await demarrer({}, (p) => p.addInitScript(() => {
    try {
      const jour = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
      if (sessionStorage.getItem("kermiclab:evenements")) return;
      sessionStorage.setItem("kermiclab:evenements", JSON.stringify({ v: 1, notions: { pythagore: {
        version: "1.1.0", ouvertures: 2, dernierJour: jour(-1), termine: true, validations: 1, derniereValidation: jour(-1),
        exercices: { "app-1": { reponses: 1, reussi: true, indice: 0, apresIndice: false } } } } }));
    } catch { /* iframe sandboxée */ }
  }));
  await choisirPseudo(page, "Sam");
  await catalogueCharge(page);
  const ligne = page.locator('#mon-cap [data-cap="micro-quiz"]');
  await ligne.waitFor();
  assert.match(await ligne.evaluate((b) => b.closest("li").textContent), /Micro-quiz : 1 question/);
  await ligne.click();
  const question = page.locator("#defi .reponse").first();
  await question.waitFor();
  await question.click();
  await page.locator("#defi button", { hasText: "Voir mon résultat" }).click();
  await page.locator("#defi", { hasText: /reviendront au bon moment/ }).waitFor({ timeout: 10000 });
  const faits = await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:micro-quiz")));
  assert.deepEqual(Object.keys(faits), ["pythagore"]);
  assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem("kermiclab:progression")).defiJour ?? null), null, "le défi du jour reste disponible");
  await page.click(".barre-laterale [data-nav=progression]");
  const radar = page.locator("#bloc-radar");
  await radar.waitFor();
  assert.match(await radar.textContent(), /Maths[\s\S]*1 \/ \d+ acquise/);
  await page.click("#ouvrir-passeport");
  const passeport = page.locator("#passeport[open]");
  await passeport.waitFor();
  assert.match(await passeport.textContent(), /Le théorème de Pythagore — validée 1 fois/);
  assert.match(await passeport.textContent(), /Mon bilan[^]*Niveau \d+ · \d+ XP/, "export bilan (branche F)");
  await capturer(page, "passeport");
  await page.click("#fermer-passeport");
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("accessibilité (ADR 0050, branche A) : boussole d'accueil, lecture facilitée et lecteur vocal du navigateur", async () => {
  const { page, contexte, erreurs } = await demarrer({}, (p) => p.addInitScript(() => {
    // Synthèse vocale simulée : on vérifie qu'elle est appelée avec le texte de Lia, rien n'est envoyé.
    globalThis.__lus = [];
    Object.defineProperty(globalThis, "speechSynthesis", { configurable: true, value: { speak: (u) => { globalThis.__lus.push(u.text); }, cancel() {} } });
    globalThis.SpeechSynthesisUtterance = class extends EventTarget { constructor(text) { super(); this.text = text; } };
  }));
  await choisirPseudo(page, "Sam");
  await catalogueCharge(page);
  const boussole = page.locator("#boussole");
  await boussole.waitFor();
  await page.selectOption("#boussole-objectif", "metiers");
  await page.check("#boussole-lecture");
  await page.check("#boussole-vocal");
  await page.click("#formulaire-boussole button[type=submit]");
  assert.equal(await boussole.isHidden(), true, "la boussole ne revient pas une fois remplie");
  assert.equal(await page.evaluate(() => document.documentElement.hasAttribute("data-lecture-facilitee")), true);
  assert.match(await page.locator('#mon-cap [data-cap="objectif"]').evaluate((b) => b.closest("li").textContent), /découvrir des métiers/);
  await capturer(page, "accueil-boussole-lecture-facilitee");
  await page.click("#ouvrir-discussions");
  await page.fill("#question-accueil", "bonjour");
  await page.press("#question-accueil", "Enter");
  const ecouter = page.locator("#fil .ecouter").last();
  await ecouter.waitFor();
  await ecouter.click();
  assert.equal(await page.evaluate(() => globalThis.__lus.length), 1);
  await page.click(".barre-laterale .profil-carte[data-action=profil]");
  assert.equal(await page.isChecked("#lecture-facilitee"), true);
  await page.uncheck("#lecture-facilitee");
  assert.equal(await page.evaluate(() => document.documentElement.hasAttribute("data-lecture-facilitee")), false);
  assert.deepEqual(erreurs, []);
  await contexte.close();
});

test("hub Lia & 12 univers (ADR 0050, lot G) puis onglet Discussions (§8) : 12 accès réels, équipe disponible, 360 px", async () => {
  const { page, contexte, erreurs } = await demarrer({}, null, { lia: true });
  await choisirPseudo(page, "Léa");
  await catalogueCharge(page);
  const grille = page.locator("#univers-grille .univers");
  const detailsUnivers = page.locator("#univers-accueil details");
  await detailsUnivers.waitFor();
  if (!await detailsUnivers.evaluate((d) => d.open)) await page.locator("#univers-accueil summary").click();
  await grille.first().waitFor();
  assert.equal(await grille.count(), 12);
  assert.deepEqual(await grille.evaluateAll((l) => l.map((b) => b.dataset.univers)),
    ["accueil", "professeurs", "education", "cahiers", "harness", "labs", "metiers", "defis", "jeux", "progression", "espaces", "gouvernance"]);
  // La question à Lia a quitté l'accueil pour l'onglet Discussions, ouvert par l'entrée « Discuter avec Lia ».
  assert.equal(await page.locator("#question-accueil").isVisible(), false);
  await capturer(page, "accueil-hub-1280", { pleinePage: true });
  await page.click("#ouvrir-discussions");
  assert.equal(new URL(page.url()).hash, "#conversations");
  await page.waitForFunction(() => document.activeElement?.id === "question-accueil");
  assert.equal(await page.locator(".nav .nav-bouton[data-nav-id=discussions]").getAttribute("aria-current"), "page");
  // L'équipe disponible : les 6 agents conversationnels actifs et le groupe des professeurs ; une puce insère la mention.
  assert.deepEqual(await page.locator("#hub-equipe [data-hub-mention]").evaluateAll((l) => l.map((b) => b.dataset.hubMention)),
    ["lia", "metiers", "orientation", "conseiller-dys", "epi", "tuteur-labs", "professeurs"]);
  await page.locator("#hub-lia-titre").click();
  await page.locator("#hub-equipe [data-hub-mention=professeurs]").click();
  assert.match(await page.inputValue("#question-accueil"), /^@professeurs /);
  await capturer(page, "discussions-1280", { pleinePage: true });
  // Mode immersif (ADR 0050 §9) : Clara à son image, saisie adressée à elle, présentation sans modèle.
  await page.fill("#question-accueil", "");
  await page.locator("#hub-equipe [data-hub-mention=orientation]").click();
  const vue = page.locator("#agent-immersif");
  await vue.waitFor({ state: "visible" });
  assert.match(await vue.textContent(), /Clara/);
  assert.match(await page.inputValue("#question-accueil"), /^@orientation $/);
  assert.match(await page.getAttribute("#question-accueil", "placeholder"), /Écris à Clara/);
  await vue.locator("[data-question-agent]", { hasText: "Qui es-tu ?" }).click();
  const presentation = page.locator("#fil .message.agent-orientation").last();
  await presentation.waitFor();
  assert.match(await presentation.textContent(), /Je suis Clara[^]*programme, pas une personne/);
  await capturer(page, "discussions-immersion-1280", { pleinePage: true });
  // Sans IA (non connectée, IA désactivée) : la vraie raison et l'écran qui la règle, plus de « bientôt ».
  await page.fill("#question-accueil", "@orientation j'aime la nature, des pistes ?");
  await page.press("#question-accueil", "Enter");
  const note = page.locator("#fil .note-equipe").last();
  await note.waitFor();
  assert.match(await note.textContent(), /l'IA est désactivée sur cet appareil/);
  assert.doesNotMatch(await note.textContent(), /bientôt/);
  assert.equal(await note.locator("[data-nav=profil]").count(), 1);
  await page.click("#quitter-immersion");
  assert.equal(await vue.isHidden(), true);
  // Un univers mène à son écran réel.
  await page.click(".barre-laterale nav [data-nav=accueil]");
  await page.click("#univers-grille [data-univers=metiers]");
  await page.locator("#metiers:not([hidden]), [data-ecrans=metiers]:not([hidden])").first().waitFor();
  assert.equal(new URL(page.url()).hash, "#metiers");
  await page.goto(`${serveur.url}/#accueil`);
  await page.setViewportSize({ width: 360, height: 800 });
  await detailsUnivers.waitFor();
  if (!await detailsUnivers.evaluate((d) => d.open)) await page.locator("#univers-accueil summary").click();
  await grille.first().waitFor();
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(largeur <= 360, `pas de défilement horizontal à 360 px (${largeur})`);
  await capturer(page, "accueil-hub-360", { pleinePage: true });
  await page.goto(`${serveur.url}/#conversations`);
  await page.locator("#question-accueil").waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, "Discussions sans défilement horizontal à 360 px");
  await capturer(page, "discussions-360", { pleinePage: true });
  assert.deepEqual(erreurs, []);
  await contexte.close();
});
