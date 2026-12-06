import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { navigateur, ouvrir, racine, servir } from "./outils.mjs";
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
const parent = `<!doctype html><meta charset="utf-8"><script>
window.messages = [];
window.addEventListener("message", e => {
  if (e.origin !== location.origin || e.source !== document.querySelector("iframe")?.contentWindow) return;
  window.messages.push(e.data);
  if (e.data.type === "kermiclab:evenements:pret") {
    e.source.postMessage({ type: "kermiclab:evenements:ecouter", v: 1, notion: "recette-s7" }, location.origin);
  }
  if (e.data.type === "kermiclab:trophees:pret") {
    e.source.postMessage({ type: "kermiclab:trophees:charger", module: "recette-s7", etat: null }, location.origin);
  }
});
</script><iframe title="Exercices" src="/__s7-exercices" style="width:100%;height:800px"></iframe>`;

async function exercerGabarit(avecPont) {
  const { page, contexte, erreurs } = await ouvrir(nav, serveur.url, { audience: null, viewport: { width: 900, height: 900 } });
  try {
    const requetes = [];
    page.on("request", r => requetes.push({ url: r.url(), method: r.method(), data: r.postData() }));
    await contexte.addInitScript(cle => {
      if (localStorage.getItem(cle) === null) localStorage.setItem(cle, '["app-3"]');
    }, cle);
    await page.route("**/__s7-parent", r => r.fulfill({ contentType: "text/html", body: parent }));
    await page.route("**/__s7-exercices", r => r.fulfill({ contentType: "text/html", body: avecPont ? sources.recette : sources.publicV0 }));
    await page.route("**/__s7-validateur.js", r => r.fulfill({ contentType: "application/javascript", body: sources.validateur }));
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
      assert.ok(["/__s7-parent", "/__s7-exercices", ...(avecPont ? ["/gabarit/evaluation-recette.js", "/__s7-validateur.js",
        "/web/evaluation-correction-v1.js", "/web/evaluation-journal.js"] : [])].includes(url.pathname), url.pathname);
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
