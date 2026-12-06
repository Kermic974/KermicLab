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
 function badgePanel(){
  const w=items(data.travaux),def=data.defis||0,xp=data.xp||0,circle=(data.jeux?.jalons&1?1:0)+(data.jeux?.jalons&2?1:0);
  const defs=data.supervision?[
   ["◇",data.supervision.donnes,1,"Premier travail donné"],["✓",data.supervision.relus,1,"Première relecture"],["✦",data.supervision.relus,3,"Trois travaux relus"]
  ]:[
   ["◇",w.length,1,"Première remise"],["✦",w.filter(t=>t.total&&t.score===t.total).length,1,"Tout juste sur un travail"],["◈",def,1,"Premier Défi express"],
   ["☀",def,3,"Trois jours de défi"],["✧",xp,100,"Premier palier d’XP"],["◉",circle,2,"Deux objectifs du cercle"],["▦",data.jeux?.tuile||0,128,"Atteindre la tuile 128"]
  ];
  const visible=(data.supervision?.coparent?[]:defs);
  const done=visible.filter(x=>x[1]>=x[2]),close=visible.filter(x=>x[1]<x[2]&&x[1]>0).sort((a,b)=>b[1]/b[2]-a[1]/a[2]).slice(0,2);
  return panel("gp-badges","COLLECTION","Mes badges","Des jalons liés à un fait enregistré, pas au nombre de visites.",
   (done.length?'<h3>Obtenus</h3><ul class="gp-badges">'+done.map(([k,a,b,c])=>round(k,Math.min(a,b),b,c)).join("")+'</ul>':'<p class="gp-empty">Pas encore de badge obtenu. Les jalons apparaissent après une réussite ou une activité confirmée.</p>')+
   (close.length?'<h3>À portée</h3><ul class="gp-badges">'+close.map(x=>round(...x)).join("")+'</ul>':""));
 }
 function activity(){
  const days=range==="7"?7:30,start=minus(data.jour,days-1),work=items(data.travaux).filter(x=>x.jour>=start),challenge=items(data.histoire).filter(x=>x.jour>=start);
  const daysActive=items(data.effort?.joursActifs).filter(e=>e.jour>=start);
  const scores=new Map();
  work.forEach(x=>scores.set(x.jour,(scores.get(x.jour)||0)+1));
  challenge.forEach(x=>scores.set(x.jour,(scores.get(x.jour)||0)+1));
  const most=Math.max(1,...scores.values()), bars=Array.from({length:7},(_,i)=>{const d=minus(data.jour,6-i),v=scores.get(d)||0;
   return '<li><progress max="'+most+'" value="'+v+'" aria-hidden="true"></progress><span>'+h(date(d))+'</span><span class="gp-bar-num">'+v+'</span></li>';}).join("");
  const effort=data.effort?.journalActif?n(daysActive.length,"jour dans le journal","jours dans le journal")+" · "+duration(daysActive.reduce((s,x)=>s+x.secondes,0))+" d’activité mesurée":null;
  return panel("gp-rythme","MON RYTHME","Mon activité","Le graphique compte les travaux remis et les défis terminés des sept derniers jours.",
   '<div class="gp-switch" role="group" aria-label="Période des compteurs">'+["7","30"].map(v=>'<button type="button" class="gp-btn secondary" data-period="'+v+'" aria-pressed="'+(range===v)+'">'+v+' jours</button>').join("")+'</div>'+
   '<p class="gp-activity-count">'+h(n(work.length,"travail remis","travaux remis")+" · "+n(challenge.length,"défi joué","défis joués")+(effort?" · "+effort:""))+'</p>'+
   '<ol class="gp-bars" aria-label="Activités terminées par jour">'+bars+'</ol>'+
   (!effort?'<p class="gp-small">Le temps n’est pas estimé si le journal n’est pas activé. '+a("/agenda#ag-calendar","Gérer mon journal")+'</p>':'<p class="gp-small">Le temps est un repère personnel. Il ne rapporte pas d’XP.</p>'));
 }
 function works(){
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
   recent?'<ul class="gp-results">'+recent+'</ul>'+(groups?'<h3>Notions travaillées, par matière</h3><div class="gp-topic-grid">'+groups+'</div>':"")+a("/bureau#bureau-travaux","Retrouver mes travaux"):
   '<p class="gp-empty">Aucune remise mesurée pour ce profil. Les ouvertures et les activités antidatées de la démo ne sont pas des validations.</p>'+a("/parcours","Choisir une notion"));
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
 function demoScenario(){
  const s=data.demoScenario;if(!s)return "";
  const count=(value,one,many)=>'<p><strong>'+h(value)+'</strong> '+h(value===1?one:many)+'</p>';
  const list=xs=>items(xs).length?'<ul class="gp-results">'+xs.map(e=>'<li><div><p class="gp-kicker">'+h(date(e.jour))+'</p><strong>'+h(e.titre)+'</strong></div>'+(valid(e.notion?.id)?a("/parcours?notion="+encodeURIComponent(e.notion.id),"Ouvrir la notion"):"")+'</li>').join("")+'</ul>':"";
  const classes=s.kind==="enseignant"?items(s.classes).map(c=>'<article><h3>'+h(c.nom)+'</h3><div class="gp-counters">'+count(c.seances,"séance fictive","séances fictives")+count(c.notions,"notion abordée","notions abordées")+'</div>'+list(c.recent)+(c.prochain?'<p><strong>Prochaine séance prévue :</strong> '+h(date(c.prochain.date)+" · "+c.prochain.titre)+'</p>':"")+(valid(c.id)?a("/agenda?classe="+encodeURIComponent(c.id)+"#planning-classes","Ouvrir l’agenda de la classe"):"")+'</article>').join(""):"";
  let out="";
  if(s.kind==="eleve"){
   const subjects=items(s.matieres).map(x=>'<tr><th scope="row">'+h(x.titre)+'</th><td>'+h(x.cours)+'</td><td>'+h(x.maison)+'</td><td>'+h(x.notions)+'</td></tr>').join("");
   out='<div class="gp-counters">'+count(s.cours,"séance en classe","séances en classe")+count(s.maison,"activité à la maison","activités à la maison")+count(s.points,"point en famille","points en famille")+'</div>'+
    (subjects?'<details><summary>Voir le détail par matière</summary><table class="gp-demo-matieres"><thead><tr><th>Matière</th><th>Cours</th><th>Maison</th><th>Notions abordées</th></tr></thead><tbody>'+subjects+'</tbody></table></details>':"")+
    '<h3>Dernières activités à la maison</h3>'+list(s.recent)+a("/agenda","Retrouver ces activités dans Mon Agenda");
  }else if(s.kind==="parent"){
   out='<div class="gp-counters">'+count(s.points,"point de suivi","points de suivi")+count(s.partages,"moment avec Éloi","moments avec Éloi")+'</div>'+list(s.recent)+a("/famille","Ouvrir le suivi d’Éloi");
  }else out=classes;
  const heading=s.kind==="eleve"?"Mon parcours depuis la rentrée":s.kind==="parent"?"Mon accompagnement d’Éloi":"Le parcours d’Éloi dans mes classes";
  return panel("gp-scenario","DÉMO · HISTORIQUE SIMULÉ",heading,"Du "+date(s.debut)+" au "+date(s.fin)+". Ces activités fictives ne donnent ni note, ni badge, ni XP.",out);
 }

 function render(){
  const c=data,nextStep=next(),level=Math.floor((c.xp||0)/100)+1,bar=(c.xp||0)%100;
  const hero='<div class="gp-cover"><div><p class="gp-kicker">PROFIL CONNECTÉ · '+h(label[c.role]||"Recette")+'</p><h1>Ma progression</h1><p>Un seul endroit pour tes progrès enregistrés, tes badges et ton prochain défi.</p><nav aria-label="Rubriques de progression">'+
   (c.defi?'<a href="#gp-defi">Défi express</a>':"")+'' +(c.demoScenario?'<a href="#gp-scenario">Historique Démo</a>':"")+'<a href="#gp-travaux">Résultats</a><a href="#gp-badges">Badges</a><a href="#gp-atelier">Jeux et labs</a></nav></div>'+
   (c.defi?'<aside class="gp-level"><p class="gp-kicker">MES XP D’APPRENTISSAGE</p><strong>Niveau '+level+'</strong><p>'+h(c.xp+" XP · "+n(c.defis,"défi terminé","défis terminés"))+'</p><progress value="'+bar+'" max="100" aria-label="Progression vers le niveau suivant"></progress><p class="gp-small">'+(100-bar)+' XP avant le niveau suivant</p></aside>':"")+'</div>';
  host.innerHTML=hero+'<div class="gp-next"><div><p class="gp-kicker">LE PROCHAIN PETIT PAS</p><strong>'+h(nextStep.t)+'</strong><p>'+h(nextStep.p)+'</p></div><a class="gp-btn primary" href="'+h(nextStep.href)+'">'+h(nextStep.cta)+'</a></div>'+
   '<p class="gp-scope">Compte de recette · Les activités reprises dans l’historique Démo ne changent pas les résultats, les badges ni l’XP.</p>'+
   '<div class="gp-layout"><div>'+works()+demoScenario()+challengePanel()+'</div><div>'+badgePanel()+activity()+atelier()+'</div></div>';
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
