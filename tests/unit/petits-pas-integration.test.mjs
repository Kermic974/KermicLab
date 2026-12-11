import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createHash } from "node:crypto";
import { scriptsEnLigne } from "../../scripts/lib/catalogue.mjs";
const html = readFileSync(new URL("../../Sample/lab/remediation-tdah.html", import.meta.url), "utf8");
const harness = readFileSync(new URL("../../Sample/lab/petits-pas-harness.mjs", import.meta.url), "utf8").replace(/^export /gm, "");
test("harness autonome identique au module et CSP valide", () => {
  const scripts = scriptsEnLigne(html);
  assert.equal(scripts.length, 1);
  const script = scripts[0].contenu;
  assert.ok(script.includes(harness));
  assert.ok(html.includes("sha256-" + createHash("sha256").update(script).digest("base64")));
  assert.ok(html.includes("connect-src 'none'"));
});

test("import À petits pas : cinq entrées invalides refusées sans toucher à l’état", async () => {
  const validators = html.slice(html.indexOf("function validDate("),html.indexOf("function daily("));
  const début = html.indexOf("$('importFile').onchange=async()=>");
  const fin = html.indexOf(";$('print').onclick",début);
  assert.ok(début>=0&&fin>début);
  const production = {version:1,tasks:[{ id:"temoin",title:"Témoin QA",domain:"Autre",energy:2,priorities:[],steps:[],done:null}],days:{},tomorrows:{}};
  const vide = {version:1,tasks:[],days:{},tomorrows:{}};
  const messages=[];
  let lecture=0,confirmations=0,écritures=0;
  const input={};
  const programme=runInNewContext(validators+"\nlet state=initial,lastSavedPayload;"+html.slice(début,fin)+";({etat:()=>state,agir:()=>$('importFile').onchange()});",{
    initial:production,$:()=>input,notify:x=>messages.push(x), confirm:()=>{confirmations++;return true;},save:()=>{écritures++;},
    mettreChronoEnPause(){},render(){},
  });
  const d=production.tasks[0];
  const contenus=['{"a":',JSON.stringify({...vide,version:90}),JSON.stringify({...vide,tasks:[d,d]}),'%PDF-1.4',JSON.stringify(vide)];
  for(let i=0;i<contenus.length;i++){
    Object.assign(input,{value:"faux",files:[{size:i===4?5*1024*1024+1:contenus[i].length,text:async()=>{lecture++;return contenus[i];}}]});
    await programme.agir();
    assert.equal(programme.etat(),production);
    assert.equal(input.value,"");
  }
  assert.equal(lecture,4);assert.equal(confirmations,0);assert.equal(écritures,0);
  assert.equal(messages.filter(x=>x.startsWith("Fichier non reconnu")).length,5);
  Object.assign(input,{value:"valide",files:[{size:100,text:async()=>JSON.stringify(vide)}]});
  await programme.agir();
  assert.equal(confirmations,1);assert.equal(écritures,1);
  assert.equal(JSON.stringify(programme.etat()),JSON.stringify(vide));
});
