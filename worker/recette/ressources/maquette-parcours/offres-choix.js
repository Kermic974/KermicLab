/* Catalogue de recette, partagé avec le Worker. Les plafonds ne sont pas des droits consommables. */
const financePlans=Object.freeze([
 {id:"gratuit",name:"Gratuit",cents:0,tag:"Sans IA",desc:"Notions et parcours sans IA."},
 {id:"solo-base",name:"Solo sans IA",cents:99,tag:"Sans IA",desc:"Pour un compte individuel."},
 {id:"solo-ia",name:"Solo avec IA",cents:499,tag:"IA selon l’offre",desc:"Pour progresser avec l’appui de l’IA.",quotas:{solo:60}},
 {id:"parent",name:"Parent",cents:799,tag:"3 enfants inclus",desc:"Accompagnement familial et IA selon l’offre.",family:true,quotas:{parent:150}},
 {id:"enseignant",name:"Enseignant",cents:2499,tag:"IA selon l’offre",desc:"Préparer et suivre le travail de tes élèves.",quotas:{enseignant:500}},
 {id:"parent-prof",name:"Parent + Enseignant",cents:2999,tag:"Formule groupée",desc:"Les deux accès sur un compte. 3 enfants inclus.",family:true,quotas:{parent:150,enseignant:500}}
]);
const financePlan=id=>financePlans.find(p=>p.id===id)||null;
function financeQuote(id,cycle,count){
 const p=financePlan(id);
 if(!p||!["mensuel","annuel"].includes(cycle)||p.family&&(!Number.isInteger(count)||count<1||count>50))return null;
 const factor=cycle==="annuel"?10:1, extra=p.family?Math.max(0,count-3):0;
 const base=p.cents*factor,supplement=extra*99*factor;
 return {id,cycle,count:p.family?count:0,extra,factor,base,supplement,total:base+supplement,name:p.name,quotas:{...p.quotas}};
}

/* Quotation only. No requests, provider SDK, stored card or subscription change. */
(()=>{
 "use strict";
 const plans=financePlans,get=financePlan,quote=financeQuote;
 const money=cents=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR",minimumFractionDigits:cents%100===0?0:2,maximumFractionDigits:2}).format(cents/100);
 if(typeof document==="undefined"){
  globalThis.kermicFinance=Object.freeze({plans,quote});
  return;
 }
 function init(){
 const el=document.querySelector("#offres-cible");
 if(!el||el.dataset.workflowInit)return;
 el.dataset.workflowInit='oui';
 const q=s=>el.querySelector(s), form=q("[data-finance-builder]"), roster=q("[data-finance-offers]"), kids=q("[data-finance-family]"), total=q("[data-finance-total]"), gate=q("[data-finance-gate]"), gateTotal=q("[data-finance-gate-total]");
 const child=form.elements.enfants,next=q("[data-finance-next]"),confirm=q("[data-finance-confirm]"),back=q("[data-finance-back]"),apply=q("[data-finance-apply]"),phase=q("[data-finance-change]"),outcome=q("[data-finance-outcome]"),note=q("[data-finance-note]"),current=q("[data-finance-current]");
 const names={solo:"Solo IA",parent:"Foyer Parent",enseignant:"Enseignant"};
 const conn=typeof recetteConnexion==="undefined"?null:recetteConnexion, connected=conn?.active===true;
 const role=globalThis.demoPersonas?.current?.()?.role||document.getElementById("module-role")?.value||"demo";
 const key="kermiclab:maquette:demo:forfait:v1:"+role;
 let snapshot={revision:0,forfait:null},pending=null,chosen=null,working=false;
 const same=(a,b)=>a&&b&&a.id===b.id&&a.cycle===b.cycle&&a.count===b.count;
 function normalized(data){
  if(!Number.isSafeInteger(data?.revision)||data.revision<0)throw Error("forfait-non-confirme");
  const x=data.forfait,f=x&&quote(x.id,x.cycle,x.count);
  if(x&&(!f||f.total!==x.total))throw Error("forfait-non-confirme");
  return {revision:data.revision,forfait:f||null};
 }
 const quotas=x=>{
  const q=Object.entries(x?.quotas||{});
  return q.length?'<ul class="finance-quotas" aria-label="Plafonds mensuels IA">'+q.map(([k,n])=>'<li><strong>'+n+'</strong> échanges / mois · '+names[k]+'</li>').join("")+'</ul>':'<p class="finance-no-ia">0 échange IA / mois</p>';
 };
 const renderCurrent=()=>{
  const f=snapshot.forfait;
  current.innerHTML=f?'<p><strong>'+f.name+'</strong> · '+money(f.total)+' '+period(f.cycle)+(f.count?' · '+f.count+' enfant'+(f.count===1?'':'s'):'')+'</p>'+quotas(f)+'<small>'+(connected?'Forfait fictif du compte de recette.':'Simulation gardée dans cet onglet.')+' Aucun droit réel modifié.</small>':'<p>Aucun forfait de simulation n’a encore été activé'+(connected?' pour ce compte.':' dans cet onglet.')+'</p>';
 };
 async function sync(){
  if(connected){snapshot=normalized(await conn.request("/maquette/forfait-recette"));return;}
  try{const x=JSON.parse(sessionStorage.getItem(key));if(x)snapshot=normalized(x);}catch{}
 }
 function issue(err){
  if(err?.status===409)return "Simule à nouveau le paiement : l’étape a expiré ou le forfait a changé dans un autre onglet.";
  if(err?.status===403)return "Ce compte ne peut pas changer un forfait de recette.";
  return "Le Worker n’a pas confirmé le changement. Réessaie.";
 }
 const lock=v=>{working=v;back.disabled=v;confirm.disabled=v||!!pending;apply.disabled=v;};

 const period=cycle=>cycle==="annuel"?"par an":"par mois";
 const pulse=()=>{
  const cycle=form.elements.cycle.value,id=form.elements.offre?.value;
  return quote(id,cycle,child.valueAsNumber);
 };
 function summary(v){
  const rate=period(v.cycle);
  return '<dl><div><dt>'+v.name+'</dt><dd>'+money(v.base)+'</dd></div>'+
   (v.count?'<div><dt>'+v.count+' enfant'+(v.count===1?'':'s')+' · '+v.extra+' supplémentaire'+(v.extra===1?'':'s')+'</dt><dd>'+money(v.supplement)+'</dd></div>':"")+
   '<div class="finance-grand-total"><dt>Total '+rate+'</dt><dd>'+money(v.total)+'</dd></div></dl>'+
   (v.cycle==="annuel"&&v.total>0?'<p>12 mois au prix de 10. Économie par rapport à 12 mensualités : '+money(v.total/5)+'.</p>':"")+
   quotas(v)+'<p>Hors taxes et frais. '+(v.total===0?"Aucun paiement requis.":"Montant simulé, aucun prélèvement.")+'</p>';
 }
 function refresh(){
  const cycle=form.elements.cycle.value, annual=cycle==="annuel",id=form.elements.offre?.value||"",plan=get(id), v=pulse();
  kids.hidden=!plan?.family;child.disabled=!plan?.family;
  q("[data-finance-step='-1']").disabled=child.valueAsNumber<=1;
  q("[data-finance-step='1']").disabled=child.valueAsNumber>=50;
  for(const p of plans){
   const item=q('[data-finance-id="'+p.id+'"]');
   item.querySelector(".finance-price").textContent=money(p.cents*(annual?10:1));
   item.querySelector(".finance-rate").textContent=period(cycle);
   if(p.id==="parent-prof")item.querySelector(".finance-saving").textContent=money((799+2499-2999)*(annual?10:1))+" de moins "+period(cycle)+" que les deux offres séparées";
  }
  total.innerHTML=v?summary(v):'<p>'+(plan?.family?"Indique un nombre entier d’enfants entre 1 et 50 pour afficher le total.":"Sélectionne une offre pour voir le prix détaillé.")+'</p>';
  next.disabled=!v||same(v,snapshot.forfait);
  if(same(v,snapshot.forfait))total.innerHTML+='<p>Ce forfait de recette est déjà actif avec ces réglages.</p>';
  next.textContent=v?.total===0?"Voir la confirmation sans paiement":"Continuer vers le paiement de recette";
 }
 roster.innerHTML=plans.map(p=>'<label class="finance-plan" data-finance-id="'+p.id+'"><input type="radio" name="offre" value="'+p.id+'"><span class="finance-plan-copy"><strong class="finance-plan-name">'+p.name+'</strong><span class="finance-price"></span> <small class="finance-rate"></small><span class="finance-feature">'+p.tag+'</span><span class="finance-desc">'+p.desc+'</span><small class="finance-plan-quota">'+(p.quotas?Object.entries(p.quotas).map(([k,n])=>n+' '+names[k]).join(' · ')+' / mois':'0 échange IA / mois')+'</small>'+(p.id==="parent-prof"?'<small class="finance-saving"></small>':"")+'</span></label>').join("");
 void (async()=>{
  if(connected&&conn.role==="eleve"){current.textContent="Le forfait de recette se gère depuis un compte adulte.";return;}
  try{await sync();renderCurrent();form.hidden=false;refresh();}
  catch(err){current.textContent="Forfait non chargé. Recharge Mon compte pour réessayer.";}
 })();
 form.addEventListener("change",refresh);form.addEventListener("input",refresh);
 form.addEventListener("click",ev=>{
  const btn=ev.target.closest("[data-finance-step]");if(!btn)return;
  child.value=String(Math.max(1,Math.min(50,(child.valueAsNumber||3)+Number(btn.dataset.financeStep))));refresh();
 });
 form.addEventListener("submit",ev=>{
  ev.preventDefault();const v=pulse();
  if(!v||working||same(v,snapshot.forfait))return;
  pending=null;chosen=v;form.hidden=true;gate.hidden=false;phase.hidden=true;
  confirm.hidden=false;back.textContent="Modifier mes choix";lock(false);
  outcome.textContent="";gateTotal.innerHTML=summary(v);gate.focus();gate.scrollIntoView({block:"start"});
 });
 back.addEventListener("click",()=>{
  if(working)return;
  pending=null;chosen=null;gate.hidden=true;form.hidden=false;
  refresh();(next.disabled?form.querySelector('[name="offre"]:checked'):next)?.focus();
 });
 confirm.addEventListener("click",async()=>{
  if(gate.hidden||working||pending||!chosen)return;
  const v=chosen;lock(true);
  try{
   if(connected){
    const r=await conn.request("/maquette/forfait-recette","POST",{action:"valider-simulation",id:v.id,cycle:v.cycle,count:v.count,revision:snapshot.revision});
    if(typeof r?.jeton!=="string"||!r.jeton)throw Error();
    pending=r.jeton;
   }else pending="demo";
   outcome.textContent="Simulation validée. Tu peux maintenant confirmer le changement de forfait de recette.";
   q("[data-finance-delta]").innerHTML='<p><strong>Avant :</strong> '+(snapshot.forfait?.name||"aucun forfait de recette")+'<br><strong>Après :</strong> '+v.name+' · '+money(v.total)+' '+period(v.cycle)+'</p><p>Changement immédiat pour la simulation uniquement. Aucun paiement ni changement de droits réels.</p>';
   phase.hidden=false;apply.focus();
  }catch(err){
   if(err?.status===409)try{await sync();renderCurrent();}catch{}
   outcome.textContent=issue(err);
  }finally{lock(false);}
 });
 apply.addEventListener("click",async()=>{
  if(gate.hidden||working||!pending||!chosen)return;
  const v=chosen;lock(true);
  try{
   if(connected){
    snapshot=normalized(await conn.request("/maquette/forfait-recette","POST",{action:"changer-forfait",jeton:pending}));
    if(!same(snapshot.forfait,v))throw Error();
   }else{
    const result={revision:snapshot.revision+1,forfait:v};
    sessionStorage.setItem(key,JSON.stringify(result));snapshot=result;
   }
   renderCurrent();phase.hidden=true;confirm.hidden=true;pending=null;chosen=null;
   back.textContent="Revenir aux offres";back.focus();note.textContent="";
   outcome.textContent="Forfait de recette activé : "+v.name+". Aucun paiement ni changement de droits réels.";
  }catch(err){
   outcome.textContent=issue(err);
   if(err?.status===409){pending=null;phase.hidden=true;try{await sync();renderCurrent();}catch{}}
  }finally{lock(false);}
 });
 q("[data-finance-copy]").addEventListener("click",async()=>{
  const text=q("[data-finance-contact]"),status=q("[data-finance-copy-status]");
  try{await navigator.clipboard.writeText(text.value);status.textContent="Brouillon copié. Rien n’a été envoyé.";}
  catch{text.select();status.textContent="Brouillon sélectionné. Copie-le avec ton clavier.";}
 });
 }
 globalThis.klOffresInit=init;
 globalThis.offresCompte=Object.freeze({mount(profile,solo){
   if((profile?.adulteGestion!==true&&solo!==true)||profile?.roles?.some(r=>r==="enfant"||r==="eleve"))return false;
   const source=document.getElementById("offres-parent-prof");
   if(!source||document.getElementById("offres-cible"))return false;
   source.after(source.content.cloneNode(true));
   globalThis.klBillingMount?.();
   if(location.hash==="#offres-cible")document.getElementById("offres-cible")?.scrollIntoView();
   return true;
 }});
 if(!document.getElementById("offres-parent-prof")){if(document.readyState==="complete")init();else document.addEventListener("DOMContentLoaded",init,{once:true});}
})();

(()=>{
 function init(){
 const root=document.querySelector("#offres-cible"),conn=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 if(!root||!conn?.active||document.getElementById("coupon-demo"))return;
 const box=document.createElement("section");box.className="card finance-coupon";box.id="coupon-demo";
 const make=(tag,text)=>{const a=document.createElement(tag);if(text)a.textContent=text;return a;};
 box.append(make("h3","Mon coupon de démo"), make("p","30 jours sans débit ni renouvellement. Ce coupon de recette ne donne pas de nouveaux droits sur le dossier d’un enfant."));
 const list=make("ul"), form=make("form"), label=make("label","Code reçu "), input=make("input"), submit=make("button","Activer mon coupon de démo"), status=make("p");
 input.required=true;input.maxLength=40;input.autocomplete="off";input.spellcheck=false;input.name="coupon";status.setAttribute("role","status");
 label.append(input);form.append(label,submit);box.append(list,form,status);root.append(box);
 const date=x=>new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Indian/Reunion"}).format(new Date(x));
 let lastRows=[];
 function show(rows){
  lastRows=Array.isArray(rows)?rows:[];
  list.replaceChildren();
  for(const x of Array.isArray(rows)?rows:[]){
    if(x.mode!=="demo"||!["active","attribue","expire"].includes(x.etat)||!Number.isFinite(Date.parse(x.fin)))continue;
    list.append(make("li",x.nom+" · "+({active:"activé jusqu’au ",attribue:"attribué, à activer avant le ",expire:"expiré le "}[x.etat])+date(x.fin)));
  }
 }
 async function refresh(){let d=await conn.request("/maquette/forfait-recette");show(d.coupons);}
 form.addEventListener("submit",async e=>{
  e.preventDefault();submit.disabled=true;
  try{
   const code=input.value.trim().toUpperCase();
   if(!/^KL-DEMO-[A-F0-9]{32}$/.test(code)){status.textContent="Le format du code de démo est invalide.";return;}
   const d=await conn.request("/maquette/forfait-recette","POST",{action:"activer-coupon",code});
   if(d?.coupon?.etat!=="active")throw Error();
   show([d.coupon,...lastRows.filter(x=>x.offre!==d.coupon.offre)]);
   input.value="";status.textContent=d.coupon.nom+" activé en démo jusqu’au "+date(d.coupon.fin)+". Aucun paiement ni changement de droits.";
   await refresh().catch(()=>{});
  }catch{status.textContent="Ce code est indisponible : vérifie le compte, le code et son échéance.";}
  finally{submit.disabled=false;}
 });
 refresh().catch(()=>{});
 }
 globalThis.kermicCouponMount=init;
 if(document.readyState==="complete")init();else document.addEventListener("DOMContentLoaded",init,{once:true});
})();
