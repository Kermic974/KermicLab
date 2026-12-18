import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FICHIERS, corrigerScript } from "../../worker/recette/correctifs/evaluations-pc25-pc27.mjs";

// Correctif des évaluations de la maquette (PR 507, PC25 et PC27) : worker/recette/README.md.
const SCRIPT = [
  "function renderStudentWork({host,activities,request,esc,refresh,explain,known,reviewsAvailable=true,account=\"enfant\"}){",
  " const root=\"/maquette-parcours\";",
  " const scope=\"kermiclab:maquette:\"+account+\":travaux:v2:\";",
  " const sessionGet=k=>{try{return JSON.parse(sessionStorage.getItem(scope+k));}catch{return null;}};",
  " const sessionSet=(k,v)=>{try{sessionStorage.setItem(scope+k,JSON.stringify(v));return true;}catch{return false;}};",
  " const idOf=x=>x.origine+\":\"+x.id;",
  " function overview(x){",
  "  if(x.done)return '<div class=\"work-v2-result\"><h4>Travail remis</h4>'+",
  "   (x.reviewed?'<p>Relu</p>':reviewsAvailable?'<p>Pas encore de relecture signalée.</p>':'<p>La relecture n’a pas pu être vérifiée.</p>')+'</div>';",
  "  return '';",
  " }",
  " async function submit(x,d,choice,drafts,sessionRemove){",
  "  drafts.delete(choice);sessionRemove(\"brouillon:\"+choice);sessionSet(\"remise\",choice);",
  " }",
  "}",
  "globalThis.renderConnectedWork = async function renderConnectedWork({raw}) {",
  " const list=v=>Array.isArray(v)?v:[];",
  " const bank={",
  "  fractions:[[\"Q\",[\"a\",\"b\"],0]]",
  " };",
  " const kinds={evaluation:\"Évaluation\"};",
  " const echeancePassee=a=>false;",
  " const supported=a=>{",
  "  return [];",
  " };",
  " const family=globalThis.familyDashboard;",
  " const activities=[\"famille\",\"professeur\"].flatMap(origine=>list(raw?.[origine]?.activites).map(a=>({id:a.id,origine,questions:supported(a)})));",
  " return activities;",
  "};",
].join("\n");

// Extrait les banques et la sélection d'un script de la maquette et les exécute hors navigateur.
const debutBanques = (js) => (js.includes(" const evaluationExtras=") ? js.indexOf(" const evaluationExtras=") : js.indexOf(" const bank={"));
function selection(js) {
  const bloc = js.slice(debutBanques(js), js.indexOf(" const family=globalThis.familyDashboard;")).split("\n")
    .filter((l) => !/^ const (kinds|dateDuJour|echeancePassee|end|title|score)=/.test(l)).join("\n");
  return new Function("list", "echeancePassee", bloc + "; return { supported, bank, bankFamille };")((v) => (Array.isArray(v) ? v : []), () => false);
}
const travail = (id, notion = "fractions") => ({ id, type: "evaluation", statut: "active", parametres: { nbQuestions: 5, notions: [notion] } });

test("le correctif ajoute la banque familiale sans toucher à la banque existante, et corrige la sélection, le résultat et la remise", () => {
  const s = corrigerScript(SCRIPT);
  assert.ok(s.includes(" const bank={\n  fractions:[[\"Q\",[\"a\",\"b\"],0]]\n };"), "la banque existante reste intacte");
  assert.match(s, /const bankFamille=\{\n {2}fractions:\[\n {3}\["Combien valent 2\/5 \+ 1\/5 \?"/);
  assert.match(s, /questions:supported\(a,origine\)/);
  assert.match(s, /\+suite\(x\)\+'<\/div>';/);
  assert.match(s, /sessionSet\("correction:"\+choice,/);
  assert.throws(() => corrigerScript(s), /déjà corrigé/);
});

test("les quatre copies de la source de recette portent le correctif à l'identique", () => {
  const blocs = FICHIERS.map((f) => {
    const js = readFileSync(f, "utf8");
    assert.match(js, /questions:supported\(a,origine\)/, f.pathname);
    assert.match(js, /\+suite\(x\)\+'<\/div>';/, f.pathname);
    assert.match(js, /sessionSet\("correction:"\+choice,/, f.pathname);
    return js.slice(debutBanques(js), js.indexOf(" const family=globalThis.familyDashboard;"));
  });
  for (const b of blocs) assert.equal(b, blocs[0]);
});

test("PC25 : la consolidation familiale ne reprend pas les questions du devoir du professeur", () => {
  const { supported, bank, bankFamille } = selection(readFileSync(FICHIERS[0], "utf8"));
  for (const notion of Object.keys(bankFamille)) {
    const prof = supported(travail("p-1", notion), "professeur").map((q) => q[0]);
    const famille = supported(travail("f-1", notion), "famille").map((q) => q[0]);
    assert.equal(prof.length, 5); assert.equal(famille.length, 5);
    assert.equal(famille.filter((q) => prof.includes(q)).length, 0, notion);
  }
  for (const notion of Object.keys(bank)) {
    for (const origine of ["professeur", "famille"]) assert.equal(supported(travail("x-1", notion), origine).length, 5, `${notion} reste disponible (${origine})`);
    for (const [, options, bonne] of [...bank[notion], ...(bankFamille[notion] || [])]) assert.ok(Number.isInteger(bonne) && bonne >= 0 && bonne < options.length);
  }
  const a = supported(travail("p-1"), "professeur").map((q) => q[0]), b = supported(travail("p-2"), "professeur").map((q) => q[0]);
  assert.deepEqual(supported(travail("p-1"), "professeur").map((q) => q[0]), a, "ordre stable pour un même travail");
  assert.notDeepEqual(b, a, "ordre différent pour un autre travail");
  assert.deepEqual(supported({ ...travail("z"), parametres: { nbQuestions: 5, notions: ["inconnue"] } }, "famille"), []);
});
