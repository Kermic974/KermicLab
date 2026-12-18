// Service interne de recette ; aucun défaut vers un autre environnement.
export default {fetch: (req,env) => klSoloAchatQa(req,env)};
export async function klSoloAchatQa(req,env,http=fetch){
 const url=new URL(req.url);
 const out=(etat,props={},status=200)=>Response.json({etat,...props},{status,headers:{"cache-control":"no-store"}});
 if(url.origin!=="https://stripe-recette.internal"||url.pathname!=="/solo-achat-qa"||url.search||req.method!=="POST")return out("refuse",{},404);
 const k=env.STRIPE_ACHAT_TEST_KEY;
 if(!/^rk_test_[A-Za-z0-9]+$/.test(k||""))return out("cle-non-conforme",{},503);
 const compteAttendu=env.STRIPE_SANDBOX_ACCOUNT_ID;
 if(!/^acct_[A-Za-z0-9]+$/.test(compteAttendu||""))return out("sandbox-non-configuree",{},503);
 let p;try{const raw=await req.text();if(raw.length>160)throw Error();p=JSON.parse(raw);}catch{return out("refuse",{},400);}
 const action=p?.action,ref=p?.ref;
 if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(ref??"")||
    !["acheter","annualiser","annuler"].includes(action)||
    Object.keys(p).sort().join()!==(action==="acheter"?"action,ref":"action,ref,stripe")||
    (action!=="acheter"&&!/^sub_[A-Za-z0-9]+$/.test(p.stripe??"")))return out("refuse",{},400);
 const hdr={authorization:"Bearer "+k,"Stripe-Version":"2025-03-31.basil"};
 const tag="kl-solo-achat-qa-"+ref.replaceAll("-",""),email=tag+"@example.invalid";
 const query=(uri,data)=>uri+"?"+new URLSearchParams(data);
 let phase="compte";
 const provider=async(path,method="GET",params,id)=>{
   const r=await http("https://api.stripe.com"+path,{method,headers:{...hdr,...(params?{"content-type":"application/x-www-form-urlencoded"}:{}),...(id?{"idempotency-key":tag+"-"+id}:{})},body:params?new URLSearchParams(params):undefined,redirect:"manual",signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw Object.assign(Error("stripe"),{http:r.status});
   return r.json();
 };
 const un=x=>x.has_more===false&&Array.isArray(x.data)&&x.data.length<=1;
 const fail=()=>out("rapprochement-requis",{phase},409);
 try{
  if((await provider("/v1/account")).id!==compteAttendu)return fail();
  phase="tarifs";
  const ls=await provider(query("/v1/prices",[["active","true"],["limit","3"],["lookup_keys[]","kermiclab-solo-base-month"],["lookup_keys[]","kermiclab-solo-base-year"]]));
  if(ls.has_more!==false||ls.data?.length!==2)return fail();
  const price=(cycle,amount)=>ls.data.find(x=>x.lookup_key==="kermiclab-solo-base-"+cycle&&x.active===true&&x.livemode===false&&x.type==="recurring"&&x.currency==="eur"&&x.recurring?.interval===cycle&&x.recurring?.interval_count===1&&x.unit_amount===amount&&/^price_[A-Za-z0-9]+$/.test(x.id));
  const month=price("month",99),year=price("year",990);if(!month||!year)return fail();
  phase="client";
  const found=await provider(query("/v1/customers",{email,limit:"2"}));if(!un(found))return fail();
  if(!found.data.length&&action!=="acheter")return fail();
  const c=found.data[0]??await provider("/v1/customers","POST",{email,name:"KermicLab · Solo QA", "metadata[kermiclab_solo_qa]":tag},"client");
  if(c.livemode!==false||c.email!==email||c.metadata?.kermiclab_solo_qa!==tag||!/^cus_[A-Za-z0-9]+$/.test(c.id)||c.balance!==0||c.default_source||c.invoice_settings?.default_payment_method)return fail();
  phase="abonnement";
  const subs=await provider(query("/v1/subscriptions",[["customer",c.id],["status","all"],["limit","2"],["expand[]","data.latest_invoice"]]));
  if(!un(subs))return fail();
  const own=s=>s?.livemode===false&&s.customer===c.id&&s.metadata?.kermiclab_solo_qa===tag&&/^sub_[A-Za-z0-9]+$/.test(s.id)&&s.trial_start===null&&s.trial_end===null&&s.items?.has_more===false&&s.items.data?.length===1&&s.items.data[0].quantity===1;
  const pid=s=>s.items.data[0].price?.id;
  const factureOk=(s,amount)=>{const f=s.latest_invoice;return f?.livemode===false&&f.customer===c.id&&f.currency==="eur"&&f.status==="paid"&&f.amount_paid===amount&&f.amount_due===amount&&f.amount_remaining===0;};
  let s=subs.data[0];
  if(action==="acheter"){
   if(!s){
    phase="carte";
    const list=await provider(query("/v1/customers/"+c.id+"/payment_methods",{type:"card",limit:"2"}));
    if(!un(list))return fail();
    const pm=list.data[0]??await provider("/v1/payment_methods/pm_card_visa/attach","POST",{customer:c.id},"carte");
    if(pm.livemode!==false||pm.customer!==c.id||pm.type!=="card"||pm.card?.brand!=="visa"||pm.card?.last4!=="4242"||!/^pm_[A-Za-z0-9]+$/.test(pm.id))return fail();
    phase="abonnement";
    s=await provider("/v1/subscriptions","POST",{customer:c.id,default_payment_method:pm.id,"items[0][price]":month.id,"automatic_tax[enabled]":"false",collection_method:"charge_automatically",payment_behavior:"error_if_incomplete","metadata[kermiclab_solo_qa]":tag,"expand[]":"latest_invoice"},"achat");
   }
   if(!own(s)||s.status!=="active"||pid(s)!==month.id||!factureOk(s,99))return fail();
   return out("mensuel",{stripe:s.id,facture:99});
  }
  if(!own(s)||s.id!==p.stripe||![month.id,year.id].includes(pid(s)))return fail();
  const path="/v1/subscriptions/"+s.id;
  if(action==="annualiser"){
   if(s.status!=="active")return fail();
   if(pid(s)===month.id){
    if(!factureOk(s,99)||!/^si_[A-Za-z0-9]+$/.test(s.items.data[0].id))return fail();
    s=await provider(path,"POST",{"items[0][id]":s.items.data[0].id,"items[0][price]":year.id,proration_behavior:"none",payment_behavior:"error_if_incomplete","expand[]":"latest_invoice"},"annuel");
   }
   if(!own(s)||s.id!==p.stripe||s.status!=="active"||pid(s)!==year.id||![99,990].some(amount=>factureOk(s,amount)))return fail();
   return out("annuel",{stripe:s.id,facture:s.latest_invoice.amount_paid});
  }
  if(!["active","canceled"].includes(s.status))return fail();
  if(s.status==="active")s=await provider(path,"DELETE",{invoice_now:"false",prorate:"false"});
  if(!own(s)||s.id!==p.stripe||s.status!=="canceled"||!Number.isSafeInteger(s.ended_at))return fail();
  return out("annule",{stripe:s.id,annuleLe:s.ended_at});
 }catch(e){return out("stripe-non-confirme",{phase,http:Number.isInteger(e?.http)?e.http:0},503);}
}
