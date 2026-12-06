import { test } from "node:test";
import assert from "node:assert/strict";
import { gunzipSync, gzipSync } from "node:zlib";
import { corrigerModule, corrigerScript } from "../../worker/preprod/corriger-maquette-evaluations.mjs";

// Correctif des évaluations de la maquette de recette (PR 507, PC25 et PC27) : voir docs/recette/pr-507/.
// Le script réel de la maquette n'est pas dans le dépôt ; ce gabarit reprend ses points d'ancrage.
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

test("le correctif remplace la banque, la sélection, l'écran du résultat et la remise", () => {
  const s = corrigerScript(SCRIPT);
  assert.match(s, /fractions:\{\n {3}professeur:\[/);
  assert.match(s, /famille:\[\n {4}\["Combien valent 2\/5 \+ 1\/5 \?"/);
  assert.match(s, /questions:supported\(a,origine\)/);
  assert.match(s, /\+suite\(x\)\+'<\/div>';/);
  assert.match(s, /sessionSet\("correction:"\+choice,/);
  assert.throws(() => corrigerScript(s), /déjà corrigé/);
});

test("la consolidation familiale ne reprend pas les questions du devoir du professeur", async () => {
  const s = corrigerScript(SCRIPT);
  const travail = (id, origine) => ({ id, type: "evaluation", statut: "active", parametres: { nbQuestions: 5, notions: ["fractions"] } });
  const raw = { famille: { activites: [travail("f-1")] }, professeur: { activites: [travail("p-1"), travail("p-2")] } };
  const activites = await new Function(s + "\nreturn globalThis.renderConnectedWork;")()({ raw });
  const [famille, prof1, prof2] = activites.map((a) => a.questions.map((q) => q[0]));
  assert.equal(famille.length, 5);
  assert.equal(famille.filter((q) => prof1.includes(q)).length, 0);
  assert.deepEqual([...prof2].sort(), [...prof1].sort());
  assert.notDeepEqual(prof2, prof1, "deux devoirs sur la même notion n'ont pas le même ordre");
  for (const a of activites) for (const [, options, bonne] of a.questions) assert.ok(Number.isInteger(bonne) && bonne >= 0 && bonne < options.length);
});

test("le correctif s'applique aux quatre copies embarquées et refuse une carte incomplète", () => {
  const entree = (f) => `"/maquette-parcours/${f}":["text/javascript; charset=utf-8","${gzipSync(Buffer.from(SCRIPT)).toString("base64")}"]`;
  const module = "const K={" + ["bureau-connexion.js", "compte-connexion.js", "connexion.js", "famille-connexion.js"].map(entree).join(",") + "};";
  const corrige = corrigerModule(module);
  const copies = [...corrige.matchAll(/":\["text\/javascript; charset=utf-8","([A-Za-z0-9+/=]+)"\]/g)].map((m) => gunzipSync(Buffer.from(m[1], "base64")).toString("utf8"));
  assert.equal(copies.length, 4);
  for (const c of copies) assert.match(c, /const nomsNotions=/);
  assert.throws(() => corrigerModule(module.replace(entree("connexion.js") + ",", "")), /connexion\.js : 0 entrée/);
});
