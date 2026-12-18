/* Local wayfinding for notebook sessions. No content/identifiers in return URLs. */
(()=>{
 "use strict";
 const ROOT="/maquette-parcours", BUREAU=ROOT+"/bureau", RETURN_HASH="#klc-retour";
 const KEY="kermiclab:cahiers:reprise:v2", MAX_AGE=8*60*60*1000;
 const TYPES=new Set(["brouillon","notes","exercices","vacances"]), MODES=new Set(["sans-ia","avec-ia"]);
 const ROLES=new Set(["eleve","parent","prof","solo"]);
 const slug=x=>typeof x==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(x);
 const idOk=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
 const anchorOk=x=>x==="klc-reader"||x==="klc-planning"||typeof x==="string"&&x.startsWith("klc-lesson-")&&slug(x.slice(11));
 const node=(type,label,cl)=>{
  const e=document.createElement(type);
  if(label)e.textContent=label;if(cl)e.className=cl;
  return e;
 };
 function scopeKey(raw) {
  const conn=typeof recetteConnexion==="undefined"?null:recetteConnexion;
  if(conn?.active){
   if(!slug(conn.account)||raw!==undefined&&raw!==conn.account&&raw!=="recette:"+conn.account)return null;
   try{
    const session=JSON.parse(sessionStorage.getItem("kermiclab/personas/"+conn.account+"/kermiclab:compte-local:session"));
    const expiry=session?.serveur?.expire;
    if(!Number.isFinite(expiry)||expiry<=Date.now()/1000||!/^[-_A-Za-z0-9]{43}$/.test(session?.serveur?.jeton||""))return null;
   }catch{return null;}
   return "recette:"+conn.account;
  }
  const role=typeof demoPersonas==="undefined"?null:demoPersonas.load().role;
  if(!ROLES.has(role)||raw!==undefined&&raw!=="demo"&&raw!=="demo:"+role)return null;
  return "demo:"+role;
 }
 const currentURL=()=>new URL(location.href);
 function validDestination(u) {
  if(u.origin!==location.origin)return false;
  if(u.pathname===ROOT+"/parcours")return [...u.searchParams].length===1&&slug(u.searchParams.get("notion"));
  if(u.pathname===ROOT+"/agenda"||u.pathname===ROOT+"/atelier")return !u.search;
  return false;
 }
 function matches(record,u) { return validDestination(u)&&u.pathname+u.search===record.destination; }
 function get() {
  try{
   const r=JSON.parse(sessionStorage.getItem(KEY)||"null");
   if(!r||!anchorOk(r.anchor)||r.version!==2||!Number.isFinite(r.at)||Date.now()-r.at>MAX_AGE||r.at>Date.now()+1000)return null;
   if(!idOk(r.id)&&!(TYPES.has(r.sample?.kind)&&MODES.has(r.sample?.mode)))return null;
   return r;
  }catch{return null;}
 }
 function remember(scope,book,anchor,{owned=false,destination}={}) {
  const who=scopeKey(scope);
  if(!who||!anchorOk(anchor)||typeof destination!=="string")return false;
  let u;try{u=new URL(destination,location.origin);}catch{return false;}
  if(!validDestination(u))return false;
  const sample=book?.sample;
  const locator=owned&&idOk(book?.id)?{id:book.id}:TYPES.has(sample?.kind)&&MODES.has(sample?.mode)?{sample:{kind:sample.kind,mode:sample.mode}}:null;
  if(!locator)return false;
  try{
   const at=Date.now();
   sessionStorage.setItem(KEY,JSON.stringify({version:2,scope:who,...locator,anchor,destination:u.pathname+u.search,at}));
   if(location.pathname===BUREAU)history.replaceState({...history.state,klcJourneyAt:at},"");
   return true;
  }catch{return false;}
 }
 function restore(scope) {
  if(location.pathname!==BUREAU)return null;
  const r=get(), who=scopeKey(scope);
  if(!r||!who||r.scope!==who)return null;
  const historyBack=globalThis.performance?.getEntriesByType?.("navigation")?.[0]?.type==="back_forward";
  if(location.hash!==RETURN_HASH&&(!historyBack||history.state?.klcJourneyAt!==r.at))return null;
  return { ...(r.id?{id:r.id}:{sample:r.sample}),anchor:r.anchor };
 }
 function focusSection(reader,anchor) {
  const section=anchorOk(anchor)?document.getElementById(anchor):null;
  if(!section||(section!==reader&&!reader.contains(section)))return false;
  const item=section.querySelector("h3,h4")||section;
  if(!item.hasAttribute("tabindex"))item.tabIndex=-1;
  item.focus({preventScroll:true});
  section.scrollIntoView({block:"start"});
  return true;
 }
 function internal(a,reader,anchor) {
  a.href="#"+anchor;
  a.addEventListener("click",ev=>{
   if(ev.button!==0||ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey)return;
   if(focusSection(reader,anchor))ev.preventDefault();
  });
  return a;
 }
 function wire(a,destination,{scope,book,anchor,owned}) {
  a.href=destination;a.dataset.klcJourney="";
  a.addEventListener("click",ev=>{
   if(ev.button===0&&!ev.metaKey&&!ev.ctrlKey&&!ev.altKey&&!ev.shiftKey){
    remember(scope,book,anchor,{owned,destination});
   }
  });
  return a;
 }
 function render({reader,book,topics,owned,scope,resume}={}) {
  if(!reader||!Array.isArray(topics)||!book||!TYPES.has(book.input?.kind))return false;
  reader.querySelectorAll("[data-klc-toc],[data-klc-extras]").forEach(el=>el.remove());
  const plan=reader.querySelector(".klc-planning");
  if(plan&&!plan.id)plan.id="klc-planning";
  const toc=node("nav",null,"klc-toc"), list=node("ol");
  toc.dataset.klcToc="";toc.setAttribute("aria-label","Sommaire du cahier");
  toc.append(node("strong","Dans ce cahier"),list);
  const item=(anchor,label)=>{
   if(!anchorOk(anchor))return;
   const li=node("li");li.append(internal(node("a",label),reader,anchor));list.append(li);
  };
  if(plan?.id==="klc-planning")item(plan.id,"Planning de révision");
  const allTopics=new Set();
  for(const [index,topic] of topics.entries()){
   if(!slug(topic?.id)||allTopics.has(topic.id))continue;
   allTopics.add(topic.id);
   const id="klc-lesson-"+topic.id, sheet=document.getElementById(id);
   if(!sheet||!reader.contains(sheet))continue;
   item(id,typeof topic.titre==="string"&&topic.titre?topic.titre:"Notion "+(index+1));
   const previous=[...sheet.querySelectorAll("a[href]")].find(a=>{
    const u=new URL(a.href,location.href);return u.origin===location.origin&&u.pathname===ROOT+"/parcours"&&u.searchParams.get("notion")===topic.id;
   });
   // Replace the existing link in place so repeated renders never accumulate listeners.
   const link=node("a","Ouvrir la notion du programme","secondary");
   wire(link,ROOT+"/parcours?"+new URLSearchParams({notion:topic.id})+"#notions",{scope,book,anchor:id,owned});
   if(previous)previous.replaceWith(link);
   else (sheet.querySelector("h4")||sheet.firstChild)?.after(link);
  }
  const anchor=plan?.id==="klc-planning"?plan.id:"klc-reader";
  const extras=node("div",null,"klc-journey");
  extras.dataset.klcExtras="";extras.append(node("strong","Continuer en dehors de ce cahier"));
  const actions=node("div",null,"klc-journey-actions");
  actions.append(wire(node("a","Voir mon planning","secondary"),ROOT+"/agenda#ag-calendar",{scope,book,anchor,owned}),
   wire(node("a","Essayer un défi libre","secondary"),ROOT+"/atelier#defis",{scope,book,anchor,owned}));
  extras.append(actions,node("small","L’Agenda n’ajoute pas de créneau automatiquement. Le défi de L’atelier ne modifie pas ton cahier."));
  const head=reader.querySelector(".klc-reader-top");
  if(head)head.after(...(list.children.length?[toc,extras]:[extras]));
  else reader.prepend(...(list.children.length?[toc,extras]:[extras]));
  const resumeAnchor=typeof resume==="string"?resume:resume?.anchor;
  if(resumeAnchor)requestAnimationFrame(()=>{
   if(!reader.isConnected||reader.hidden)return;
   if(!focusSection(reader,resumeAnchor))reader.focus();
  });
  return true;
 }
 function mountReturn() {
  document.querySelectorAll("[data-klc-return]").forEach(a=>a.remove());
  const r=get(),who=scopeKey();
  if(!r||!who||r.scope!==who||!matches(r,currentURL()))return;
  const main=document.querySelector("main");if(!main)return;
  const bar=node("nav",null,"klc-return");bar.dataset.klcReturn="";bar.setAttribute("aria-label","Retour au cahier");
  const link=node("a","Reprendre mon cahier","secondary");link.href=BUREAU+RETURN_HASH;
  bar.append(link,node("small","Reviens à l’étape d’où tu es parti, dans le même onglet."));
  main.prepend(bar);
 }
 globalThis.klCahNav=Object.freeze({render,restore,remember});
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountReturn,{once:true});
 else mountReturn();
 // Recheck identity after restoring a cached page or switching the demo profile.
 window.addEventListener("pageshow",mountReturn);
 document.addEventListener("change",ev=>{if(["demo-profile","module-role"].includes(ev.target.id))queueMicrotask(mountReturn);});
})();
