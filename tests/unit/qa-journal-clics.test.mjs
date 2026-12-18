import test from "node:test";
import assert from "node:assert/strict";
import { journalClicsQA, mesuresComparables } from "../helpers/qa-journal-clics.mjs";

test("ordonne les clics et sépare action, repère visible et temps total", async () => {
  let t = 100;
  const j = journalClicsQA({ parcours: "DIALOGUE-01", maintenant: () => t });
  t = 110;
  await j.clic({ code: "INVITATION", cliquer: () => { t += 20; }, attendre: () => { t += 80; } });
  t = 300;
  await j.clic({ code: "ACCEPTER", cliquer: () => { t += 5; }, attendre: () => { t += 43; } });
  assert.deepEqual(j.rapport(), { parcours:"DIALOGUE-01", dureeParcoursMs:248, clics:[
    {numero:1,code:"INVITATION",debutMs:10,actionMs:20,versRepereMs:100,observationMs:100,resultat:"passe"},
    {numero:2,code:"ACCEPTER",debutMs:200,actionMs:5,versRepereMs:48,observationMs:48,resultat:"passe"}
  ]});
  j.rapport().clics[0].code = "MODIF";
  assert.equal(j.rapport().clics[0].code,"INVITATION");
});
test("ne transforme ni échec d’action ni attente expirée en temps réussi", async () => {
  let t = 0;
  const j = journalClicsQA({parcours:"COMPTE-01",maintenant:()=>t});
  await assert.rejects(j.clic({code:"SAUVEGARDE",cliquer:()=>{t=7;throw Error("incident");},attendre:()=>{}}));
  await assert.rejects(j.clic({code:"CONFIRMATION",cliquer:()=>{t+=4;},attendre:()=>{t+=10;return false;}}));
  assert.deepEqual(j.rapport().clics.map(c=>[c.resultat,c.versRepereMs,c.observationMs]), [["echec-clic",null,7],["echec-attente",null,14]]);
});
test("les rapports refusent les valeurs libres et les mesures incomplètes", async () => {
  assert.throws(()=>journalClicsQA({parcours:"https://maquette.example/compte?secret=1"}));
  const j=journalClicsQA({parcours:"COMPTE-01"});
  await assert.rejects(j.clic({code:"test@example.invalid",cliquer:()=>{},attendre:()=>{}}));
  assert.deepEqual(j.rapport().clics,[]);
  assert.throws(()=>mesuresComparables([100,200]));
  assert.deepEqual(mesuresComparables([300,100,200]),{essais:3,min:100,mediane:200,max:300});
});
