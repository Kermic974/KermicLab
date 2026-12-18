import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { servirComptePilote } from "../../worker/recette/compte-pilote.mjs";

const url = new URL("https://preprod.kermiclab.online/recette/discussions-compte");
const id = "39b41258-522b-45d0-81de-22a522355d21";
const token = "A".repeat(43);
const config = { hote: url.hostname, mode: "preprod" };
const env = { DB: {}, COMPTES_LOCAUX_SECRET: "fictif", QA_DISCUSSIONS_HUMAINES: "1" };
const execute = (request, app, e=env, conf=config) => servirComptePilote(request,url,e,{},app,{},conf);

test("une inscription ouverte n’active pas la messagerie QA sans son réglage explicite", async () => {
  const app = { fetch() { assert.fail("le service de compte ne doit pas être appelé"); } };
  assert.equal(await execute(new Request(url), app, { DB: {} }), null);
  assert.equal(await execute(new Request(url), app, env, { ...config, mode: "production" }), null);
});

test("une visite démo n’a pas de session de messagerie humaine", async () => {
  const app = { fetch() { assert.fail("le service ne doit pas être appelé sans session"); } };
  assert.equal((await execute(new Request(url), app)).status, 401);
});

test("le compte authentifié est celui vérifié par le service de comptes", async () => {
  let called=0;
  const app={ async fetch(req, delegated) {
    ++called;
    assert.equal(new URL(req.url).pathname, "/api/compte-local/moi");
    assert.equal(req.headers.get("authorization"), "Bearer "+token);
    assert.equal(delegated.DB, env.DB);
    return Response.json({ id });
  }};
  globalThis.klDiscussionsCompteQa = async (req, selected, target, mode, actor) => {
    assert.equal(selected.DB, env.DB);
    assert.equal(target, url);
    assert.equal(mode, "preprod");
    assert.equal(actor, id);
    return Response.json({ moi:actor, contacts:[], fils:[], invitations:[] });
  };
  try {
    const req=new Request(url,{headers:{authorization:"Bearer "+token}});
    const r=await execute(req,app);
    assert.equal(called,1);
    assert.equal(r.status,200);
    assert.equal((await r.json()).moi,id);
  } finally { delete globalThis.klDiscussionsCompteQa; }
});

test("l’extension QA s’appuie sur le même moteur de fils et ne monte pas les agents", async () => {
  const route=await readFile(new URL("../../worker/recette/recette.js",import.meta.url),"utf8");
  const browser=await readFile(new URL("../../worker/recette/ressources/maquette-parcours/connexion.js",import.meta.url),"utf8");
  assert.match(route,/return await klHumanThreads\(request,db,'',url,env,\{who,names\}\)/);
  assert.match(route,/qa&&\(x\.action\.startsWith\('conseillers-'\)\|\|x\.action\.startsWith\('expose-groupe-'\)\)/);
  assert.match(route,/INSERT INTO maquette_recette_hum_messages\(fil,id,acteur,epoch,iv,chiffre,created\)/);
  assert.match(browser,/if\(!humanOnly&&r\.type==='groupe'&&mode==='messages'\)/);
  assert.match(browser,/mountKlHumanThreads\(out,\{id:'qa-'\+initialHuman\.moi,request,initialHuman,session,humanOnly:true\}\)/);
});

test("groupe du compte neuf : création, invitation, acceptation et transport chiffré sur SQL local", async (t) => {
  const { DatabaseSync } = await import("node:sqlite");
  const { runInNewContext } = await import("node:vm");
  const folder = new URL("../../worker/recette/",import.meta.url);
  const read = p => readFile(new URL(p,folder),"utf8");
  const [route,schema,contacts,qa,dossiers]=await Promise.all([
    "recette.js","d1-structure.sql","contacts-techniques.sql","d1-qa-discussions.sql","d1-qa-dossiers.sql"
  ].map(read));
  const memory=new DatabaseSync(":memory:");
  memory.exec("CREATE TABLE comptes_locaux(id TEXT PRIMARY KEY);"+schema+contacts+qa+dossiers);
  const autre="71fdd3fb-8331-4758-9973-9e84493751bf";
  const nonLie="f698716f-3285-4db4-bfa0-89248c051668";
  for(const [uuid,label] of [[id,"Camille"],[autre,"Alex"],[nonLie,"Noa"]]){
    memory.prepare("INSERT INTO comptes_locaux VALUES(?)").run(uuid);
    memory.prepare("INSERT INTO comptes_contacts VALUES(?,?,'synthetique',NULL)").run(uuid,label.toLowerCase()+".demo@preprod.kermiclab.online");
    memory.prepare("INSERT INTO maquette_qa_discussion_comptes VALUES(?,'preprod','solo',?)").run(uuid,label+" QA");
  }
  memory.prepare("INSERT INTO maquette_qa_discussion_liens VALUES(?,?)").run(id,autre);
  const db={
    prepare(sql){
      // D1 indexes ?N from positional bindings; node:sqlite exposes those as named.
      // Normalize explicitly so SELECT ?1…?N keeps the same binding order locally.
      return {bind(...args){
        let index=0, ordered=[];
        const normalized=sql.replace(/\?(\d+)?/g,(_full,n)=>{const p=n?Number(n):index+1;index=Math.max(index,p);ordered.push(args[p-1]);return "?";});
        const op=memory.prepare(normalized);
        return {async first(){return op.get(...ordered)||null;},async all(){return {results:op.all(...ordered)};},
          async run(){return op.columns().length?{results:op.all(...ordered)}:{meta:{changes:op.run(...ordered).changes}};}};
      }};
    },
    async batch(statements){
      memory.exec("BEGIN");
      try {const results=[];for(const stmt of statements)results.push(await stmt.run());memory.exec("COMMIT");return results;}
      catch(e){memory.exec("ROLLBACK");throw e;}
    }
  };
  const block=(from,to)=>route.slice(route.indexOf(from),route.indexOf(to,route.indexOf(from)+from.length));
  const source=[
    "const personaJson=(data,status=200)=>Response.json(data,{status});",
    block("async function lirePetitJson(","async function experiencesMaquette("),
    block("const klHumanFixtureCte","// For moderation:"),
    block("const klTrustBytes","async function klTrustPub("),
    "const feThreadResourceCatalogue=async()=>new Map();",
    block("const klGroupFavoriteField","async function klHumanFavorite("),
    block("const klGroupAdvisorsUnreadSql","async function klGroupAdvisors("),
    block("// Cohorte QA explicitement","const klReportDay"),
    "klDiscussionsCompteQa"
  ].join("\n");
  const dispatch=runInNewContext(source,{Response,TextDecoder,TextEncoder,crypto,URL,URLSearchParams,atob,btoa});
  const selected={DB:db,QA_DOSSIERS_TEST:"1"};
  const get=actor=>dispatch(new Request(url),selected,url,"preprod",actor);
  const post=(actor,body)=>dispatch(new Request(url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}),selected,url,"preprod",actor);
  const contactsA=(await (await get(id)).json()).contacts;
  assert.deepEqual(contactsA,[{id:autre,nom:"Alex QA"}]);
  assert.deepEqual((await (await get(nonLie)).json()).contacts,[]);
  const opened=await post(id,{action:"groupe"});
  assert.equal(opened.status,200);
  const {fil}=await opened.json();
  assert.equal((await post(id,{action:"inviter",fil,contact:autre})).status,200);
  assert.deepEqual((await (await get(autre)).json()).invitations,[{fil,owner:"Camille QA"}]);
  assert.equal((await post(autre,{action:"accepter",fil})).status,200);
  const accepted=await (await get(autre)).json();
  assert.equal(accepted.invitations.length,0);
  assert.equal(accepted.fils[0].fil,fil);
  assert.equal(accepted.fils[0].epoch,2);
  assert.equal(memory.prepare("SELECT count(*) AS n FROM maquette_recette_hum_messages").get().n,0);
  // Fixtures d'appareils/enveloppe : on vérifie le transport, pas l'enrôlement navigateur.
  const device=crypto.randomUUID(), deviceToken=Buffer.alloc(32,7).toString("base64url");
  const fingerprint=Buffer.from(await crypto.subtle.digest("SHA-256",Buffer.from(deviceToken,"base64url"))).toString("base64url");
  memory.prepare("INSERT INTO maquette_recette_hum_appareils_v2 VALUES(?,?,?,?,?,'fiable',1)")
    .run(device,id,"B".repeat(87),"Navigateur QA",fingerprint);
  memory.prepare("INSERT INTO maquette_recette_hum_epoch_v2 VALUES(?,2,?)").run(fil,crypto.randomUUID());
  memory.prepare("INSERT INTO maquette_recette_hum_enveloppes_v2 VALUES(?,2,?,?,?,?)")
    .run(fil,device,device,"A".repeat(16),"B".repeat(64));
  const message="Chaque pas compte, même le plus petit.";
  const cle=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv},cle,new TextEncoder().encode(message));
  const msg={id:crypto.randomUUID(),fil,epoch:2,iv:Buffer.from(iv).toString("base64url"),chiffre:Buffer.from(ciphertext).toString("base64url")};
  assert.equal((await post(id,{action:"envoyer",...msg,device,token:deviceToken})).status,200);
  const stored=memory.prepare("SELECT * FROM maquette_recette_hum_messages").get();
  assert.equal(stored.chiffre,msg.chiffre);
  assert.ok(!JSON.stringify(stored).includes(message));
  const r=await post(autre,{action:"lire",fil});
  assert.equal(r.status,200);
  const room=await r.json();
  assert.equal(room.messages[0].chiffre,msg.chiffre);
  assert.equal(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv},cle,Buffer.from(room.messages[0].chiffre,"base64url"))),message);
  await t.test("Le signalement Test donne un reçu stable, sans texte ni file de modération",async()=>{
    assert.equal((await (await get(autre)).json()).dossiersTest,true);
    const created=await post(autre,{action:"signalement-test",fil,message:msg.id});
    assert.equal(created.status,201);
    const receipt=await created.json();
    assert.equal(receipt.etat,"recu-test");
    assert.equal(receipt.notification,false);
    const duplicate=await post(autre,{action:"signalement-test",fil,message:msg.id});
    assert.equal(duplicate.status,200);
    assert.deepEqual(await duplicate.json(),receipt);
    const records=memory.prepare("SELECT * FROM maquette_qa_signalements_test").all();
    assert.equal(records.length,1);
    assert.deepEqual(Object.keys(records[0]).sort(),["auteur_id","cree_a","fil_id","id","message_id"]);
    assert.equal(records[0].message_id,msg.id);
    assert.equal(memory.prepare("SELECT COUNT(*) AS n FROM maquette_recette_signalements").get().n,0);
  });
  await t.test("Le reçu d’effacement jetable ne supprime ni compte, ni fil, ni message",async()=>{
    memory.prepare("INSERT INTO maquette_qa_effacement_jetables VALUES(?)").run(autre);
    const persistent=await (await post(id,{action:"effacement-test-etat"})).json();
    assert.equal(persistent.eligible,false);
    const before=await (await post(autre,{action:"effacement-test-etat"})).json();
    assert.deepEqual(before,{eligible:true,id:null,etat:"aucune-demande",effacement:false});
    const created=await post(autre,{action:"effacement-test-demander"});
    assert.equal(created.status,201);
    const receipt=await created.json();
    assert.equal(receipt.effacement,false);
    const duplicate=await post(autre,{action:"effacement-test-demander"});
    assert.equal(duplicate.status,200);
    assert.deepEqual(await duplicate.json(),receipt);
    assert.deepEqual(await (await post(autre,{action:"effacement-test-etat"})).json(),{eligible:true,...receipt});
    assert.equal(memory.prepare("SELECT COUNT(*) AS n FROM maquette_qa_demandes_effacement").get().n,1);
    assert.equal(memory.prepare("SELECT COUNT(*) AS n FROM comptes_locaux").get().n,3);
    assert.equal((await (await post(autre,{action:"lire",fil})).json()).messages[0].chiffre,msg.chiffre);
  });
  memory.close();
});
