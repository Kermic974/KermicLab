import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { navigateur, ouvrir } from "./outils.mjs";
import { creerLecteurSources } from "../../scripts/lib/experiences-sources.mjs";

const racine = new URL("../../", import.meta.url);
const cheminPage = "catalogue/echecs/page.html";
const url = "https://recette.example.invalid/maquettes/echecs";
const lireJson = chemin => readFile(new URL(chemin, racine), "utf8").then(JSON.parse);
const inventaire = await lireJson("docs/experiences/inventaire-pilote-echecs-s6.json");
const lecteur = creerLecteurSources(fileURLToPath(racine));
const preparations = new Map();
let nav, html;

before(async () => {
  const fermeture = await lecteur.fermeture(inventaire.sourceClosure);
  assert.equal(fermeture.sourceRevision, inventaire.preparedRevision);
  html = await lecteur.lire(cheminPage);
  assert.equal(html, fermeture.lire(cheminPage), "comportement testé sur les octets exacts de la fermeture S6");
  const sequences = inventaire.units.filter(u => u.type === "coup");
  assert.equal(sequences.length, 21);
  assert.equal(inventaire.puzzles.length, 4);
  for (const [profil, unites] of [["chess-sequence", sequences], ["chess-mate-puzzle", inventaire.puzzles]]) {
    for (const u of unites) {
      const { id, version } = u.experience;
      assert.match(id, /^experience\.jeux\.echecs-(?:exercice-|enigme-)[a-z0-9-]+(?![\s\S])/);
      const o = await lireJson(`experiences/objets/pilote/${id}.json`);
      assert.deepEqual({ id: o.id, version: o.version }, u.experience);
      assert.equal(o.type, "exercise");
      assert.deepEqual(o.sourceClosure, fermeture.reference);
      const preuve = await lecteur.profil(o.task);
      assert.equal(preuve.id, profil);
      assert.equal(preuve.version, 1);
      assert.equal(preuve.closureSignature, fermeture.signature);
      const preparation = await lecteur.source(o.task.parameters, fermeture.reference);
      assert.equal(preparation.experienceId, u.sourceAnchor);
      assert.equal(preparation.legacyStorageId ?? null, u.legacyStorageId);
      assert.ok(!preparations.has(u.sourceAnchor));
      preparations.set(u.sourceAnchor, preparation);
    }
  }
  nav = await navigateur();
});
after(async () => { await nav?.close(); });

async function avecPage(exercer) {
  const { page, contexte, erreurs } = await ouvrir(nav, url, { audience: null });
  try {
    const requetes = [];
    await page.route("**/*", route => {
      const requete = route.request();
      requetes.push([requete.method(), requete.url(), requete.postData()]);
      return requete.url() === url ? route.fulfill({ contentType: "text/html", body: html }) : route.abort();
    });
    await page.goto(url);
    await exercer(page);
    assert.deepEqual(erreurs, []);
    assert.deepEqual(requetes, [["GET", url, null]]);
  } finally { await contexte.close(); }
}

const sortie = (panneau, nom) => panneau.locator(`[data-sortie="${nom}"]`);
const action = (panneau, nom) => panneau.locator(`[data-action="${nom}"]`);
const etatAcademie = page => page.evaluate(() => window.kermiclab.academie.etat());
const stockage = page => page.evaluate(() => ({ local: Object.entries(localStorage).sort(), session: Object.entries(sessionStorage) }));

async function jouer(panneau, uci) {
  await panneau.locator(`[data-case="${uci.slice(0, 2)}"]`).click();
  await panneau.locator(`[data-case="${uci.slice(2, 4)}"]`).click();
}

async function verifierPlateau(panneau, fen, coups = []) {
  const exact = await panneau.locator("[data-case]").evaluateAll((cases, { fen, coups }) => {
    const M = MoteurEchecs;
    let position = M.depuisFEN(fen);
    for (const uci of coups) {
      const coup = M.coupsLegaux(position).find(c => M.nomCase(c.de) + M.nomCase(c.vers) === uci);
      position = M.jouer(position, coup);
    }
    return cases.length === 64 && cases.every(bouton => {
      const index = M.indexCase(bouton.dataset.case), piece = position.plateau[index];
      const attendu = piece ? `${M.NOMS[M.typeDe(piece)]} ${M.couleurDe(piece) === "w" ? "blanc" : "noir"}` : "vide";
      return bouton.getAttribute("aria-label").split(", ")[0] === `${bouton.dataset.case} : ${attendu}`;
    });
  }, { fen, coups });
  assert.equal(exact, true, "plateau rendu conforme à la position préparée et aux coups synthétiques");
}

test("les quatre positions fixes refusent un coup légal sans mat, gardent le plateau et reconnaissent le mat légal", async () => {
  await avecPage(async page => {
    await page.locator("#onglet-mise-en-situation").click();
    const panneau = page.locator("#panneau-mise-en-situation");
    const initial = await stockage(page);
    for (const { sourceAnchor } of inventaire.puzzles) {
      const { fen, titre, indice, explication } = preparations.get(sourceAnchor);
      assert.equal(await sortie(panneau, "titre").textContent(), titre);
      await verifierPlateau(panneau, fen);
      const { mat, sansMat } = await page.evaluate(fen => {
        const M = MoteurEchecs, position = M.depuisFEN(fen);
        const coups = M.coupsLegaux(position).filter(c => !c.promotion);
        const estMat = c => M.statut(M.jouer(position, c)).etat === "mat";
        const uci = c => M.nomCase(c.de) + M.nomCase(c.vers);
        return { mat: uci(coups.find(estMat)), sansMat: uci(coups.find(c => !estMat(c))) };
      }, fen);
      await jouer(panneau, sansMat);
      assert.equal(await sortie(panneau, "retour").getAttribute("class"), "message ko");
      assert.ok((await sortie(panneau, "retour").textContent()).endsWith(indice));
      await verifierPlateau(panneau, fen);
      assert.equal(await action(panneau, "suivante").isVisible(), false);

      await jouer(panneau, mat);
      assert.equal(await sortie(panneau, "retour").getAttribute("class"), "message ok");
      assert.ok((await sortie(panneau, "retour").textContent()).startsWith(explication));
      await verifierPlateau(panneau, fen, [mat]);
      await action(panneau, "suivante").click();
    }
    const premier = preparations.get(inventaire.puzzles[0].sourceAnchor);
    assert.equal(await sortie(panneau, "titre").textContent(), premier.titre);
    await verifierPlateau(panneau, premier.fen);
    assert.deepEqual(await stockage(page), initial, "aucune persistance des coups, positions ou verdicts des énigmes");
  });
});

for (const [ouverture, erreur, mat] of [["a2a7", "a7a8", "b1b8"], ["b1b7", "b7b8", "a2a8"]]) {
  test(`Académie : le mat de l’escalier conserve la branche préparée ${ouverture}`, async () => {
    await avecPage(async page => {
      const exercice = preparations.get("echecs-exercice-mat-escalier-2");
      const reponse = exercice.etapes[0].reponse;
      assert.ok(exercice.etapes[0].accepte.includes(ouverture));
      assert.equal(exercice.etapes[1].but, "mat");
      const panneau = page.locator("#panneau-academie");
      await page.locator("#onglet-academie").click();
      await action(panneau, "detail").click();
      await panneau.locator('input[name="libre"]').check();
      await action(panneau.locator('[data-vue="detail"]'), "retour").click();
      await panneau.locator('[data-lecon="mat-escalier"]').click();
      await jouer(panneau, "b1b8");
      await action(panneau, "suivant").click();
      assert.ok((await sortie(panneau, "consigne").textContent()).startsWith(exercice.consigne));
      await verifierPlateau(panneau, exercice.fen);
      const avant = await etatAcademie(page);
      assert.equal(avant.cartes[exercice.legacyStorageId], undefined);

      await jouer(panneau, ouverture);
      await page.waitForFunction(() => document.querySelector('#panneau-academie [data-sortie="retour"]').textContent.startsWith("L'adversaire a joué"));
      await verifierPlateau(panneau, exercice.fen, [ouverture, reponse]);
      await jouer(panneau, erreur);
      assert.match(await sortie(panneau, "retour").textContent(), /Pas tout à fait/);
      assert.equal(await action(panneau, "suivant").isVisible(), false);
      await verifierPlateau(panneau, exercice.fen, [ouverture, reponse]);
      assert.deepEqual(await etatAcademie(page), avant);

      await jouer(panneau, mat);
      assert.match(await sortie(panneau, "retour").textContent(), /^Réussi !/);
      await verifierPlateau(panneau, exercice.fen, [ouverture, reponse, mat]);
      assert.deepEqual(Object.keys((await etatAcademie(page)).cartes[exercice.legacyStorageId]).sort(), ["boite", "prochaine"]);
      const persiste = await stockage(page);
      assert.deepEqual(persiste.session, []);
      assert.ok(persiste.local.every(([cle]) => ["kermiclab:echecs:academie", "kermiclab:echecs:onglet"].includes(cle)));
      assert.doesNotMatch(JSON.stringify(persiste), new RegExp(`${ouverture}|${reponse}|${mat}|\\bfen\\b`, "i"));
    });
  });
}
