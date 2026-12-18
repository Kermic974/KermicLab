async function mountOrientationPersonnelle(out,conn){
 if(!conn?.active||!["parent","eleve"].includes(conn.role))return;
 const hero=out.querySelector(".route-hero");
 if(!hero)return;
 const root="/maquette-parcours", account=conn.account;
 const make=(tag,label)=>{const a=document.createElement(tag);if(label)a.textContent=label;return a;};
 const anchor=(url,label)=>{const a=make("a",label);a.href=url;a.className="route-action";return a;};
 const path=(route,q={},hash="")=>root+"/"+route+(Object.keys(q).length?"?"+new URLSearchParams(q):"")+hash;
 const calendar=notion=>path("agenda",{notion,revision:"Préparer la reprise d’études",metier:"medecin-generaliste"},"#ag-form");
 const lookup=typeof klCareerPath==="undefined"?null:klCareerPath;
 let r;
 try{r=await conn.request("/maquette/carnet-metiers");}catch{return;}
 if(!hero.isConnected||conn.account!==account)return;
 const p=r?.orientation;
 if(!p||p.positionnement!=="2026-12-03")return;
 const block=make("section");block.id="orientation-personnelle";block.className="route-orientation";block.tabIndex=-1;
 const title=make("h2");title.id="titre-orientation-personnelle";block.setAttribute("aria-labelledby",title.id);
 const k=make("p",p.type==="reconversion"?"MON PROJET DE RECONVERSION · DÉMO":"MON EXPLORATION DES MÉTIERS · DÉMO");k.className="route-overline";
 block.append(k,title);
 if(p.type==="reconversion"&&conn.role==="parent"&&p.metier==="medecin-generaliste"&&r.entries?.some(x=>x.id===p.metier)){
  title.textContent="Médecin généraliste : préparer ma reprise d’études";
  block.append(make("p",p.situation+" · Premier positionnement le 3 décembre 2026. Résultats détaillés non renseignés : les priorités sont proposées, pas notées."));
  const milestone=make("p");milestone.className="route-orientation-milestone";
  milestone.append(make("strong","Janvier 2030 · point d’étape"),make("span","Viser un projet d’études engagé ou une candidature prête, selon l’admission. Ce n’est ni une date de diplôme ni une autorisation d’exercer."));
  block.append(milestone,make("p",p.rythme));
  const links=make("div");links.className="route-orientation-actions";
  links.append(anchor(path("parcours",{metierFiltre:p.metier},"#notions"),"Notions liées à ce métier"),anchor("#carnet-metiers","Voir mon carnet"),anchor(calendar("la-cellule"),"Préparer une séance dans Mon Agenda"));
  block.append(links,make("h3","Compétences à travailler"));
  const grid=make("ul");grid.className="route-orientation-grid";
  for(const [name,summary,n] of p.piliers||[]){
   const li=make("li");li.append(make("h4",name),make("p",summary));
   if(n)li.append(anchor(path("parcours",{notion:n},"#notions"),"Ouvrir une notion d’appui"));
   grid.append(li);
  }
  block.append(grid,make("h3","Jalons jusqu’en janvier 2030"));
  const modes=make("ol");modes.className="route-orientation-timeline";
  for(const [period,name,summary] of p.jalons||[]){
   const li=make("li");li.append(make("strong",period+" · "+name),make("p",summary));modes.append(li);
  }
  const sources=make("div");sources.className="route-orientation-actions";
  sources.append(anchor("https://www.univ-reunion.fr/fiche-formation/diplome-de-formation-generale-en-sciences-medicales-dfgsm/","Université de La Réunion : conditions d’accès"),anchor("https://www.onisep.fr/formation/les-principaux-domaines-de-formation/les-etudes-de-sante/les-etudes-de-medecine","Onisep : études de médecine"));
  block.append(modes,make("p","Les notions KermicLab aident à se préparer. Ni les exercices ni le positionnement ne remplacent une formation médicale."),sources);
 }else if(p.type==="exploration"&&conn.role==="eleve"){
  title.textContent="Trois parcours métiers, sans choix définitif";
  if(p.profil)block.append(make("p",p.profil));
  block.append(make("p","Premier positionnement le 3 décembre 2026. Ces pistes de démo servent à explorer. Elles ne constituent ni un classement ni un résultat du test."));
  if(p.fils?.length){const guides=make("div");guides.className="route-orientation-actions";guides.append(anchor(path("discuter",{},"#orientation-clara"),"Relire le fil avec Clara"),anchor(path("discuter",{},"#orientation-mehdi"),"Relire le fil avec Mehdi"));block.append(guides);}
  const grid=make("ul");grid.className="route-orientation-grid";
  for(const [id,challenge,n] of p.pistes||[]){
   const job=lookup?.job(id);if(!job)continue;
   const li=make("li");li.append(make("h3",job[0]),make("p",challenge),anchor(path("parcours",{notion:n},"#notions"),"Essayer la notion"),anchor(lookup.jobURL(id),"Voir la fiche métier"));
   if(r.entries?.some(x=>x.id===id))li.append(make("p","Enregistré dans ton carnet"));
   const project=p.parcours?.[id];
   if(project){
    const d=make("details");d.append(make("summary","Mon mini-projet"),make("p",project.intention));
    const steps=make("ol");for(const step of project.etapes||[])steps.append(make("li",step));d.append(steps,make("strong","À produire : "+project.livrable));li.append(d);
   }
   grid.append(li);
  }
  block.append(grid,make("h3","Après chaque essai"),make("p","Note ce qui t’a donné envie de continuer, ce qui t’a demandé de l’aide et la prochaine question à poser. Garde une piste dans ton carnet seulement si tu veux y revenir."),anchor("#carnet-metiers","Ouvrir mon carnet métiers"));
 }else return;
 hero.after(block);
 const actions=hero.querySelector(".route-hero-actions");if(actions)actions.append(anchor("#orientation-personnelle",p.type==="reconversion"?"Mon projet médecine":"Comparer mes pistes"));
 if(location.hash==="#orientation-personnelle"){block.scrollIntoView({block:"start"});block.focus({preventScroll:true});}
}

/* Mon Parcours: published curriculum, with separate account progress and planning. */
(()=>{
"use strict";
const out=document.getElementById("parcours-library"), root="/maquette-parcours";
if(!out)return;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const normalize=v=>String(v??"").toLocaleLowerCase("fr").normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/[’']/g," ");
const sort=(a,b)=>a.localeCompare(b,"fr",{numeric:true});
const levels={primaire:"Primaire",college:"Collège",seconde:"Seconde",premiere:"Première",terminale:"Terminale"};
const classes=["CP","CE1","CE2","CM1","CM2","6e","5e","4e","3e"];
const safeId=s=>typeof s==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(s);
const pref=recetteConnexion;
const career=()=>demoPersonas.load(pref.active?pref.role:undefined);
const careerTopics={arch:["pythagore","proportionnalite","angles-et-triangles"],weather:["statistiques","proportionnalite","mouvement-et-vitesse-6e"],dev:["algorithmique-et-scratch-c4","vitesse","fonctions"]};
const jobsLabel={arch:"Architecture",weather:"Météorologie",dev:"Développement de jeux"};
const prose=p=>(p||[]).map(t=>'<p>'+esc(t)+'</p>').join("");
const list=(items,render)=>items.length?'<ul>'+items.map(x=>'<li>'+render(x)+'</li>').join("")+'</ul>':"";
const option=(v,label)=>'<option value="'+esc(v)+'">'+esc(label)+'</option>';
const link=(href,label,klass="route-action")=>'<a class="'+klass+'" href="'+esc(href)+'">'+esc(label)+'</a>';
const shape={
 library:'<path d="M12 15h15q5 0 5 5v26q-2-4-7-4H12zM52 15H37q-5 0-5 5v26q2-4 7-4h13z"/><path d="M18 23h7m-7 7h7m14-7h7m-7 7h7"/>',
 calendar:'<rect x="13" y="16" width="38" height="34" rx="6"/><path d="M13 26h38M23 12v8m18-8v8M24 37h15m-7-5v10"/>',
 desk:'<rect x="12" y="23" width="40" height="26" rx="5"/><path d="M24 22v-6h16v6m-28 9q20 16 40 0m-23 6v5h6v-5"/>',
 goal:'<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="11"/><circle cx="32" cy="32" r="3"/>',
 film:'<path d="M16 45V22m10 23V26m12 19V17m10 28V12M13 48h39"/>',
 explore:'<circle cx="32" cy="32" r="20"/><path d="m38 24-4 11-9 5 4-11z"/>',
 lab:'<path d="M25 14h14m-11 0v12L17 43q-2 5 3 6h24q5-1 3-6L36 26V14M23 34h18"/><circle cx="30" cy="41" r="2"/>'
};
const art=(name,cls="route-icon")=>'<svg class="'+cls+'" viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+shape[name]+'</svg>';
const heroArt='<svg class="route-hero-art" viewBox="0 0 500 285" aria-hidden="true" focusable="false"><defs><linearGradient id="route-blue"><stop stop-color="#ace8fb"/><stop offset="1" stop-color="#748afa"/></linearGradient><linearGradient id="route-book" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#dce8fd"/></linearGradient></defs><circle cx="285" cy="143" r="119" fill="#263e6a"/><circle cx="285" cy="143" r="115" fill="none" stroke="#688cc6" stroke-dasharray="3 7"/><path d="M55 231C117 247 141 49 213 87s84 136 151 67 72-117 124-96" fill="none" stroke="#9adaef" stroke-width="3" stroke-dasharray="6 9"/><g transform="translate(193 84) rotate(-8 103 80)"><path d="M3 32q60-18 105 0 51-18 104-2v115q-54-16-104 4-51-20-105-3Z" fill="#7083ea"/><path d="M12 19q53-21 96 4 43-25 94-7v118q-51-19-94 5-43-24-96-4Z" fill="url(#route-book)"/><path d="M108 23v116" stroke="#9caed1" stroke-width="2"/><path d="M29 49q23-6 55 4m-55 14q24-6 55 4m-55 15q24-6 55 4M132 50q29-10 54-5m-54 21q30-10 54-5m-54 21q29-10 54-5" fill="none" stroke="#7f9dd0" stroke-width="4" stroke-linecap="round"/></g><g transform="translate(63 132) rotate(-14 35 35)"><rect width="72" height="72" rx="21" fill="url(#route-blue)"/><path d="M20 50l20-29 12 29Zm18-1v-8h8" fill="none" stroke="#1b3261" stroke-width="3" stroke-linejoin="round"/></g><g transform="translate(379 42) rotate(12 32 32)"><rect width="64" height="64" rx="19" fill="#b9f1d8"/><path d="M17 31h30m-15-15v30" stroke="#143a44" stroke-width="4" stroke-linecap="round"/></g><g fill="#e1ddff"><circle cx="166" cy="55" r="7"/><circle cx="424" cy="220" r="7"/><circle cx="101" cy="52" r="4"/><circle cx="471" cy="164" r="3"/></g></svg>';
const load=async path=>{
 const r=await fetch(path,{credentials:"same-origin",redirect:"error"});
 if(!r.ok)throw Error("catalogue-indisponible");
 return r.json();
};
const lessonCache=new Map();
async function lesson(row){
 if(row.id==="trigo-cercle"||!Object.hasOwn(levels,row.niveau))return null;
 if(!lessonCache.has(row.niveau)){
   const pending=load(root+"/notions-"+row.niveau+".json?v=1");
   lessonCache.set(row.niveau,pending);
   pending.catch(()=>lessonCache.delete(row.niveau));
 }
 const lessons=await lessonCache.get(row.niveau);
 return Object.hasOwn(lessons,row.id)?lessons[row.id]:null;
}
const careerNav=()=>typeof klCareerPath!=="undefined"?klCareerPath:null;
const selectedCareer=()=>filterJob||careerNav()?.current()||"";
const notionHref=n=>{
 const u=new URL(selectedCareer()?careerNav().notionURL(selectedCareer(),n):"?notion="+encodeURIComponent(n),location.href);
 if(filterJob)u.searchParams.set("metierFiltre",filterJob);
 return u.pathname+u.search+u.hash;
};
const agendaFor=row=>root+"/agenda?"+new URLSearchParams({notion:row.id,revision:row.titre,...(selectedCareer()?{metier:selectedCareer()}:{})})+"#ag-form";
const bureauFor=role=>{const dest=root+"/bureau"+(role==="eleve"?"#bureau-travaux":"");return careerNav()?.addContext(dest,selectedCareer())||dest;};
const subjectLabel=k=>Object.hasOwn(connectedCatalogueSubject,k)?connectedCatalogueSubject[k]:k;
let data,rows,byId,profile,scores,classDefault,careerId,storageKey,page=1,selected="",sequence=0,mode="all",lessonPane="lesson",controls={};
const views={cartes:["Cartes","Un aperçu visuel pour choisir une notion et retrouver son professeur."],liste:["Liste","Une vue compacte pour comparer les notions, leurs niveaux et leurs professeurs."],matieres:["Par matière","Choisis une matière parmi les résultats ; la recherche et les filtres restent actifs."]};
let libraryView="cartes", groupSubject="", filterJob="";
const viewKey=()=> "kl:bibliotheque:vue:v1:"+(pref.active?"recette:"+pref.account:"demo:"+profile);
function viewSwitch(){
 return '<div class="route-view-tools"><div class="route-modes" role="group" aria-label="Vue de la bibliothèque">'+Object.entries(views).map(([v,[label]])=>'<button type="button" class="route-action" data-r-view="'+v+'" aria-pressed="'+(v===libraryView)+'">'+label+'</button>').join("")+'</div><p class="route-view-copy">'+views[libraryView][1]+'</p></div><div class="route-subject-groups" hidden></div>';
}
function heading(k,title,sub){
 return '<p class="route-overline">'+esc(k)+'</p><h2>'+esc(title)+'</h2><p>'+esc(sub)+'</p>';
}
function feature(icon,k,title,sub,href,action,style){
 return '<article class="route-feature '+style+'">'+art(icon)+'<div>'+heading(k,title,sub)+link(href,action)+'</div></article>';
}
function mount({data:index,progress,role}){
 data=index; profile=role; rows=connectedCatalogueRows(data).notions.filter(r=>safeId(r.id)&&typeof r.titre==="string");
 if(!rows.length)throw Error("catalogue-vide");
 byId=new Map(rows.map(n=>[n.id,n]));
 const valid=profile==="eleve"&&progress?.simulation===true&&progress.niveau==="3e"&&Array.isArray(progress.notions);
 scores=new Map(valid?progress.notions.filter(n=>byId.has(n.id)&&Number.isFinite(n.score)).map(n=>[n.id,n.score]):[]);
 classDefault=valid?"3e":pref.active?(({Seconde:"seconde",Première:"premiere",Terminale:"terminale"})[pref.niveau]||pref.niveau||""):profile==="eleve"?"4e":"";
 storageKey="kl:parcours:last:v1:"+(pref.active?"recette:":"demo:")+(pref.active&&pref.niveau?pref.account:profile);
 careerId=career().job;
 const jobFilter=new URLSearchParams(location.search).get("metierFiltre");if(careerNav()?.job(jobFilter))filterJob=jobFilter;
 try{const v=new URLSearchParams(location.search).get("vue")||localStorage.getItem(viewKey());if(Object.hasOwn(views,v))libraryView=v;}catch{} 
 const explicit=byId.get(new URLSearchParams(location.search).get("notion"));
 const choice=explicit||(()=>{try{const id=sessionStorage.getItem(storageKey);return byId.get(id);}catch{return null;}})();
 const inScope=n=>!classDefault||n.niveau===classDefault||n.classes?.includes(classDefault);
 const suggested=(careerTopics[careerId]||[]).map(id=>byId.get(id)).find(n=>n&&inScope(n));
 const pythagore=byId.get("pythagore");
 const fractionsCM=byId.get("fractions-cm");
 const fallback=classDefault==="CM1"&&fractionsCM&&inScope(fractionsCM)?fractionsCM:pythagore&&inScope(pythagore)?pythagore:rows.find(inScope);
 const pick=choice||suggested||fallback;
 const labels={
 eleve:["Apprends à ton rythme","Retrouve les notions de ta classe, entraîne-toi, puis choisis quand réviser. Les travaux donnés restent dans Mon Bureau.","Faire mes travaux","Retrouve ce qui t’a été donné par la famille et les professeurs."],
 parent:["Aide à comprendre, sans faire à sa place","Retrouve une notion pour préparer un moment ensemble. Les travaux donnés restent dans Mon Bureau.","Suivre les travaux","Consulte les activités données et suis le travail en famille."],
 prof:["Prépare la prochaine séance","Trouve une notion, ses prérequis et des exercices pour préparer ton accompagnement.","Ouvrir Mon Bureau","Retrouve les travaux attribués et les raccourcis vers ta classe."],
 solo:["Construis ton propre parcours","Explore un sujet, essaie un exercice et choisis le temps que tu veux lui consacrer.","Ouvrir Mon Bureau","Retrouve les raccourcis pour organiser ton travail en autonomie."]
 }[profile]||["Apprends à ton rythme","Explore le catalogue et choisis ton prochain pas.","Ouvrir Mon Bureau","Retrouve tes outils de travail."];
 const careerChoice=selectedCareer(), careerName=careerChoice?careerNav().job(careerChoice)?.[0]:"";
 const subjects=[...new Set(rows.map(n=>n.matiere).filter(x=>typeof x==="string"&&x))].sort((a,b)=>sort(subjectLabel(a),subjectLabel(b)));
 out.innerHTML='<section class="route-hero" aria-labelledby="route-title"><div><p class="route-overline">KERMICLAB · APPRENDRE</p><figure class="kl-title-art" aria-hidden="true"><img src="/maquette-parcours/visuel-accueil-parcours-v1.webp" alt="" width="480" height="240" decoding="async"></figure><h1 id="route-title">Mon Parcours</h1><p class="route-tagline">'+esc(labels[0])+'</p><p>'+esc(labels[1])+'</p><div class="route-hero-actions">'+link("#notions","Explorer les notions","route-action route-main")+(careerNav()?link("#carnet-metiers","Mon carnet métiers","route-action route-light"):"")+link(root+"/agenda","Mon Agenda","route-action route-light")+link(bureauFor(profile),"Mon Bureau","route-action route-light")+'</div><p class="route-summary">'+rows.length+' notions · '+subjects.length+' matières'+(classDefault?' · Vue '+esc(classDefault)+' au départ':'')+'</p></div>'+heroArt+'</section>'+
 (pref.active&&pref.programme?'<aside class="route-data-note"><strong>Parcours 3e · Validation des acquis</strong><p>Voir la préparation jusqu’au 18 décembre et le programme du 4 janvier au 20 février.</p>'+link(root+"/programme-3e","Ouvrir le parcours 3e")+'</aside>':"")+
 '<div class="route-features">'+(pick?feature("library",explicit?"FICHE OUVERTE":choice?"REPRENDRE":suggested?"IDÉE LIÉE AU MÉTIER":"POUR COMMENCER",pick.titre,explicit?"Fiche choisie dans le catalogue.":choice?"Dernière fiche ouverte dans cet onglet.":suggested?(jobsLabel[careerId]||"Boussole")+' : une notion à explorer, sans modifier le programme.':"Lis l’explication ou essaie un exercice.",notionHref(pick.id),choice&&!explicit?"Reprendre la fiche":"Ouvrir la fiche","tone-study"):feature("library","POUR COMMENCER","Explorer les notions","Aucune fiche n’est proposée automatiquement pour ce niveau.","#notions","Voir le catalogue","tone-study"))+
 feature("calendar","MON AGENDA","Prévoir une révision","Choisis le jour, l’heure et la durée. Rien n’est ajouté sans ton accord.",pick?agendaFor(pick):root+"/agenda",pick?"Planifier cette notion":"Ouvrir Mon Agenda","tone-plan")+
 feature("desk","MON BUREAU",profile==="eleve"?"Les travaux donnés":"Mes outils de travail",labels[3],bureauFor(profile),labels[2],"tone-work")+'</div>'+
 '<section id="notions" class="route-library" aria-labelledby="route-lib-title"><p class="route-overline">LA BIBLIOTHÈQUE</p><h2 id="route-lib-title" tabindex="-1">Toutes les notions</h2><div id="route-detail"></div><details id="route-catalogue" open><summary>Catalogue complet · '+rows.length+' notions</summary><p>Ouvre une fiche pour lire, t’entraîner ou préparer une révision.'+(careerName?' Les notions de '+esc(careerName)+' sont proposées en premier dans les résultats.':'')+'</p>'+
 (valid?'<p class="route-data-note"><strong>Scores simulés de recette.</strong> Le suivi affiche uniquement les notions déjà renseignées sur ce compte. <a href="'+root+'/suivi">Voir Mon suivi</a></p>':profile==="eleve"&&pref.active?(pref.scoreFixture?'<p class="route-data-note">Le suivi des scores est indisponible. Le catalogue reste accessible.</p>':'<p class="route-data-note"><a href="/maquette-parcours/suivi#programme-scolaire">Ouvrir mon programme et ma progression</a> : notions à reprendre, étapes proposées et retours sur mes travaux.</p>'):"")+
 '<form class="route-filters" aria-label="Filtrer les notions"><label>Rechercher <input type="search" data-r-search placeholder="Ex. fractions, digestion…"></label>'+
 '<label>Matière <select data-r-subject>'+option("","Toutes les matières")+subjects.map(s=>option(s,subjectLabel(s))).join("")+'</select></label>'+
 '<label>Niveau <select data-r-level>'+option("","Tous les niveaux")+'<optgroup label="Par cycle">'+Object.entries(levels).filter(([id])=>rows.some(r=>r.niveau===id)).map(([id,label])=>option(id,label)).join("")+'</optgroup><optgroup label="Par classe">'+classes.filter(c=>rows.some(r=>r.classes?.includes(c))).map(c=>option(c,c)).join("")+'</optgroup></select></label>'+
 '<button type="button" class="route-action" data-r-reset>Tout afficher</button></form>'+
 (valid?'<div class="route-modes" role="group" aria-label="Filtrer par progression"><button type="button" class="route-action" aria-pressed="true" data-r-mode="all">Toutes</button><button type="button" class="route-action" aria-pressed="false" data-r-mode="scored">Déjà validées</button><button type="button" class="route-action" aria-pressed="false" data-r-mode="unscored">Sans résultat</button></div>':"")+
 (careerNav()?'<section class="route-job-filter" aria-label="Recherche par métier"><label for="route-job-query">Rechercher un métier</label><input id="route-job-query" type="search" maxlength="80" placeholder="Ex. architecte, météorologue…" aria-controls="route-job-results" aria-describedby="route-job-help"><p id="route-job-help">Choisis un métier pour afficher les notions associées et leurs prérequis.</p><div id="route-job-filter-active"></div><div id="route-job-results"></div><p class="sr" id="route-job-search-status" aria-live="polite"></p></section>':"")+
 viewSwitch()+'<p class="route-count" aria-live="polite"></p><div class="route-results"></div><div class="route-pages"></div></details></section>';
 void mountOrientationPersonnelle(out,pref);
 controls=Object.fromEntries(["search","subject","level"].map(k=>[k,out.querySelector("[data-r-"+k+"]")]));
 controls.level.value=[...controls.level.options].some(o=>o.value===classDefault)?classDefault:"";
 out.querySelector("form").addEventListener("submit",e=>e.preventDefault());
 for(const key of ["search","subject","level"])controls[key].addEventListener(key==="search"?"input":"change",()=>{page=1;close(false);results();});
 paintJobFilter();
 out.querySelector("#route-job-query")?.addEventListener("input",showJobMatches);
 out.querySelector("#route-job-query")?.addEventListener("keydown",ev=>{
  if(ev.key==="Escape"){out.querySelector("#route-job-results").replaceChildren();ev.preventDefault();}
  if(ev.key==="ArrowDown"){out.querySelector("[data-r-job]")?.focus();ev.preventDefault();}
 });
 results();
 document.addEventListener("carnet-maquette-change",()=>{if(!selected)results();});
 const initial=byId.get(new URLSearchParams(location.search).get("notion"));
 if(initial)show(initial,true,new URLSearchParams(location.search).get("onglet")||"lesson",location.hash==="#discussion-notion");
 else if(location.hash==="#notions")out.querySelector("#route-lib-title")?.focus();
}
function rowCard(r){
 const tone=Math.max(Object.keys(connectedCatalogueSubject).indexOf(r.matiere)%4,0);
 const t=typeof notionDialogue==="undefined"?null:notionDialogue.describe(r.id);
 const id=selectedCareer(), level=levels[r.niveau]||r.niveau;
 if(typeof notionCards!=="undefined")return notionCards.render({
  id:r.id,title:r.titre,subject:subjectLabel(r.matiere),level,classes:r.classes||[],notionHref:notionHref(r.id),
  chatHref:t?notionDialogue.url(r.id,id):notionHref(r.id),teacherLabel:t?.label||"Lia",portrait:t?notionDialogue.assets(t.agent):null,score:scores.has(r.id)?scores.get(r.id):null,priority:!!(id&&careerNav()?.ids(id).includes(r.id)),tone
 });
 return '<li class="route-card tone-'+tone+'"><h3>'+esc(r.titre)+'</h3><a class="route-action" href="'+esc(notionHref(r.id))+'" data-r-open="'+esc(r.id)+'">Ouvrir la fiche</a></li>';
}
function paintJobFilter(){
 const el=out.querySelector("#route-job-filter-active"), m=careerNav()?.job(filterJob);if(!el)return;
 el.innerHTML=m?'<p class="route-job-active"><strong>'+esc(m[0])+'</strong> <span>Notions et prérequis</span> <button type="button" class="route-action" data-r-job-clear>Retirer le filtre métier</button></p>':"";
}
function showJobMatches(){
 const box=out.querySelector("#route-job-query"), target=out.querySelector("#route-job-results"), status=out.querySelector("#route-job-search-status");
 const term=box.value.trim();if(term.length<2){target.replaceChildren();status.textContent="";return;}
 const options=careerNav().searchJobs(term).filter(j=>careerNav().ids(j.id).length>0);
 status.textContent=options.length?options.length+" suggestion(s) de métiers.":"Aucun métier associé trouvé.";
 target.innerHTML=options.length?'<ul class="route-job-matches">'+options.map(j=>'<li><button type="button" class="route-action" data-r-job="'+esc(j.id)+'">'+esc(j.title)+'</button></li>').join("")+'</ul>':'<p>Aucun métier associé trouvé. Essaie un terme plus court.</p>';
}
function applyJobFilter(id){
 const api=careerNav();
 if(id&&!api?.job(id))return;
 filterJob=id; page=1; groupSubject="";close(false);
 const url=new URL(location.href);
 if(id)url.searchParams.set("metierFiltre",id);else url.searchParams.delete("metierFiltre");
 history.replaceState(null,"",url);
 out.querySelector("#route-job-query").value="";
 out.querySelector("#route-job-results").replaceChildren();out.querySelector("#route-job-search-status").textContent="";
 paintJobFilter();results();
 out.querySelector(id?"[data-r-job-clear]":"#route-job-query")?.focus();
}
function rowList(r){
 const id=selectedCareer(), t=notionDialogue.describe(r.id), priority=!!id&&careerNav().ids(id).includes(r.id);
 const href=notionHref(r.id);
 return '<li class="route-list-row"><div><p class="route-overline">'+esc([subjectLabel(r.matiere),levels[r.niveau]||r.niveau,...listClass(r.classes)].join(" · "))+'</p><h3>'+esc(r.titre)+'</h3>'+
  (priority?'<span class="route-list-tag">Dans ce parcours métier</span>':"")+(scores.has(r.id)?'<span class="route-list-tag">Score simulé : '+esc(scores.get(r.id))+' %</span>':"")+'</div><div class="route-list-actions">'+
  '<a class="route-action" href="'+esc(href)+'" data-r-open="'+esc(r.id)+'">Ouvrir la fiche</a>'+
  (t?'<a class="route-teacher-link" href="'+esc(notionDialogue.url(r.id,id))+'" aria-label="'+esc("Appui pour "+r.titre+" : "+t.label)+'"><img alt="" width="34" height="34" src="'+esc(notionDialogue.assets(t.agent))+'"><span>'+esc(t.agent==="lia"?"Guide de la fiche":t.label)+'</span></a>':"")+'</div></li>';
}
const listClass=x=>Array.isArray(x)?x:[];
function results(){
 const words=normalize(controls.search.value).trim().split(/\s+/).filter(Boolean);
 const subject=controls.subject.value, level=controls.level.value;
 const rank=new Map((careerNav()?.order(selectedCareer())||[]).map((id,i)=>[id,i]));
 const filterIds=filterJob?new Set(careerNav().ids(filterJob)):null;
 const hits=rows.filter(r=>(!filterIds||filterIds.has(r.id))&&(!subject||r.matiere===subject)&&(!level||r.niveau===level||r.classes?.includes(level))&&
 (mode==="all"||(mode==="scored")===scores.has(r.id))&&words.every(w=>normalize([r.titre,r.id,subjectLabel(r.matiere),levels[r.niveau],...(r.classes||[])].join(" ")).includes(w)))
 .sort((a,b)=>(rank.get(a.id)??10000)-(rank.get(b.id)??10000)||sort(a.titre,b.titre));
 const groups=out.querySelector(".route-subject-groups");
 let displayed=hits;
 groups.hidden=libraryView!=="matieres"||!hits.length;
 if(!groups.hidden){
  const counts=new Map();
  for(const n of hits)counts.set(n.matiere,(counts.get(n.matiere)||0)+1);
  if(!counts.has(groupSubject))groupSubject=counts.keys().next().value;
  displayed=hits.filter(n=>n.matiere===groupSubject);
  groups.innerHTML='<div class="route-subject-buttons" role="group" aria-label="Matières dans les résultats">'+[...counts].map(([key,n])=>'<button type="button" class="route-action" data-r-group="'+esc(key)+'" aria-pressed="'+(groupSubject===key)+'">'+esc(subjectLabel(key))+' <span>'+n+'</span></button>').join("")+'</div>';
 }
 const size=libraryView==="cartes"?12:18, max=Math.max(1,Math.ceil(displayed.length/size));page=Math.min(max,page);
 out.querySelector(".route-count").textContent=hits.length+" notion"+(hits.length===1?"":"s")+(groups.hidden?"":" · "+displayed.length+" en "+subjectLabel(groupSubject))+(max>1?" · Page "+page+" sur "+max:"");
 const content=displayed.slice((page-1)*size,page*size), grid=libraryView==="cartes";
 out.querySelector(".route-results").innerHTML=hits.length?(groups.hidden?"":'<h3 class="route-group-heading">'+esc(subjectLabel(groupSubject))+'</h3>')+'<ul class="'+(grid?"route-grid":"route-catalogue-list")+'">'+content.map(grid?rowCard:rowList).join("")+'</ul>':'<div class="route-empty"><h3>Aucune notion trouvée</h3><p>Essaie une recherche plus courte ou enlève un filtre.</p><button type="button" class="route-action" data-r-reset>Effacer les filtres</button></div>';
 out.querySelector(".route-pages").innerHTML=max>1?'<button type="button" class="route-action" data-r-page="-1" '+(page===1?"disabled":"")+'>Précédente</button><button type="button" class="route-action" data-r-page="1" '+(page===max?"disabled":"")+'>Suivante</button>':"";
}
function relatedExperiences(r){
 const all=[...data.labs.filter(row=>row.notions?.includes(r.id)).map(row=>["lab",row]),
   ...data.notions.filter(row=>row.type==="jeu"&&row.notionsLiees?.includes(r.id)).map(row=>["jeu",row])];
 if(r.id==="fractions")all.push(["mini",{id:"grille-fractions",titre:"La grille des fractions",resume:"Trois questions pour comparer des fractions, sans chronomètre."}]);
 return all.map(([kind,row])=>({kind,row,target:kind==="mini"?{href:root+"/atelier?mini=1#atelier-mini",local:true}:liensContenus.experience(kind,row,r.id)})).filter(x=>x.target);
}
function displayExperiences(r){
 const list=relatedExperiences(r);
 return list.length?'<div class="route-related-list">'+list.map(({kind,row,target})=>
  '<article><p class="route-overline">'+(kind==="lab"?"LABO":kind==="jeu"?"JEU":"MINI-JEU · DÉMO")+'</p><h4>'+esc(row.titre)+'</h4><p>'+esc(row.description||row.resume||"")+'</p>'+
   '<a class="route-action" href="'+esc(careerNav()?.addContext(target.href,selectedCareer())||target.href)+'"'+'>'+
   (kind==="lab"?"Lancer en préprod":"Jouer en préprod")+'</a></article>').join("")+'</div>':
  '<p>Aucun labo ni jeu n’est associé à cette notion dans le catalogue publié.</p>'+link(root+"/atelier#labs","Explorer les labos");
}
function syncReader(){
 const u=new URL(location.href);
 if(selected){u.searchParams.set("notion",selected);if(selectedCareer())u.searchParams.set("metier",selectedCareer());if(lessonPane!=="lesson")u.searchParams.set("onglet",lessonPane);else u.searchParams.delete("onglet");u.hash="";}
 else{u.searchParams.delete("notion");u.searchParams.delete("onglet");u.hash="notions";}
 history.replaceState(null,"",u);
}
function close(focus){
 if(!selected)return;
 const last=selected;selected="";sequence++;
 const catalogue=out.querySelector("#route-catalogue");if(focus&&catalogue)catalogue.open=true;
 out.querySelector("#route-detail").textContent="";
 out.removeAttribute("data-route-reader");syncReader();
 if(focus)(out.querySelector('[data-r-open="'+last+'"]')||controls.search).focus();
}
function renderLesson(r,entry,failed=false){
 const target=out.querySelector("#route-reader");
 if(failed){target.innerHTML='<p role="status">La leçon n’a pas pu être chargée.</p><button type="button" class="route-action" data-r-retry>Réessayer</button>';return;}
 if(r.id==="trigo-cercle"){target.innerHTML='<p>Cette notion s’explore directement dans le labo : fais tourner le point puis passe à l’explication et au quiz.</p>'+displayExperiences(r);return;}
 if(!entry){target.innerHTML='<p>Ce contenu n’est pas disponible dans cette version de la préproduction.</p>'+(relatedExperiences(r).length?displayExperiences(r):"");return;}
 const [intro,sections,exercises,challenge,story,instruction]=entry;
 const tabs={lesson:"Comprendre",practice:"S’entraîner",...(challenge||story.length||instruction?{challenge:"Défi"}:{}),...(relatedExperiences(r).length?{experiences:"Expériences"}:{})};
 if(!Object.hasOwn(tabs,lessonPane))lessonPane="lesson";
 const reading=lessonPane==="experiences"?displayExperiences(r):lessonPane==="lesson"?prose([intro].filter(Boolean))+sections.map(([title,level,paras,essential,example,steps])=>'<section class="route-topic"><h4>'+esc(title||"Explication")+'</h4>'+(level?'<p class="route-meta">'+esc(level)+'</p>':"")+prose(paras)+(example?'<h5>'+esc(example)+'</h5>':"")+list(steps,esc)+(essential?'<p class="route-essential"><strong>À retenir.</strong> '+esc(essential)+'</p>':"")+'</section>').join(""):
 lessonPane==="practice"?'<p>Entraînement libre : aucune note ni remise de travail.</p>'+(exercises.length?exercises.map(([title,q,choices,answer,solution,hints,kind,unit],i)=>{
  const isChoice=kind==="qcm"&&choices.length&&Number.isInteger(answer)&&answer>=0&&answer<choices.length;
  const isNumber=kind==="nombre"&&Number.isFinite(answer);
  const titleCopy=title||"Exercice "+(i+1);
  const plainChoices=list(choices,esc);
  const interaction=isChoice?'<fieldset><legend>Ta réponse</legend>'+choices.map((v,k)=>'<label class="route-answer"><input type="radio" name="ans" value="'+k+'" required> '+esc(v)+'</label>').join("")+'</fieldset>':
    isNumber?'<label class="route-number">Ta réponse'+(unit?' ('+esc(unit)+')':'')+' <input name="ans" type="text" inputmode="decimal" maxlength="24" autocomplete="off" required></label>':"";
  return '<section class="route-topic"><h4>'+esc(titleCopy)+'</h4><p>'+esc(q)+'</p>'+
   (interaction?'<form data-r-exercise="'+i+'">'+interaction+'<button class="route-action" type="submit">Vérifier</button><p class="route-feedback" role="status"></p></form>':plainChoices)+
   (hints?.length?'<details><summary>Voir les indices</summary>'+list(hints,esc)+'</details>':"")+
   (solution||isChoice||isNumber?'<details><summary>Voir la correction</summary><p>'+esc(solution||(isChoice?choices[answer]:String(answer)+(unit?" "+unit:"")))+'</p></details>':"")+'</section>';
 }).join(""):"<p>Cette fiche ne contient pas d’exercice.</p>"):
 '<section class="route-topic"><h4>'+esc(challenge||"Mise en situation")+'</h4>'+prose(story)+(instruction?'<p><strong>À toi de jouer.</strong> '+esc(instruction)+'</p>':"")+'</section>';
 target.innerHTML='<div class="route-modes" role="group" aria-label="Lire la notion">'+Object.entries(tabs).map(([id,label])=>'<button type="button" class="route-action" data-r-pane="'+id+'" aria-pressed="'+(id===lessonPane)+'">'+label+'</button>').join("")+'</div><div class="route-text">'+reading+'</div>';
}
let currentEntry=null;
async function show(r,focus=true,requested="lesson",chatFocus=false){
 const token=++sequence;
 selected=r.id;lessonPane=["lesson","practice","challenge","experiences"].includes(requested)?requested:"lesson";currentEntry=null;out.dataset.routeReader="true";
 try{sessionStorage.setItem(storageKey,r.id);}catch{}
 if(focus)syncReader();
 const cp=careerNav();if(cp)cp.mount();
 const prereqs=(r.prerequis||[]).map(x=>byId.get(x)).filter(Boolean);
 const detail=out.querySelector("#route-detail");
 detail.innerHTML='<article class="route-detail" aria-labelledby="route-notion-title"><div class="route-detail-head"><div><p class="route-overline">'+esc([subjectLabel(r.matiere),levels[r.niveau]||r.niveau,...(r.classes||[])].filter(Boolean).join(" · "))+'</p><h1 id="route-notion-title" tabindex="-1">'+esc(r.titre)+'</h1></div><button type="button" class="route-action" data-r-close>Retour aux notions</button></div>'+
 (cp?.reader(r.id)||"")+'<p class="route-reading-label">Fiche de Mon Parcours</p><div class="route-detail-actions">'+link(agendaFor(r),"Planifier cette révision","route-action route-selected")+link(bureauFor(profile),profile==="eleve"?"Retrouver mes travaux":"Retour à Mon Bureau")+(typeof notionDialogue!=="undefined"?link("#discussion-notion",notionDialogue.describe(r.id)?.agent==="lia"?"Ouvrir le guide de la notion":"Ouvrir le professeur guidé"):"")+'</div>'+
 (prereqs.length?'<details class="route-prereqs"><summary>Prérequis ('+prereqs.length+')</summary>'+list(prereqs,n=>'<a href="?notion='+encodeURIComponent(n.id)+'" data-r-open="'+esc(n.id)+'">'+esc(n.titre)+'</a>')+'</details>':"")+
 '<div id="route-reader"><p role="status">Chargement de la leçon…</p></div>'+(typeof notionDialogue!=="undefined"?'<section class="notion-dialogue" id="discussion-notion" aria-labelledby="notion-dialogue-title"></section>':"")+'</article>';
 if(focus&&!chatFocus)detail.querySelector("#route-notion-title").focus();
 const engage=entry=>{if(typeof notionDialogue!=="undefined")notionDialogue.mount(detail.querySelector("#discussion-notion"),r,entry,{metier:selectedCareer(),focus:chatFocus,resolve:id=>byId.get(id),onPractice:()=>careerNav()?.remember(selectedCareer(),r.id,true)});};
 try{const entry=await lesson(r);if(token===sequence){currentEntry=entry;renderLesson(r,entry);if(entry||r.id==="trigo-cercle")cp?.remember(selectedCareer(),r.id);engage(entry);}}
 catch{if(token===sequence){renderLesson(r,null,true);engage(null);}}
}
out.addEventListener("click",e=>{
 const hit=e.target.closest("[data-r-open], [data-r-close], [data-r-page], [data-r-mode], [data-r-reset], [data-r-retry], [data-r-pane], [data-r-view], [data-r-group], [data-r-job], [data-r-job-clear]");
 if(!hit)return;
 const a=hit.dataset;
 if(a.rJob){applyJobFilter(a.rJob);return;}
 if(a.rJobClear!==undefined){applyJobFilter("");return;}
 if(a.rOpen&&byId.has(a.rOpen)){if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();void show(byId.get(a.rOpen));}
 if(a.rClose!==undefined)close(true);
 if(a.rRetry!==undefined&&byId.has(selected))void show(byId.get(selected));
 if(a.rPane&&byId.has(selected)&&currentEntry){lessonPane=a.rPane;syncReader();renderLesson(byId.get(selected),currentEntry);out.querySelector('[data-r-pane="'+a.rPane+'"]')?.focus();}
 if(a.rView&&Object.hasOwn(views,a.rView)){libraryView=a.rView;page=1;try{localStorage.setItem(viewKey(),libraryView);}catch{}out.querySelectorAll("[data-r-view]").forEach(b=>b.setAttribute("aria-pressed",String(b===hit)));out.querySelector(".route-view-copy").textContent=views[libraryView][1];results();}
 if(a.rGroup){const i=[...out.querySelectorAll("[data-r-group]")].indexOf(hit);groupSubject=a.rGroup;page=1;results();out.querySelectorAll("[data-r-group]")[i]?.focus();}
 if(a.rPage){page+=Number(a.rPage);close(false);results();out.querySelector(".route-results [data-r-open]")?.focus();}
 if(a.rMode){mode=a.rMode;page=1;close(false);results();for(const b of out.querySelectorAll("[data-r-mode]"))b.setAttribute("aria-pressed",String(b===hit));}
 if(a.rReset!==undefined){if(filterJob)applyJobFilter("");Object.values(controls).forEach(n=>{n.value="";});mode="all";page=1;close(false);results();for(const b of out.querySelectorAll("[data-r-mode]"))b.setAttribute("aria-pressed",String(b.dataset.rMode==="all"));controls.search.focus();}
});
out.addEventListener("submit",e=>{
 const form=e.target.closest("[data-r-exercise]");if(!form)return;
 e.preventDefault();
 const entry=currentEntry?.[2]?.[Number(form.dataset.rExercise)];if(!entry)return;
 const [,,,answer,,,kind,,tolerance]=entry;
 const value=String(new FormData(form).get("ans")??"");
 const status=form.querySelector("[role=status]");
 if(kind==="nombre"&&!/^[-+]?\d+(?:[,.]\d+)?$/.test(value.trim())){status.textContent="Écris un nombre, sans unité.";return;}
 const number=Number(value.trim().replace(",","."));
 const ok=Number.isFinite(number)&&Math.abs(number-answer)<=(kind==="nombre"?Math.max(1e-8,tolerance||0):0);
 status.textContent=ok?"Exact !":"Pas encore. Tu peux reprendre ton calcul ou ouvrir un indice.";
 if(ok)careerNav()?.remember(selectedCareer(),selected,true);
});
window.addEventListener("hashchange",()=>{const c=out.querySelector("#route-catalogue");if(c&&location.hash==="#notions")c.open=true;});
const careerBox=document.querySelector(".route-career");
if(pref.active&&careerBox){
 const oldAgenda=careerBox.querySelector("#agenda");
 if(oldAgenda)oldAgenda.hidden=true;
 const def=document.getElementById("step-content");if(def)def.hidden=true;
 const oldPath=careerBox.querySelector("#parcours");if(oldPath)oldPath.hidden=true;
 careerBox.insertAdjacentHTML("beforeend",'<p>'+link(root+"/metiers","Explorer la Boussole des métiers")+'</p>');
}else if(location.hash==="#etape"&&careerBox){careerBox.open=true;}
else if(location.hash==="#fil-metiers"&&careerBox){careerBox.open=true;careerBox.querySelector("summary")?.focus();}
async function start(){
 try{
  const args=pref.active?await pref.parcoursData():{data:await load(root+"/catalogue-recette.json"),role:career().role};
  mount(args);careerNav()?.mount();
 }catch(e){
  if(pref.active)pref.note(pref.explain(e),true);
  out.innerHTML='<h1>Mon Parcours</h1><p role="alert">'+esc(pref.active?pref.explain(e):"Le catalogue est momentanément indisponible.")+'</p>'+
  link("?"+new URLSearchParams(location.search),"Réessayer")+" "+link("/maquette-parcours/comptes-recette?maquette=parcours","Ouvrir les comptes de recette");
 }
}
void start();
})();
