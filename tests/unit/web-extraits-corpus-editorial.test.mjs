import { sansDureesDiagnosticLia } from "../helpers/diagnostic-lia.mjs";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import { CORPUS_INTERNE, PREUVE_DROIT_CORPUS } from "../../scripts/lib/web-extraits-corpus-editorial.mjs";
import { jouerEditorial } from "../helpers/web-extraits-editorial.mjs";

test("les passages de recette proviennent des deux fiches publiques", async () => {
  const licence = await readFile(new URL("../../LICENSE", import.meta.url), "utf8");
  assert.match(licence, /^MIT License\b/);
  assert.match(new URL(PREUVE_DROIT_CORPUS).pathname, /\/blob\/[0-9a-f]{40}\/LICENSE$/);
  for (const source of CORPUS_INTERNE) {
    const contenu = JSON.parse(await readFile(new URL(`../../catalogue/${source.notion}/contenu.json`, import.meta.url), "utf8"));
    const paragraphes = contenu.niveaux.flatMap((bloc) => bloc.paragraphes).map((t) => t.replaceAll("**", ""));
    assert.ok(paragraphes.includes(source.texte));
  }
});

for (const lia of [true, false]) {
  const nom = lia ? "Lia + Maths" : "Professeur direct";
  test(`${nom} : Fractions et Pythagore restituent chacun leur vrai passage, sans réseau ni quota V1`, async (t) => {
    const fetch = t.mock.method(globalThis, "fetch", async () => { throw new Error("Réseau interdit"); });
    const sorties = [];
    for (const notion of ["fractions", "pythagore"]) {
      const r = await jouerEditorial({ notion, lia });
      assert.equal(r.statut, 200);
      assert.equal(r.donnees.agent, lia ? "lia" : "prof-college-maths");
      assert.deepEqual(lia ? r.donnees.destinataires?.consultes : r.donnees.notions, lia ? ["prof-college-maths"] : [notion]);
      const { id, texte, url, titre, editeur, consulteeLe } = r.passage;
      assert.deepEqual(r.appelsV2, [[{ id, texte }]]);
      assert.deepEqual(r.donnees.complementV2, { reponse: texte, citations: [{ id, url, titre, editeur, consulteeLe }] });
      const base = await jouerEditorial({ notion, lia, cas: "hors-sujet" });
      assert.deepEqual(r.modeles, base.modeles, "aucun prompt ni appel supplémentaire pour le corpus V2");
      const { complementV2: _complement, ...baseAvecV2 } = r.donnees;
      assert.deepEqual(sansDureesDiagnosticLia(baseAvecV2), sansDureesDiagnosticLia(base.donnees));
      assert.ok(!JSON.stringify(r.stockage).includes(texte));
      assert.ok(!JSON.stringify(r.stockage).includes(titre));
      assert.equal(r.quotaV1, 0);
      assert.equal(r.donnees.sourcesWeb, undefined);
      sorties.push(r.donnees.complementV2.reponse);
    }
    assert.notEqual(...sorties);
    assert.equal(fetch.mock.callCount(), 0);
  });

  test(`${nom} : 10 refus conservent la réponse de base et empêchent toute attribution`, async (t) => {
    const fetch = t.mock.method(globalThis, "fetch", async () => { throw new Error("Réseau interdit"); });
    const base = (await jouerEditorial({ lia, cas: "sans-accord" })).donnees;
    for (const cas of ["sans-accord", "hote-retire", "hors-sujet", "expire", "non-approuve", "alteration",
      "retire", "retrait-en-cours", "revocation", "fausse-citation"]) {
      const r = await jouerEditorial({ lia, cas });
      assert.equal(r.statut, 200, cas);
      assert.deepEqual(sansDureesDiagnosticLia(r.donnees), sansDureesDiagnosticLia(base), cas);
      assert.equal(r.donnees.complementV2, undefined, cas);
      assert.equal(r.appelsV2.length, ["retrait-en-cours", "revocation", "fausse-citation"].includes(cas) ? 1 : 0, cas);
    }
    assert.equal(fetch.mock.callCount(), 0);
  });
}
