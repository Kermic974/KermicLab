import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { navigateur, ouvrir } from "./outils.mjs";
import { preparerRecetteCercleAutonomeS7 } from "../../scripts/lib/cercle-autonome-recette-s7.mjs";

const url = "https://recette.example.invalid/cercle/?mode=learn";
let nav, sources;
before(async () => { sources = await preparerRecetteCercleAutonomeS7(); nav = await navigateur(); });
after(async () => { await nav?.close(); });

test("Apprendre : seules les réussites V0 des leçons Unité et Radians sont consommables dans la copie privée", async () => {
  assert.doesNotMatch(sources.publicV0, /recetteS7Apprendre/);
  const { page, contexte, erreurs } = await ouvrir(nav, url, { viewport: { width: 1280, height: 900 }, audience: null });
  try {
    const requetes = [];
    await page.route("**/*", route => {
      const requete = route.request();
      requetes.push([requete.method(), requete.url(), requete.postData()]);
      return requete.url() === url ? route.fulfill({ contentType: "text/html", body: sources.recette }) : route.abort();
    });
    await page.goto(url);
    assert.match(await page.locator("#status").textContent(), /^Prêt/);
    const succes = page.locator("#ltaskOk");
    const relever = () => page.evaluate(() => window.recetteS7Apprendre.relever());
    const stockage = () => page.evaluate(() => ({ local: Object.entries(localStorage), session: Object.entries(sessionStorage) }));
    const appliquer = async saisie => { await page.locator("#input").fill(saisie); await page.locator("#apply").click(); };
    const verifierReussite = async (slug, cible) => {
      assert.equal(await succes.textContent(), "✓ Réussi !");
      assert.deepEqual(await relever(), {
        evenement: "reussite-v0",
        ancre: `cercle-lecon-${slug}`,
        experience: { id: `experience.mathematiques.cercle-autonome-lecon-${slug}-exercice`, version: 1 },
        cible: { id: `microskill.mathematiques.${cible}`, version: 2 }
      });
      assert.equal(await relever(), null);
    };
    const initial = await stockage();
    assert.equal(await page.locator("#lstep").textContent(), "Étape 1 / 8");
    assert.equal(await relever(), null, "les autotests inclus dans le vrai moteur ne créent pas d'observation");
    for (const saisie of ["pas un angle", "45", "89,5"]) {
      await appliquer(saisie);
      assert.equal(await succes.textContent(), "");
      assert.equal(await relever(), null, "angle invalide ou hors seuil ne vaut pas soumission");
    }
    await appliquer("90");
    await verifierReussite("unite", "placer-un-angle-sur-le-cercle");
    await appliquer("90");
    assert.equal(await relever(), null, "la leçon déjà réussie ne réémet rien sur un rendu supplémentaire");

    await page.locator("#lnext").click();
    await appliquer("180");
    assert.equal(await succes.textContent(), "✓ Réussi !");
    assert.equal(await relever(), null, "la réussite de Cosinus reste hors de la recette");
    for (let etape = 2; etape < 8; etape++) await page.locator("#lnext").click();
    assert.equal(await page.locator("#lstep").textContent(), "Étape 8 / 8");
    assert.equal(await relever(), null, "changer de leçon ne vaut pas soumission");
    await appliquer("90");
    assert.equal(await succes.textContent(), "");
    assert.equal(await relever(), null);
    await appliquer("3pi/4");
    await verifierReussite("radians", "convertir-degres-et-radians");

    assert.deepEqual(await stockage(), initial);
    assert.deepEqual(requetes, [["GET", url, null]]);
    assert.deepEqual(erreurs, []);
  } finally { await contexte.close(); }
});
