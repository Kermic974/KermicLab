/* One personal notebook per demo profile or authenticated test account with durable preproduction storage. */
const klCareerPath=(()=>{
 "use strict";
 const ROOT="/maquette-parcours", d=careerPathsData;
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const idOk=x=>typeof x==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(x);
 const job=x=>idOk(x)&&Object.hasOwn(d.jobs,x)?d.jobs[x]:null;
 const known=x=>idOk(x)&&Object.hasOwn(d.title,x)?d.title[x]:null;
 const q=()=>new URLSearchParams(location.search);
 const conn=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 function scope(){
  if(conn?.active){
   if(!idOk(conn.account))return null;
   try{
    if(sessionStorage.getItem("kermiclab:maquette:recette")!==conn.account)return null;
    const session=JSON.parse(sessionStorage.getItem("kermiclab/personas/"+conn.account+"/kermiclab:compte-local:session"));
    if(!Number.isFinite(session?.serveur?.expire)||session.serveur.expire<=Date.now()/1000)return null;
    return "recette:"+conn.account;
   }catch{return null;}
  }
  const role=demoPersonas.load().role;
  return ["eleve","parent","prof","solo"].includes(role)?"demo:"+role:null;
 }
 const keys=()=>{const s=scope();return s?"kermiclab:carnet-metiers:v2:"+s:null;};
 const graphs=new Map();
 function graph(id){
  if(graphs.has(id))return graphs.get(id);
  const m=job(id), direct=m?[...new Set([...m[2],...m[1].flatMap(k=>d.disc[k]||[])])]:[];
  const directly=new Set(direct), visiting=new Set(), complete=new Set(), ordered=[];
  let cycle=false;
  function walk(n){
   if(complete.has(n)||!known(n))return;
   if(visiting.has(n)){cycle=true;return;}
   visiting.add(n);
   for(const p of known(n)[4]||[])walk(p);
   visiting.delete(n);complete.add(n);ordered.push(n);
  }
  direct.forEach(walk);
  const result={direct,prereqs:ordered.filter(n=>!directly.has(n)),all:ordered,directly,cycle};
  if(m)graphs.set(id,result);
  return result;
 }
 const ids=id=>graph(id).all;
 function clean(entries){
  return Array.isArray(entries)?entries.slice(0,40).filter(x=>job(x?.id)).map(x=>{
   const linked=new Set(ids(x.id)), filter=v=>Array.isArray(v)?[...new Set(v.filter(n=>linked.has(n)))].slice(0,300):[];
   return {id:x.id,notion:linked.has(x.notion)?x.notion:"",seen:filter(x.seen),practiced:filter(x.practiced),historiqueDemo:x.historiqueDemo===true};
  }):[];
 }
 const api="/maquette/carnet-metiers";
 let remote=[], revision=-1, loading, queue=Promise.resolve(), sync="initial";
 function localRead(k,storage){
  const raw=storage.getItem(k);
  return raw===null?null:clean(JSON.parse(raw));
 }
 function read(){
  const k=keys(); if(!k)return [];
  try{
   if(conn?.active)return revision>=0?remote:localRead(k,sessionStorage)||[];
   const persisted=localRead(k,localStorage);if(persisted!==null)return persisted;
   const legacy=localRead(k,sessionStorage)??clean((demoPersonas.load().favs||[]).filter(x=>x?.id?.startsWith("ref-metier-")).map(x=>({id:x.id.slice(11)})));
   if(legacy.length){try{localStorage.setItem(k,JSON.stringify(legacy));}catch{}}
   return legacy;
  }catch{return [];}
 }
 function change(entries){
  const k=keys();if(!k||conn?.active)return false;
  try{localStorage.setItem(k,JSON.stringify(clean(entries)));return true;}catch{return false;}
 }
 function ingest(r){
  if(!Number.isSafeInteger(r?.revision)||r.revision<0||!Array.isArray(r.entries))throw Error("carnet");
  if(r.revision>=revision){remote=clean(r.entries);revision=r.revision;}
 }
 function refreshAll(redraw=true){
  if(redraw)draw();else refreshProgress();
  document.querySelectorAll("[data-keep-career]").forEach(b=>{
   const yes=saved(b.dataset.keepCareer);b.textContent=yes?"Retirer de mon carnet":"Garder dans mon carnet";b.setAttribute("aria-pressed",String(yes));
  });
  document.dispatchEvent(new Event("carnet-maquette-change"));
 }
 function ensure(force=false){
  if(!conn?.active||!keys())return Promise.resolve(false);
  if(loading)return loading;
  if(revision>=0&&!force&&sync!=="error")return Promise.resolve(true);
  const k=keys(); sync="loading";
  loading=(async()=>{
   try{
    ingest(await conn.request(api));
    if(keys()!==k)return false;
    let old=[];try{old=localRead(k,sessionStorage)||[];}catch{}
    if(revision===0&&old.length)ingest(await conn.request(api,"PUT",{action:"import",entries:old}));
    if(keys()!==k)return false;
    // Keep an old copy if this tab is not the first one to migrate, but never overwrite current data.
    sync="ready";refreshAll();return true;
   }catch{sync="error";refreshAll();return false;}
   finally{loading=null;}
  })();
  return loading;
 }
 function mutate(op, redraw=true){
  const k=keys();
  const next=queue.then(async()=>{
   if(!k||k!==keys()||!await ensure()||k!==keys())return false;
   try{ingest(await conn.request(api,"PUT",op));if(k!==keys())return false;sync="ready";refreshAll(redraw);return true;}
   catch(e){sync="error";refreshAll(false);return false;}
  });
  queue=next.catch(()=>false);
  return next;
 }
 const fold=v=>String(v||"").toLocaleLowerCase("fr").normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/[^a-z0-9]+/g," ").trim();
 function searchJobs(q){
  const n=fold(q);if(n.length<2)return [];
  const words=n.split(" ");
  return Object.entries(d.jobs).filter(([id,m])=>words.every(w=>fold(m[0]+" "+id).includes(w)))
   .sort((a,b)=>Number(fold(b[1][0]).startsWith(n))-Number(fold(a[1][0]).startsWith(n))||a[1][0].localeCompare(b[1][0],"fr")).slice(0,8)
   .map(([id,m])=>({id,title:m[0]}));
 }
 const saved=id=>read().some(x=>x.id===id);
 const jobURL=id=>job(id)?ROOT+"/metiers?"+new URLSearchParams({metier:id})+"#career-detail":ROOT+"/metiers";
 const pathURL=(id,hash="parcours-metier")=>ROOT+"/parcours"+(job(id)?"?"+new URLSearchParams({metier:id}):"")+"#"+hash;
 const notionURL=(id,n,exp=false)=>ROOT+"/parcours?"+new URLSearchParams({notion:n,...(job(id)?{metier:id}:{}),...(exp?{onglet:"experiences"}:{})});
 const context=()=>job(q().get("metier"))?q().get("metier"):"";
 const current=()=>context()||read()[0]?.id||"";
 const anchor=(href,label,cls="secondary")=>'<a class="'+cls+'" href="'+esc(href)+'">'+esc(label)+'</a>';
 const addContext=(href,id=context())=>{
  if(!job(id)||typeof href!=="string"||!href.startsWith(ROOT+"/"))return href;
  const u=new URL(href,location.origin);u.searchParams.set("metier",id);
  return u.pathname+u.search+u.hash;
 };
 function remember(id,n,practice=false){
  if(!job(id)||!known(n)||!ids(id).includes(n))return;
  if(conn?.active){
   void ensure().then(ok=>{
    if(!ok)return;
    const item=read().find(x=>x.id===id);
    if(item&&!(item.notion===n&&item.seen.includes(n)&&(!practice||item.practiced.includes(n))))void mutate({action:practice?"practice":"view",id,notion:n},true);
   });
   return;
  }
  const entries=read(), item=entries.find(x=>x.id===id);
  if(!item||item.notion===n&&item.seen.includes(n)&&(!practice||item.practiced.includes(n)))return;
  const row={...item,id,notion:n,seen:[...new Set([...item.seen,n])],practiced:practice?[...new Set([...item.practiced,n])]:item.practiced};
  if(change([row,...entries.filter(x=>x.id!==id)]))refreshProgress();
 }
 function action(id){
  if(!job(id)||!keys())return "";
  return '<button class="secondary career-save" type="button" data-keep-career="'+esc(id)+'" aria-pressed="'+saved(id)+'">'+(saved(id)?"Retirer de mon carnet":"Garder dans mon carnet")+'</button>';
 }
 const gradeMap={Seconde:"seconde",Première:"premiere",Terminale:"terminale"};
 const subject={mathematiques:"Mathématiques",francais:"Français",histoire:"Histoire",geographie:"Géographie",technologie:"Technologie",svt:"SVT","physique-chimie":"Physique-chimie",eps:"EPS","arts-plastiques":"Arts plastiques",anglais:"Anglais",emc:"EMC",ses:"SES",musique:"Musique",philosophie:"Philosophie",sciences:"Sciences",economie:"Économie"};
 function grade(){
  const level=conn?.active?(conn.niveau||(conn.role==="eleve"&&conn.scoreFixture?"3e":"")):(demoPersonas.load().role==="eleve"?"4e":"");
  return gradeMap[level]||level;
 }
 function order(id){
  const g=grade(), {direct,prereqs}=graph(id);
  const byGrade=all=>g?[...all.filter(n=>known(n)?.[2].includes(g)||known(n)?.[3]===g),...all.filter(n=>!known(n)?.[2].includes(g)&&known(n)?.[3]!==g)]:all;
  return [...byGrade(direct),...prereqs];
 }
 const tag=(label)=>'<p class="career-link-tag">'+esc(label)+'</p>';
 const school=new Map();
 let schoolState="none", schoolKey=null;
 function progress(id){
  const g=graph(id), n=g.all, item=read().find(x=>x.id===id), seen=item?.seen?.length||0, practiced=item?.practiced?.length||0;
  if(item?.historiqueDemo){
   const open=item.seen, set=new Set(open), m=open.filter(i=>g.directly.has(i)).length, pr=g.prereqs.filter(i=>set.has(i)).length;
   const train=item.practiced.filter(i=>set.has(i)).length;
   const fmt=new Intl.NumberFormat("fr-FR",{style:"percent",maximumFractionDigits:1});
   const card=(l,v,max,meaning)=>'<div><dt>'+esc(l)+'</dt><dd><strong>'+(max?fmt.format(v/max):"—")+'</strong><span>'+v+' / '+max+' · '+esc(meaning)+'</span></dd></div>';
   return '<p class="career-demo-traces"><strong>Historique Démo</strong> · traces simulées et actions enregistrées, sans note ni acquis validé.</p><dl class="career-progress-marks career-traces-marks">'+
    card("Notions métier consultées",m,g.direct.length,"hors prérequis")+card("Prérequis consultés",pr,g.prereqs.length,"prérequis du parcours")+
    card("Notions entraînées avec succès",train,open.length,"parmi les notions consultées")+'</dl>';
  }
  const matching=n.filter(i=>school.has(i)), acquired=matching.filter(i=>school.get(i).etat==="acquis").length;
  return '<dl class="career-progress-marks"><div><dt>Notions consultées</dt><dd>'+seen+' / '+n.length+'</dd></div><div><dt>Prérequis consultés</dt><dd>'+(item?.seen?.filter(n=>g.prereqs.includes(n)).length||0)+' / '+g.prereqs.length+'</dd></div><div><dt>Notions entraînées avec succès</dt><dd>'+practiced+'</dd></div>'+
   (matching.length?'<div><dt>Notions au statut acquis</dt><dd>'+acquired+' / '+matching.length+'</dd></div>':"")+'</dl>'+
   (matching.length?'<p class="mini">Acquis du suivi scolaire simulé de préprod. Le nombre de notions consultées ou entraînées ne valide aucun acquis.</p>':
    '<p class="mini">'+(schoolState==="pending"?"Chargement du suivi scolaire…":schoolState==="error"?"Le suivi scolaire n’a pas pu être vérifié.": "Aucun acquis scolaire renseigné pour ce parcours dans ce compte.")+' Les ouvertures et exercices libres restent des traces personnelles ; ce ne sont pas des notes.</p>');
 }
 function refreshProgress(){
  const area=el();if(!area)return;
  area.querySelectorAll("[data-career-progress]").forEach(node=>{const id=node.dataset.careerProgress;if(job(id))node.innerHTML=progress(id);});
  area.querySelectorAll("[data-position-item]").forEach(x=>{x.textContent=positionStatus(x.dataset.positionCareer,x.dataset.positionItem);});
 }
 function loadSchool(){
  if(!conn?.active||conn.role!=="eleve"||!keys())return;
  const k=keys();if(schoolKey===k)return;
  schoolKey=k;school.clear();schoolState="pending";refreshProgress();
  conn.request("/maquette/scolarite").then(x=>{
   if(keys()!==k)return;
   if(x?.vue!=="eleve"||x.simulation!==true||!Array.isArray(x.profils)||x.profils.length!==1)throw Error("suivi");
   for(const n of x.profils[0].notions||[])if(known(n.id)&&["acquis","en-cours","a-consolider","a-decouvrir"].includes(n.etat))school.set(n.id,{etat:n.etat});
   schoolState="ready";refreshProgress();
  }).catch(()=>{if(keys()===k){schoolState="error";refreshProgress();}});
 }
 const progressBox=id=>'<div class="career-progress-box" data-career-progress="'+esc(id)+'">'+progress(id)+'</div>';
 function selectJob(id){
  const choices=[...new Set([id,...read().map(x=>x.id)])].filter(job);
  if(!choices.length)return "";
  return '<label class="career-select">Métier de référence <select id="career-selected-job">'+choices.map(k=>'<option value="'+esc(k)+'"'+(k===id?' selected':'')+'>'+esc(job(k)[0])+'</option>').join("")+'</select></label>';
 }
 const followURL=id=>ROOT+"/suivi"+(job(id)?"?"+new URLSearchParams({metier:id}):"")+"#suivi-metier";
 function positionStatus(id,n){
  const m=read().find(x=>x.id===id), schoolLevel=school.get(n)?.etat;
  const labels={acquis:"Acquis", "en-cours":"En cours","a-consolider":"À consolider","a-decouvrir":"À découvrir"};
  const personal=m?.practiced?.includes(n)?"entraînement réussi":m?.seen?.includes(n)?"consultée":"pas encore consultée";
  return (schoolLevel?labels[schoolLevel]+" (suivi simulé)":"Non évaluée")+" · "+personal;
 }
 function positionDetails(id){
  const g=graph(id), m=job(id);
  const skillRows=m[1].map(k=>d.skills[k]).filter(r=>r?.[1]?.length);
  const items=list=>'<ol class="career-position-list">'+list.map(n=>'<li><a href="'+esc(notionURL(id,n))+'">'+esc(known(n)[0])+'</a><span data-position-career="'+esc(id)+'" data-position-item="'+esc(n)+'">'+esc(positionStatus(id,n))+'</span></li>').join("")+'</ol>';
  return '<details class="career-position"><summary>Positionnement détaillé : '+g.direct.length+' notions métier et '+g.prereqs.length+' prérequis distincts</summary>'+
   (g.direct.length?'<h3>Notions du métier</h3>'+items(order(id).filter(n=>g.directly.has(n))):'<p>Aucune notion métier publiée dans cette fiche.</p>')+
   (g.prereqs.length?'<h3>Prérequis à retrouver dans le parcours</h3><p>Du plus fondamental au plus proche de la notion, sans doublons.</p>'+items(g.prereqs):"")+
   (skillRows.length?'<h3>Savoir-faire du référentiel</h3><p>Associés par discipline. On ne déduit pas la maîtrise d’un savoir-faire de la consultation d’une fiche.</p><ul>'+skillRows.map(([name,skills])=>'<li><strong>'+esc(name)+' :</strong> '+esc(skills.join(" · "))+'</li>').join("")+'</ul>':"")+
   (g.cycle?'<p>La source contient un cycle de prérequis. Les notions sont listées une seule fois ; l’ordre reste à relire.</p>':"")+'</details>';
 }
 function follow(){
  const id=current(), savedList=read(), shown=id?'<strong>'+esc(job(id)[0])+'</strong>'+progressBox(id)+positionDetails(id):'<p>Garde un métier dans le carnet pour retrouver sa progression ici.</p>';
  return '<section class="career-link-panel" id="suivi-metier" tabindex="-1">'+tag("MON SUIVI MÉTIER")+'<h2>Progression du parcours métier</h2>'+selectJob(id)+shown+
   '<div class="actions">'+anchor(pathURL(id),"Revenir au parcours")+anchor(pathURL(id,"carnet-metiers"),"Ouvrir mon carnet"+(savedList.length?" ("+savedList.length+")":""))+'</div></section>';
 }
 function pathPanel(id){
  const m=job(id), g=graph(id), all=order(id).filter(n=>g.directly.has(n)), recent=read().find(x=>x.id===id)?.notion, next=recent||all[0];
  const cards=list=>'<ul class="career-link-grid">'+list.map(n=>'<li><a href="'+esc(notionURL(id,n))+'"><small>'+esc(subject[known(n)[1]]||known(n)[1])+'</small><strong>'+esc(known(n)[0])+'</strong>'+(n===recent?'<span>Dernière notion ouverte</span>':known(n)[2]?.includes(grade())?'<span>Pour ton niveau</span>':'')+'</a></li>').join("")+'</ul>';
  if(!m)return '<section class="career-link-panel" id="parcours-metier" tabindex="-1">'+tag("DES MÉTIERS AUX NOTIONS")+'<h2>Explore un métier par les notions</h2><p>Choisis un métier pour voir les notions et les gestes qui s’y rattachent. Tu peux conserver plusieurs parcours dans ton carnet.</p>'+
   '<div class="actions">'+anchor(ROOT+"/metiers","Explorer Métiers","primary")+anchor("#carnet-metiers","Voir mon carnet")+'</div></section>';
  return '<section class="career-link-panel career-link-focus" id="parcours-metier" tabindex="-1">'+tag("PARCOURS ASSOCIÉ AU MÉTIER")+'<h2>'+esc(m[0])+'</h2><p>'+all.length+' notion'+(all.length===1?"":"s")+' liée'+(all.length===1?"":"s")+' au référentiel · '+g.prereqs.length+' prérequis distincts'+(grade()?' · les notions de ton niveau apparaissent d’abord quand elles existent':'')+'. Ce parcours d’exploration ne modifie ni tes devoirs ni ton programme.</p>'+selectJob(id)+progressBox(id)+
   '<div class="actions">'+(next?anchor(notionURL(id,next),recent?"Reprendre la dernière notion":"Ouvrir la première notion","primary"):"")+action(id)+anchor("#bibliotheque-metier","Bibliothèque priorisée")+anchor(followURL(id),"Voir le suivi métier")+anchor(jobURL(id),"Voir la fiche métier")+anchor("#carnet-metiers","Voir mon carnet")+'</div>'+
   (all.length?'<h3 id="bibliotheque-metier">Notions prioritaires</h3>'+cards(all.slice(0,6)):'<p>Aucune notion publiée n’est encore reliée à cette fiche.</p>')+
   (all.length>6?'<details><summary>Voir les autres notions métier ('+(all.length-6)+')</summary>'+cards(all.slice(6))+'</details>':"")+positionDetails(id)+'</section>';
 }
 function notebook(){
  const items=read(), suggestions=({eleve:["architecte","meteorologue"],parent:["architecte","ingenieur-chimiste"],prof:["meteorologue","ingenieur-chimiste"],solo:["designer-ux-ui","architecte"]})[conn?.active?conn.role:demoPersonas.load().role]||["architecte"];
  const status=conn?.active?(sync==="error"?"Le carnet n’a pas pu être synchronisé. ":revision<0?"Chargement du carnet du compte…":"Enregistré dans ce compte de recette. Retrouve-le après reconnexion, même sur un autre navigateur."):"Enregistré dans ce navigateur pour ce profil Démo. Pour le retrouver ailleurs, utilise un compte de recette.";
  return '<section class="career-link-panel" id="carnet-metiers" tabindex="-1">'+tag("MON CARNET")+'<h2>Mes parcours métiers</h2>'+
   '<p>'+(!keys()?"Rouvre ton compte de recette pour consulter ou modifier son carnet.":items.length?"Garde les pistes que tu veux comparer. Le carnet garde la dernière notion ouverte dans chaque parcours, pas un score ni une validation.":conn?.active&&revision<0?"": "Tu n’as pas encore gardé de parcours métier dans ce carnet.")+'</p>'+
   (items.length?'<ul class="career-saved-list">'+items.map(x=>'<li><div><h3>'+esc(job(x.id)[0])+'</h3><p>'+esc((x.seen?.length||0)+" / "+ids(x.id).length+" consultées"+(x.notion?" · Dernière notion : "+known(x.notion)[0]:""))+'</p></div><div class="actions">'+(x.notion?anchor(notionURL(x.id,x.notion),"Reprendre"):"")+anchor(pathURL(x.id),"Voir le parcours")+anchor(jobURL(x.id),"Fiche métier")+
    '<button class="secondary" type="button" data-remove-career="'+esc(x.id)+'" aria-label="'+esc("Retirer "+job(x.id)[0]+" de mon carnet")+'">Retirer</button></div></li>').join("")+'</ul>':"")+
   (!items.length&&(!conn?.active||revision>=0)&&keys()?'<div class="career-empty-picks"><h3>Des pistes pour commencer</h3><p>Ces suggestions ne sont pas encore dans ton carnet.</p><div class="actions">'+suggestions.filter(job).map(x=>anchor(jobURL(x),job(x)[0])).join("")+'</div></div>':"")+
   '<p class="mini">'+esc(status)+'</p>'+(conn?.active&&sync==="error"?'<button class="secondary" type="button" data-carnet-retry>Réessayer la synchronisation</button> ':"")+anchor(ROOT+"/metiers","Découvrir un autre métier")+'</section>';
 }
 function compact(){
  const id=current(), savedCount=read().length;
  return '<aside class="career-link-mini" aria-label="Raccourcis vers les parcours métiers"><div>'+tag("FIL MÉTIER")+'<strong>'+esc(job(id)?.[0]||"Explorer un parcours métier")+'</strong><p>'+esc(id?(read().find(x=>x.id===id)?.notion?"Reprends la notion liée à ton métier.":"Retrouve les notions liées à ce métier."):"Passe du métier aux notions, puis retrouve tes pistes dans ton carnet.")+'</p></div><div class="actions">'+
   (id?anchor(pathURL(id),"Ouvrir le parcours"):anchor(ROOT+"/metiers","Découvrir les métiers"))+
   anchor(pathURL(id,"carnet-metiers"),"Mon carnet"+(savedCount?" ("+savedCount+")":""))+'</div></aside>';
 }
 const el=()=>document.getElementById("career-pathwork");
 function draw(){
  const area=el();if(!area)return;
  area.innerHTML=area.dataset.variant==="compact"?compact():area.dataset.variant==="suivi"?follow():pathPanel(current())+notebook();
 }
 function reader(n){
  const id=current(), all=order(id), index=all.indexOf(n);
  if(!job(id))return "";
  const related=index>=0, next=related?all[index+1]:null;
  return '<aside class="career-reader-context" aria-label="Contexte métier">'+tag("EXPLORATION MÉTIER")+'<strong>'+esc(job(id)[0])+'</strong>'+
   '<div class="actions">'+anchor(pathURL(id),"Retour aux notions du métier")+anchor(pathURL(id,"carnet-metiers"),"Mon carnet")+(next?anchor(notionURL(id,next),"Notion suivante"):"")+(related&&job(id)[1].some(k=>d.disc[k]?.includes(n))?anchor(ROOT+"/discuter?"+new URLSearchParams({depuis:"metiers",metier:id,notion:n}),"Poser une question sur cette notion"):"")+'</div></aside>';
 }
 function mount(){
  const area=el(), hero=document.querySelector("#parcours-library .route-hero");
  if(area&&hero)hero.after(area);
  draw();if(area?.dataset.variant!=="compact")loadSchool();
  const hash=location.hash.slice(1);
  if(["parcours-metier","carnet-metiers","bibliotheque-metier"].includes(hash))document.getElementById(hash)?.scrollIntoView?.({block:"start"});
 }
 const tell=text=>{const place=document.getElementById("career-link-status");if(place)place.textContent=text;};
 document.addEventListener("click",async ev=>{
  if(ev.target.closest("[data-carnet-retry]")){void ensure(true);return;}
  const b=ev.target.closest("[data-keep-career],[data-remove-career]");if(!b)return;
  const id=b.dataset.keepCareer||b.dataset.removeCareer;
  if(!job(id)||!keys()||b.disabled)return;
  const n=q().get("notion"), ou=b.closest("#career-pathwork");
  if(conn?.active){b.disabled=true;if(!await ensure()){b.disabled=false;tell("Le carnet ne répond pas. Réessaie.");return;}}
  const entries=read(), was=entries.find(x=>x.id===id), keep=b.dataset.keepCareer!==undefined&&!was;
  const rest=entries.filter(x=>x.id!==id), notion=ids(id).includes(n)?n:"";
  if(keep&&entries.length>=40){b.disabled=false;tell("Le carnet contient déjà 40 parcours. Retire une piste avant d’en ajouter.");return;}
  const ok=conn?.active?await mutate({action:keep?"save":"remove",id,...(notion?{notion}:{})}):change(keep?[{id,notion,seen:notion?[notion]:[]},...rest]:rest);
  b.disabled=false;
  if(!ok){tell("La modification n’a pas été confirmée. Réessaie.");return;}
  if(!conn?.active)refreshAll();
  tell(keep?"Parcours gardé dans mon carnet.":"Parcours retiré de mon carnet.");
  if(ou)(ou.querySelector('[data-keep-career="'+id+'"]')||document.getElementById("carnet-metiers"))?.focus({preventScroll:true});
 });
 window.addEventListener("storage",e=>{if(!conn?.active&&e.key===keys())refreshAll();});
 window.addEventListener("pageshow",e=>{if(e.persisted){if(conn?.active)void ensure(true);else refreshAll();}});
 document.addEventListener("change",ev=>{if(["demo-profile","module-role"].includes(ev.target.id))draw();
  if(ev.target.id==="career-selected-job"&&job(ev.target.value))location.assign(el()?.dataset.variant==="suivi"?followURL(ev.target.value):pathURL(ev.target.value));});
 draw();if(conn?.active)void ensure();if(el()?.dataset.variant==="suivi")loadSchool();
 return {job,searchJobs,url:pathURL,jobURL,notionURL,saved,action,mount,remember,reader,context,current,ids,graph,order,addContext};
})();
