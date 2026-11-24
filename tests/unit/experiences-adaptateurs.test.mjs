import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { indexerHTML, indexerJavaScript, indexerDonneesJSON, creerAdaptateursSources } from "../../scripts/lib/experiences-adaptateurs.mjs";

test("sources S6 : les littéraux imbriqués et concaténés sont lus sans exécuter le module", () => {
  const code = `import './absent.mjs'; throw Error('ne pas exécuter');
    const source = { experienceId: 'lecon-unite', title: 'Le ' + 'cercle', start: -30,
      nested: { values: [1, null, false, { text: '}' }] },
      check(c) { throw Error('ne pas appeler'); } };`;
  const donnees = indexerJavaScript(code);
  const valeur = donnees.get("lecon-unite");
  assert.equal(valeur.title, "Le cercle");
  assert.equal(valeur.start, -30);
  assert.deepEqual(valeur.nested.values, [1, null, false, { text: "}" }]);
  assert.equal(valeur.check.preparedExpression.kind, "FunctionExpression");
  assert.match(valeur.check.preparedExpression.sha256, /^[a-f0-9]{64}$/);
  assert.equal(typeof valeur.check, "object");
});

test("sources S6 : une modification de règle ou de dépendance change l'empreinte préparée", () => {
  const code = limite => `const limite = ${limite}; const lecon = { experienceId: 'l', check: c => c.x < limite };`;
  const a = indexerJavaScript(code(1)).get("l").check;
  const b = indexerJavaScript(code(2)).get("l").check;
  assert.equal(a.preparedExpression.sha256, b.preparedExpression.sha256);
  assert.notEqual(a.preparedExpression.contextSha256, b.preparedExpression.contextSha256);
  const autre = indexerJavaScript(code(1).replace("< limite", "> limite")).get("l").check;
  assert.notEqual(a.preparedExpression.sha256, autre.preparedExpression.sha256);
  assert.deepEqual(indexerJavaScript(code(1).replace("const limite", "/* commentaire */ const limite")).get("l").check, a);
});

test("sources S6 : ancres JavaScript ambiguës, calculées et propriétés dangereuses refusées", () => {
  for (const code of [
    "const a = {experienceId:'x'}, b = {experienceId:'x'};",
    "const a = {experienceId: 'x' + suffixe};",
    "const a = {experienceId: 'x', experienceId: 'y'};",
    "const a = {experienceId: 'x', __proto__: {polluted:true}};",
    "const a = {experienceId: 'x', ...autre};"
  ]) assert.throws(() => indexerJavaScript(code));
});

test("sources S6 : HTML parsé, éléments réparés et données inline sans exécution", () => {
  const index = indexerHTML(`<table><tr><td id="cellule">Terre &amp; Soleil</table>
    <script>throw Error('ne pas exécuter'); const lecon={experienceId:'quiz-terre', question:'Jour ou nuit ?'};</script>`);
  assert.equal(index.get("cellule").children[0], "Terre & Soleil");
  assert.equal(index.get("quiz-terre").question, "Jour ou nuit ?");
  for (const html of [
    '<p id="x">A</p><p id="x">B</p>',
    '<p id="x" id="y">A</p>',
    '<p data-experience-id="x">A</p><script>const x={experienceId:"x"};</script>'
  ]) assert.throws(() => indexerHTML(html));
});

test("sources S6 : le cache d'adaptateur suit le contenu et refuse une ancre absente", () => {
  const a = creerAdaptateursSources();
  const ref = { path: "catalogue/demo/page.html", anchor: "a" };
  assert.equal(a.html('<p id="a">A</p>', ref).children[0], "A");
  assert.equal(a.html('<p id="a">B</p>', ref).children[0], "B");
  assert.equal(a.html('<p id="b">B</p>', ref), undefined);
});

test("sources S6 : un champ pédagogique nommé reste lié à l'ancre persistante sans index de tableau", () => {
  const a = { experienceId: "niveau-cercle", paragraphes: ["Texte existant"], memo: ["Mémo existant"], learnerId: "interdit" };
  const index = indexerDonneesJSON({ niveaux: [a, { experienceId: "autre", paragraphes: ["Autre texte"] }] });
  assert.deepEqual(index.get("niveau-cercle:memo"), a.memo);
  assert.equal(index.has("niveau-cercle:learnerId"), false);
  const inverse = indexerDonneesJSON({ niveaux: [{ experienceId: "autre", paragraphes: ["Autre texte"] }, a] });
  assert.deepEqual(inverse.get("niveau-cercle:paragraphes"), index.get("niveau-cercle:paragraphes"));
  assert.throws(() => indexerDonneesJSON([{ experienceId: "niveau-cercle", memo: ["A"] }, { experienceId: "niveau-cercle:memo" }]), /dupliquée/);
  assert.throws(() => indexerDonneesJSON({ experienceId: true }), /invalide/);
});

test("sources S6 : les pages réelles du pilote se lisent statiquement", async () => {
  for (const fichier of ["catalogue/2048/page.html", "catalogue/echecs/page.html", "Sample/lab/systeme-solaire.html"]) {
    const source = await readFile(new URL("../../" + fichier, import.meta.url), "utf8");
    const index = indexerHTML(source);
    assert.ok(index.size > 0, fichier);
    assert.ok(index.has("kermiclab-meta"), fichier + " : métadonnées identifiables");
  }
});

test("sources S6 : exports préparés nommés et stables sans exposition des variables locales", () => {
  const code = "const prive=42; export const ROUND=8; export function placeQuestion() { throw Error('ne pas appeler'); }";
  const index = indexerJavaScript(code);
  assert.equal(index.get("export:ROUND"), 8);
  assert.equal(index.get("export:placeQuestion").preparedExpression.kind, "FunctionDeclaration");
  assert.equal(index.has("export:prive"), false);
  assert.equal(JSON.stringify(index.get("export:placeQuestion")).includes("ne pas appeler"), false);
  assert.equal(indexerJavaScript("const local=1;", { module: false }).size, 0);
  assert.throws(() => indexerJavaScript("export const a=1; const unite={experienceId:'export:a'};"), /dupliquée/);
});
