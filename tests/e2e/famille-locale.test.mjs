import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { servir, navigateur, ouvrir, racine, simulerApiKermiclab, capturer } from "./outils.mjs";
import { gererApiCompteLocal } from "../../worker/src/compte-local.js";
import { gererApiFamille } from "../../worker/src/famille.js";
import { gererApiProfesseur } from "../../worker/src/professeur.js";
import { CATALOGUE } from "../../worker/src/generated/catalogue.js";
import { creerD1Complet } from "../helpers/d1-complet.mjs";

// Espace famille des comptes locaux (ADR 0029), de bout en bout : un compte solo invite son parent, le parent le
// rattache, lui assigne un cahier ; l'enfant passe le calibrage, son bilan arrive dans le tableau de bord du parent.
// Le vrai code du Worker répond (D1 en mémoire).
let serveur, nav, htmlMaquette, api, env;
before(async () => {
  serveur = await servir(`${racine}dist`);
  nav = await navigateur();
  htmlMaquette = await readFile(`${racine}catalogue/trigo-cercle/page.html`, "utf8");
  api = JSON.parse(await readFile(`${racine}dist/config.json`, "utf8")).apiUrl || serveur.url;
  env = { DB: creerD1Complet(), COMPTES_LOCAUX_SECRET: "f".repeat(40) };
});
after(async () => { await nav?.close(); await serveur?.fermer(); env?.DB.sqlite.close(); });

const cors = () => ({ "access-control-allow-origin": serveur.url, "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET, POST, PUT" });

async function appareil(pseudo) {
  const session = await ouvrir(nav, serveur.url, { locale: "fr-FR", viewport: { width: 1280, height: 900 } });
  const { page } = session;
  await simulerApiKermiclab(page, { origine: serveur.url, api, htmlMaquette, llmActif: false });
  const relayer = (traiter) => async (route) => {
    const r = route.request();
    if (r.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors() });
    const reponse = await traiter(new Request(r.url(), { method: r.method(), headers: r.headers(), body: r.postData() ?? undefined }));
    return route.fulfill({ status: reponse.status, headers: { ...Object.fromEntries(reponse.headers), ...cors() }, body: await reponse.text() });
  };
  await page.route(`${api}/api/compte-local/**`, relayer((req) => gererApiCompteLocal(req, env)));
  await page.route(`${api}/api/famille/**`, relayer((req) => gererApiFamille(req, env, { catalogue: CATALOGUE })));
  await page.route(`${api}/api/professeur/**`, relayer((req) => gererApiProfesseur(req, env, { catalogue: CATALOGUE })));
  await page.goto(serveur.url);
  await page.locator("#choisir-pseudo").click();
  await page.locator("#dialogue-pseudo[open]").waitFor();
  await page.fill("#pseudo", pseudo);
  await page.click("#formulaire-pseudo button[type=submit]");
  await page.locator("#dialogue-pseudo").waitFor({ state: "hidden" });
  return session;
}

async function creerCompteLie(page, identifiant, mdp) {
  await page.click(".barre-laterale .profil-carte[data-action=profil]");
  await page.click("#entree-compte");
  await page.locator("#compte-creation").waitFor();
  await page.fill("#compte-identifiant", identifiant);
  await page.fill("#compte-mdp", mdp);
  await page.fill("#compte-mdp2", mdp);
  await page.check("#liaison-creer-d1");
  await page.fill("#compte-courriel", "contact@example.test");
  await page.click("#formulaire-compte-creer button[type=submit]");
  await page.locator("#compte-ouvert").waitFor();
}

test("famille : invitation d'un compte solo, cahier assigné avec calibrage, bilan chez le parent", async () => {
  // L'enfant a déjà un compte solo, lié en ligne, et un peu de progression.
  const enfant = await appareil("Noé");
  await creerCompteLie(enfant.page, "noe.k", "Petit-Renard-42");
  await enfant.page.locator("#famille-compte-solo").waitFor();
  assert.match(await enfant.page.locator("#famille-compte-statut").textContent(), /solo/);
  await enfant.page.click("#famille-inviter");
  await enfant.page.locator("#famille-code-zone").waitFor();
  const code = (await enfant.page.locator("#famille-code").textContent()).trim();
  assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);

  // Le parent : compte lié, rôle parent attribué dans le back-office.
  const parent = await appareil("Papa");
  await creerCompteLie(parent.page, "papa.k", "Grand-Hibou-77");
  assert.equal(await parent.page.locator("#entree-espace-famille").isHidden(), true, "pas de rôle parent : pas d'Espace famille");
  const ids = env.DB.sqlite.prepare("SELECT id FROM comptes_locaux ORDER BY rowid").all().map((l) => l.id);
  env.DB.sqlite.prepare("INSERT INTO attributions_roles (type_compte, compte_id, role_id) VALUES ('compte-local', ?, 'parent')").run(ids[1]);
  await parent.page.reload();
  await parent.page.locator("#dialogue-pseudo").waitFor({ state: "hidden" }).catch(() => {});
  await parent.page.evaluate(() => { location.hash = "compte"; });
  await parent.page.locator("#famille-ouvrir-espace").waitFor();
  await parent.page.click("#famille-ouvrir-espace");
  await parent.page.locator("#ef-contenu").waitFor();
  assert.equal(await parent.page.locator("#ef-vide").isVisible(), true);

  // Rattachement par le code, avec prénom, tranche d'âge et consentement.
  await parent.page.click("#ef-ajout summary");
  await parent.page.fill("#ef-code", code.toLowerCase());
  await parent.page.fill("#ef-prenom", "Noé");
  await parent.page.check('input[name="ef-tranche"][value="11-14"]');
  await parent.page.click("#ef-ajouter-bouton");
  assert.match(await parent.page.locator("#ef-ajout-erreur").textContent(), /accord/i);
  await parent.page.check("#ef-consentement");
  await parent.page.click("#ef-ajouter-bouton");
  const carte = parent.page.locator(".ef-enfant").first();
  await carte.waitFor();
  assert.match(await carte.textContent(), /Noé/);
  assert.match(await carte.textContent(), /aucun bilan reçu/);

  // Lien familial et capacité de donner un accord Web sont distincts.
  const mdpParent = "Grand-Hibou-77";
  const gestion = carte.locator(".ef-gestion");
  await gestion.locator(":scope > summary").click();
  assert.equal(await gestion.locator('input[type="password"]').count(), 0, "pas de mot de passe dans le panneau");
  const autoriserWeb = gestion.locator('[data-ef-action="autoriser-web"]');
  const dialog = parent.page.locator("#ef-confirmation");
  await autoriserWeb.click();
  await dialog.waitFor();
  assert.equal(await dialog.locator('input[type="password"]').count(), 1);
  assert.match(await dialog.locator("h2").textContent(), /Noé/);
  assert.equal(await parent.page.locator(":focus").getAttribute("name"), "motDePasseParent");
  await parent.page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  assert.equal(await parent.page.locator(":focus").getAttribute("data-ef-action"), "autoriser-web");
  assert.equal(env.DB.sqlite.prepare("SELECT recherche_web FROM familles_liens").get().recherche_web, 0);

  await autoriserWeb.click();
  const champParent = dialog.locator('input[name="motDePasseParent"]');
  await champParent.fill("Mot-inexact-42");
  const refusMdp = parent.page.waitForResponse((r) => r.url().endsWith("/web-research") && r.request().method() === "PUT");
  await dialog.locator("button[type=submit]").click();
  assert.equal((await refusMdp).status(), 403);
  await dialog.getByRole("status").filter({ hasText: /mot de passe est incorrect/ }).waitFor();
  assert.equal(await champParent.inputValue(), "", "la confirmation refusée est effacée");
  await champParent.fill(mdpParent);
  await dialog.locator("button[type=submit]").click();
  await dialog.waitFor({ state: "detached" });
  await gestion.getByText(/Accord parental donné/).waitFor();

  env.DB.sqlite.prepare("UPDATE attributions_roles SET role_id='visiteur', niveau='parent' WHERE compte_id=?").run(ids[1]);
  await parent.page.click("#ef-actualiser");
  await gestion.getByText(/rattaché comme parent.*rôle/).waitFor();
  await gestion.locator('[data-ef-action="revoquer-web"]').click();
  await dialog.waitFor();
  assert.equal(await dialog.locator('input[type="password"]').count(), 0, "la révocation ne demande aucun mot de passe");
  await dialog.locator("button[type=submit]").click();
  await dialog.waitFor({ state: "detached" });
  await gestion.getByText(/Aucun accord parental actif/).waitFor();
  assert.equal(await autoriserWeb.count(), 0, "un parent rattaché sans attribution manuelle ne voit pas le bouton");
  assert.equal(await gestion.locator('input[type="password"]').count(), 0);
  env.DB.sqlite.prepare("UPDATE attributions_roles SET role_id='parent' WHERE compte_id=?").run(ids[1]);
  await parent.page.click("#ef-actualiser");
  await autoriserWeb.waitFor();
  await gestion.getByText("Mot de passe", { exact: true }).click();
  await gestion.locator('[data-ef-action="mot-de-passe"]').click();
  await dialog.waitFor();
  assert.equal(await dialog.locator('input[autocomplete="new-password"]').count(), 1);
  assert.equal(await dialog.locator('input[autocomplete="current-password"]').count(), 1);
  await dialog.getByRole("button", { name: "Annuler" }).click();
  await dialog.waitFor({ state: "detached" });

  // Cahier assigné (catalogue seul) : même constructeur, sans titre libre.
  await carte.locator("[data-ef-assigner]").click();
  await parent.page.locator("#constructeur-cahier[open]").waitFor();
  assert.equal(await parent.page.locator("#cahier-titre-zone").isHidden(), true);
  assert.match(await parent.page.locator("#cahier-famille-pour").textContent(), /Noé/);
  await parent.page.selectOption("#cahier-type-famille", "fiches");
  assert.match(await parent.page.locator("#constructeur-titre").textContent(), /Fiches de notes.*Noé/);
  await parent.page.selectOption("#cahier-type-famille", "exercices");
  await parent.page.locator('#cahier-notions input[value="fractions"]').check();
  await parent.page.locator('#cahier-notions input[value="pythagore"]').check();
  await parent.page.click("#construire-cahier");
  await parent.page.locator("#constructeur-cahier").waitFor({ state: "hidden" });
  await parent.page.locator(".ef-cahier").first().waitFor();
  assert.match(await parent.page.locator(".ef-cahier").first().textContent(), /à commencer/);

  // L'enfant : rechargement, le compte est rattaché, le cahier attend le calibrage.
  await enfant.page.reload();
  await enfant.page.evaluate(() => { location.hash = "compte"; });
  // Le statut provisoire « L'Espace famille n'est pas disponible » contient aussi « famille ».
  await enfant.page.locator("#famille-compte-statut", { hasText: /« Noé »/ }).waitFor();
  await enfant.page.evaluate(() => { location.hash = "cahiers"; });
  await enfant.page.locator("#cahiers-famille").waitFor();
  await enfant.page.click("[data-cahier-famille]");
  await enfant.page.locator("#calibrage-cahier[open]").waitFor();
  await enfant.page.click("#calibrage-valider");
  await enfant.page.locator("#lecture-cahier[open]").waitFor();
  await enfant.page.click("#fermer-lecture");

  // Le bilan de l'enfant arrive dans le tableau de bord du parent, avec le cahier en cours.
  await enfant.page.waitForFunction(() => true);
  await parent.page.waitForTimeout(300);
  await parent.page.click("#ef-actualiser");
  await parent.page.waitForFunction(() => /en cours/.test(document.querySelector(".ef-cahier")?.textContent ?? ""));
  assert.doesNotMatch(await carte.textContent(), /aucun bilan reçu/);
  assert.match(await parent.page.locator("#ef-chiffres").textContent(), /enfants/);
  await capturer(parent.page, "espace-famille", { pleinePage: true });

  // Évaluation de 5 questions donnée à toute la famille (ADR 0029 §8), puis tableau de bord.
  await parent.page.click("#ef-donner-activite");
  await parent.page.locator("#dialogue-activite[open]").waitFor();
  assert.equal(await parent.page.locator("#activite-cible").inputValue(), "famille");
  await parent.page.check('input[name="activite-type"][value="evaluation"]');
  await parent.page.fill("#activite-nb", "41");
  await parent.page.selectOption("#activite-matiere", "mathematiques");
  await parent.page.locator('#activite-notions input[value="fractions"]').check();
  await parent.page.click("#activite-valider");
  assert.match(await parent.page.locator("#activite-erreur").textContent(), /40/);
  await parent.page.fill("#activite-nb", "5");
  await parent.page.click("#activite-valider");
  await parent.page.locator("#dialogue-activite").waitFor({ state: "hidden" });
  await parent.page.locator("#ef-activites .activite-carte").first().waitFor();
  assert.match(await parent.page.locator("#ef-activites").textContent(), /Toute la famille/);
  assert.match(await parent.page.locator("#ef-activites").textContent(), /0 \/ 1/);

  // L'enfant passe l'évaluation : seul le score remonte.
  await enfant.page.reload();
  await enfant.page.evaluate(() => { location.hash = "accueil"; });
  await enfant.page.locator("#activites-eleve").waitFor();
  assert.match(await enfant.page.locator("#activites-eleve-titre").textContent(), /ta famille/);
  await enfant.page.click("[data-mon-activite]");
  await enfant.page.locator("#dialogue-quiz[open]").waitFor();
  const nb = await enfant.page.locator("#quiz-questions fieldset").count();
  assert.ok(nb >= 1 && nb <= 5, String(nb));
  for (let i = 0; i < nb; i++) await enfant.page.locator(`input[name="quiz-${i}"]`).first().check();
  await enfant.page.click("#quiz-valider");
  await enfant.page.waitForFunction(() => /sur \d+/.test(document.querySelector("#quiz-retour")?.textContent ?? ""));
  assert.doesNotMatch(await enfant.page.locator("#quiz-retour").textContent(), /non envoy/i);
  const resultat = env.DB.sqlite.prepare("SELECT * FROM familles_resultats").get();
  assert.equal(resultat.total, nb);
  assert.equal(resultat.termine, 1);

  await parent.page.click("#ef-actualiser");
  await parent.page.waitForFunction(() => /1 \/ 1/.test(document.querySelector("#ef-activites")?.textContent ?? ""));
  // Relecture (refonte S00, lot 1 ; migration 0019) : fermée, aucun bouton ; ouverte par le réglage, le parent accuse
  // la relecture du travail terminé et l'enfant la voit.
  assert.equal(await parent.page.locator("#ef-activites [data-activite-relire]").count(), 0);
  env.RELECTURES_ACTIVITES_ACTIVES = "true";
  await parent.page.click("#ef-actualiser");
  await parent.page.locator("#ef-activites [data-activite-relire]").first().waitFor({ state: "attached" });
  await parent.page.locator("#ef-activites .activite-carte summary").first().click();
  await parent.page.locator("#ef-activites [data-activite-relire]").first().click();
  await parent.page.waitForFunction(() => /relu le/.test(document.querySelector("#ef-activites")?.textContent ?? ""));
  assert.equal(env.DB.sqlite.prepare("SELECT count(*) AS n FROM relectures_activites WHERE origine = 'famille'").get().n, 1);
  await enfant.page.reload();
  await enfant.page.evaluate(() => { location.hash = "accueil"; });
  await enfant.page.waitForFunction(() => /relu par ta famille/.test(document.querySelector("#activites-eleve-liste")?.textContent ?? ""));
  delete env.RELECTURES_ACTIVITES_ACTIVES;

  // Réglages de l'enfant (refonte S00, lot 2 ; migration 0020) : fermés, aucune section ; ouverts par le réglage, le
  // parent choisit un nom d'affichage et le confort de lecture, que l'application applique au compte de l'enfant.
  assert.equal(await parent.page.locator(".ef-enfant .ef-reglages").count(), 0);
  env.REGLAGES_ENFANT_ACTIFS = "true";
  await parent.page.click("#ef-actualiser");
  const carteReglages = parent.page.locator(".ef-enfant").first();
  await carteReglages.locator(".ef-reglages").waitFor({ state: "attached" });
  if (!(await carteReglages.locator(".ef-gestion").evaluate((d) => d.open))) await carteReglages.locator(".ef-gestion > summary").click();
  await carteReglages.locator(".ef-reglages > summary").click();
  const preferences = carteReglages.locator("[data-ef-preferences]");
  await preferences.locator('input[name="alias"]').fill("Petit lutin");
  await preferences.locator('select[name="rythme"]').selectOption("20");
  await preferences.locator('select[name="mode"]').selectOption("alternance");
  await preferences.locator("button[type=submit]").click();
  await parent.page.waitForFunction(() => document.querySelector(".ef-enfant h4")?.textContent === "Petit lutin");
  assert.match(await carteReglages.locator(".famille-enfant-nom").textContent(), /Nom du profil : Noé/);
  assert.deepEqual({ ...env.DB.sqlite.prepare("SELECT alias, rythme, mode FROM familles_preferences").get() }, { alias: "Petit lutin", rythme: 20, mode: "alternance" });
  const confortLecture = carteReglages.locator("[data-ef-confort]");
  await confortLecture.locator('select[name="texte"]').selectOption("tres-grand");
  await confortLecture.locator('input[name="contraste"]').check();
  await confortLecture.locator('input[name="animations"]').check();
  assert.equal(await confortLecture.locator(".ef-apercu-lecture").getAttribute("data-apercu-texte"), "tres-grand");
  await confortLecture.locator("button[type=submit]").click();
  await parent.page.waitForFunction(() => document.querySelector("[data-ef-confort]")?.dataset.revision === "1");
  assert.deepEqual({ ...env.DB.sqlite.prepare("SELECT texte, contraste, animations, ia FROM familles_controles").get() }, { texte: "tres-grand", contraste: 1, animations: 1, ia: 0 });
  assert.equal(await parent.page.evaluate(() => document.documentElement.dataset.confortTexte ?? null), null, "l'affichage du parent ne change pas");
  await capturer(parent.page, "espace-famille-reglages-enfant");
  await enfant.page.reload();
  await enfant.page.waitForFunction(() => document.documentElement.dataset.confortTexte === "tres-grand");
  assert.deepEqual(await enfant.page.evaluate(() => [document.documentElement.dataset.confortContraste, document.documentElement.dataset.confortAnimations]), ["renforce", "reduites"]);
  await capturer(enfant.page, "famille-confort-de-lecture-enfant");
  // Refermés, les réglages ne s'appliquent plus et la carte reprend le prénom du profil.
  delete env.REGLAGES_ENFANT_ACTIFS;
  await enfant.page.reload();
  await enfant.page.waitForFunction(() => /Noé/.test(document.querySelector("#famille-compte-statut")?.textContent ?? ""));
  assert.equal(await enfant.page.evaluate(() => document.documentElement.dataset.confortTexte ?? null), null);
  await parent.page.click("#ef-actualiser");
  await parent.page.waitForFunction(() => document.querySelector(".ef-enfant h4")?.textContent === "Noé");

  assert.match(await parent.page.locator("#ef-engagement").textContent(), /enfants actifs/);
  assert.match(await parent.page.locator("#ef-comparatif").textContent(), /Noé/);
  assert.match(await parent.page.locator("#ef-performance").textContent(), /\d+ %/);
  // Le second parcours visible dans l'UI (Donner une activité → Cahier) attribue le même objet serveur.
  await parent.page.click("#ef-donner-activite");
  await parent.page.selectOption("#activite-cible", { label: "Noé" });
  await parent.page.check('input[name="activite-type"][value="cahier"]');
  await parent.page.selectOption("#activite-matiere", "mathematiques");
  await parent.page.locator('#activite-notions input[value="fractions"]').check();
  await parent.page.click("#activite-valider");
  await parent.page.locator("#dialogue-activite").waitFor({ state: "hidden" });
  await parent.page.waitForFunction(() => [...document.querySelectorAll(".ef-enfant .ef-cahier")].some((e) => /à commencer/.test(e.textContent ?? "")));
  await capturer(parent.page, "espace-famille-tableau-de-bord", { pleinePage: true });
  // Lot 6 (ADR 0039) : pastille à l'initiale de l'enfant sur sa carte.
  assert.equal(await parent.page.locator('#espace-famille .ef-enfant .pastille-initiale').first().textContent(), "N");

  // Progression (ADR 0039, lot 3) : le parent passe de sa progression à celle de Noé, en lecture seule.
  await parent.page.evaluate(() => { location.hash = "progression"; });
  const choix = parent.page.locator("#progression-compte-choix");
  await parent.page.locator("#progression-compte").waitFor({ state: "visible" });
  assert.deepEqual(await choix.locator("optgroup").evaluateAll((g) => g.map((x) => x.label)), ["Ma famille"]);
  await choix.selectOption({ label: "Noé" });
  await parent.page.locator("#progression-suivie").waitFor();
  assert.equal(await parent.page.locator("#salut").textContent(), "Progression de Noé");
  assert.match(await parent.page.locator("#progression-suivie-cadre").textContent(), /Toutes les matières/);
  assert.ok((await parent.page.locator("#progression-suivie-chiffres dt").allTextContents()).includes("Badges"), "les badges remontent à la famille");
  await parent.page.click("#progression-ouvrir-suivi");
  await parent.page.locator("#espace-famille").waitFor({ state: "visible" });

  // Lot 9 (ADR 0039) : menu « Mes espaces » de la barre, avec l'Espace famille, chaque enfant et les actions.
  const menu = parent.page.locator("#nav-espaces");
  await menu.click();
  const raccourciNoe = parent.page.locator("#menu-espaces [data-espace-compte]");
  await raccourciNoe.first().waitFor();
  assert.deepEqual(await parent.page.locator("#menu-espaces .menu-espaces-titre").allTextContents(), ["Famille"]);
  assert.deepEqual(await raccourciNoe.evaluateAll((l) => l.map((b) => b.getAttribute("aria-label"))), ["Progression de Noé"]);
  assert.equal(await parent.page.locator('#menu-espaces [data-nav="espace-famille"]').getAttribute("aria-current"), "page");
  assert.equal(await parent.page.evaluate(() => document.activeElement.closest("#menu-espaces") !== null), true, "le focus entre dans le menu");
  await capturer(parent.page, "menu-mes-espaces");
  await parent.page.keyboard.press("Escape");
  assert.equal(await parent.page.locator("#menu-espaces").isHidden(), true, "Échap referme le menu");
  assert.equal(await parent.page.evaluate(() => document.activeElement.id), "nav-espaces", "le focus revient au bouton");
  assert.equal(await parent.page.locator("#navigation-personnelle").isVisible(), false, "l'Espace famille est seul dans son espace");
  await menu.click();
  await raccourciNoe.first().click();
  await parent.page.locator("#progression-suivie").waitFor();
  assert.equal(await parent.page.locator("#salut").textContent(), "Progression de Noé");
  await menu.click();
  await parent.page.click('#menu-espaces [data-espace-action="ajouter-enfant"]');
  await parent.page.locator("#ef-formulaire-ajout").waitFor({ state: "visible" });
  assert.equal(new URL(parent.page.url()).hash, "#espace-famille");
  await parent.page.locator("#ef-ajout summary").click();
  assert.equal(await parent.page.locator("#ef-ajout").getAttribute("open"), null);

  // Deux enfants et des travaux scolaires distincts pour vérifier la sélection multiple.
  const db = env.DB.sqlite;
  const lien = db.prepare("SELECT * FROM familles_liens").get();
  db.prepare("INSERT INTO familles_liens (enfant_id, parent_id, prenom, tranche_age, consentement_version, origine) VALUES ('enfant-test-2', ?, 'Lila', '11-14', 'v1', 'creation')").run(lien.parent_id);
  db.prepare("INSERT INTO professeurs_profils (compte_id, nom_affiche, matieres, niveaux) VALUES ('prof-test', 'Prof Test', '[]', '[]')").run();
  for (const [id, nom] of [[lien.enfant_id, 'Fractions de Noé'], ['enfant-test-2', 'Calcul de Lila']]) {
    db.prepare("INSERT INTO professeurs_eleves (prof_id, eleve_id, pseudo, accord_version) VALUES ('prof-test', ?, 'Pseudo', 'v1')").run(id);
    db.prepare("INSERT INTO professeurs_activites (id, prof_id, type, eleve_id, parametres) VALUES (?, 'prof-test', 'defi', ?, ?)").run('travail-'+id, id, JSON.stringify({ libelle: nom, notions: ['fractions'] }));
  }
  await parent.page.click("#ef-actualiser");
  await parent.page.locator("#ef-selection-enfants input").nth(1).waitFor();
  assert.match(await parent.page.locator("#ef-professeurs").textContent(), /Fractions de Noé/);
  assert.match(await parent.page.locator("#ef-professeurs").textContent(), /Calcul de Lila/);
  await capturer(parent.page, "ma-famille-professeurs", { pleinePage: true });
  await parent.page.locator("#ef-selection-enfants input").nth(1).uncheck();
  assert.doesNotMatch(await parent.page.locator("#ef-professeurs").textContent(), /Lila/);
  assert.match(await parent.page.locator("#ef-professeurs").textContent(), /Noé/);

  // View as filtre le suivi sans changer de session et conserve la sélection à l’actualisation.
  const selection = parent.page.locator("#ef-selection-enfants input").first();
  assert.equal(await selection.isChecked(), true);
  await selection.uncheck();
  assert.equal(await parent.page.locator("#ef-selection-vide").isVisible(), true);
  assert.equal(await parent.page.locator("#ef-enfants > article").count(), 0);
  assert.doesNotMatch(await parent.page.locator("#ef-comparatif tbody").textContent(), /Noé/);
  assert.equal(await parent.page.locator("#ef-activites > article").count(), 0);
  await parent.page.click("#ef-actualiser");
  await parent.page.waitForFunction(() => document.querySelector("#ef-etat").textContent === "");
  assert.equal(await selection.isChecked(), false);
  await selection.check();
  assert.match(await parent.page.locator("#ef-comparatif tbody").textContent(), /Noé/);
  assert.match(await parent.page.locator("#ef-professeurs-titre").textContent(), /Donné par Professeur/);

  // Rien de ce qui est stocké ne contient le pseudo de l'enfant ni son identifiant.
  const bilan = env.DB.sqlite.prepare("SELECT bilan FROM familles_bilans").get().bilan;
  assert.equal(/Noé|noe\.k/.test(bilan), false);
  assert.deepEqual(enfant.erreurs, []);
  assert.equal(parent.erreurs.length, 1, "seul le refus de confirmation attendu est signalé par Chromium");
  assert.match(parent.erreurs[0], /status of 403/);
  await enfant.contexte.close();
  await parent.contexte.close();
});
