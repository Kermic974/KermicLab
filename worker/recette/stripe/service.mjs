const accountId="__STRIPE_COMPTE_RECETTE__";
const familySub="__STRIPE_ABONNEMENT_FAMILLE__";
const expected=new Map([["solo-base",[50,99,990]],["solo-ia",[166,499,4990]],["parent",[266,799,7990]],["enseignant",[833,2499,24990]],["parent-prof",[1000,2999,29990]],["enfant-supplement",[33,99,990]]].flatMap(([offer,amounts])=>["week","month","year"].map((interval,i)=>["kermiclab-"+offer+"-"+interval,{amount:amounts[i],interval}])));
const json=(value,status=200)=>Response.json(value,{status,headers:{"cache-control":"no-store","x-content-type-options":"nosniff"}});
export async function stripeStatus(request,env,http=fetch){
 const url=new URL(request.url);
 if(request.method!=="GET"||url.origin!=="https://stripe-recette.internal"||url.pathname!=="/status"||url.search) return json({etat:"refuse"},404);
 const key=env.STRIPE_READ_TEST_KEY;
 if(!key)return json({etat:"cle-absente"});
 if(!/^rk_test_[A-Za-z0-9]+$/.test(key))return json({etat:"cle-non-conforme"});
 let phase="compte";
 const fail=(type,httpCode=0)=>Object.assign(Error(type),{httpCode});
 const get=async path=>{
   const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),8000);
   try {
     const r=await http("https://api.stripe.com"+path,{method:"GET",headers:{authorization:"Bearer "+key},redirect:"manual",signal:ctrl.signal});
     if(!r.ok)throw fail(r.status===401?"cle-rejetee":r.status===403?"droits-insuffisants":"stripe-indisponible",r.status);
     return await r.json();
   }catch(e){if(e.httpCode)throw e;throw fail(ctrl.signal.aborted?"delai-stripe":String(e?.message||"").includes("Illegal invocation")?"appel-non-lie":"erreur-reseau");}
   finally{clearTimeout(timer);}
 };
 try{
   const a=await get("/v1/account");
   if(a.id!==accountId)return json({etat:"mauvais-compte"});
   phase="catalogue"; const p=await get("/v1/prices?active=true&limit=100");
   if(!Array.isArray(p.data)||p.has_more!==false||p.data.some(x=>x.livemode!==false))return json({etat:"catalogue-invalide"});
   const counts=new Map;
   for(const q of p.data){
     const x=expected.get(q.lookup_key);if(!x)continue;
     if(q.currency==="eur"&&q.active===true&&q.type==="recurring"&&q.unit_amount===x.amount&&q.recurring?.interval===x.interval&&q.recurring?.interval_count===1)
       counts.set(q.lookup_key,(counts.get(q.lookup_key)||0)+1);
   }
   const total=[...counts.values()].filter(n=>n===1).length;
   const f=await get("/v1/subscriptions/"+familySub).catch(()=>null);
   const statuses=new Set(["trialing","active","canceled","past_due","unpaid","incomplete","incomplete_expired","paused"]);
   const famille=f?.livemode===false&&f.id===familySub&&statuses.has(f.status)
     ?{statut:f.status,fin:Number.isSafeInteger(f.trial_end)&&f.trial_end>0?f.trial_end:null,annulationSansCarte:f.trial_settings?.end_behavior?.missing_payment_method==="cancel"}:null;
   const tax=await get("/v1/tax/settings").catch(()=>null);
   return json({etat:"connecte",prixConformes:total,prixAttendus:expected.size,famille,tax:tax?.livemode===false&&["active","pending"].includes(tax.status)?tax.status:null});
 }catch(e){return json({etat:["cle-rejetee","droits-insuffisants","stripe-indisponible"].includes(e?.message)?e.message:"stripe-indisponible",phase,technique:["delai-stripe","appel-non-lie","erreur-reseau"].includes(e?.message)?e.message:null,httpCode:Number.isSafeInteger(e?.httpCode)?e.httpCode:0});}
}
export default {fetch(request,env){const fetchStripe=(...p)=>globalThis.fetch(...p); const path=new URL(request.url).pathname; if(path==="/solo-achat-qa")return klSoloAchatQa(request,env,fetchStripe); if(path==="/card-trial-cancel")return klTrialCancel(request,env,fetchStripe); if(path==="/account-subscriptions")return klBillingReadSubs(request,env,fetchStripe); if(path==="/reconciliation-stock"||path==="/reconciliation-pollenrive")return klReconStripe(request,env,fetchStripe); if(path==="/finance-summary")return klStripeFinanceRead(request,env,fetchStripe); if(path==="/card-trial-stock")return klCardStock(request,env,fetchStripe); if(path==="/card-trial")return klCardTrial(request,env,fetchStripe); if(path==="/coupon-order")return stripeCouponOrder(request,env,fetchStripe); return path==="/teacher-trial"?stripeTeacherTrial(request,env,fetchStripe):path==="/coupon"?stripeCoupon(request,env,fetchStripe):stripeStatus(request,env,fetchStripe);}};

const klCpnAllowedWorkers=new Set(["solo-base","solo-ia","parent","enseignant","parent-prof"]);
export async function stripeCoupon(request,env,http=fetch){
 const url=new URL(request.url);
 if(request.method!=="POST"||url.origin!=="https://stripe-recette.internal"||url.pathname!=="/coupon"||url.search)return json({etat:"refuse"},404);
 const k=env.STRIPE_COUPON_TEST_KEY;if(!k)return json({etat:"a-connecter"});
 if(!/^rk_test_[A-Za-z0-9]+$/.test(k))return json({etat:"mauvais-compte"});
 const raw=await request.text();if(raw.length>160)return json({etat:"refuse"},400);
 let p;try{p=JSON.parse(raw);}catch{return json({etat:"refuse"},400);}
 if(!p||Object.keys(p).sort().join()!=="plan,ref"||!klCpnAllowedWorkers.has(p.plan)||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(p.ref))return json({etat:"refuse"},400);
 const hdr={authorization:"Bearer "+k,"Stripe-Version":"2025-03-31.basil"};
 const send=async(path,opt={})=>await http("https://api.stripe.com"+path,{redirect:"manual",signal:AbortSignal.timeout(3000),headers:hdr,...opt});
 const get=async path=>{const r=await send(path);if(!r.ok)throw Error();return r.json();};
 try{
  if((await get("/v1/account")).id!==accountId)return json({etat:"mauvais-compte"});
  const lookup="kermiclab-"+p.plan+"-month";
  const price=await get("/v1/prices?"+new URLSearchParams({"lookup_keys[]":lookup,active:"true"}));
  const spec=expected.get(lookup);
  if(!Array.isArray(price.data)||price.data.length!==1)return json({etat:"indisponible"});
  const x=price.data[0], product=x.product;
  if(x.lookup_key!==lookup||x.livemode!==false||x.active!==true||x.type!=="recurring"||x.recurring?.interval!==spec.interval||x.recurring?.interval_count!==1||x.unit_amount!==spec.amount||x.currency!=="eur"||!/^prod_[A-Za-z0-9]+$/.test(product))return json({etat:"indisponible"});
  const id="klr_"+p.ref.replace(/-/g,"");
  const check=c=>c?.id===id&&c.livemode===false&&c.percent_off===100&&c.duration==="once"&&c.max_redemptions===1&&c.applies_to?.products?.length===1&&c.applies_to.products[0]===product;
  const previous=await send("/v1/coupons/"+id+"?"+new URLSearchParams({"expand[]":"applies_to"}));
  if(previous.ok){const y=await previous.json();return json(check(y)?{etat:"confirme",id}:{etat:"indisponible"});}
  if(previous.status!==404)return json({etat:"indisponible"});
  const form=new URLSearchParams({id,name:"KermicLab recette "+p.plan,duration:"once",percent_off:"100",max_redemptions:"1","applies_to[products][0]":product,"expand[0]":"applies_to"});
  const result=await send("/v1/coupons",{method:"POST",headers:{...hdr,"idempotency-key":id,"content-type":"application/x-www-form-urlencoded"},body:form});
  if(!result.ok)return json({etat:"indisponible"});
  const y=await result.json();return json(check(y)?{etat:"confirme",id}:{etat:"indisponible"});
 }catch{return json({etat:"indisponible"});}
}

/* Private service-binding route only. Keep the helper's public and preview URLs off. */
const klTeacherSandbox="__STRIPE_COMPTE_RECETTE__";
const klTeacherUuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const klTeacherPlans={annual:{amount:24990,interval:"year"},monthly:{amount:2499,interval:"month"}};
const klTeacherReply=(body,status=200)=>Response.json(body,{status,headers:{"cache-control":"no-store","x-content-type-options":"nosniff"}});
async function stripeTeacherTrial(request,env,http=fetch,now=()=>Date.now()){
 const url=new URL(request.url);
 if(request.method!=="POST"||url.origin!=="https://stripe-recette.internal"||url.pathname!=="/teacher-trial"||url.search)return klTeacherReply({etat:"refuse"},404);
 const key=env.STRIPE_TEACHER_TEST_KEY;
 if(!key)return klTeacherReply({etat:"cle-absente"},503);
 if(!/^rk_test_[A-Za-z0-9]+$/.test(key))return klTeacherReply({etat:"cle-non-conforme"},503);
 let p;try{const raw=await request.text();if(raw.length>190)return klTeacherReply({etat:"refuse"},400);p=JSON.parse(raw);}catch{return klTeacherReply({etat:"refuse"},400);}
 if(!p||Object.keys(p).sort().join()!=="cycle,ref"||!klTeacherUuid.test(p.ref)||!Object.hasOwn(klTeacherPlans,p.cycle))return klTeacherReply({etat:"refuse"},400);
 const hdr={authorization:"Bearer "+key};
 const send=async(path,form,id)=>{
  const res=await http("https://api.stripe.com"+path,{method:form?"POST":"GET",headers:form?{...hdr,"idempotency-key":id,"content-type":"application/x-www-form-urlencoded"}:hdr,body:form?new URLSearchParams(form):undefined,redirect:"manual",signal:AbortSignal.timeout(6000)});
  if(!res.ok)throw Error(res.status===401?"cle-rejetee":res.status===403?"droits-insuffisants":"stripe-indisponible");
  return res.json();
 };
 try{
  if((await send("/v1/account")).id!==klTeacherSandbox)return klTeacherReply({etat:"mauvais-compte"},503);
  const x=klTeacherPlans[p.cycle],lookup="kermiclab-enseignant-"+x.interval;
  const prices=await send("/v1/prices?"+new URLSearchParams({"lookup_keys[]":lookup,active:"true",limit:"2"}));
  const price=prices.data?.[0];
  if(prices.data?.length!==1||prices.has_more!==false||price.lookup_key!==lookup||!/^price_[A-Za-z0-9]+$/.test(price.id)||price.livemode!==false||price.active!==true||price.type!=="recurring"||price.currency!=="eur"||price.unit_amount!==x.amount||price.recurring?.interval!==x.interval||price.recurring?.interval_count!==1)
    return klTeacherReply({etat:"prix-invalide"},503);
  const ref=p.ref.replace(/-/g,""),tag="klrec-enseignant-"+ref,email="enseignant-"+ref+"@example.invalid";
  const customers=await send("/v1/customers?"+new URLSearchParams({email,limit:"2"}));
  if(!Array.isArray(customers.data)||customers.data.length>1||customers.has_more!==false)return klTeacherReply({etat:"reconciliation-requise"},409);
  const c=customers.data[0]??await send("/v1/customers",{email,name:"KermicLab · Enseignant de recette","metadata[kermiclab_recette]":tag},tag+"-customer");
  if(!/^cus_[A-Za-z0-9]+$/.test(c.id)||c.livemode!==false||c.email!==email||c.metadata?.kermiclab_recette!==tag||c.default_source||c.invoice_settings?.default_payment_method)
    return klTeacherReply({etat:"reconciliation-requise"},409);
  const subs=await send("/v1/subscriptions?"+new URLSearchParams({customer:c.id,status:"all",limit:"2","expand[]":"data.latest_invoice"}));
  if(!Array.isArray(subs.data)||subs.data.length>1||subs.has_more!==false)return klTeacherReply({etat:"reconciliation-requise"},409);
  const s=subs.data[0]??await send("/v1/subscriptions",{customer:c.id,"items[0][price]":price.id,trial_period_days:"7","trial_settings[end_behavior][missing_payment_method]":"cancel","automatic_tax[enabled]":"false",collection_method:"charge_automatically","payment_settings[save_default_payment_method]":"off","metadata[kermiclab_recette]":tag,"expand[0]":"latest_invoice"},tag+"-subscription");
  const inv=s.latest_invoice, items=s.items?.data;
  if(!/^sub_[A-Za-z0-9]+$/.test(s.id)||s.customer!==c.id||s.livemode!==false||s.status!=="trialing"||s.metadata?.kermiclab_recette!==tag||s.default_payment_method||s.default_source||s.trial_settings?.end_behavior?.missing_payment_method!=="cancel"||items?.length!==1||items[0].price?.id!==price.id||items[0].quantity!==1||!Number.isSafeInteger(s.trial_start)||s.trial_start>Math.floor(now()/1000)+60||s.trial_end-s.trial_start!==604800||inv?.livemode!==false||inv.currency!=="eur"||inv.amount_due!==0||inv.amount_paid!==0)
    return klTeacherReply({etat:"reconciliation-requise"},409);
  return klTeacherReply({etat:"confirme",ref:s.id,debut:s.trial_start,fin:s.trial_end,cycle:p.cycle,montant:x.amount,devise:"EUR",facture:0});
 }catch(e){return klTeacherReply({etat:["cle-rejetee","droits-insuffisants"].includes(e?.message)?e.message:"stripe-indisponible"},503);}
}

const klOrderPlans=Object.freeze({"solo-base":99,"solo-ia":499,parent:799,enseignant:2499,"parent-prof":2999});
const klOrderAccount="__STRIPE_COMPTE_RECETTE__";
const orderJson=(x,status=200)=>Response.json(x,{status,headers:{"cache-control":"no-store","x-content-type-options":"nosniff"}});
async function stripeCouponOrder(req,env,http=fetch){
 const url=new URL(req.url);
 if(req.method!=="POST"||url.origin!=="https://stripe-recette.internal"||url.pathname!=="/coupon-order"||url.search)return orderJson({etat:"refuse"},404);
 const k=env.STRIPE_COUPON_TEST_KEY;
 if(!k)return orderJson({etat:"cle-absente"},503);
 if(!/^rk_test_[A-Za-z0-9]+$/.test(k))return orderJson({etat:"cle-non-conforme"},503);
 let p;try{const s=await req.text();if(s.length>170)throw Error();p=JSON.parse(s);}catch{return orderJson({etat:"refuse"},400);}
 if(!p||Object.keys(p).sort().join()!=="plan,ref"||!Object.hasOwn(klOrderPlans,p.plan)||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(p.ref))return orderJson({etat:"refuse"},400);
 const sig="klr_"+p.ref.replace(/-/g,""),tag="klcommande_"+p.ref.replace(/-/g,""),email=tag+"@example.invalid";
 const send=async(path,data,action,accept404=false)=>{
  const post=!!data,h={authorization:"Bearer "+k,"Stripe-Version":"2025-03-31.basil"};
  if(post)Object.assign(h,{"idempotency-key":tag+"-"+action,"content-type":"application/x-www-form-urlencoded"});
  const r=await http("https://api.stripe.com"+path,{method:post?"POST":"GET",headers:h,body:post?new URLSearchParams(data):undefined,redirect:"manual",signal:AbortSignal.timeout(6000)});
  if(r.status===404&&accept404)return null;
  if(!r.ok)throw Error(r.status===401?"cle-rejetee":r.status===403?"droits-insuffisants":"stripe-indisponible");
  return r.json();
 };
 const query=(base,data)=>base+"?"+new URLSearchParams(data);
 const conflict=()=>orderJson({etat:"reconciliation-requise"},409);
 try{
  if((await send("/v1/account")).id!==klOrderAccount)return orderJson({etat:"mauvais-compte"},503);
  const lookup="kermiclab-"+p.plan+"-month",total=klOrderPlans[p.plan];
  const ps=await send(query("/v1/prices",{"lookup_keys[]":lookup,active:"true",limit:"2"}));
  const price=ps.data?.[0], product=price?.product;
  if(ps.data?.length!==1||ps.has_more!==false||price.lookup_key!==lookup||price.active!==true||price.livemode!==false||price.type!=="recurring"||price.currency!=="eur"||price.unit_amount!==total||price.recurring?.interval!=="month"||price.recurring?.interval_count!==1||!/^prod_[A-Za-z0-9]+$/.test(product))return orderJson({etat:"prix-invalide"},503);
  const coupons=await send(query("/v1/coupons/"+sig,{"expand[]":"applies_to"}),null,null,true);
  const coupon=coupons??await send("/v1/coupons",{id:sig,percent_off:"100",duration:"once",max_redemptions:"1","applies_to[products][0]":product, "expand[0]":"applies_to"},"coupon");
  if(coupon.id!==sig||coupon.livemode!==false||coupon.duration!=="once"||coupon.percent_off!==100||coupon.max_redemptions!==1||coupon.applies_to?.products?.length!==1||coupon.applies_to.products[0]!==product)return conflict();
  const cs=await send(query("/v1/customers",{email,limit:"2"}));
  if(!Array.isArray(cs.data)||cs.data.length>1||cs.has_more!==false)return conflict();
  if(!cs.data.length&&(!coupon.valid||coupon.times_redeemed!==0))return conflict();
  const c=cs.data[0]??await send("/v1/customers",{name:"KermicLab · Bon de recette",email,"metadata[kl_commande]":tag},"customer");
  if(c.livemode!==false||!/^cus_[A-Za-z0-9]+$/.test(c.id)||c.email!==email||c.metadata?.kl_commande!==tag||c.balance!==0||c.default_source||c.invoice_settings?.default_payment_method)return conflict();
  const invoices=await send(query("/v1/invoices",{customer:c.id,limit:"2"}));
  if(!Array.isArray(invoices.data)||invoices.data.length>1||invoices.has_more!==false)return conflict();
  if(!invoices.data.length&&(!coupon.valid||coupon.times_redeemed!==0))return conflict();
  let invoice=invoices.data[0]??await send("/v1/invoices",{customer:c.id,auto_advance:"false",collection_method:"charge_automatically","automatic_tax[enabled]":"false",pending_invoice_items_behavior:"exclude",currency:"eur","metadata[kl_commande]":tag,"metadata[kl_coupon]":sig},"invoice");
  const matches=x=>x?.customer===c.id&&x.livemode===false&&/^in_[A-Za-z0-9]+$/.test(x.id)&&x.metadata?.kl_commande===tag&&x.metadata?.kl_coupon===sig&&x.currency==="eur"&&x.auto_advance===false&&!x.default_payment_method&&!x.default_source;
  const lines=async()=>await send(query("/v1/invoices/"+invoice.id+"/lines",{limit:"2","expand[]":"data.discounts"}));
  if(!matches(invoice)||!["draft","paid"].includes(invoice.status))return conflict();
  let l=await lines();
  if(!Array.isArray(l.data)||l.data.length>1||l.has_more!==false)return conflict();
  if(!l.data.length){
   if(invoice.status!=="draft"||!coupon.valid||coupon.times_redeemed!==0)return conflict();
   await send("/v1/invoiceitems",{customer:c.id,invoice:invoice.id,quantity:"1","price_data[product]":product,"price_data[currency]":"eur","price_data[unit_amount]":String(total),"discounts[0][coupon]":sig,discountable:"true","metadata[kl_commande]":tag},"line");
   l=await lines();
  }
  const line=l.data?.[0],d=line?.discounts?.[0];
  if(l.data?.length!==1||l.has_more!==false||line.amount!==total||line.quantity!==1||line.metadata?.kl_commande!==tag||line.pricing?.price_details?.product!==product||line.discounts?.length!==1||(d?.coupon?.id??d?.source?.coupon)!==sig||line.discount_amounts?.[0]?.amount!==total)return conflict();
  invoice=await send("/v1/invoices/"+invoice.id);
  if(!matches(invoice)||invoice.total!==0||invoice.amount_due!==0||invoice.amount_paid!==0)return conflict();
  if(invoice.status==="draft")invoice=await send("/v1/invoices/"+invoice.id+"/finalize",{auto_advance:"false"},"finalize");
  if(!matches(invoice)||invoice.status!=="paid"||invoice.amount_due!==0||invoice.amount_paid!==0||invoice.total!==0)return conflict();
  return orderJson({etat:"confirme",invoice:invoice.id,coupon:sig,devise:"EUR",facture:0});
 }catch(e){return orderJson({etat:["cle-rejetee","droits-insuffisants"].includes(e?.message)?e.message:"stripe-indisponible"},503);}
}

async function klCardTrial(req,env,http=fetch){
 const url=new URL(req.url);
 const out=(etat,props={},status=200)=>Response.json({etat,...props},{status,headers:{"cache-control":"no-store"}});
 if(url.origin!=="https://stripe-recette.internal"||url.pathname!=="/card-trial"||url.search||req.method!=="POST")return out("refuse",{},404);
 const k=env.STRIPE_TEACHER_TEST_KEY;
 if(!/^rk_test_[A-Za-z0-9]+$/.test(k||""))return out("cle-non-conforme",{},503);
 const raw=await req.text();
 let p;
 try{if(raw.length>160)throw Error();p=JSON.parse(raw);}catch{return out("refuse",{},400);}
 const offers={"solo-base":[50,99,990],"solo-ia":[166,499,4990],parent:[266,799,7990],enseignant:[833,2499,24990],"parent-prof":[1000,2999,29990],"enfant-supplement":[33,99,990]};
 const cycles=["week","month","year"];
 if(!p||Object.keys(p).sort().join()!=="extra,interval,plan,ref"||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(p.ref)||!Object.hasOwn(offers,p.plan)||p.plan==="enfant-supplement"||!cycles.includes(p.interval)||!Number.isInteger(p.extra)||p.extra<0||p.extra>10||(p.extra>0&&!["parent","parent-prof"].includes(p.plan)))return out("refuse",{},400);
 const hdr={authorization:"Bearer "+k,"Stripe-Version":"2025-03-31.basil"};
 const tag="kl-carte-recette-"+p.ref.replaceAll("-",""),email=tag+"@example.invalid";
 let phase="compte";
 const send=async(path,data,key)=>{
  const post=!!data;
  const r=await http("https://api.stripe.com"+path,{method:post?"POST":"GET",headers:post?{...hdr,"idempotency-key":tag+"-"+key,"content-type":"application/x-www-form-urlencoded"}:hdr,body:post?new URLSearchParams(data):undefined,redirect:"manual",signal:AbortSignal.timeout(8000)});
  if(!r.ok){const e=(await r.json().catch(()=>({})))?.error;
   const code=["parameter_unknown","parameter_invalid_string","resource_missing","token_already_used","payment_method_unactivated","parameter_invalid_empty","invalid_request_error","api_key_expired","card_declined","idempotency_key_in_use"].includes(e?.code)?e.code:null;
   const param=["source","expand","expand[0]","payment_method","default_source","card","default_payment_method"].includes(e?.param)?e.param:null;
   const requestId=r.headers.get("request-id");
   throw Object.assign(Error("stripe"),{http:r.status,code,param,requestId:/^req_[A-Za-z0-9]+$/.test(requestId||"")?requestId:null});
  }
  return r.json();
 };
 const query=(uri,data)=>uri+"?"+new URLSearchParams(data);
 const conflict=()=>out("rapprochement-requis",{phase},409);
 try{
  if((await send("/v1/account")).id!=="__STRIPE_COMPTE_RECETTE__")return out("mauvais-compte",{},409);
  phase="tarifs";
  const chosen=p.extra?[p.plan,"enfant-supplement"]:[p.plan],look=chosen.map(s=>"kermiclab-"+s+"-"+p.interval);
  const items=await send(query("/v1/prices",[["active","true"],["limit","3"],...look.map(s=>["lookup_keys[]",s])]));
  if(items.has_more!==false||items.data?.length!==chosen.length)return conflict();
  const prices=look.map((s,i)=>items.data.find(q=>q.lookup_key===s&&q.active===true&&q.livemode===false&&q.currency==="eur"&&q.type==="recurring"&&q.recurring?.interval===p.interval&&q.recurring?.interval_count===1&&q.unit_amount===offers[chosen[i]][cycles.indexOf(p.interval)]&&/^price_[A-Za-z0-9]+$/.test(q.id)));
  if(prices.some(x=>!x))return conflict();
  phase="client";
  const found=await send(query("/v1/customers",{email,limit:"2"}));
  if(found.has_more!==false||!Array.isArray(found.data)||found.data.length>1)return conflict();
  phase="creation-client";
  const c=found.data[0]??await send("/v1/customers",{name:"KermicLab · Carte de recette",email,"metadata[kermiclab_recette]":tag},"customer-pm");
  if(c.livemode!==false||c.email!==email||c.metadata?.kermiclab_recette!==tag||!/^cus_[A-Za-z0-9]+$/.test(c.id)||c.balance!==0||c.default_source||c.invoice_settings?.default_payment_method)return conflict();
  phase="carte";
  const listed=await send(query("/v1/customers/"+c.id+"/payment_methods",{type:"card",limit:"2"}));
  if(listed.has_more!==false||!Array.isArray(listed.data)||listed.data.length>1)return conflict();
  const pm=listed.data[0]??await send("/v1/payment_methods/pm_card_visa/attach",{customer:c.id},"visa-test");
  if(pm.livemode!==false||pm.customer!==c.id||pm.type!=="card"||pm.card?.last4!=="4242"||pm.card?.brand!=="visa"||!/^pm_[A-Za-z0-9]+$/.test(pm.id))return conflict();
  phase="abonnement";
  const subs=await send(query("/v1/subscriptions",{customer:c.id,status:"all",limit:"2","expand[]":"data.latest_invoice"}));
  if(subs.has_more!==false||!Array.isArray(subs.data)||subs.data.length>1)return conflict();
  const form={customer:c.id,default_payment_method:pm.id,"items[0][price]":prices[0].id,trial_period_days:"7","trial_settings[end_behavior][missing_payment_method]":"cancel","automatic_tax[enabled]":"false",collection_method:"charge_automatically","payment_settings[payment_method_types][0]":"card","metadata[kermiclab_recette]":tag,"expand[]":"latest_invoice"};
  if(p.extra){form["items[1][price]"]=prices[1].id;form["items[1][quantity]"]=String(p.extra);}
  const s=subs.data[0]??await send("/v1/subscriptions",form,"subscription");
  const inv=s.latest_invoice;
  if(!/^sub_[A-Za-z0-9]+$/.test(s.id)||s.customer!==c.id||s.livemode!==false||s.status!=="trialing"||s.metadata?.kermiclab_recette!==tag||s.default_payment_method!==pm.id||s.trial_end-s.trial_start!==604800||s.items?.data?.length!==prices.length||prices.some((x,i)=>!s.items.data.some(y=>y.price?.id===x.id&&y.quantity===(i?p.extra:1)))||inv?.livemode!==false||inv.currency!=="eur"||inv.amount_due!==0||inv.amount_paid!==0)return conflict();
  return out("confirme",{ref:s.id,fin:s.trial_end,carte:"Visa-test",facture:0});
 }catch(e){return out("stripe-non-confirme",{phase,http:Number.isInteger(e?.http)?e.http:0,code:e?.code||null,param:e?.param||null,requestId:e?.requestId||null},503);}
}
async function klCardStock(req,env,http=fetch){
 const url=new URL(req.url);
 const out=(ok,data={})=>Response.json({ok,...data},{status:ok?200:409,headers:{"cache-control":"no-store"}});
 if(url.origin!=="https://stripe-recette.internal"||url.pathname!=="/card-trial-stock"||url.search||req.method!=="GET")return out(false);
 const key=env.STRIPE_READ_TEST_KEY;
 if(!/^rk_test_[A-Za-z0-9]+$/.test(key||""))return out(false);
 try{
  const get=async p=>{const r=await http("https://api.stripe.com"+p,{method:"GET",redirect:"manual",headers:{authorization:"Bearer "+key},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();return r.json();};
  if((await get("/v1/account")).id!=="__STRIPE_COMPTE_RECETTE__")return out(false);
  const a=await get("/v1/subscriptions?limit=100");
  if(a.has_more!==false||!Array.isArray(a.data)||a.data.some(x=>x.livemode!==false||!/^sub_[A-Za-z0-9]+$/.test(x.id)))return out(false);
  return out(true,{subscriptions:a.data.map(x=>({ref:x.id,tag:/^kl-carte-recette-[a-f0-9]{32}$/.test(x.metadata?.kermiclab_recette)?x.metadata.kermiclab_recette:null}))});
 }catch{return out(false);}
}

async function klStripeFinanceRead(req,env,http=fetch){
 const url=new URL(req.url);
 const reply=(x,status=200)=>Response.json(x,{status,headers:{"cache-control":"no-store"}});
 if(url.origin!=="https://stripe-recette.internal"||url.pathname!=="/finance-summary"||url.search||req.method!=="GET")return reply({etat:"refuse"},404);
 const a=env.STRIPE_READ_TEST_KEY,b=env.STRIPE_TEACHER_TEST_KEY;
 if(![a,b].every(x=>/^rk_test_[A-Za-z0-9]+$/.test(x||"")))return reply({etat:"cle-restreinte-indisponible"},503);
 const read=async(key,path,params={})=>{
  const r=await http("https://api.stripe.com"+path+"?"+new URLSearchParams(params),{method:"GET",redirect:"manual",headers:{authorization:"Bearer "+key},signal:AbortSignal.timeout(7000)});
  if(!r.ok)throw Object.assign(Error("stripe"),{http:r.status});return r.json();
 };
 async function check(key){return (await read(key,"/v1/account")).id==="__STRIPE_COMPTE_RECETTE__";}
 async function list(key,path,parameters){
  const all=[];let cursor;
  for(let page=0;page<3;page++){
   const x=await read(key,path,{...parameters,limit:"100",...(cursor?{starting_after:cursor}:{})});
   if(!Array.isArray(x.data)||x.data.some(r=>r.livemode!==false))throw Error("isolation");
   all.push(...x.data);
   if(x.has_more===false)return all;
   cursor=x.data.at(-1)?.id;if(!/^[a-z]+_[A-Za-z0-9]+$/.test(cursor||""))throw Error("pagination");
  }
  throw Error("pagination");
 }
 const from=Math.floor(Date.now()/1000)-30*86400;
 const byStatus=new Set(["trialing","active","past_due","unpaid","incomplete","incomplete_expired","paused","canceled"]);
 const allowed=new Set(["solo-base","solo-ia","parent","enseignant","parent-prof","enfant-supplement"]);
 try{
  if(!await check(a))return reply({etat:"mauvais-compte"},409);
  const subs=await list(a,"/v1/subscriptions",{status:"all"});
  const offerRows=new Map();const states={};
  let mrrCheck=0,unpriced=0,withCard=0,collectible=0;
  for(const s of subs){
   const state=byStatus.has(s.status)?s.status:"autre";states[state]=(states[state]||0)+1;
   if(!["trialing","active"].includes(state))continue;
   const hasCard=!!(s.default_payment_method||s.default_source);
   if(hasCard)withCard++;
   let ok=s.items?.has_more===false&&Array.isArray(s.items.data)&&s.items.data.length>0;
   let m=0,base=null;
   for(const i of s.items?.data||[]){
    const q=i.price,k=/^kermiclab-(.+)-(week|month|year)$/.exec(q?.lookup_key||"");
    const factor=q?.recurring?.interval==="year"?1/12:q?.recurring?.interval==="month"?1:q?.recurring?.interval==="week"?52/12:0;
    if(!k||!allowed.has(k[1])||q.currency!=="eur"||!Number.isSafeInteger(q.unit_amount)||!factor||q.recurring.interval!==k[2]||q.recurring.interval_count!==1||!Number.isSafeInteger(i.quantity)){ok=false;break;}
    if(k[1]!=="enfant-supplement"){if(base)ok=false;base=k[1];}
    m+=q.unit_amount*i.quantity*factor;
   }
   if(!ok||!base){unpriced++;continue;}
   const row=offerRows.get(base)||{offre:base,quantite:0,carte:0,mrrCents:0,actifCents:0};
   row.quantite++;row.carte+=Number(hasCard);row.mrrCents+=m;
   if(state==="active")row.actifCents+=m;
   if(state==="trialing"&&hasCard)collectible+=m;
   mrrCheck+=m;offerRows.set(base,row);
  }
  let invoice=null, invoiceStatus=null;
  try{
   if(!await check(b))throw Error("isolation");
   const rows=await list(b,"/v1/invoices",{"created[gte]":String(from)});
   const currencies={};
   for(const i of rows){
    if(!/^[a-z]{3}$/.test(i.currency||"")||![i.amount_paid,i.amount_due,i.amount_remaining].every(Number.isSafeInteger))throw Error("format");
    const z=currencies[i.currency]||={factures:0,payees:0,aZero:0,payeCents:0,restantCents:0};
    z.factures++;if(i.amount_due===0)z.aZero++;
    if(i.status==="paid"){z.payees++;z.payeCents+=i.amount_paid;}
    if(i.status==="open"||i.status==="uncollectible")z.restantCents+=i.amount_remaining;
   }
   invoice=currencies;
  }catch(e){invoiceStatus=Number.isInteger(e?.http)?e.http:0;}
  return reply({etat:"connecte",date:new Date().toISOString(),from:new Date(from*1000).toISOString(),states,withCard,unpriced,mrrCents:Math.round(mrrCheck),collectibleCents:Math.round(collectible),offers:[...offerRows.values()].map(x=>({...x,mrrCents:Math.round(x.mrrCents),actifCents:Math.round(x.actifCents)})),invoice,invoiceStatus});
 }catch(e){return reply({etat:"lecture-non-confirmee",http:Number.isInteger(e?.http)?e.http:0},503);}
}

async function klTrialCancel(req,env,http=fetch,now=()=>Date.now()){
 const json=(etat,props={},status=200)=>Response.json({etat,...props},{status,headers:{"cache-control":"no-store"}});
 const url=new URL(req.url);
 if(url.origin!=="https://stripe-recette.internal"||url.pathname!=="/card-trial-cancel"||url.search||req.method!=="POST")return json("refuse",{},404);
 const k=env.STRIPE_TEACHER_TEST_KEY;
 if(!/^rk_test_[A-Za-z0-9]+$/.test(k||""))return json("cle-non-conforme",{},503);
 const raw=await req.text();let p;
 try{if(raw.length>145)throw Error();p=JSON.parse(raw);}catch{return json("refuse",{},400);}
 if(!p||Object.keys(p).sort().join()!=="ref,stripe"||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(p.ref)||!/^sub_[A-Za-z0-9]+$/.test(p.stripe))return json("refuse",{},400);
 const hdr={authorization:"Bearer "+k,"Stripe-Version":"2025-03-31.basil"};
 const tag="kl-carte-recette-"+p.ref.replaceAll("-","");
 let phase="compte";
 const provider=async(path,method="GET",body)=>{
  const r=await http("https://api.stripe.com"+path,{method,headers:body?{...hdr,"content-type":"application/x-www-form-urlencoded"}:hdr,body:body?new URLSearchParams(body):undefined,redirect:"manual",signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Object.assign(Error("stripe"),{http:r.status});return r.json();
 };
 const conflict=()=>json("rapprochement-requis",{phase},409);
 try{
  if((await provider("/v1/account")).id!=="__STRIPE_COMPTE_RECETTE__")return conflict();
  phase="abonnement";
  const path="/v1/subscriptions/"+p.stripe, s=await provider(path);
  const own=x=>x?.id===p.stripe&&x.livemode===false&&x.metadata?.kermiclab_recette===tag&&/^cus_[A-Za-z0-9]+$/.test(x.customer||"");
  if(!own(s)||!Number.isSafeInteger(s.trial_end)||!Number.isSafeInteger(s.trial_start)||s.trial_end-s.trial_start!==604800||!["trialing","canceled"].includes(s.status))return conflict();
  if(s.status==="trialing"&&s.trial_end<=Math.floor(now()/1000))return json("essai-termine",{phase},409);
  phase="factures";
  const invoices=async()=>await provider("/v1/invoices?"+new URLSearchParams({subscription:s.id,limit:"10"}));
  const checked=x=>x.has_more===false&&Array.isArray(x.data)&&x.data.length>0&&x.data.every(v=>v.livemode===false&&v.customer===s.customer&&v.currency==="eur"&&v.amount_paid===0&&v.amount_due===0&&v.amount_remaining===0);
  if(!checked(await invoices()))return conflict();
  phase="annulation";
  const result=s.status==="canceled"?s:await provider(path,"DELETE",{invoice_now:"false",prorate:"false"});
  if(!own(result)||result.status!=="canceled"||!Number.isSafeInteger(result.ended_at)||result.ended_at>s.trial_end||result.ended_at<s.trial_start)return conflict();
  phase="verifier-factures";
  const after=await invoices();
  if(!checked(after))return conflict();
  return json("annule",{ref:p.stripe,annuleLe:result.ended_at,facture:0,nombreFactures:after.data.length});
 }catch(e){return json("stripe-non-confirme",{phase,http:Number.isInteger(e?.http)?e.http:0},503);}
}

async function klBillingReadSubs(req,env,http=fetch){
 const url=new URL(req.url);
 const json=(data,status=200)=>Response.json(data,{status,headers:{"cache-control":"no-store"}});
 if(url.origin!=="https://stripe-recette.internal"||url.pathname!=="/account-subscriptions"||url.search||req.method!=="POST")return json({etat:"refuse"},404);
 const k=env.STRIPE_READ_TEST_KEY;
 if(!/^rk_test_[A-Za-z0-9]+$/.test(k||""))return json({etat:"indisponible"},503);
 let data;try{const raw=await req.text();if(raw.length>450)throw Error();data=JSON.parse(raw);}catch{return json({etat:"refuse"},400);}
 if(!data||Object.keys(data).join()!=="refs"||!Array.isArray(data.refs)||data.refs.length<1||data.refs.length>6||!data.refs.every(x=>typeof x==="string"&&x.length<80&&/^sub_[A-Za-z0-9]+$/.test(x))||new Set(data.refs).size!==data.refs.length)return json({etat:"refuse"},400);
 const get=async path=>{const r=await http("https://api.stripe.com"+path,{method:"GET",redirect:"manual",headers:{authorization:"Bearer "+k},signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error();return r.json();};
 const states=new Set(["trialing","active","past_due","unpaid","incomplete","incomplete_expired","paused","canceled"]);
 try{
  if((await get("/v1/account")).id!=="__STRIPE_COMPTE_RECETTE__")throw Error();
  const out=await Promise.all(data.refs.map(async ref=>{const r=await get("/v1/subscriptions/"+ref);if(r.id!==ref||r.livemode!==false||!states.has(r.status))throw Error();return {ref,etat:r.status,fin:Number.isSafeInteger(r.trial_end)?r.trial_end:null};}));
  return json({subscriptions:out});
 }catch{return json({etat:"indisponible"},503);}
}

async function klReconStripe(req,env,http=fetch){
 const url=new URL(req.url), out=(x,status=200)=>Response.json(x,{status,headers:{"cache-control":"no-store"}});
 if(url.origin!=="https://stripe-recette.internal"||url.search||!["GET /reconciliation-stock","POST /reconciliation-pollenrive"].includes(req.method+" "+url.pathname))return out({},404);
 const write=req.method==="POST", key=write?env.STRIPE_TEACHER_TEST_KEY:env.STRIPE_READ_TEST_KEY;
 if(!/^rk_test_[A-Za-z0-9]+$/.test(key||""))return out({error:"clé sandbox indisponible"},503);
 let phase="compte";
 const request=async (path,form)=>{
  const response=await http("https://api.stripe.com"+path,{method:form?"POST":"GET",redirect:"manual",headers:{authorization:"Bearer "+key,"Stripe-Version":"2025-03-31.basil",...(form?{"content-type":"application/x-www-form-urlencoded","idempotency-key":"kl-reconciliation-20261207-pollenrive-year-v1"}:{})},body:form?new URLSearchParams(form):undefined,signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw Object.assign(Error("Stripe"),{status:response.status});
  return response.json();
 };
 const knownAccount="__STRIPE_COMPTE_RECETTE__", family="__STRIPE_ABONNEMENT_FAMILLE__";
 const slim=s=>{
  if(s.livemode!==false||!/^sub_[A-Za-z0-9]+$/.test(s.id)||s.items?.has_more!==false||!Array.isArray(s.items.data))throw Error("Objet Stripe non conforme");
  return {ref:s.id,status:s.status,end:s.trial_end,bag:s.items.data.map(({price:p,quantity})=>({k:p?.lookup_key,i:p?.recurring?.interval,n:p?.unit_amount,q:quantity,c:p?.currency})),tag:s.metadata?.kermiclab_recette||null};
 };
 try{
  if((await request("/v1/account")).id!==knownAccount)return out({error:"mauvais compte"},409);
  if(!write){
   phase="inventaire";const a=await request("/v1/subscriptions?status=all&limit=100");
   if(a.has_more!==false||!Array.isArray(a.data))throw Error("Inventaire incomplet");
   return out({all:a.data.map(slim)});
  }
  if(await req.text()!=="aligner-essai-existant")return out({},400);
  const path="/v1/subscriptions/"+family, get=()=>request(path+"?expand%5B%5D=latest_invoice");
  const check=(s,k)=>{
   const a=slim(s); const isYear=k==="year";
   return s.id===family&&s.status==="trialing"&&s.collection_method==="charge_automatically"&&!s.default_payment_method&&!s.default_source&&!s.schedule&&!s.pending_update&&!s.cancel_at_period_end&&s.trial_end-Math.floor(Date.now()/1000)>3600&&s.trial_settings?.end_behavior?.missing_payment_method==="cancel"
    &&a.bag.length===1&&a.bag[0].k==="kermiclab-parent-"+k&&a.bag[0].i===k&&a.bag[0].n===(isYear?7990:799)&&a.bag[0].q===1&&a.bag[0].c==="eur"&&s.latest_invoice?.livemode===false&&s.latest_invoice?.amount_due===0&&s.latest_invoice?.amount_paid===0;
  };
  phase="essai actuel";const before=await get();
  if(check(before,"year"))return out({ok:true,status:"déjà rapproché",end:before.trial_end});
  if(!check(before,"month"))return out({error:"essai initial différent"},409);
  phase="tarif annuel";const prices=await request("/v1/prices?active=true&limit=2&lookup_keys%5B%5D=kermiclab-parent-year"),p=prices.data?.[0];
  if(prices.has_more!==false||prices.data?.length!==1||p.livemode!==false||p.active!==true||p.product!==before.items.data[0].price.product||p.unit_amount!==7990||p.currency!=="eur"||p.recurring?.interval!=="year"||p.recurring?.interval_count!==1)return out({error:"tarif annuel non conforme"},409);
  const item=before.items.data[0].id;
  if(!/^si_[A-Za-z0-9]+$/.test(item)||!/^price_[A-Za-z0-9]+$/.test(p.id))return out({error:"référence inattendue"},409);
  phase="mise à jour de l’essai";await request(path,{"items[0][id]":item,"items[0][price]":p.id,"items[0][quantity]":"1",trial_end:String(before.trial_end),proration_behavior:"none",payment_behavior:"error_if_incomplete"});
  phase="relecture Stripe";const after=await get();
  if(!check(after,"year")||after.trial_end!==before.trial_end||after.customer!==before.customer||after.items.data[0].id!==item)return out({error:"reçu post-mutation non conforme"},409);
  return out({ok:true,status:"annuel, essai conservé, 0 €",end:after.trial_end});
 }catch(e){return out({error:phase,http:e.status||0},503);}
}

// Scénario isolé : Solo sans IA mensuel puis annuel, sans période d'essai.
export async function klSoloAchatQa(req,env,http=fetch){
 const url=new URL(req.url);
 const out=(etat,props={},status=200)=>Response.json({etat,...props},{status,headers:{"cache-control":"no-store"}});
 if(url.origin!=="https://stripe-recette.internal"||url.pathname!=="/solo-achat-qa"||url.search||req.method!=="POST")return out("refuse",{},404);
 const k=env.STRIPE_TEACHER_TEST_KEY;
 if(!/^rk_test_[A-Za-z0-9]+$/.test(k||""))return out("cle-non-conforme",{},503);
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
  if((await provider("/v1/account")).id!=="__STRIPE_COMPTE_RECETTE__")return fail();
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
