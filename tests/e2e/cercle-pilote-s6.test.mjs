import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { servir, navigateur, ouvrir, racine } from "./outils.mjs";
import { LESSONS } from "../../src/pedagogy/lessons.js";
import { ROUND, placeQuestion, quizQuestion } from "../../src/pedagogy/challenges.js";

let serveur, nav;
before(async () => { serveur = await servir(racine); nav = await navigateur(); });
after(async () => { await nav?.close(); await serveur?.fermer(); });

for (const width of [1280, 360]) test(`pilote cercle S6 : leçons, méthodes et deux jeux complets à ${width}px`, async () => {
  const { page, contexte, erreurs } = await ouvrir(nav, `${serveur.url}/index.html`, { viewport: { width, height: 800 } });
  try {
    const externes = [];
    page.on("request", r => { if (new URL(r.url()).origin !== serveur.url) externes.push(r.url()); });
    await contexte.addInitScript(() => {
      Math.random = () => 0;
      localStorage.setItem("trigolab.best.place", "1234");
      localStorage.setItem("trigolab.best.quiz", "1234");
    });
    await page.goto(`${serveur.url}/index.html`);
    await page.waitForFunction(() => document.querySelector("#status")?.textContent.startsWith("Prêt"));
    await page.locator("#showTan").check();
    assert.doesNotMatch(await page.locator("#tanGroup").getAttribute("class"), /\bhidden\b/);
    await page.locator("#showProj").uncheck();
    assert.match(await page.locator("#projs").getAttribute("class"), /\bhidden\b/);
    await page.locator("#radLabels").check();
    assert.match(await page.locator("#labels").textContent(), /π/);
    await page.locator("#svg").scrollIntoViewIfNeeded();
    const svg = await page.locator("#svg").boundingBox();
    const point = (x, y) => ({ x: svg.x + x / 760 * svg.width, y: svg.y + y / 760 * svg.height });
    const depart = point(640, 380), arrivee = point(120, 380);
    for (const p of [depart, arrivee]) assert.ok(p.x >= 0 && p.x < width && p.y >= 0 && p.y < 800, "Le glissement doit rester dans la fenêtre visible.");
    await page.mouse.move(depart.x, depart.y); await page.mouse.down();
    await page.mouse.move(arrivee.x, arrivee.y, { steps: 12 }); await page.mouse.up();
    await page.waitForFunction(() => document.querySelector("#cos")?.textContent === "-1" || document.querySelector("#cos")?.textContent === "−1");
    const angleAvant = await page.locator("#deg").textContent();
    await page.locator("#input").fill("pas un angle"); await page.locator("#apply").click();
    assert.equal(await page.locator("#input").getAttribute("aria-invalid"), "true");
    assert.equal(await page.locator("#deg").textContent(), angleAvant);
    await page.locator("#input").fill("22,5"); await page.locator("#apply").click();
    assert.equal(await page.locator("#mradio button").count(), 3);
    for (const id of ["geometric", "algebraic", "tabular"]) {
      await page.locator(`[data-method="${id}"]`).click();
      assert.equal(await page.locator(`[data-method="${id}"]`).getAttribute("aria-checked"), "true");
      assert.ok((await page.locator("#mtitle").textContent()).length > 0);
      assert.ok(await page.locator("#msteps li").count() > 0);
    }
    await page.locator('[data-method="tabular"]').click();
    assert.match(await page.locator("#mtitle").textContent(), /non applicable/);
    assert.match(await page.locator("#mwarn").textContent(), /angles remarquables/);
    await page.locator('[data-tab="learn"]').click();
    const angles = [90, 180, 270, 45, 135, 150, 90, 135];
    for (let i = 0; i < LESSONS.length; i++) {
      assert.equal(await page.locator("#ltitle").textContent(), LESSONS[i].title);
      assert.equal(await page.locator("#ltext").textContent(), LESSONS[i].text);
      assert.equal(await page.locator("#ltaskText").textContent(), LESSONS[i].task);
      await page.locator("#input").fill(String(angles[i])); await page.locator("#apply").click();
      assert.match(await page.locator("#ltask").getAttribute("class"), /\bdone\b/);
      assert.equal(await page.locator("#ltaskOk").textContent(), "✓ Réussi !");
      await page.locator("#lnext").click();
    }
    assert.equal(await page.locator('[data-tab="play"]').getAttribute("aria-selected"), "true");
    for (const kind of ["place", "quiz"]) {
      const used = [];
      await page.locator(`[data-game="${kind}"]`).click();
      for (let i = 0; i < ROUND; i++) {
        const q = (kind === "place" ? placeQuestion : quizQuestion)(i, used, () => 0);
        assert.equal(await page.locator("#gPrompt").textContent(), q.prompt);
        if (kind === "place") {
          await page.locator("#svg").focus();
          await page.keyboard.press("Home");
          for (let pas = 0; pas < Math.floor(q.target / 15); pas++) await page.keyboard.press("PageUp");
          for (let pas = 0; pas < q.target % 15; pas++) await page.keyboard.press("ArrowRight");
          await page.locator("#gGo").click();
        } else {
          assert.deepEqual(await page.locator("#gOptions button").allTextContents(), q.options);
          await page.locator("#gOptions button").filter({ hasText: new RegExp("^" + q.correct.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$") }).click();
        }
        assert.match(await page.locator("#gFeedback").getAttribute("class"), /\bgood\b/);
        await page.locator("#gGo").click();
      }
      assert.match(await page.locator("#gSummary").textContent(), /Score : 800 \/ 800/);
      assert.equal(await page.evaluate(k => localStorage.getItem("trigolab.best." + k), kind), "1234");
      await page.locator("#gMenuBtn").click();
    }
    await page.locator('[data-game="quiz"]').click();
    const question = quizQuestion(0, [], () => 0);
    const mauvaise = question.options.find(v => v !== question.correct);
    await page.locator("#gOptions button").filter({ hasText: new RegExp("^" + mauvaise.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$") }).click();
    assert.match(await page.locator("#gFeedback").getAttribute("class"), /\bbad\b/);
    assert.match(await page.locator("#gScore").textContent(), /0 pts/);
    await page.locator("#gQuit").click();
    await page.locator('[data-game="place"]').click();
    assert.equal(placeQuestion(0, [], () => 0).target, 0);
    await page.locator("#svg").focus(); await page.keyboard.press("Home");
    for (let pas = 0; pas < 6; pas++) await page.keyboard.press("PageUp");
    await page.locator("#gGo").click();
    assert.match(await page.locator("#gFeedback").getAttribute("class"), /\bbad\b/);
    assert.match(await page.locator("#gScore").textContent(), /0 pts/);
    await page.locator("#gQuit").click();
    assert.deepEqual(await page.evaluate(() => [localStorage.getItem("trigolab.best.place"), localStorage.getItem("trigolab.best.quiz")]), ["1234", "1234"]);
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(k => /attempt|evaluation|journal/i.test(k))), []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
    assert.deepEqual(externes, []);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});
