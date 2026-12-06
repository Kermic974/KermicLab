async function mountProgressionProfil(host,request){
 if(!host)return;
 const root="/maquette-parcours",h=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const items=x=>Array.isArray(x)?x:[];
 const label={eleve:"Élève",solo:"Solo",parent:"Parent",enseignant:"Enseignant"};
 const maths={mathematiques:"Mathématiques",francais:"Français",svt:"SVT",histoire:"Histoire",emc:"EMC",geographie:"Géographie","physique-chimie":"Physique-chimie",anglais:"Anglais",technologie:"Technologie"};
 const valid=x=>typeof x==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(x);
 const date=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(x??""))return "Date non connue";try{return new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(x+"T12:00:00Z"));}catch{return "Date non connue";}};
 const minus=(x,days)=>new Date(Date.parse(x+"T12:00:00Z")-days*86400000).toISOString().slice(0,10);
 const duration=s=>s<60?(s>0?"< 1 min":"0 min"):s<3600?Math.floor(s/60)+" min":Math.floor(s/3600)+" h "+String(Math.floor(s/60)%60).padStart(2,"0");
 const a=(path,text,type="secondary")=>'<a class="gp-btn '+type+'" href="'+h(root+path)+'">'+h(text)+'</a>';
 const n=(v,x,y)=>v+" "+(v===1?x:y);
 
 const round=(k,num,max,caption)=>'<li><span class="gp-medal" aria-hidden="true">'+k+'</span><div><strong>'+h(caption)+'</strong><p>'+h(num+" / "+max)+'</p><progress value="'+num+'" max="'+max+'" aria-label="'+h(caption)+'"></progress></div></li>';
 const title=(k,t,desc)=>'<header><p class="gp-kicker">'+h(k)+'</p><h2>'+h(t)+'</h2><p>'+h(desc)+'</p></header>';
 const panel=(name,k,t,desc,body)=>'<section id="'+name+'" class="gp-panel" aria-label="'+h(t)+'">'+title(k,t,desc)+body+'</section>';
 let data,range="30",waiting=false,error="",answers={};
 const flag=document.getElementById("gp-live");
 function next(){
  const d=data.defi,w=data.travaux.find(x=>x.score!==null&&x.total&&x.score<x.total&&x.notions?.length);
  if(d&&!d.termine)return {t:"Un petit défi pour aujourd’hui",p:"Cinq questions, à ton rythme. Les bonnes réponses font avancer ta barre d’XP.",href:"#gp-defi",cta:"Jouer le défi"};
  if(w&&valid(w.notions[0].id))return {t:"Revoir "+w.notions[0].titre,p:"Un résultat est disponible sur cette notion. Choisis un exemple à revoir, sans pression.",href:root+"/parcours?notion="+encodeURIComponent(w.notions[0].id),cta:"Ouvrir la notion"};
  if(data.role==="parent")return {t:"Regarder le prochain travail",p:"Retrouve les échéances et les remises qui te concernent dans l’espace Famille.",href:root+"/famille",cta:"Aller dans Famille"};
  if(data.role==="enseignant")return {t:"Préparer la prochaine séance",p:"Retrouve le planning de tes classes et les travaux à relire.",href:root+"/enseigner",cta:"Ouvrir Enseignement"};
  return {t:"Choisis ton prochain petit pas",p:"Reviens à une notion, ou essaie l’un des ateliers connectés.",href:root+"/parcours",cta:"Explorer les notions"};
 }
 function badgesFromHistory(s){
  if(!s?.historiqueEnregistre)return [];
  const count=field=>items(s.classes).reduce((sum,c)=>sum+(c[field]||0),0);
  return s.kind==="eleve"?[
   ["◇",s.cours,100,"100 séances en classe"],["✦",s.maison,50,"50 activités à la maison"],["☀",s.points,25,"25 points en famille"],["◈",s.rythme.joursDepuisRentree,100,"100 jours actifs"]
  ]:s.kind==="parent"?[
   ["◇",s.points,1,"Premier point de suivi"],["✦",s.points,25,"25 points de suivi"],["☀",s.partages,10,"10 moments avec Éloi"],["◈",s.partages,25,"25 moments avec Éloi"]
  ]:[
   ["◇",count("seances"),1,"Première séance avec Éloi"],["✦",count("seances"),25,"25 séances avec Éloi"],["☀",count("seances"),50,"50 séances avec Éloi"]
  ];
 }
 function badgePanel(){
  const w=items(data.travaux),def=data.defis||0,xp=data.xp||0,circle=(data.jeux?.jalons&1?1:0)+(data.jeux?.jalons&2?1:0);
  const defs=data.supervision?[
   ["◇",data.supervision.donnes,1,"Premier travail donné"],["✓",data.supervision.relus,1,"Première relecture"],["✦",data.supervision.relus,3,"Trois travaux relus"]
  ]:[
   ["◇",w.length,1,"Première remise"],["✦",w.filter(t=>t.total&&t.score===t.total).length,1,"Tout juste sur un travail"],["◈",def,1,"Premier Défi express"],
   ["☀",def,3,"Trois jours de défi"],["✧",xp,100,"Premier palier d’XP"],["◉",circle,2,"Deux objectifs du cercle"],["▦",data.jeux?.tuile||0,128,"Atteindre la tuile 128"]
  ];
  const all=[...(data.supervision?.coparent?[]:defs),...badgesFromHistory(data.demoScenario)],done=all.filter(x=>x[1]>=x[2]);
  const close=all.filter(x=>x[1]<x[2]&&x[1]>0).sort((a,b)=>b[1]/b[2]-a[1]/a[2]).slice(0,2);
  return panel("gp-badges","COLLECTION","Mes badges","Des jalons liés à une remise, un défi ou une activité de ton historique.",
   (done.length?'<h3>Obtenus</h3><ul class="gp-earned">'+done.map(([k,a,b,c])=>'<li><span aria-hidden="true">'+k+'</span><strong>'+h(c)+'</strong></li>').join("")+'</ul>':'<p class="gp-empty">Pas encore de badge obtenu.</p>')+
   (close.length?'<details><summary>À portée · '+close.length+'</summary><ul class="gp-badges">'+close.map(x=>round(...x)).join("")+'</ul></details>':""));
 }
 function activity(){
  const days=range==="7"?7:30,start=minus(data.jour,days-1),s=data.demoScenario,work=items(data.travaux).filter(x=>x.jour>=start),challenge=items(data.histoire).filter(x=>x.jour>=start),staff=items(data.actions).filter(x=>x.jour>=start);
  const demo=items(s?.rythme?.jours).filter(x=>x.jour>=start&&x.jour<=data.jour);
  const daysActive=items(data.effort?.joursActifs).filter(e=>e.jour>=start);
  const fields=s?.kind==="eleve"?[["ecole","Classe"],["maison","Maison"],["famille","Famille"]]:s?.kind==="enseignant"?[["ecole","Séances de classe"]]:s?.kind==="parent"?[["famille","Suivi familial"]]:[];
  const daily=new Map();
  const day=d=>{if(!daily.has(d))daily.set(d,{cat:{},travaux:0,defis:0,donnes:0,relus:0});return daily.get(d);};
  for(const x of demo)day(x.jour).cat=x;
  for(const x of work)day(x.jour).travaux++;
  for(const x of challenge)day(x.jour).defis++;
  for(const x of staff)if(["donnes","relus"].includes(x.type))day(x.jour)[x.type]++;
  const totals=[...daily.values()];const count=x=>x?fields.reduce((v,[k])=>v+(x.cat[k]||0),0)+x.travaux+x.defis+x.donnes+x.relus:0;
  const ordinate=Math.max(1,...totals.map(count)),bars=Array.from({length:days},(_,i)=>{const d=minus(data.jour,days-1-i),v=count(daily.get(d));return '<li><progress max="'+ordinate+'" value="'+v+'" aria-hidden="true" title="'+h(date(d)+": "+v)+'"></progress>'+(days===7?'<span>'+h(date(d))+'</span><span class="gp-bar-num">'+v+'</span>':'<span class="gp-hide">'+h(date(d)+": "+v)+'</span>')+'</li>';}).join("");
  const names=x=>[...fields.map(([k,l])=>x.cat[k]?l+" : "+x.cat[k]:""),x.travaux?n(x.travaux,"remise","remises"):"",x.defis?n(x.defis,"défi joué","défis joués"):"",x.donnes?n(x.donnes,"travail donné","travaux donnés"):"",x.relus?n(x.relus,"relecture","relectures"):""].filter(Boolean);
  const labels=[...fields.map(([k,l])=>l+" : "+demo.reduce((sum,x)=>sum+(x[k]||0),0)),
   ...(data.supervision?[n(totals.reduce((sum,x)=>sum+x.donnes,0),"travail donné","travaux donnés"),n(totals.reduce((sum,x)=>sum+x.relus,0),"relecture","relectures")]:[n(work.length,"travail remis","travaux remis"),n(challenge.length,"défi joué","défis joués")])];
  const details=[...daily.entries()].sort(([a],[b])=>b.localeCompare(a)).filter(([,x])=>count(x)).map(([d,x])=>'<li><time datetime="'+h(d)+'">'+h(date(d))+'</time><span>'+h(names(x).join(" · "))+'</span></li>').join("");
  const effort=data.effort?.journalActif?n(daysActive.length,"jour dans le journal","jours dans le journal")+" · "+duration(daysActive.reduce((s,x)=>s+x.secondes,0))+" d’activité mesurée dans l’application":null;
  return panel("gp-rythme","MON RYTHME","Mon activité","Tes activités et tes actions de recette, réunies par jour.",
    '<div class="gp-switch" role="group" aria-label="Période des compteurs">'+["7","30"].map(v=>'<button type="button" class="gp-btn secondary" data-period="'+v+'" aria-pressed="'+(range===v)+'">'+v+' jours</button>').join("")+'</div>'+
    '<p class="gp-activity-count">'+h(labels.join(" · "))+'</p>'+
    '<ol class="'+(days===7?"gp-bars":"gp-demo-bars")+'" aria-label="Activités dans la période">'+bars+'</ol>'+
    (details?'<details><summary>Voir le détail par jour</summary><ul class="gp-demo-daily">'+details+'</ul></details>':'<p class="gp-small">Aucune activité sur cette période.</p>')+
    (effort?'<p class="gp-small">'+h(effort)+'</p>':'<p class="gp-small">'+a("/agenda#ag-calendar","Gérer mon journal")+'</p>'));
 }
 function works(){
  const s=data.demoScenario;
  if(s?.kind!=="eleve"||!s.historiqueEnregistre)return worksOriginal();
  const rows=new Map(),work=items(data.travaux),idx=new Map();
  for(const actual of work)for(const m of items(actual.notions)){
   if(!valid(m.id))continue;
   if(!idx.has(m.id))idx.set(m.id,[]);
   idx.get(m.id).push({actual,m});
  }
  for(const v of items(s.apprentissages).filter(x=>valid(x.id))) rows.set(v.id,{...v,remises:idx.get(v.id)||[]});
  for(const [id,records] of idx)if(!rows.has(id)){const m=records[0].m;rows.set(id,{...m,ecole:0,maison:0,dernier:records[0].actual.jour,remises:records});}
  const by=new Map();
  for(const x of rows.values()){
   const key=x.matiere||"autre";
   if(!by.has(key))by.set(key,[]);
   by.get(key).push(x);
  }
  const labels={...maths,espagnol:"Espagnol",musique:"Éducation musicale","arts-plastiques":"Arts plastiques",eps:"EPS",autre:"Autres matières"};
  const groups=[...by].sort(([x],[y])=>(labels[x]||x).localeCompare(labels[y]||y,"fr")).map(([k,rs])=>{
   const entries=rs.map(x=>{
    const d=[x.dernier,...x.remises.map(r=>r.actual.jour)].filter(Boolean).sort().at(-1);
    const lines=[x.ecole?n(x.ecole,"séance en classe","séances en classe"):"",x.maison?n(x.maison,"activité à la maison","activités à la maison"):"",x.remises.length?n(x.remises.length,"remise","remises"):""].filter(Boolean);
    return '<li><div><strong>'+h(x.titre)+'</strong><p class="gp-small">'+ h([...lines,date(d)].join(" · "))+'</p></div><a class="gp-btn secondary" aria-label="'+h("Ouvrir la fiche : "+x.titre)+'" href="'+root+'/parcours?notion='+encodeURIComponent(x.id)+'">Ouvrir la fiche</a></li>';
   }).join("");
   return '<details class="gp-learning-group"><summary><strong>'+h(labels[k]||k)+'</strong><span>'+h(n(rs.length,"notion","notions"))+'</span></summary><ul class="gp-results">'+entries+'</ul></details>';
  }).join("");
  const recent=work.slice(0,8).map(x=>'<li><div><p class="gp-kicker">'+h((x.origine==="famille"?"Famille":"École")+" · "+date(x.jour))+'</p><strong>'+h(x.titre)+'</strong></div><b>'+h(x.score!==null&&x.total?x.score+" / "+x.total:"Remis")+'</b></li>').join("");
  return panel("gp-travaux","MES APPRENTISSAGES","Notions et travaux","Une notion abordée n’est pas nécessairement acquise.",
   '<p><strong>'+h(n(rows.size,"notion suivie","notions suivies"))+'</strong> · '+h(n(work.length,"travail remis","travaux remis"))+'</p>'+groups+
   (recent?'<details><summary>Voir les résultats des remises</summary><ul class="gp-results">'+recent+'</ul>'+a("/bureau#bureau-travaux","Retrouver mes travaux")+'</details>':""));
 }
 function worksOriginal(){
  if(data.supervision){
   const s=data.supervision,headline=s.coparent?"Suivi du foyer":"Mes actions d’accompagnement";
   return panel("gp-travaux","ACCOMPAGNEMENT",headline,"Les résultats et le temps personnel des autres comptes ne deviennent pas tes récompenses.",
    s.coparent?'<p>La consultation des travaux partagés se fait dans l’espace Famille.</p>'+a("/famille","Voir le suivi partagé"):
    '<div class="gp-counters"><p><strong>'+s.donnes+'</strong> travaux actifs donnés</p><p><strong>'+s.relus+'</strong> travaux relus</p></div>'+
    a(s.teacher?"/enseigner":"/famille","Voir les travaux"));
  }
  const xs=items(data.travaux),by=new Map();
  for(const x of xs)for(const m of items(x.notions)){
   const key=m.matiere||"autre", group=by.get(key)||{n:new Map(),work:new Set()};
   if(valid(m.id))group.n.set(m.id,m.titre);group.work.add(x.id);by.set(key,group);
  }
  const groups=[...by].map(([m,v])=>'<article><h3>'+h(maths[m]||m)+'</h3><p>'+h(n(v.work.size,"travail vérifié","travaux vérifiés"))+'</p><ul>'+[...v.n].slice(0,6).map(([id,t])=>'<li>'+a("/parcours?notion="+encodeURIComponent(id),t)+'</li>').join("")+'</ul></article>').join("");
  const recent=xs.slice(0,8).map(x=>'<li><div><p class="gp-kicker">'+h((x.origine==="famille"?"Famille":"École")+" · "+date(x.jour))+'</p><strong>'+h(x.titre)+'</strong></div><b>'+h(x.score!==null&&x.total?x.score+" / "+x.total:"Remis")+'</b></li>').join("");
  return panel("gp-travaux","MES APPRENTISSAGES","Travaux et notions","Un bon résultat est un repère de progression. Il ne suffit pas à lui seul à établir une maîtrise.",
   (recent?'<h3>Remises enregistrées</h3><ul class="gp-results">'+recent+'</ul>'+(groups?'<h3>Notions travaillées, par matière</h3><div class="gp-topic-grid">'+groups+'</div>':"")+a("/bureau#bureau-travaux","Retrouver mes travaux"):
   '<p class="gp-empty">Aucune remise mesurée pour ce profil. Les ouvertures et les activités antidatées de la démo ne sont pas des validations.</p>'+a("/parcours","Choisir une notion"))+'' );
 }
 function atelier(){
  const q=data.jeux,stars=(q?.jalons&1?1:0)+(q?.jalons&2?1:0);
  const game=q?.record>0||q?.tuile>0?'<article><h3>2048</h3><p>Record : <b>'+h(q.record)+'</b> · meilleure tuile : <b>'+h(q.tuile)+'</b></p>'+a("/jouer-2048","Reprendre 2048")+'</article>':"";
  const lab=stars>0?'<article><h3>Mini-labo du cercle</h3><p><b>'+stars+' / 2</b> objectifs enregistrés.</p><ul><li>'+((q.jalons&1)?"Obtenu":"À essayer")+' : manipuler trois angles</li><li>'+((q.jalons&2)?"Obtenu":"À essayer")+' : trouver sin(θ) = 1</li></ul>'+a("/labo-cercle","Reprendre le mini-labo")+'</article>':"";
  return panel("gp-atelier","JEUX ET LABOS","Mes expériences","Les étoiles de labo et les records de jeu restent séparés de l’XP.",
   '<div class="gp-topic-grid">'+game+lab+'</div>'+
   (!game&&!lab?'<p class="gp-empty">Aucun record ou objectif de labo synchronisé pour ce profil.</p>':"")+
   '<p class="gp-small">Actuellement connectés : 2048 et le mini-labo du cercle. Les résultats d’autres jeux peuvent rester sur l’appareil qui les a enregistrés ; ils ne sont pas importés ici.</p>'+a("/atelier","Aller dans L’Atelier"));
 }
 function challengePanel(){
  const d=data.defi;if(!d)return "";
  const previous=d.termine||d.resultat;
  let content="";
  if(previous){
   const x=d.resultat;content='<div class="gp-award" role="status"><strong>'+h(x.score+" / "+x.total)+'</strong><p>'+h("+"+x.xp+" XP · Défi terminé. Le prochain défi arrive demain.")+'</p></div>';
  }else if(d.questions?.length){
   content='<details'+(Object.keys(answers).length||error?" open":"")+'><summary class="gp-btn primary">Commencer le Défi express</summary><form id="gp-questions">'+d.questions.map((q,i)=>
    '<fieldset><legend>'+h((i+1)+". "+q.titre)+'</legend>'+q.choix.map((v,j)=>'<label><input type="radio" name="q'+i+'" value="'+j+'" required'+(answers[i]===j?" checked":"")+'><span>'+h(v)+'</span></label>').join("")+'</fieldset>').join("")+
    '<p class="gp-form-state" role="status">'+h(error)+'</p><button class="gp-btn primary" type="submit"'+(waiting?" disabled":"")+'>Valider mes réponses</button></form></details>';
  }
  return panel("gp-defi","5 QUESTIONS","Défi express : "+d.theme,"Chaque bonne réponse rapporte 5 XP. Un résultat par jour, sans chrono ni pénalité.",content+
   (valid(d.notion)?a("/parcours?notion="+encodeURIComponent(d.notion),"Revoir la notion"):""));
 }
 function render(){
  const c=data,nextStep=next(),level=Math.floor((c.xp||0)/100)+1,bar=(c.xp||0)%100;
  const hero='<div class="gp-cover"><div><p class="gp-kicker">'+(c.demoScenario?.historiqueEnregistre?'PROFIL DÉMO · ':'PROFIL CONNECTÉ · ')+h(label[c.role]||"Recette")+'</p><h1>Ma progression</h1><p>Un seul endroit pour tes progrès enregistrés, tes badges et ton prochain défi.</p><nav aria-label="Rubriques de progression">'+
   (c.defi?'<a href="#gp-defi">Défi express</a>':"")+'' +'<a href="#gp-travaux">'+(c.role==='eleve'?'Apprentissages':'Travaux')+'</a><a href="#gp-rythme">Activité</a><a href="#gp-badges">Badges</a><a href="#gp-atelier">Jeux et labs</a></nav></div>'+
   (c.defi?'<aside class="gp-level"><p class="gp-kicker">MES XP D’APPRENTISSAGE</p><strong>Niveau '+level+'</strong><p>'+h(c.xp+" XP · "+n(c.defis,"défi terminé","défis terminés"))+'</p><progress value="'+bar+'" max="100" aria-label="Progression vers le niveau suivant"></progress><p class="gp-small">'+(100-bar)+' XP avant le niveau suivant</p></aside>':"")+'</div>';
  host.innerHTML=hero+'<div class="gp-next"><div><p class="gp-kicker">LE PROCHAIN PETIT PAS</p><strong>'+h(nextStep.t)+'</strong><p>'+h(nextStep.p)+'</p></div><a class="gp-btn primary" href="'+h(nextStep.href)+'">'+h(nextStep.cta)+'</a></div>'+
   '<p class="gp-scope">'+(c.demoScenario?.historiqueEnregistre?'Compte Démo : historique prérempli et actions de recette. Les scores et l’XP proviennent des remises et défis joués.':'Compte de recette : les résultats affichés sont ceux enregistrés en préproduction.')+'</p>'+
   '<div class="gp-layout"><div>'+works()+challengePanel()+'</div><div>'+badgePanel()+activity()+atelier()+'</div></div>';
 }
 async function load(){
  try{const x=await request("/maquette/progression-gamification");if(x?.mesure!=="preprod-connectee")throw Error("progression");data=x;render();return true;}
  catch{host.innerHTML='<section class="gp-panel"><h1>Ma progression</h1><p role="status">Les données du profil n’ont pas pu être lues. Aucun total n’est estimé.</p><button type="button" class="gp-btn secondary" data-retry>Réessayer</button></section>';return false;}
 }
 host.addEventListener("click",e=>{
  const p=e.target.closest?.("[data-period], [data-retry]");
  if(p?.hasAttribute("data-retry")){void load();return;}
  if(data&&p&&["7","30"].includes(p.dataset.period)){range=p.dataset.period;render();host.querySelector('[data-period="'+range+'"]')?.focus();}
 });
 host.addEventListener("change",e=>{const el=e.target;if(el.matches?.('#gp-questions input[type="radio"]'))answers[Number(el.name.slice(1))]=Number(el.value);});
 host.addEventListener("submit",async e=>{
  if(e.target.id!=="gp-questions")return;e.preventDefault();if(waiting||!data?.defi?.questions)return;
  waiting=true;error="";
  const b=e.target.querySelector('button[type="submit"]');b.disabled=true;const m=e.target.querySelector(".gp-form-state");m.textContent="Enregistrement…";
  try{
   const fd=new FormData(e.target),reponses=data.defi.questions.map((q,i)=>Number(fd.get("q"+i)));
   const result=await request("/maquette/progression-gamification","POST",{jour:data.defi.jour,reponses});
   if(!result?.resultat)throw Error("enregistrement");
   answers={};
   if(!await load()){if(flag)flag.textContent="Réponses enregistrées. Actualise pour revoir le résultat.";return;}
   if(flag)flag.textContent="Résultat du défi enregistré.";
  }catch{m.textContent="Impossible de confirmer. Ton choix reste affiché : réessaie sans quitter la page.";}
  finally{waiting=false;b.disabled=false;}
 });
 await load();
}
document.addEventListener("DOMContentLoaded",async()=>{
 const node=document.getElementById("progression-contenu");
 if(node&&typeof recetteConnexion!=="undefined"&&recetteConnexion.liveHere)await recetteConnexion.start(node,{});
 else if(node)node.querySelector("[role=status]").textContent="Choisis un profil connecté de préproduction pour afficher ses données mesurées.";
});
