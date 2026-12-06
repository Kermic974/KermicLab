import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { navigateur, ouvrir } from "./outils.mjs";
import { appliquerCsp } from "../../scripts/lib/catalogue.mjs";
import { insererUneFois } from "../../scripts/lib/gabarit-recette-s7.mjs";
import { preparerRecetteCercleCatalogueS7 } from "../../scripts/lib/cercle-catalogue-recette-s7.mjs";
import { qualifierPlacementCatalogue } from "../../scripts/lib/evaluation-action-cercle-catalogue-proposition.js";

const url = "https://recette.example.invalid/cercle-catalogue";
const radians = degres => degres * Math.PI / 180;
const cibles = [30, 45, 60, 90, 120, 180, 270, 150, 60, 270];
const placements = [-31, 5.15, -5.9, 15.1, -15.95, 0, 0, 0, 0, 0];
const ecarts = [31, 5, 6, 15, 16, 0, 0, 0, 0, 0];
const bandes = ["hors-tolerance", "proche", "toleree", "toleree", "hors-tolerance", "proche", "proche", "proche", "proche", "proche"];
const gains = [0, 10, 5, 5, 0, 10, 10, 10, 10, 10];
let nav, sources;
before(async () => { sources = await preparerRecetteCercleCatalogueS7(); nav = await navigateur(); });
after(async () => { await nav?.close(); });

test("méthode candidate du cercle catalogue : seuils après arrondi et passage par zéro", () => {
  for (const [degres, bande, outcome] of [
    [5.49, "proche", "success"], [5.51, "toleree", "success"],
    [15.49, "toleree", "success"], [15.51, "hors-tolerance", "failure"]
  ]) assert.deepEqual(qualifierPlacementCatalogue(radians(degres), 0), { outcome, bande });
  assert.deepEqual(qualifierPlacementCatalogue(radians(358), radians(2)), { outcome: "success", bande: "proche" });
  assert.deepEqual(qualifierPlacementCatalogue(radians(2), radians(348)), { outcome: "success", bande: "toleree" });
  assert.throws(() => qualifierPlacementCatalogue(NaN, 0), RangeError);
});

function inverser(html) {
  const marqueur = '  enregistrerOnglet({ experienceId: "catalogue-cercle-controle-mise-en-situation"';
  return appliquerCsp(insererUneFois(html, marqueur, `  DEFIS.reverse();\n${marqueur}`));
}

async function exercer({ instrumente, inverse }) {
  const { page, contexte, erreurs } = await ouvrir(nav, url, { viewport: { width: 1280, height: 900 }, audience: null });
  try {
    const requetes = [];
    await contexte.addInitScript(() => { Math.random = () => 0; });
    const html = instrumente ? sources.recette : sources.publicV0;
    await page.route("**/*", route => {
      const requete = route.request();
      requetes.push([requete.method(), requete.url(), requete.postData()]);
      return requete.url() === url ? route.fulfill({ contentType: "text/html", body: inverse ? inverser(html) : html }) : route.abort();
    });
    await page.goto(url);
    const relever = () => page.evaluate(() => window.recetteCercleCatalogueS7?.relever() ?? null);
    assert.equal(await relever(), null);
    assert.equal(await page.evaluate(() => typeof window.recetteCercleCatalogueS7), instrumente ? "object" : "undefined");
    await page.locator('[data-onglet="mise-en-situation"]').click();
    const svg = page.locator('[data-cercle="defi"]');
    const sortie = nom => page.locator(`[data-sortie="${nom}"]`);
    const ordre = cibles.map((_angle, i) => i);
    if (inverse) ordre.reverse();
    const observations = [], v0 = [];
    let points = 0, serie = 0;
    for (const [tour, i] of ordre.entries()) {
      if (tour) await page.locator('[data-action="nouveau-defi"]').click();
      const liaison = sources.liaisons[i];
      assert.equal(await sortie("cible").textContent(), liaison.libelle);
      await svg.scrollIntoViewIfNeeded();
      const boite = await svg.boundingBox(), angle = radians(cibles[i] + placements[i]);
      await svg.click({ position: { x: (Math.cos(angle) + 1.35) / 2.7 * boite.width, y: (-Math.sin(angle) + 1.35) / 2.7 * boite.height } });
      const observation = await relever();
      const correct = gains[i] > 0;
      if (instrumente) {
        assert.deepEqual(observation, { ancre: liaison.ancre, experience: liaison.experience,
          outcome: correct ? "success" : "failure", bande: bandes[i] });
        observations.push(observation);
      }
      const retour = await sortie("retour").textContent();
      assert.match(retour, new RegExp(`écart de ${ecarts[i]}°`, "i"));
      assert.equal((await sortie("retour").getAttribute("class")).includes(" ok"), correct);
      if (correct) assert.match(retour, new RegExp(`\\+${gains[i]} points`));
      serie = correct ? serie + 1 : 0;
      points += gains[i] + (serie >= 3 ? 5 : 0);
      assert.equal(await sortie("points").textContent(), String(points));
      assert.equal(await sortie("serie").textContent(), String(serie));
      v0.push({ retour, points, serie, record: await sortie("record").textContent() });
    }
    const stockage = await page.evaluate(() => ({ local: Object.entries(localStorage).sort(), session: Object.entries(sessionStorage) }));
    assert.deepEqual(stockage, { local: [["kermiclab:trigo-cercle:onglet", '"mise-en-situation"'], ["kermiclab:trigo-cercle:record", String(points)]], session: [] });
    assert.deepEqual(requetes, [["GET", url, null]]);
    assert.deepEqual(erreurs, []);
    return { v0, stockage, observations };
  } finally { await contexte.close(); }
}

for (const inverse of [false, true]) test(`parité avec les dix défis réels du cercle catalogue${inverse ? " réordonnés" : ""}`, async () => {
  const { observations, ...recette } = await exercer({ instrumente: true, inverse });
  const { observations: horsRecette, ...v0 } = await exercer({ instrumente: false, inverse });
  assert.deepEqual(horsRecette, []);
  assert.deepEqual(recette, v0);
  const attendues = sources.liaisons.map(liaison => liaison.ancre);
  assert.deepEqual(observations.map(o => o.ancre), inverse ? attendues.toReversed() : attendues);
});
