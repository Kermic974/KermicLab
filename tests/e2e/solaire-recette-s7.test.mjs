import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { navigateur, ouvrir, racine } from "./outils.mjs";
import { schemasEvaluation } from "../evaluation-fixtures.mjs";
import { lireMetaHtml } from "../../scripts/lib/catalogue.mjs";
import { preparerRecetteSolaireS7 } from "../../scripts/lib/solaire-recette-s7.mjs";
import { creerLecteurSources } from "../../scripts/lib/experiences-sources.mjs";

const origine = "https://recette.example.invalid";
const url = origine + "/recette-s7/systeme-solaire/";
const jour = "2026-11-24";
let nav, sources;
before(async () => {
  sources = await preparerRecetteSolaireS7(origine, jour);
  nav = await navigateur();
});
after(async () => { await nav?.close(); });

async function exercerLab(avecPont) {
  const { page, contexte, erreurs } = await ouvrir(nav, url, { audience: null,
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  try {
    const requetes = [];
    await page.route("**/*", route => {
      const requete = route.request();
      requetes.push([requete.method(), requete.url(), requete.postData()]);
      return requete.url() === url ? route.fulfill({ contentType: "text/html", body: avecPont ? sources.recette : sources.publicV0 }) : route.abort();
    });
    await contexte.addInitScript(() => {
      window.messagesRecus = [];
      window.addEventListener("message", e => window.messagesRecus.push(e.data));
    });
    await page.goto(url);
    assert.equal(await page.evaluate(() => typeof window.recetteS7), avecPont ? "object" : "undefined");
    await page.locator("#onglet-explication").press("ArrowRight");
    assert.equal(await page.locator("#onglet-application").getAttribute("aria-selected"), "true");
    await page.locator("#onglet-application").press("ArrowRight");
    assert.equal(await page.getByRole("tab", { name: "Mission" }).getAttribute("aria-selected"), "true");
    const quiz = page.locator("#quiz");
    const bouton = name => quiz.getByRole("button", { name, exact: true });
    const relever = () => avecPont ? page.evaluate(() => window.recetteS7.relever()) : [];
    const choisir = async (reponse, suivante = "Question suivante") => {
      await bouton(reponse).press("Enter");
      const retour = await quiz.locator(".note").textContent();
      assert.equal(await page.evaluate(() => window.innerWidth === 360 &&
        document.documentElement.scrollWidth <= window.innerWidth), true, "le quiz et son feedback tiennent à 360 px");
      await bouton(suivante).press("Enter");
      return retour;
    };
    const retours = [], scores = [], journaux = [];
    for (const reponse of ["Le Soleil s'éteint la nuit", "La Terre tourne sur elle-même"]) {
      retours.push(await choisir("8"), await choisir("Une orbite"));
      assert.deepEqual(await relever(), journaux, "les deux premières questions restent hors de S7");
      retours.push(await choisir(reponse));
      const apresJourNuit = await relever();
      retours.push(await choisir("Saturne"), await choisir("une étoile", "Voir le score"));
      assert.deepEqual(await relever(), apresJourNuit, "les deux dernières questions restent hors de S7");
      journaux.push(...apresJourNuit.slice(journaux.length));
      scores.push(await quiz.locator("p").textContent());
      await bouton("Recommencer").press("Enter");
      assert.deepEqual(await relever(), journaux, "Recommencer conserve les résultats et attend une nouvelle réponse");
    }
    const navigateur = await page.evaluate(() => ({
      local: Object.entries(localStorage).sort(), session: Object.entries(sessionStorage), messages: window.messagesRecus
    }));
    assert.deepEqual(navigateur.session, []);
    assert.ok(navigateur.local.every(([cle]) => cle.startsWith("kermiclab:systeme-solaire:")), "seul le suivi V0 est stocké");
    assert.equal(JSON.parse(navigateur.local.find(([cle]) => cle.endsWith(":progression"))[1]).meilleur, 5);
    assert.deepEqual(navigateur.messages, []);
    assert.deepEqual(requetes, [["GET", url, null]]);
    assert.deepEqual(erreurs, []);
    return { retours, scores, navigateur, journaux };
  } finally { await contexte.close(); }
}

test("le vrai quiz solaire qualifie seulement Jour/nuit et ouvre une nouvelle tentative au prochain clic après Recommencer", async () => {
  const { id, version, langue, parentOrigin, ...meta } = lireMetaHtml(sources.recette);
  assert.equal(parentOrigin, origine);
  assert.deepEqual(lireMetaHtml(sources.publicV0), { ...meta, id, version, langue });
  const config = JSON.parse(sources.recette.match(/id="kermiclab-recette-s7">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(config.versionPage, { id, version, langue });
  assert.equal(config.jour, jour);
  assert.equal(config.liaisons.length, 1);
  const { journaux, ...recette } = await exercerLab(true);
  const { journaux: horsRecette, ...v0 } = await exercerLab(false);
  assert.deepEqual(horsRecette, []);
  assert.deepEqual(recette, v0);
  assert.deepEqual(recette.scores, ["4 / 5.", "5 / 5."]);
  const feedback = await creerLecteurSources(racine).source(config.liaisons[0].definition.criteria[0].feedback.source);
  assert.ok(recette.retours[2].endsWith(feedback) && recette.retours[7].endsWith(feedback));
  assert.equal(journaux.length, 2);
  assert.notEqual(journaux[0].attempt.id, journaux[1].attempt.id);
  for (const [i, journal] of journaux.entries()) {
    assert.equal(schemasEvaluation.get("journal")(journal), true);
    assert.deepEqual(journal.attempt.experience, { id: "experience.svt.systeme-solaire-quiz-jour-nuit", version: 1 });
    assert.deepEqual(journal.attempt.definition, { id: "evaluation.svt.systeme-solaire-quiz-jour-nuit", version: 1 });
    assert.equal(journal.attempt.origin, "local-session");
    const [observation, soumission, decision, cloture] = journal.events;
    assert.deepEqual(journal.events.map(e => e.recordType), ["observation", "submission", "decision", "closure"]);
    assert.equal(observation.responseState, "provided");
    assert.deepEqual(soumission.observations, [observation.id]);
    assert.deepEqual(decision.evidence, [observation.id]);
    assert.equal(decision.outcome, i === 0 ? "failure" : "success");
    assert.equal(decision.state, "confirmed");
    assert.equal(decision.replayability, "input-not-retained");
    assert.deepEqual(decision.diagnostic.matches, []);
    assert.equal(decision.score, undefined);
    assert.equal(cloture.reason, "completed");
    assert.doesNotMatch(JSON.stringify(journal), /Terre tourne|Soleil s'éteint|"(?:choix|value|answerText|choiceIndex)"/);
  }
});

test("le pont écarte une permutation des choix de Jour/nuit même si l'ancre est identique", async () => {
  const { page, contexte } = await ouvrir(nav, url, { audience: null });
  try {
    await page.route(url, route => route.fulfill({ contentType: "text/html", body: sources.recette }));
    await page.goto(url);
    const resultat = await page.evaluate(() => {
      const { liaisons: [{ prepare }] } = JSON.parse(document.getElementById("kermiclab-recette-s7").textContent);
      const questionModifiee = { ...prepare, choix: prepare.choix.toReversed() };
      try { window.recetteS7.reponse(questionModifiee, 0); }
      catch (e) { return { message: e.message, journaux: window.recetteS7.relever() }; }
      return null;
    });
    assert.match(resultat?.message ?? "", /incompatible avec la source S6/);
    assert.deepEqual(resultat.journaux, []);
  } finally { await contexte.close(); }
});
