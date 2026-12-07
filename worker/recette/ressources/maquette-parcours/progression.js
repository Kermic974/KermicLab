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
 let data,range="30",skillFilter="tous",waiting=false,error="",answers={};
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
 function foyerIcon(k){
  const paths={home:"M3 11l9-7 9 7m-2-2v11H5V9m5 11v-6h4v6",check:"M7 12l3 3 6-7m4-3v14H4V5z",eye:"M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zm10-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4",calendar:"M4 6h16v14H4zM8 3v6m8-6v6M4 11h16m-12 4h3m3 0h3",rhythm:"M3 14h4l3-7 4 12 3-5h4"};
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
 }
 function suiviFoyerPanel(){
  const f=data.suiviFoyer,s=data.demoScenario,days=range==="7"?7:30,go=a("/famille#famille-travaux","Voir les travaux du foyer","primary");
  if(!f)return panel("gp-travaux","FOYER · LECTURE","Suivi du foyer","Les travaux partagés ne sont pas disponibles sur ce compte.",a("/famille","Ouvrir Famille"));
  const metric=(k,label,num,detail)=>'<article class="gp-foyer-metric gp-foyer-'+k+'"><span class="gp-foyer-icon">'+foyerIcon(k)+'</span><h3>'+h(label)+'</h3><strong>'+h(num)+'</strong><p>'+h(detail)+'</p></article>';
  const open=f.attendus-f.remis,review=f.remis-f.relus,k=construireKpi(data,days);
  const scope=f.prenom?"Travaux partagés de "+f.prenom:n(f.enfants,"enfant rattaché","enfants rattachés");
  const progress=f.attendus?'<progress max="'+f.attendus+'" value="'+f.remis+'" aria-label="Travaux du foyer remis"></progress>':'';
  const rhythm=s?.kind==="parent"&&s.historiqueEnregistre?'<div class="gp-foyer-rhythm"><span class="gp-foyer-icon">'+foyerIcon("rhythm")+'</span><div><h3>Mes points de suivi</h3><p><strong>'+h(k.famille)+'</strong> sur '+days+' jours · historique de démo</p></div></div>':"";
  const next=f.prochain?'<strong>'+h(f.prochain.titre)+'</strong><p>À remettre le <time datetime="'+h(f.prochain.echeance)+'">'+h(date(f.prochain.echeance))+'</time>'+(f.prenom?"":" · "+h(f.prochain.prenom))+'</p>':'<strong>Aucune échéance datée à venir</strong><p>'+(open?h(n(open,"travail à remettre","travaux à remettre")):"Tous les travaux à rendre sont remis.")+'</p>';
  return panel("gp-travaux","FOYER · LECTURE","Suivi du foyer",scope+" · travaux actifs donnés par la famille. Les objectifs à consulter sont comptés à part.", 
   '<div class="gp-foyer-grid">'+metric("check","Travaux remis",f.remis+" / "+f.attendus,f.retard?n(f.retard,"en retard","en retard")+" · "+n(open,"reste à remettre","restent à remettre"):n(open,"reste à remettre","restent à remettre"))+
   metric("eye","Relectures du foyer",f.relus+" / "+f.remis,review?n(review,"remise sans relecture","remises sans relecture"):f.remis?"Toutes les remises sont relues":"Aucune remise à relire")+
   metric("home","Objectifs à consulter",f.objectifs,"Sans remise ni note")+'</div>'+
   (progress?'<div class="gp-foyer-progress"><span>Avancement des remises</span>'+progress+'</div>':"")+
   '<div class="gp-foyer-next"><span class="gp-foyer-icon">'+foyerIcon("calendar")+'</span><div><h3>Prochaine remise</h3>'+next+'</div></div>'+
   rhythm+'<div class="gp-foyer-links">'+go+a("/agenda#ag-calendar","Ouvrir Mon Agenda")+'</div>');
 }

 function actionsAccompagnementPanel(){
  const f=data.accompagnement,s=data.supervision,teacher=s.teacher,days=range==="7"?7:30,k=construireKpi(data,days);
  const scope=teacher?"/enseigner":"/famille";
  const go=a(scope+(teacher?"":"#famille-travaux"),teacher?"Ouvrir Enseignement":"Voir les travaux du foyer","primary");
  if(!f)return panel("gp-travaux","ACCOMPAGNEMENT","Mes actions d’accompagnement","Les indicateurs n’ont pas pu être chargés.",go);
  const metric=(kind,label,num,detail)=>'<article class="gp-foyer-metric gp-foyer-'+kind+'"><span class="gp-foyer-icon">'+foyerIcon(kind)+'</span><h3>'+h(label)+'</h3><strong>'+h(num)+'</strong><p>'+h(detail)+'</p></article>';
  const open=f.attendus-f.remis,review=f.remis-f.relus;
  const progress=f.attendus?'<div class="gp-foyer-progress"><span>Avancement des remises</span><progress max="'+f.attendus+'" value="'+f.remis+'" aria-label="Avancement des remises"></progress></div>':"";
  const next=f.prochain?'<strong>'+h(f.prochain.titre)+'</strong><p><time datetime="'+h(f.prochain.echeance)+'">'+h(date(f.prochain.echeance))+'</time> · '+h(n(f.prochain.restant,"remise attendue","remises attendues"))+'</p>':
    '<strong>Aucune échéance datée à venir</strong>'+(open?'<p>'+h(n(open,"remise reste attendue","remises restent attendues"))+'</p>':"");
  const description=teacher?"Tes travaux actifs dans l’espace Enseignement. Un travail de classe peut attendre plusieurs remises.":"Tes travaux actifs dans l’espace Famille. Un travail partagé peut attendre une remise par enfant.";
  return panel("gp-travaux","ACCOMPAGNEMENT · "+(teacher?"ENSEIGNEMENT":"FAMILLE"),"Mes actions d’accompagnement",description,
   '<div class="gp-foyer-grid">'+metric("home","Travaux actifs attribués",f.actifs,[n(f.destinataires,"destinataire","destinataires"),n(f.objectifs,"objectif sans remise","objectifs sans remise")].join(" · "))+
   metric("check","Remises reçues",f.remis+" / "+f.attendus,f.retard?h(n(f.retard,"en retard","en retard")+" · "+n(open,"reste attendue","restent attendues")):n(open,"reste attendue","restent attendues"))+
   metric("eye","Mes relectures",f.relus+" / "+f.remis,review?n(review,"à relire","à relire"):f.remis?"Toutes les remises sont relues":"Aucune remise à relire")+'</div>'+
   progress+'<div class="gp-foyer-next"><span class="gp-foyer-icon">'+foyerIcon("calendar")+'</span><div><h3>Prochaine échéance</h3>'+next+'</div></div>'+
   '<div class="gp-foyer-rhythm"><span class="gp-foyer-icon">'+foyerIcon("rhythm")+'</span><div><h3>Mes actions sur '+days+' jours</h3><p>'+h(n(k.donnes,"attribution","attributions")+" · "+n(k.relus,"relecture","relectures"))+'</p></div></div>'+
   '<div class="gp-foyer-links">'+go+a("/agenda#ag-calendar","Ouvrir Mon Agenda")+'</div>');
 }

 function worksOriginal(){
  if(data.supervision?.coparent)return suiviFoyerPanel();
  if(data.supervision)return actionsAccompagnementPanel();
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
const reperesMicro=[["fractions","Calculer","Comparer des fractions","Place deux fractions sur une droite graduée, puis explique l’ordre obtenu."],["arithmetique","Calculer","Repérer les diviseurs d’un nombre","Cherche deux paires de facteurs de 24 et vérifie-les par une multiplication."],["angles","Raisonner","Déduire un angle dans un triangle","Calcule le troisième angle d’un triangle dont deux angles mesurent 40° et 65°."],["calcul-litteral","Calculer","Tester une expression en remplaçant une lettre","Remplace x par 4 dans 2x + 3 et vérifie chaque étape."],["algorithmique-et-scratch-c4","Raisonner","Décomposer une action en instructions","Écris trois instructions pour déplacer un personnage, puis teste leur ordre."],["analyse-texte","S’exprimer","Justifier une interprétation par une citation","Choisis une phrase du texte pour expliquer une réaction du personnage."],["accords","S’exprimer","Accorder le verbe avec son sujet","Change le sujet d’une phrase du singulier au pluriel et adapte le verbe."],["ecrire-et-reecrire-c4","S’exprimer","Renforcer un argument avec un exemple","Relis un argument et ajoute un exemple qui le rend plus concret."],["anglais-5e-c4","S’exprimer","Raconter un fait passé en anglais","Écris deux phrases sur ta journée d’hier et vérifie les verbes."],["conception-et-prototypage-c4","Observer","Tester un prototype selon un critère","Choisis un critère observable et écris comment tu vérifierais le résultat."],["croquis-et-cartes-c4","Observer","Lire la légende d’une carte","Choisis un symbole et explique son rôle en t’appuyant sur la légende."],["ecosystemes-et-biodiversite","Observer","Relier deux êtres vivants dans un écosystème","Dessine une flèche entre deux êtres vivants et explique leur relation."],["electricite","Raisonner","Distinguer circuit ouvert et circuit fermé","Dessine un circuit avec interrupteur ; indique quand la lampe peut s’allumer."],["nutrition-et-digestion","Observer","Reconstituer le trajet d’un aliment","Remets dans l’ordre les principaux organes traversés et explique une étape."],["energie","Raisonner","Identifier une conversion d’énergie","Choisis un appareil et nomme l’énergie reçue puis l’énergie produite."],["arts-image-et-representation-c4","Observer","Décrire l’effet d’un cadrage","Imagine deux cadrages de la même scène et compare ce que chacun montre."]];
function construireMicrocompetences(apprentissages,travaux){
 const n=new Map((apprentissages||[]).map(x=>[x.id,x]));
 const w=new Map();
 for(const x of travaux||[]){
  for(const id of new Set((x.notions||[]).map(m=>m.id))){
   const prev=w.get(id)||{count:0,latest:""};
   w.set(id,{count:prev.count+1,latest:x.jour>prev.latest?x.jour:prev.latest});
  }
 }
 return reperesMicro.flatMap(([id,action,titre,invitation])=>{
  const x=n.get(id),y=w.get(id);
  if(!x&&!y)return [];
  return [{id,action,titre,invitation,ecole:x?.ecole||0,maison:x?.maison||0,remises:y?.count||0,
   date:[x?.dernier||"",y?.latest||""].sort().at(-1)}];
 }).sort((a,b)=>Number(b.maison>0)-Number(a.maison>0)||Number(b.remises>0)-Number(a.remises>0)||b.date.localeCompare(a.date)||a.titre.localeCompare(b.titre,"fr"));
}
function construireKpi(data,days){
 const start=new Date(Date.parse(data.jour+"T12:00:00Z")-(days-1)*86400000).toISOString().slice(0,10);
 const inPeriod=x=>x.jour>=start&&x.jour<=data.jour;
 const d=data.demoScenario||{},works=data.travaux||[],daily=(d.rythme?.jours||[]).filter(inPeriod),w=works.filter(inPeriod),
  h=(data.histoire||[]).filter(inPeriod),a=(data.actions||[]).filter(inPeriod),measures=(data.effort?.joursActifs||[]).filter(inPeriod);
 const allDays=new Set([...daily,...w,...h,...a,...measures].map(x=>x.jour));
 const chronology=Array.from({length:days},(_,i)=>new Date(Date.parse(start+"T12:00:00Z")+i*86400000).toISOString().slice(0,10)).map(x=>allDays.has(x));
 const notionIds=new Set([...(d.apprentissages||[]).map(x=>x.id),...works.flatMap(x=>(x.notions||[]).map(n=>n.id))]);
 const within={ecole:0,maison:0,famille:0};
 for(const x of daily)for(const k of Object.keys(within))within[k]+=x[k]||0;
 return {jours:allDays.size,chronology,start,fin:data.jour,notions:notionIds.size,remises:w.length,donnes:a.filter(x=>x.type==="donnes").length,
  relus:a.filter(x=>x.type==="relus").length,defis:h.length,...within};
}
 function iconProgress(kind){
  const paths={rythme:'<path d="M4 19V5m0 14h16m-13-4 4-4 3 2 5-6"/>',notions:'<path d="M12 5c-2-2-5-2-8-1v14c3-1 6-1 8 1 2-2 5-2 8-1V4c-3-1-6-1-8 1zm0 0v14"/>',travaux:'<path d="M9 5H6v15h12V5h-3M9 3h6v4H9zm0 11 2 2 4-4"/>',skills:'<path d="m12 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2zm7 13v5m-2.5-2.5h5"/>'};
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[kind]||paths.rythme)+'</svg>';
 }
 function cockpitProgress(){
  const s=data.demoScenario,days=range==="7"?7:30,k=construireKpi(data,days);
  const cumulative=s?.kind==="eleve"||data.role==="eleve";
  const skills=competences();
  const period='<span>'+h(date(k.start)+" → "+date(k.fin))+'</span>';
  const switcher='<div class="gp-switch" role="group" aria-label="Période de progression">'+["7","30"].map(v=>'<button type="button" class="gp-btn secondary" data-period="'+v+'" aria-pressed="'+(range===v)+'">'+v+' jours</button>').join("")+'</div>';
  const cells=k.chronology.map((x,i)=>'<span class="'+(x?'gp-day-on':'')+'" title="'+h(date(minus(k.fin,days-1-i))+(x?" : activité enregistrée":" : aucune activité enregistrée"))+'"></span>').join("");
  const card=(kind,title,value,note,foot,href)=>'<article class="gp-kpi gp-kpi-'+kind+'"><div class="gp-kpi-head">'+iconProgress(kind)+'<h3><a href="'+href+'">'+h(title)+'</a></h3></div><strong class="gp-kpi-value">'+h(value)+'</strong><p>'+h(note)+'</p>'+foot+'</article>';
  const rhythm=card("rythme","Jours actifs",k.jours+" / "+days,"Activité, remise, défi ou temps journalisé",'<div class="gp-days" aria-hidden="true">'+cells+'</div>',"#gp-rythme");
  const effort=data.supervision?card("travaux",data.supervision.coparent?"Mes actions directes":"Travaux accompagnés",k.donnes+k.relus,n(k.donnes,"attribution","attributions")+" · "+n(k.relus,"relecture","relectures"),"","#gp-travaux"):
   card("travaux","Actions terminées",k.remises+k.defis,n(k.remises,"remise","remises")+" · "+n(k.defis,"défi joué","défis joués"),"","#gp-rythme");
  const other=cumulative?card("notions","Notions suivies",k.notions,s?.historiqueEnregistre?"Depuis la rentrée · notion ≠ acquis":"Cumul des notions · notion ≠ acquis","","#gp-travaux"):s?.kind==="parent"?
   card("notions","Points de suivi",k.famille,"Pendant la période sélectionnée","","#gp-rythme"):s?.kind==="enseignant"?
   card("notions","Séances de classe",k.ecole,"Pendant la période sélectionnée","","#gp-rythme"):"";
  return '<section class="gp-cockpit" aria-labelledby="gp-kpi-titre"><div class="gp-cockpit-head"><div><p class="gp-kicker">TES REPÈRES</p><h2 id="gp-kpi-titre">Ta progression en un coup d’œil</h2><p class="gp-small">'+period+'</p></div>'+switcher+'</div>'+
   '<div class="gp-kpi-grid">'+rhythm+effort+other+(skills.length?card("skills","Micro-compétences",skills.length,"Repérées dans les activités et remises","","#gp-micro"):"")+'</div></section>';
 }
 function competences(){
  if(data.role!=="eleve")return [];
  return construireMicrocompetences(data.demoScenario?.apprentissages||[],data.travaux);
 }
 function microPanel(){
  const all=competences();
  if(!all.length)return "";
  const visible=all.filter(x=>skillFilter==="tous"||(skillFilter==="maison"?x.maison>0:x.remises>0));
  const html=(x)=>'<article class="gp-micro-card"><div class="gp-micro-meta">'+iconProgress("skills")+'<p class="gp-kicker">'+h(x.action)+'</p></div><h3>'+h(x.titre)+'</h3><p class="gp-small">'+h([x.ecole?n(x.ecole,"séance en classe","séances en classe"):"",x.maison?n(x.maison,"reprise à la maison","reprises à la maison"):"",x.remises?n(x.remises,"remise liée","remises liées"):""].filter(Boolean).join(" · "))+'</p>'+
   '<details><summary>Un petit défi pour pratiquer</summary><p>'+h(x.invitation)+'</p></details><a class="gp-btn secondary" aria-label="'+h("Revoir la notion : "+x.titre)+'" href="'+root+'/parcours?notion='+encodeURIComponent(x.id)+'">Revoir la notion</a></article>';
  return panel("gp-micro","SAVOIR-FAIRE","Micro-compétences travaillées","Des gestes concrets associés aux notions que tu as travaillées. Les activités et remises sont des repères, pas une validation de maîtrise.",
   '<div class="gp-switch gp-skill-switch" role="group" aria-label="Filtrer les micro-compétences">'+[["tous","Toutes",all.length],["maison","Reprises à la maison",all.filter(x=>x.maison>0).length],["remise","Avec une remise",all.filter(x=>x.remises>0).length]].map(([k,l,count])=>'<button class="gp-btn secondary" type="button" data-skill-filter="'+k+'" aria-pressed="'+(skillFilter===k)+'">'+h(l+" · "+count)+'</button>').join("")+'</div>'+
   (visible.length?'<div class="gp-micro-grid">'+visible.slice(0,4).map(html).join("")+'</div>':'<p class="gp-empty">Aucune micro-compétence ne correspond à ce filtre.</p>')+
   (visible.length>4?'<details class="gp-micro-more"><summary>Voir '+(visible.length-4)+' autres micro-compétences</summary><div class="gp-micro-grid">'+visible.slice(4).map(html).join("")+'</div></details>':""));
 }

 function programmePanel(){
  const p=data.programmeRadar;if(!p?.axes?.length)return "";
  const titres={arts:"Arts", "arts-plastiques":"Arts", musique:"Musique","education-musicale":"Musique",emc:"EMC",eps:"EPS",francais:"Français",mathematiques:"Maths",anglais:"Anglais",espagnol:"Espagnol",histoire:"Histoire",geographie:"Géographie",technologie:"Technologie",svt:"SVT","physique-chimie":"Physique-chimie"};
  const groups=[["Sciences, maths et technique",["mathematiques","svt","physique-chimie","technologie"]],
   ["Langues, lettres et société",["francais","anglais","espagnol","histoire","geographie","emc"]],
   ["Arts et mouvement",["arts-plastiques","arts","musique","education-musicale","eps"]]];
  const pool=new Map(p.axes.filter(x=>valid(x.matiere)&&Number.isInteger(x.attendu)&&x.attendu>0&&Number.isInteger(x.aborde)&&x.aborde>=0&&x.aborde<=x.attendu).map(x=>[x.matiere,x]));
  const label=k=>titres[k]||k.replaceAll("-"," ");
  function graph(xs){
   if(xs.length<3)return "";
   const point=(i,r)=>{const a=i*2*Math.PI/xs.length-Math.PI/2;return [180+r*Math.cos(a),116+r*Math.sin(a)].map(v=>v.toFixed(1));};
   const coords=(r)=>xs.map((x,i)=>point(i,typeof r==="function"?r(x):r).join(",")).join(" ");
   const rings=[18,36,54,72].map(r=>'<polygon class="gp-radar-ring" points="'+coords(r)+'"/>').join("");
   const spokes=xs.map((_,i)=>{const [x,y]=point(i,72);return '<line x1="180" y1="116" x2="'+x+'" y2="'+y+'"/>';}).join("");
   const labels=xs.map((x,i)=>{const [a,b]=point(i,93);const dx=+a-180;const anchor=dx>18?"start":dx< -18?"end":"middle";return '<text x="'+a+'" y="'+b+'" text-anchor="'+anchor+'" dominant-baseline="middle">'+h(label(x.matiere))+'</text>';}).join("");
   const dots=xs.map((x,i)=>{const [a,b]=point(i,72*x.aborde/x.attendu);return '<circle cx="'+a+'" cy="'+b+'" r="3.1"/>';}).join("");
   return '<svg class="gp-radar-visual" viewBox="0 0 360 232" aria-hidden="true" focusable="false">'+rings+spokes+'<polygon class="gp-radar-target" points="'+coords(72)+'"/><polygon class="gp-radar-aborde" points="'+coords(x=>72*x.aborde/x.attendu)+'"/><g class="gp-radar-dots">'+dots+'</g>'+labels+'</svg>';
  }
  const metrics=xs=>'<table class="gp-radar-table"><caption class="gp-hide">Positionnement par matière</caption><thead><tr><th scope="col">Matière</th><th scope="col">Abordées / repères</th><th scope="col">Remises notées</th></tr></thead><tbody>'+xs.map(a=>'<tr><th scope="row">'+h(label(a.matiere))+'</th><td>'+h(a.aborde+" / "+a.attendu)+'</td><td>'+(a.evaluation?h(a.evaluation.points+" / "+a.evaluation.total+" pts · "+n(a.evaluation.remises,"remise","remises")):"Non mesuré")+'</td></tr>').join("")+'</tbody></table>';
  const list=[];
  for(const [titre,keys] of groups){const xs=keys.flatMap(k=>{const e=pool.get(k);pool.delete(k);return e?[e]:[];});if(xs.length)list.push([titre,xs]);}
  if(pool.size)list.push(["Autres matières", [...pool.values()]]);
  if(!list.length)return "";
  const cards=list.map(([titre,xs])=>'<article class="gp-radar-card"><h3>'+h(titre)+'</h3>'+graph(xs)+metrics(xs)+'</article>').join("");
  return panel("gp-programme","REPÈRES SCOLAIRES","Mon positionnement dans le programme","Niveau "+p.classe+" · comparaison annuelle avec les notions du catalogue KermicLab rattachées au niveau. Ce repère ne couvre pas à lui seul tout le programme officiel.",'<p class="gp-radar-legend"><span>Contour : ensemble des notions repères</span><span>Surface : notions abordées ou remises</span></p><div class="gp-radar-grid">'+cards+'</div><p class="gp-small">Les remises notées sont indiquées à part : pas de note déduite des activités de démo ni de maîtrise déduite du radar. « Non mesuré » ne signifie pas zéro.</p>');
 }

 function render(){
  const c=data,nextStep=next(),level=Math.floor((c.xp||0)/100)+1,bar=(c.xp||0)%100;
  const hero='<div class="gp-cover"><div><p class="gp-kicker">'+(c.demoScenario?.historiqueEnregistre?'PROFIL DÉMO · ':'PROFIL CONNECTÉ · ')+h(label[c.role]||"Recette")+'</p><figure class="kl-title-art" aria-hidden="true"><img src="/maquette-parcours/visuel-page-progression-v1.webp" alt="" width="480" height="240" decoding="async"></figure><h1>Ma progression</h1><p>Un seul endroit pour tes progrès enregistrés, tes badges et ton prochain défi.</p><nav aria-label="Rubriques de progression">'+
   (c.defi?'<a href="#gp-defi">Défi express</a>':"")+'' +'<a href="#gp-travaux">'+(c.role==='eleve'?'Apprentissages':'Travaux')+'</a><a href="#gp-rythme">Activité</a>'+(competences().length?'<a href="#gp-micro">Micro-compétences</a>':"")+''+(c.programmeRadar?.axes?.length?'<a href="#gp-programme">Positionnement</a>':"")+'<a href="#gp-badges">Badges</a><a href="#gp-atelier">Jeux et labs</a></nav></div>'+
   (c.defi?'<aside class="gp-level"><p class="gp-kicker">MES XP D’APPRENTISSAGE</p><strong>Niveau '+level+'</strong><p>'+h(c.xp+" XP · "+n(c.defis,"défi terminé","défis terminés"))+'</p><progress value="'+bar+'" max="100" aria-label="Progression vers le niveau suivant"></progress><p class="gp-small">'+(100-bar)+' XP avant le niveau suivant</p></aside>':"")+'</div>';
  host.innerHTML=hero+cockpitProgress()+programmePanel()+'<div class="gp-next"><div><p class="gp-kicker">LE PROCHAIN PETIT PAS</p><strong>'+h(nextStep.t)+'</strong><p>'+h(nextStep.p)+'</p></div><a class="gp-btn primary" href="'+h(nextStep.href)+'">'+h(nextStep.cta)+'</a></div>'+
   '<p class="gp-scope">'+(c.demoScenario?.historiqueEnregistre?'Compte Démo : historique prérempli et actions de recette. Les scores et l’XP proviennent des remises et défis joués.':'Compte de recette : les résultats affichés sont ceux enregistrés en préproduction.')+'</p>'+
   '<div class="gp-layout"><div>'+microPanel()+works()+challengePanel()+'</div><div>'+badgePanel()+activity()+atelier()+'</div></div>';
 }
 async function load(){
  try{const x=await request("/maquette/progression-gamification");if(x?.mesure!=="preprod-connectee")throw Error("progression");data=x;render();return true;}
  catch{host.innerHTML='<section class="gp-panel"><figure class="kl-title-art" aria-hidden="true"><img src="/maquette-parcours/visuel-page-progression-v1.webp" alt="" width="480" height="240" decoding="async"></figure><h1>Ma progression</h1><p role="status">Les données du profil n’ont pas pu être lues. Aucun total n’est estimé.</p><button type="button" class="gp-btn secondary" data-retry>Réessayer</button></section>';return false;}
 }
 host.addEventListener("click",e=>{
  const p=e.target.closest?.("[data-period], [data-retry], [data-skill-filter]");
  if(p?.hasAttribute("data-retry")){void load();return;}
  if(data&&p&&["7","30"].includes(p.dataset.period)){range=p.dataset.period;render();host.querySelector('[data-period="'+range+'"]')?.focus();if(flag)flag.textContent="Indicateurs mis à jour sur "+range+" jours.";}
  if(data&&p&&["tous","maison","remise"].includes(p.dataset.skillFilter)){skillFilter=p.dataset.skillFilter;render();host.querySelector('[data-skill-filter="'+skillFilter+'"]')?.focus();if(flag)flag.textContent=p.textContent;}
 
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
