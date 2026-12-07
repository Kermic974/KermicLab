import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { navigateur, ouvrir, racine, servir } from "./outils.mjs";
import { appliquerCsp, lireFrontMatter } from "../../scripts/lib/catalogue.mjs";
import { genererPage } from "../../scripts/lib/gabarit.mjs";
import { indexerDonneesJSON } from "../../scripts/lib/experiences-adaptateurs.mjs";
import { construirePagesRecetteGabaritS7, construirePagesRelectureMathematiquesS7, lierOrigineRecetteS7,
  preparerRecetteFicheS7 } from "../../scripts/lib/gabarit-recette-s7.mjs";
import { preparerRecetteGabaritS7 } from "../s7-recette.mjs";
import { schemasEvaluation } from "../evaluation-fixtures.mjs";

let nav, serveur, sources;
before(async () => {
  serveur = await servir(racine);
  nav = await navigateur();
  sources = await preparerRecetteGabaritS7(serveur.url);
});
after(async () => { await nav?.close(); await serveur?.fermer(); });

const id = "recette-s7";
const cle = `kermiclab:${id}:etoiles`;
const saisie = "SAISIE_PRIVEE_SYNTHETIQUE";
const htmlParent = (idModule, { isole = false } = {}) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><script>
window.messages = [];
const origineAttendue = ${isole ? '"null"' : "location.origin"};
const origineCible = ${isole ? '"*"' : "location.origin"};
window.addEventListener("message", e => {
  if (e.origin !== origineAttendue || e.source !== document.querySelector("iframe")?.contentWindow) return;
  window.messages.push(e.data);
  if (e.data.type === "kermiclab:evenements:pret") {
    e.source.postMessage({ type: "kermiclab:evenements:ecouter", v: 1, notion: ${JSON.stringify(idModule)} }, origineCible);
  }
  if (e.data.type === "kermiclab:trophees:pret") {
    e.source.postMessage({ type: "kermiclab:trophees:charger", module: ${JSON.stringify(idModule)}, etat: null }, origineCible);
  }
});
</script><iframe title="Exercices" src="/__s7-exercices"${isole ? ' sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"' : ""} style="width:100%;height:800px"></iframe>`;

async function exercerGabarit(avecPont) {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { audience: null, viewport: { width: 900, height: 900 } });
  try {
    const requetes = [];
    page.on("request", r => requetes.push({ url: r.url(), method: r.method(), data: r.postData() }));
    await contexte.addInitScript(cle => {
      if (localStorage.getItem(cle) === null) localStorage.setItem(cle, '["app-3"]');
    }, cle);
    await page.route("**/__s7-parent", r => r.fulfill({ contentType: "text/html", body: htmlParent(id) }));
    await page.route("**/__s7-exercices", r => r.fulfill({ contentType: "text/html", body: avecPont ? sources.recette : sources.publicV0 }));
    await page.goto(`${serveur.url}/__s7-parent`);
    await page.waitForFunction(() => window.messages.some(m => m.evenement === "demarre"));
    const cadre = page.frameLocator("iframe"), pageExercice = page.frames().find(f => f.url().endsWith("/__s7-exercices"));
    if (avecPont) await pageExercice.waitForFunction(() => Boolean(window.recetteS7));
    else assert.equal(await pageExercice.evaluate(() => typeof window.recetteS7), "undefined");
    await cadre.locator("#onglet-application").click();
    assert.equal(await cadre.locator("#etoiles").textContent(), "★ 1 / 5");
    const qcm = cadre.locator('[data-exercice="app-1"]'), nombre = cadre.locator('[data-exercice="app-2"]');
    const nonLie = cadre.locator('[data-exercice="app-3"]'), affichages = [];
    await qcm.getByRole("button", { name: "Un indice ?" }).click();
    affichages.push(await qcm.locator(".retour").textContent());
    await qcm.getByRole("button", { name: "1", exact: true }).click();
    affichages.push(await qcm.locator(".retour").textContent());
    await qcm.getByRole("button", { name: "2", exact: true }).click();
    affichages.push(await qcm.locator(".retour").textContent());
    const champ = nombre.getByRole("textbox");
    await nombre.getByRole("button", { name: "Valider" }).click();
    affichages.push(await nombre.locator(".retour").textContent());
    if (avecPont) assert.equal((await pageExercice.evaluate(() => window.recetteS7.relever())).length, 1, "soumission vide refusée par la politique");
    await champ.fill(saisie);
    await nombre.getByRole("button", { name: "Valider" }).click();
    affichages.push(await nombre.locator(".retour").textContent());
    await champ.fill("6/8"); await champ.press("Enter");
    affichages.push(await nombre.locator(".retour").textContent());
    await champ.fill("3/4"); await champ.press("Enter");
    affichages.push(await nombre.locator(".retour").textContent());
    await nonLie.getByRole("button", { name: "2", exact: true }).click();
    affichages.push(await nonLie.locator(".retour").textContent());
    assert.equal(await cadre.locator("#etoiles").textContent(), "★ 3 / 5");
    await page.waitForFunction(() => window.messages.some(m => m.evenement === "reponse" && m.exercice === "app-3"));
    const messages = await page.evaluate(() => window.messages);
    const stockage = await page.evaluate(() => ({ local: Object.entries(localStorage).sort(), session: Object.entries(sessionStorage) }));
    assert.deepEqual(stockage, { local: [[cle, '["app-3","app-1","app-2"]'], [`kermiclab:${id}:onglet`, '"application"']], session: [] });
    const journaux = avecPont ? await pageExercice.evaluate(() => {
      const recopie = window.recetteS7.relever();
      recopie[0].events.length = 0;
      return window.recetteS7.relever();
    }) : [];
    assert.ok(!JSON.stringify({ messages, stockage, journaux }).includes(saisie));
    assert.ok(messages.every(m => m.type.startsWith("kermiclab:evenement") || m.type.startsWith("kermiclab:trophees:")), "seuls les ponts V0 échangent avec le parent");
    assert.deepEqual(erreurs, []);
    for (const r of requetes) {
      const url = new URL(r.url);
      assert.equal(url.origin, serveur.url);
      assert.equal(r.method, "GET"); assert.equal(r.data, null); assert.equal(url.search, "");
      assert.ok(["/__s7-parent", "/__s7-exercices"].includes(url.pathname), url.pathname);
    }
    if (avecPont) {
      await pageExercice.goto(`${serveur.url}/__s7-exercices`);
      await pageExercice.waitForFunction(() => Boolean(window.recetteS7));
      assert.deepEqual(await pageExercice.evaluate(() => window.recetteS7.relever()), [], "les journaux restent dans la mémoire de la page");
      assert.equal(await cadre.locator("#etoiles").textContent(), "★ 3 / 5");
    }
    return { affichages, stockage, messages, journaux };
  } finally { await contexte.close(); }
}

test("recette S7 : QCM et nombre du vrai gabarit, traces exactes et parité V0", async () => {
  const avec = await exercerGabarit(true), { journaux, ...v0 } = await exercerGabarit(false);
  const { journaux: observes, ...parcours } = avec;
  assert.deepEqual(journaux, []);
  assert.deepEqual(parcours, v0);
  assert.equal(observes.length, 2);
  for (const [i, journal] of observes.entries()) {
    assert.equal(schemasEvaluation.get("journal")(journal), true);
    assert.deepEqual(journal.attempt.definition, { id: sources.liaisons[i].definition.id, version: 2 });
    assert.deepEqual(journal.attempt.experience, { id: sources.liaisons[i].experience.id, version: i + 3 });
    assert.equal(journal.attempt.origin, "local-session");
    assert.deepEqual(journal.events.map(e => e.sequence), journal.events.map((_e, rang) => rang + 1));
    assert.ok(journal.events.every(e => e.attemptId === journal.attempt.id));
    const decisions = journal.events.filter(e => e.recordType === "decision");
    assert.ok(decisions.every(e => e.replayability === "input-not-retained" && e.state === "confirmed" && e.score === undefined));
    assert.deepEqual(decisions.map(e => e.method), decisions.map(() => sources.liaisons[i].definition.criteria[0].method));
    assert.deepEqual(decisions.map(e => e.outcome), i === 0 ? ["failure", "success"] : ["indeterminate", "failure", "success"]);
    assert.equal(journal.events.at(-1).recordType, "closure");
    assert.equal(journal.events.at(-1).reason, "completed");
  }
  const [qcm, nombre] = observes, a = qcm.events;
  assert.deepEqual(a.map(e => e.kind ?? e.recordType), ["help", "answer", "submission", "decision", "help", "answer", "submission", "decision", "closure"]);
  assert.deepEqual(a[2].observations, [a[0].id, a[1].id]);
  assert.deepEqual(a[3].evidence, a[2].observations);
  assert.deepEqual(a[6].observations, [a[0].id, a[4].id, a[5].id]);
  assert.deepEqual([a[0].helpRank, a[4].helpRank], [1, 2]);
  assert.deepEqual(a[3].diagnostic.matches, ["choice-0"]);
  assert.equal(nombre.events[2].reason, "ambiguous-evidence");
  assert.deepEqual(nombre.events[5].diagnostic.matches, ["fraction-not-reduced"]);
});

test("recette S7 : les dix exercices de Fractions dans l’iframe isolée sans accès réseau", async () => {
  const { recette, liaisons } = await preparerRecetteFicheS7(serveur.url, "fractions");
  assert.equal(liaisons.length, 10);
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { audience: null });
  try {
    const requetes = [];
    page.on("request", r => requetes.push([r.method(), r.url()]));
    await page.route("**/__s7-parent", r => r.fulfill({ contentType: "text/html", body: htmlParent("fractions", { isole: true }) }));
    await page.route("**/__s7-exercices", r => r.fulfill({
      contentType: "text/html", headers: { "content-security-policy": "frame-ancestors 'self'" }, body: recette
    }));
    await page.goto(`${serveur.url}/__s7-parent`);
    const cadre = page.frameLocator("iframe");
    const pageExercice = page.frames().find(f => f.url().endsWith("/__s7-exercices"));
    await pageExercice.waitForFunction(() => Boolean(window.recetteS7));
    assert.equal(await pageExercice.evaluate(() => window.origin), "null");
    const carte = idExercice => cadre.locator(`[data-exercice="${idExercice}"]`);
    const nombre = async (idExercice, reponse) => {
      const champ = carte(idExercice).getByRole("textbox");
      await champ.fill(reponse);
      await champ.press("Enter");
    };
    const choix = (idExercice, reponse) => carte(idExercice).getByRole("button", { name: reponse, exact: true }).click();
    await cadre.locator("#onglet-application").click();
    await carte("app-1").getByRole("button", { name: "Un indice ?" }).click();
    await nombre("app-1", saisie);
    await nombre("app-1", "6/8");
    assert.match(await carte("app-1").locator(".retour").textContent(), /encore simplifiée/);
    await nombre("app-1", "3/4");
    await nombre("app-2", "0,75");
    await choix("app-3", "3/5");
    await choix("app-3", "2/3");
    await nombre("app-4", "15");
    await nombre("app-5", "3/2");
    await choix("app-6", "Non");
    await cadre.locator("#onglet-mise-en-situation").click();
    assert.equal(await carte("defi-2").isVisible(), false);
    await nombre("defi-1", "5/8");
    await nombre("defi-2", "3/8");
    await nombre("defi-3", "3");
    await nombre("defi-4", "4,5");
    assert.equal(await cadre.locator("#etoiles").textContent(), "★ 10 / 10");
    await page.waitForFunction(() => window.messages.some(m => m.evenement === "termine"));

    const journaux = await pageExercice.evaluate(() => window.recetteS7.relever());
    assert.equal(journaux.length, 10);
    assert.deepEqual(journaux.map(journal => journal.attempt.definition), liaisons.map(({ definition: { id, version } }) => ({ id, version })));
    assert.deepEqual(journaux.map(journal => journal.attempt.experience), liaisons.map(({ definition }) => definition.experience));
    for (const [i, journal] of journaux.entries()) {
      assert.equal(schemasEvaluation.get("journal")(journal), true);
      const decisions = journal.events.filter(e => e.recordType === "decision");
      assert.deepEqual(decisions.map(e => e.outcome), i === 0 ? ["indeterminate", "failure", "success"] :
        i === 2 ? ["failure", "success"] : ["success"]);
      assert.ok(decisions.every(e => e.state === "confirmed" && e.replayability === "input-not-retained"));
      assert.equal(journal.events.at(-1).reason, "completed");
    }
    assert.ok(journaux[0].events.some(e => e.kind === "help" && e.helpRank === 1));
    assert.ok(journaux[0].events.some(e => e.diagnostic?.matches.includes("fraction-not-reduced")));
    const etatV0 = await page.evaluate(() => ({ messages: window.messages, local: Object.entries(localStorage) }));
    assert.deepEqual(etatV0.messages.filter(m => m.evenement === "reponse" && m.correct).map(m => m.exercice),
      liaisons.map(liaison => liaison.legacyEventId));
    assert.deepEqual(etatV0.local, []);
    assert.ok(!JSON.stringify({ journaux, etatV0 }).includes(saisie));
    assert.deepEqual(requetes, [["GET", `${serveur.url}/__s7-parent`], ["GET", `${serveur.url}/__s7-exercices`]]);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

test("recette S7 : consulter la solution clôt l’exercice au clavier sans ajouter de verdict", async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { audience: null });
  try {
    await page.route("**/__s7-parent", r => r.fulfill({ contentType: "text/html", body: htmlParent(id, { isole: true }) }));
    await page.route("**/__s7-exercices", r => r.fulfill({ contentType: "text/html", body: sources.recette }));
    await page.goto(`${serveur.url}/__s7-parent`);
    const cadre = page.frameLocator("iframe"), exercice = cadre.locator('[data-exercice="app-2"]');
    const pageExercice = page.frames().find(f => f.url().endsWith("/__s7-exercices"));
    const relever = () => pageExercice.evaluate(() => window.recetteS7.relever());
    await cadre.locator("#onglet-explication").press("ArrowRight");
    assert.equal(await cadre.locator("#onglet-application").getAttribute("aria-selected"), "true");
    const champ = exercice.getByRole("textbox");
    await champ.press("Enter");
    assert.deepEqual(await relever(), [], "une saisie vide ne crée pas de soumission");
    await champ.fill("1/4");
    await champ.press("Enter");
    const [avant] = await relever();
    assert.deepEqual(avant.events.filter(e => e.recordType === "decision").map(e => e.outcome), ["failure"]);
    await exercice.getByRole("button", { name: "Voir la solution" }).press("Enter");
    assert.equal(await exercice.locator(".retour").textContent(), "Solution : Divise par 2.");
    assert.equal(await champ.isDisabled(), true);
    assert.equal(await cadre.locator("#etoiles").textContent(), "★ 0 / 5");
    const [apres] = await relever();
    assert.deepEqual(apres.attempt, avant.attempt);
    assert.deepEqual(apres.events.slice(0, -1), avant.events);
    assert.deepEqual([apres.events.at(-1).recordType, apres.events.at(-1).reason], ["closure", "abandoned"]);
    assert.equal(schemasEvaluation.get("journal")(apres), true);
    await pageExercice.evaluate(() => {
      window.recetteS7.abandonner("app-2");
      window.recetteS7.reponse("app-2", "3/4");
    });
    assert.deepEqual(await relever(), [apres]);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});

async function rejouerActivites(slug, html, contenu, avecPont) {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { audience: null,
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  try {
    const requetes = [];
    page.on("request", r => requetes.push([r.method(), r.url()]));
    await page.route("**/__s7-parent", r => r.fulfill({ contentType: "text/html", body: htmlParent(slug, { isole: true }) }));
    await page.route("**/__s7-exercices", r => r.fulfill({ contentType: "text/html", body: html }));
    await page.goto(`${serveur.url}/__s7-parent`);
    await page.waitForFunction(() => window.messages.some(m => m.evenement === "demarre"));
    const cadre = page.frameLocator("iframe");
    const pageExercice = page.frames().find(f => f.url().endsWith("/__s7-exercices"));
    assert.equal(await pageExercice.evaluate(() => window.origin), "null");
    if (avecPont) await pageExercice.waitForFunction(() => Boolean(window.recetteS7));
    else assert.equal(await pageExercice.evaluate(() => typeof window.recetteS7), "undefined", slug);
    const liaisons = avecPont ? new Map(liaisonsDe(html).map(l => [l.legacyEventId, l])) : new Map();
    const contenuLivre = JSON.parse(await cadre.locator("#kermiclab-contenu").textContent());
    const ancres = indexerDonneesJSON(contenuLivre);
    const parcours = new Map([["application", ["app", contenu.application.exercices]], ["mise-en-situation", ["defi", contenu.situation.etapes]]]);
    const onglets = await cadre.getByRole("tab").evaluateAll(boutons => boutons.map(b => b.dataset.onglet));
    const reponses = [];
    for (const [index, onglet] of onglets.entries()) {
      if (index) await cadre.locator('[role="tab"][aria-selected="true"]').press("ArrowRight");
      assert.equal(await cadre.locator(`#onglet-${onglet}`).getAttribute("aria-selected"), "true", `${slug} : ${onglet}`);
      assert.equal(await cadre.locator(`#panneau-${onglet}`).isVisible(), true);
      assert.equal(await pageExercice.evaluate(() => window.innerWidth <= 360 &&
        document.documentElement.scrollWidth <= window.innerWidth), true, `${slug} : ${onglet} à 360 px`);
      if (!parcours.has(onglet)) continue;
      const [prefixe, exercices] = parcours.get(onglet);
      for (const [position, ex] of exercices.entries()) {
        const cleV0 = ex.legacyEventId ?? `${prefixe}-${position + 1}`;
        const carte = cadre.locator(`[data-exercice="${cleV0}"]`);
        if (ex.type === "qcm") {
          await carte.getByRole("group", { name: "Réponses possibles" }).getByRole("button").nth(ex.bonne).press("Enter");
        } else {
          assert.ok(!ex.fractionIrreductible, "rejouer une fraction canonique explicite");
          const champ = carte.getByRole("textbox");
          await champ.fill(String(ex.reponse));
          await champ.press("Enter");
        }
        const retour = carte.locator(".retour");
        assert.match(await retour.getAttribute("class"), /\bok\b/, `${slug} : ${cleV0}`);
        const feedback = liaisons.get(cleV0)?.definition.criteria[0].feedback?.source;
        if (feedback) {
          assert.equal(feedback.path, `catalogue/${slug}/contenu.json`);
          assert.equal(feedback.format, "catalogue-json");
          const champ = ex.type === "qcm" ? "explication" : "solution";
          assert.equal(ancres.get(feedback.anchor), ex[champ], `${slug} : feedback désigné pour ${cleV0}`);
          const texte = ex[champ].replace(/\*\*([^*]+)\*\*|\*([^*]+)\*/g, (_motif, gras, italique) => gras ?? italique);
          assert.ok((await retour.textContent()).endsWith(texte), `${slug} : feedback affiché pour ${cleV0}`);
        }
        reponses.push(cleV0);
      }
    }
    await page.waitForFunction(n => window.messages.filter(m => m.evenement === "reponse").length === n &&
      window.messages.some(m => m.evenement === "termine"), reponses.length);
    const messages = await page.evaluate(() => window.messages);
    assert.deepEqual(messages.filter(m => m.evenement === "reponse" && m.correct).map(m => m.exercice), reponses, slug);
    assert.deepEqual(await page.evaluate(() => Object.entries(localStorage)), [], slug);
    assert.equal(await cadre.locator("#etoiles").textContent(), `★ ${reponses.length} / ${reponses.length}`, slug);
    assert.deepEqual(requetes, [["GET", `${serveur.url}/__s7-parent`], ["GET", `${serveur.url}/__s7-exercices`]], slug);
    assert.deepEqual(erreurs, [], slug);
    const journaux = avecPont ? await pageExercice.evaluate(() => window.recetteS7.relever()) : [];
    return { messages, reponses, journaux };
  } finally { await contexte.close(); }
}

function verifierJournaux(journaux, liaisons, slug) {
  assert.deepEqual(journaux.map(j => j.attempt.definition), liaisons.map(({ definition: { id, version } }) => ({ id, version })), slug);
  assert.deepEqual(journaux.map(j => j.attempt.experience), liaisons.map(({ definition }) => definition.experience), slug);
  for (const [i, journal] of journaux.entries()) {
    assert.equal(schemasEvaluation.get("journal")(journal), true, slug);
    const decisions = journal.events.filter(e => e.recordType === "decision");
    assert.deepEqual(decisions.map(e => e.outcome), ["success"], slug);
    assert.equal(decisions[0].replayability, "input-not-retained", slug);
    assert.deepEqual(decisions[0].method, liaisons[i].definition.criteria[0].method, slug);
    assert.equal(journal.events.at(-1).reason, "completed", slug);
  }
}

const liaisonsDe = html => JSON.parse(html.match(/id="kermiclab-recette-s7">([\s\S]*?)<\/script>/)[1]).liaisons;

test("recette S7 : les autres fiches du build privé conservent leurs activités et leurs cibles ouvertes", async () => {
  const pages = await construirePagesRecetteGabaritS7(serveur.url, "2026-12-06");
  assert.deepEqual([...pages.keys()], [
    "acides-et-bases", "adn-et-division-cellulaire", "analyse-texte", "antiquite", "fractions", "liberte-philosophie", "pythagore"
  ]);
  pages.delete("fractions"); // Les réponses, réessais et aides sont vérifiés dans le parcours Fractions.
  let totalActivites = 0, totalJournaux = 0;
  for (const [slug, html] of pages) {
    const contenu = JSON.parse(await readFile(`${racine}catalogue/${slug}/contenu.json`, "utf8"));
    const { reponses, journaux } = await rejouerActivites(slug, html, contenu, true);
    verifierJournaux(journaux, liaisonsDe(html), slug);
    totalActivites += reponses.length;
    totalJournaux += journaux.length;
  }
  assert.equal(totalActivites, 46);
  assert.equal(totalJournaux, 41);
});

test("relecture mathématiques S7 : 20 exercices V0, 14 journaux et six rapprochements ouverts", async () => {
  const pages = await construirePagesRelectureMathematiquesS7(serveur.url, "2026-12-06");
  const attendus = { "equations": [10, 6], "perimetre-aire-cm": [5, 4], "pourcentages-et-evolutions-c4": [5, 4] };
  assert.deepEqual([...pages.keys()].sort(), Object.keys(attendus));
  const proposition = JSON.parse(await readFile(`${racine}docs/experiences/rapprochement-lot-mathematiques.proposition.json`, "utf8"));
  for (const [slug, html] of pages) {
    const [fiche, contenu] = await Promise.all([
      readFile(`${racine}catalogue/${slug}/fiche.md`, "utf8").then(lireFrontMatter),
      readFile(`${racine}catalogue/${slug}/contenu.json`, "utf8").then(JSON.parse)
    ]);
    const v0 = appliquerCsp(lierOrigineRecetteS7(await genererPage({ fiche, contenu }), serveur.url));
    const avant = await rejouerActivites(slug, v0, contenu, false);
    const { journaux, ...recette } = await rejouerActivites(slug, html, contenu, true);
    assert.deepEqual(recette, { messages: avant.messages, reponses: avant.reponses }, slug);
    assert.deepEqual([recette.reponses.length, journaux.length], attendus[slug]);
    const liaisons = liaisonsDe(html);
    const { unites } = proposition.fiches.find(f => f.id === slug);
    assert.deepEqual(liaisons.map(l => [l.legacyEventId, l.definition.criteria[0].bindings[0].target]),
      unites.filter(u => u.statut === "direct-propose").map(u => [u.evenementV0, u.cibles[0]]), slug);
    assert.ok(liaisons.every(l => l.definition.status === "draft" && l.experience.status === "draft"), slug);
    verifierJournaux(journaux, liaisons, slug);
  }
});
