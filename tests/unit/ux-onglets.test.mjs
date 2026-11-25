import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ongletsDeclares } from "../../scripts/ux-inventaire.mjs";

test("inventaire UX : métadonnées, propriétés réordonnées et corps imbriqués ne masquent pas les onglets", () => {
  const html = `<script>throw Error('ne pas exécuter');
    enregistrerOnglet({experienceId:'source-a',rendu(){const n={valeur:1};},titre:'Jouer',id:'application'});
    enregistrerOnglet({id:'academie',titre:'Académie',rendu(){}});
    enregistrerOnglet({titre:'Masqué',id:'option',actif:false,rendu(){}});
  </script>`;
  assert.deepEqual(ongletsDeclares(html), [{ id: "application", titre: "Jouer" }, { id: "academie", titre: "Académie" }]);
});

test("inventaire UX : commentaires, textes, JSON et templates inertes ne sont pas des déclarations", () => {
  assert.deepEqual(ongletsDeclares(`<template><script>enregistrerOnglet({id:'inerte',titre:'Inerte'})</script></template>
    <script type="application/json">{"texte":"enregistrerOnglet({id:'json',titre:'JSON'})"}</script>
    <script>// enregistrerOnglet({id:'commentaire',titre:'Commentaire'})
    const texte="enregistrerOnglet({id:'texte',titre:'Texte'})";</script>`), []);
});

test("inventaire UX : doublons et statuts dynamiques ne sont pas annoncés comme actifs", () => {
  for (const code of ["enregistrerOnglet({id:'a',id:'b',titre:'Test'})", "enregistrerOnglet({id:'a',titre:'Test',actif:actif()})", "enregistrerOnglet({id:'a',titre:'Test',...options})", "enregistrerOnglet({id:'a',titre:'Test',[cle]:valeur})", "enregistrerOnglet(definition)", "enregistrerOnglet({id:'a',titre:'Test'});enregistrerOnglet({id:'a',titre:'Autre'})"])
    assert.throws(() => ongletsDeclares(`<script>${code}</script>`));
});

test("inventaire UX : les pages réelles annotées gardent leurs onglets et excluent le self-test", async () => {
  for (const [id, attendus] of [["2048", ["Règles", "Jouer", "Académie", "Défis"]], ["trigo-cercle", ["Explication", "Application", "Défi"]], ["echecs", ["Règles", "Jouer", "Académie", "Énigmes"]]]) {
    const html = await readFile(new URL(`../../catalogue/${id}/page.html`, import.meta.url), "utf8");
    assert.deepEqual(ongletsDeclares(html).map(o => o.titre), attendus);
  }
});
