import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { klSoloAchatQa } from "../../worker/recette/stripe-achat-isole/worker.mjs";
import { servirDroitsStripeQa } from "../../worker/recette/compte-pilote.mjs";
import { droitsStripeQa, offreStripeQa } from "../../worker/src/droits-stripe-qa.js";
import { integrerDroitsStripeApplication } from "../../worker/recette/correctifs/droits-stripe-application.mjs";
import { SOUSCRIPTIONS_PAR_DEFAUT } from "../../worker/src/souscriptions.js";

const ref="11111111-2222-4333-a444-555555555555", stripe="sub_FausseRecette";
const vraiDebut=Math.floor(Date.now()/1000)-15, fin=vraiDebut+28*86400;
const bdd=()=>{
  const sqlite=new DatabaseSync(":memory:");
  sqlite.exec(`PRAGMA foreign_keys=ON;
   CREATE TABLE comptes_locaux (id TEXT PRIMARY KEY);
   CREATE TABLE comptes_contacts (compte_local_id TEXT PRIMARY KEY, source TEXT, verifie_le INTEGER, courriel TEXT);
   CREATE TABLE comptes_qa_v02 (compte_id TEXT PRIMARY KEY, jetable INTEGER);
   CREATE TABLE stripe_qa_v02 (compte_id TEXT);
   INSERT INTO comptes_locaux VALUES ('jetable'),('autre');
   INSERT INTO comptes_contacts VALUES ('jetable','synthetique',null,'cycle.suffixe@recette.kermiclab.online'),('autre','synthetique',null,'qa.autre@recette.kermiclab.online');
   INSERT INTO comptes_qa_v02 VALUES ('jetable',1),('autre',0);`);
  for(const sql of ["stripe-achat-qa.sql","stripe-droits-qa.sql","stripe-droits-qa.sql"])sqlite.exec(readFileSync(new URL("../../worker/recette/"+sql,import.meta.url),"utf8"));
  const adapte=(sql,args=[])=>({bind:(...p)=>adapte(sql,p),
    first:async()=>sqlite.prepare(sql).get(...args)??null,
    run:async()=>({meta:sqlite.prepare(sql).run(...args)})});
  const DB={prepare:adapte,batch:async(stmts)=>{
    sqlite.exec("BEGIN");try{const r=[];for(const stmt of stmts)r.push(await stmt.run());sqlite.exec("COMMIT");return r;}
    catch(e){sqlite.exec("ROLLBACK");throw e;}
  }};
  return {sqlite,env:{DB,QA_STRIPE_DROITS_V1:"1"}};
};

function sandbox(offre,{live=false, factureCorrespond=true, prixCorrespond=true}={}) {
  const calls=[], tag="kl-solo-droits-qa-"+ref.replaceAll("-","");
  const montant=offre==="solo-base"?99:499;
  const price={id:"price_FauxRecette",lookup_key:"kermiclab-"+offre+"-month",active:true,livemode:false,type:"recurring",
    currency:"eur",unit_amount:prixCorrespond?montant:100,recurring:{interval:"month",interval_count:1}};
  let sub={id:stripe,livemode:live,customer:"cus_FauxRecette",metadata:{kermiclab_solo_qa:tag},status:"active",
    trial_start:null,trial_end:null,cancel_at_period_end:false,items:{has_more:false,data:[{id:"si_FauxRecette",quantity:1,price,current_period_start:vraiDebut,current_period_end:fin}]},
    latest_invoice:{id:"in_FausseRecette",livemode:false,customer:"cus_FauxRecette",currency:"eur",status:"paid",
      amount_due:montant,amount_paid:montant,amount_remaining:0,parent:{subscription_details:{subscription:factureCorrespond?stripe:"sub_Autre"}},
      lines:{data:[{period:{start:vraiDebut,end:fin},parent:{subscription_item_details:{subscription_item:"si_FauxRecette"}},pricing:{price_details:{price:price.id}}}]}}};
  const http=async(url,o)=>{
    const p=new URL(url).pathname,m=o.method;calls.push([m,p,o.body]);
    assert.equal(new URL(url).origin,"https://api.stripe.com");
    if(p==="/v1/account")return Response.json({id:"acct_FausseRecette"});
    if(p==="/v1/prices")return Response.json({has_more:false,data:[price]});
    if(p==="/v1/customers")return Response.json({has_more:false,data:[{id:sub.customer,livemode:false,email:tag+"@example.invalid",metadata:{kermiclab_solo_qa:tag},balance:0}]});
    if(p==="/v1/subscriptions")return Response.json({has_more:false,data:[sub]});
    if(p==="/v1/subscriptions/"+stripe&&m==="POST"){assert.equal(o.body.get("cancel_at_period_end"),"true");sub={...sub,cancel_at_period_end:true};return Response.json(sub);}
    assert.fail("appel Stripe inattendu : "+m+" "+p);
  };
  return {calls,expire(){sub={...sub,status:"canceled",ended_at:fin};},
    req: (action, autres={})=>klSoloAchatQa(new Request("https://stripe-recette.internal/solo-achat-qa",
      {method:"POST",body:JSON.stringify({action,ref,offre,...(action==="acheter-droits"?{}:{stripe})})}),
      {STRIPE_ACHAT_TEST_KEY:"rk_test_FausseCle",STRIPE_SANDBOX_ACCOUNT_ID:"acct_FausseRecette",QA_STRIPE_DROITS_V1:"1",...autres},http)};
}

for (const offre of ["solo-base","solo-ia"]) test("droit "+offre+" : facture à l'origine, actif avant échéance, retiré à la borne",async()=>{
  const {sqlite,env}=bdd();
  sqlite.prepare("INSERT INTO stripe_achat_qa (ref,compte_id) VALUES (?,?)").run(ref,"jetable");
  sqlite.prepare("INSERT INTO stripe_droits_qa (ref,offre) VALUES (?,?)").run(ref,offre);
  const faux=sandbox(offre), reponse=(v,statut=200)=>({v,statut}), clock=()=>vraiDebut+20;
  const envoyer=async(_path,data)=>(await faux.req(data.action)).json();
  const app=(action,prop={})=>servirDroitsStripeQa(env,"jetable",{action,confirmation:"SOLO-SANDBOX-"+action.toUpperCase(),...prop},"POST",envoyer,reponse,clock);
  assert.equal(await droitsStripeQa(env,"compte-local","jetable",vraiDebut),null);
  const achat=await app("acheter-droits",{offre});
  assert.equal(achat.statut,200);assert.equal(achat.v.plan,offre);assert.equal(achat.v.fin,fin);
  const nb=faux.calls.length;
  assert.equal((await app("acheter-droits",{offre})).statut,200);
  assert.equal(faux.calls.length,nb,"une confirmation rejouée ne facture pas à nouveau");
  const actif=await droitsStripeQa(env,"compte-local","jetable",vraiDebut+20);
  assert.equal(offreStripeQa(actif,SOUSCRIPTIONS_PAR_DEFAUT).fonctionnalites.includes("ia.equipe"),offre==="solo-ia");
  assert.equal(await droitsStripeQa({...env,QA_STRIPE_DROITS_V1:"0"},"compte-local","jetable",vraiDebut+20),null);
  assert.equal(await droitsStripeQa(env,"compte-local","autre",vraiDebut+20),null);
  const ann=await app("annuler-renouvellement");
  assert.equal(ann.statut,200);assert.equal(ann.v.etat,"annulation-programmee");
  assert.equal(faux.calls.some(x=>x[0]==="DELETE"),false);
  assert.equal((await droitsStripeQa(env,"compte-local","jetable",fin-1)).annulationProgrammee,true);
  assert.equal(await droitsStripeQa(env,"compte-local","jetable",fin),null);
  faux.expire();
  assert.equal((await app("annuler-renouvellement")).v.etat,"annule");
  sqlite.prepare("DELETE FROM comptes_locaux WHERE id=?").run("jetable");
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM stripe_droits_qa").get().n,0);
  assert.equal(await droitsStripeQa(env,"compte-local","jetable",vraiDebut+20),null);
});

test("refus : option désactivée, réponse live, facture d'un autre abonnement et mauvais prix",async()=>{
  const f=sandbox("solo-ia");
  assert.equal((await f.req("acheter-droits",{QA_STRIPE_DROITS_V1:"0"})).status,400);
  assert.equal(f.calls.length,0);
  for(const mod of [{live:true},{factureCorrespond:false},{prixCorrespond:false}]){
    const fixture=sandbox("solo-ia",mod);
    assert.equal((await fixture.req("acheter-droits")).status,409);
    assert.equal(fixture.calls.some(x=>x[0]!=="GET"),false);
  }
});

test("la colle du candidat arrête le build sur une ancre dérivée",()=>{
  const source=readFileSync(new URL("../../worker/recette/generated/application.js.fragment",import.meta.url),"utf8");
  const code=integrerDroitsStripeApplication(source);
  assert.match(code,/await droitsStripeQa\(e,r,t\)/);
  assert.match(code,/periodePayeeFin:o.droitsSandbox.fin/);
  assert.throws(()=>integrerDroitsStripeApplication(source.replace("let c=a.find(p=>p.id===s)","let c=a.find(changement)")),/Point d’insertion/);
});
