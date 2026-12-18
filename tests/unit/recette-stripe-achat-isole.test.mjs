import test from "node:test";
import assert from "node:assert/strict";
import {klSoloAchatQa} from "../../worker/recette/stripe-achat-isole/worker.mjs";

test("Stripe Solo QA : facture immédiate, changement de la ligne existante, annulation et refus des réponses live",async()=>{
 const ref="11111111-2222-4333-a444-555555555555",tag="kl-solo-achat-qa-"+ref.replaceAll("-","");
 const matchMonth="price_MoisQa001",matchYear="price_AnneeQa001";
 let sub=null,c=null,pm=null,writes=0,live=false;
 const prices=[["month",99,matchMonth],["year",990,matchYear]].map(([cycle,unit_amount,id])=>({id,unit_amount,lookup_key:"kermiclab-solo-base-"+cycle,active:true,livemode:false,type:"recurring",currency:"eur",recurring:{interval:cycle,interval_count:1}}));
 const invoice={livemode:false,customer:"cus_ClientQa001",currency:"eur",status:"paid",amount_paid:99,amount_due:99,amount_remaining:0};
 const http=async(u,o)=>{
  const path=new URL(u).pathname;assert.equal(new URL(u).origin,"https://api.stripe.com");assert.equal(o.redirect,"manual");
  const b=o.body;const list=data=>Response.json({has_more:false,data});
  if(path==="/v1/account")return Response.json({id:"acct_FauxSandboxRecette"});
  if(path==="/v1/prices")return list(prices);
  if(path==="/v1/customers"&&o.method==="GET")return list(c?[c]:[]);
  if(path==="/v1/customers"){writes++;c={id:"cus_ClientQa001",livemode:false,email:b.get("email"),metadata:{kermiclab_solo_qa:tag},balance:0};return Response.json(c);}
  if(path.endsWith("/payment_methods"))return list(pm?[pm]:[]);
  if(path.endsWith("/attach")){writes++;pm={id:"pm_DescriptQa001",customer:c.id,livemode:false,type:"card",card:{brand:"visa",last4:"4242"}};return Response.json(pm);}
  if(path==="/v1/subscriptions"&&o.method==="GET")return list(sub?[{...sub,livemode:live}]:[]);
  if(path==="/v1/subscriptions"){
    writes++;assert.equal(b.get("items[0][price]"),matchMonth);
    assert.equal(b.has("trial_period_days"),false);assert.equal(b.get("payment_behavior"),"error_if_incomplete");
    sub={id:"sub_AchatQa001",livemode:false,customer:c.id,metadata:{kermiclab_solo_qa:tag},trial_start:null,trial_end:null,status:"active",items:{has_more:false,data:[{id:"si_ItemQa001",quantity:1,price:{id:matchMonth}}]},latest_invoice:invoice};
  }else if(o.method==="POST"){
    writes++;assert.equal(b.get("items[0][id]"),"si_ItemQa001");assert.equal(b.get("items[0][price]"),matchYear);
    assert.equal(b.get("proration_behavior"),"none");
    sub.items.data[0].price.id=matchYear;
  }else if(o.method==="DELETE"){
    writes++;assert.equal(b.get("invoice_now"),"false");assert.equal(b.get("prorate"),"false");
    sub.status="canceled";sub.ended_at=1700000000;
  }else assert.fail(path);
  return Response.json(sub);
 };
 const invoke=async(action,stripe,env={STRIPE_ACHAT_TEST_KEY:"rk_test_FakeQa001",STRIPE_SANDBOX_ACCOUNT_ID:"acct_FauxSandboxRecette"})=>klSoloAchatQa(new Request("https://stripe-recette.internal/solo-achat-qa",{method:"POST",body:JSON.stringify({action,ref,...(stripe?{stripe}:{})})}),env,http);
 assert.equal((await invoke("acheter",undefined,{STRIPE_ACHAT_TEST_KEY:"rk_live_Fake"})).status,503);
 assert.equal((await invoke("acheter",undefined,{STRIPE_ACHAT_TEST_KEY:"rk_test_FakeQa001"})).status,503);
 assert.equal((await invoke("acheter",undefined,{STRIPE_ACHAT_TEST_KEY:"rk_test_FakeQa001",STRIPE_SANDBOX_ACCOUNT_ID:"acct_Autre"})).status,409);
 assert.equal(writes,0);
 assert.deepEqual(await (await invoke("acheter")).json(),{etat:"mensuel",stripe:"sub_AchatQa001",facture:99});
 await invoke("acheter");assert.equal(writes,3);
 live=true;assert.equal((await invoke("annualiser","sub_AchatQa001")).status,409);assert.equal(writes,3);
 live=false;assert.equal((await invoke("annualiser","sub_Another")).status,409);
 assert.deepEqual(await (await invoke("annualiser","sub_AchatQa001")).json(),{etat:"annuel",stripe:"sub_AchatQa001",facture:99});
 assert.equal((await (await invoke("annuler","sub_AchatQa001")).json()).etat,"annule");
 assert.equal((await (await invoke("annuler","sub_AchatQa001")).json()).etat,"annule");
 assert.equal(writes,5);
});
