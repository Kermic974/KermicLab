/* Double-role landing view only. Destination authorization stays in the Worker. */
function renderDualSpaces(){
 const profile=(kind,tag,title,copy,entries,path,cta)=>'<article class="sp-dual-card sp-dual-'+kind+'"><div class="sp-dual-art" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">'+(kind==="family"?'<path d="M8 32 32 12l24 20M14 30v22h36V30"/><path d="M23 45c0-6 4-9 9-9s9 3 9 9"/><circle cx="32" cy="30" r="4"/>':'<rect x="9" y="12" width="46" height="32" rx="4"/><path d="M32 44v8m-11 0h22M18 34l9-8 7 3 10-10"/>')+'</svg></div><div class="sp-dual-card-body"><p class="sp-dual-overline">'+tag+'</p><h3>'+title+'</h3><p>'+copy+'</p><ul>'+entries.map(text=>'<li>'+text+'</li>').join("")+'</ul><a href="/maquette-parcours'+path+'">'+cta+' <span aria-hidden="true">→</span></a></div></article>';
 return '<section class="sp-dual" id="sp-use" tabindex="-1" aria-labelledby="sp-dual-title"><h2 id="sp-dual-title">Choisir mon espace</h2><p>Un seul compte, deux espaces distincts. Les informations de la famille et de la classe ne sont pas réunies ici.</p><div class="sp-dual-grid">'+
 profile("family","RÔLE PARENT","Espace Famille","Accompagner mes enfants dans leur travail et leur organisation.",["Enfants rattachés, agenda familial et suivi","Travaux de la famille et résultats partagés","Accessibilité et autorisations IA par enfant"],"/famille","Ouvrir Famille")+
 profile("school","RÔLE ENSEIGNANT","Espace Enseignement","Organiser le travail de mes classes et accompagner mes élèves.",["Classes et élèves rattachés","Activités, travaux et relectures","Échanges pédagogiques avec les élèves"],"/enseigner","Ouvrir Enseignement")+
 '</div><div class="sp-dual-shared"><div><h2>Mon compte et aide</h2><p>Les réglages personnels restent accessibles quel que soit l’espace ouvert.</p></div><div><a href="/maquette-parcours/compte">Mon compte</a><a href="/maquette-parcours/aide">À propos et aide</a></div></div></section>';
}

/* Le répertoire n’accorde aucun droit : les pages et le Worker contrôlent les accès. */
const spacesDirectory=(()=>{
 const root="/maquette-parcours";
 const profiles={
  eleve:{label:"Enfant-élève",action:"Reprendre mes travaux",copy:"Retrouve les travaux donnés par ta famille et tes professeurs. Tes activités personnelles restent dans Mon parcours.",tag:"TRAVAUX ET APPRENTISSAGE",icon:"case"},
  parent:{label:"Parent",action:"Ouvrir l’espace famille",copy:"Retrouve tes enfants rattachés, les travaux que tu as donnés et les résultats qui te sont partagés.",tag:"ACCOMPAGNEMENT FAMILIAL",icon:"people"},
  prof:{label:"Professeur",action:"Ouvrir l’espace professeur",copy:"Retrouve tes classes, tes élèves et les travaux que tu leur as donnés. Le suivi de la famille reste séparé.",tag:"CLASSES ET TRAVAUX",icon:"class"},
  solo:{label:"Solo",action:"Reprendre mon apprentissage",copy:"Cherche une notion, entraîne-toi, puis planifie la suite à ton rythme. Il n’y a ni devoir donné ni rattachement famille.",tag:"APPRENTISSAGE AUTONOME",icon:"book"}
 };
 const art={
  case:'<path d="M17 25h30a7 7 0 0 1 7 7v17a7 7 0 0 1-7 7H17a7 7 0 0 1-7-7V32a7 7 0 0 1 7-7ZM24 25v-6a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6M10 40h44m-27 0h10v6H27Z"/>',
  people:'<circle cx="22" cy="25" r="8"/><circle cx="43" cy="24" r="6"/><path d="M8 52c0-11 5-16 14-16s14 5 14 16m2-15c10-4 17 2 17 11v4"/>',
  class:'<path d="M11 16h42v29H11Zm9 37h24M32 45v8M21 36l8-8 7 4 7-8"/>',
  book:'<path d="M9 17q14-6 23 4 10-10 23-4v32q-14-6-23 4-10-10-23-4Zm23 4v31M16 28q4-1 9 2m14 0q5-3 9-2M16 36q4-1 9 2"/>',
  chart:'<path d="M12 16v36h42M21 44l9-10 8 4 12-15"/><circle cx="50" cy="23" r="3"/>',
  compass:'<circle cx="32" cy="33" r="21"/><path d="m42 21-7 16-14 8 8-16Z"/>',
  calendar:'<rect x="11" y="16" width="42" height="37" rx="6"/><path d="M11 28h42m-31-16v10m20-10v10m-21 17h5m8 0h8m-21 7h8"/>',
  chat:'<path d="M12 17h31a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8H28l-12 8v-8h-4a6 6 0 0 1-6-6V23a6 6 0 0 1 6-6Zm5 10h22m-22 8h13"/>',
  settings:'<circle cx="32" cy="33" r="20"/><circle cx="32" cy="32" r="6"/><path d="M32 13v13m0 12v15M12 33h14m12 0h14"/>'
 };
 const profilesKey=Object.keys(profiles), esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function icon(name){
  return '<svg class="sp-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="31" class="sp-icon-paper"/><g fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">'+art[name]+'</g></svg>';
 }
 const link=(url,title,kind="link")=>'<a class="sp-'+kind+'" href="'+root+url+'">'+esc(title)+' <span aria-hidden="true">→</span></a>';
 const row=(url,title,copy)=>'<li>'+link(url,title)+'<p>'+esc(copy)+'</p></li>';
 const card=(color,symbol,title,copy,items)=>'<article class="sp-card sp-'+color+'"><div class="sp-card-head">'+icon(symbol)+'<h3>'+esc(title)+'</h3></div><p>'+esc(copy)+'</p><ul class="sp-rows">'+items.join("")+'</ul></article>';
 function render(role,connected,programme=connected&&role!=="solo",schoolOnly=false){
  const valid=Object.hasOwn(profiles,role)?role:"solo",p=profiles[valid];
  const aim=valid==="eleve"?(connected?"/bureau#bureau-travaux":"/famille"):valid==="parent"?"/famille":valid==="prof"?"/enseigner":"/parcours#notions";
  const learning=card("learn","book","Apprendre et s’exercer","Retrouve les contenus publiés et choisis comment les travailler.",[
   row("/parcours#notions","Chercher une notion","Cours, exercices et prérequis, du primaire au lycée."),
   row("/atelier#labs","Manipuler dans un labo","L’expérimentation guidée, à partir de situations concrètes."),
   row("/atelier#jeux","Jouer","Retrouve les jeux déjà disponibles."),
   row("/atelier#defis","Relever un défi","Essaie un défi court au lieu d’ouvrir un jeu.")
  ]);
  const isP=valid==="parent",isT=valid==="prof",isE=valid==="eleve";
  const feature=(tone,symbol,n,title,copy,where)=>'<a class="sp-flow-card sp-'+tone+'" href="'+root+where+'"><div class="sp-flow-art">'+icon(symbol)+'<span aria-hidden="true">'+n+'</span></div><strong>'+esc(title)+'</strong><p>'+esc(copy)+'</p><span class="sp-flow-go" aria-hidden="true">↗</span></a>';
  const routine='<section class="sp-use" id="sp-use" tabindex="-1" aria-labelledby="sp-title"><div class="sp-section-heading"><p class="kicker">LES TROIS REPÈRES DU QUOTIDIEN</p><h2 id="sp-title">Par où commencer ?</h2><p>Prévois un créneau, passe à l’action ou demande un coup de main. Tu peux reprendre à n’importe quel point.</p></div><div class="sp-flow">'+
   feature("learn","calendar","01","Planifier","Séances, échéances et temps passé","/agenda?vue=kanban#ag-calendar")+
   feature("follow",isP?"people":isT?"class":isE?"case":"book","02",isP?"Accompagner":isT?"Suivre ma classe":isE?"Faire mes travaux":"Explorer une notion",
    isP?"Travaux et résultats de la famille":isT?"Élèves, activités et relectures":isE?"Travaux donnés et brouillons":"Cours et exercices à ton rythme",aim)+
   feature("keep","chat","03","Demander à Lia","Un brouillon pour organiser la suite",isP||isE&&!schoolOnly?"/discuter?depuis=famille":"/discuter?depuis=agenda")+'</div></section>';
  const organised=card("follow",isP||isT?p.icon:"chart",isP?"Suivi en famille":isT?"Suivi de classe":"Suivre mes progrès",
   isP?"Les activités de la famille restent distinctes des travaux de classe.":isT?"Les travaux, les classes et les élèves se retrouvent dans le module enseignant.":"Fais le point sur ce que tu as travaillé et choisis la suite.",[
   ...(isP?[row("/famille","Voir les activités et les résultats","Travaux de la famille et éléments de classe partagés.")]:
     isT?[row("/enseigner","Voir les classes et les travaux","Consulte les élèves rattachés et les activités de classe.")]:
     isE&&connected?[row("/suivi","Consulter les notions travaillées","L’écran de suivi indique quels scores proviennent du jeu de données simulé.")]:
     !connected?[row("/suivi","Voir mes jalons de démonstration","Retrouve l’avancement du scénario local.")]:
     [row("/parcours#fil-metiers","Voir mes étapes d’exploration","Retrouve tes étapes et choisis celle à reprendre.")]),
   ...(programme?[row("/programme-3e","Ouvrir le Parcours 3e","Préparation, séances de validation et bilan, selon tes droits.")]:[]),
   row("/bureau","Ouvrir Mon Bureau","Retrouve les actions et les outils de travail de ton profil.")
  ]);
  const tools=connected?
   card("keep","compass","Faire le point et demander de l’aide","Trouve une notion à revoir ou reprends une question.",[
    row("/metiers","Relier une notion à un métier","Fiches, radar et professeurs par matière. Les scores personnels sont réservés au compte élève."),
    row("/discuter","Reprendre un fil","Retrouve une discussion déjà ouverte avec Lia ou l’équipe.")
   ]):
   card("keep","book","Cahier et favoris","Tes repères de démonstration restent dans cet onglet.",[
    row("/apprendre#cahier","Ouvrir mon cahier de démo","Écris ou relis une note d’exploration."),
    row("/apprendre#favoris","Retrouver mes favoris de démo","Reprends une fiche ou un métier gardé pour plus tard.")
   ]);
  const utilities='<section class="sp-utilities" aria-labelledby="sp-util-title"><div>'+icon("settings")+'<div><h2 id="sp-util-title">Compte et aide</h2><p>Les réglages et l’aide restent séparés de l’apprentissage.</p></div></div><div class="sp-util-links">'+link("/compte","Mon compte","quiet")+link("/aide","À propos et aide","quiet")+'</div></section>';
  return routine+'<section aria-labelledby="sp-tools-title"><div class="sp-section-heading"><p class="kicker">POUR ALLER PLUS LOIN</p><h2 id="sp-tools-title">Les outils de mon profil</h2></div><div class="sp-grid">'+learning+organised+tools+'</div></section>'+utilities;
 }
 function hero(role,connected,schoolOnly){
  const valid=Object.hasOwn(profiles,role)?role:"solo",p=profiles[valid];
  const aim=valid==="eleve"?(connected?"/bureau#bureau-travaux":"/famille"):valid==="parent"?"/famille":valid==="prof"?"/enseigner":"/parcours#notions";
  const copy=schoolOnly?"Retrouve les travaux de ta classe et le temps prévu pour les faire.":p.copy;
  return '<p>'+esc(copy)+'</p><div class="sp-hero-actions">'+link(aim,p.action,"main-link")+'<a class="sp-hero-cta" href="#sp-use">Mes raccourcis <span aria-hidden="true">↓</span></a></div>';
 }
 function init(){
  const target=document.getElementById("sp-content"),context=document.getElementById("sp-context");
  if(!target||!context)return;
  const conn=typeof recetteConnexion==="undefined"?null:recetteConnexion;
  if(conn?.verifierDoubleRole){
   const main=document.getElementById("sp-hero-action");
   const reset=document.getElementById("reset-demo");
   if(reset)reset.hidden=true;
   if(main)main.innerHTML='<p>Deux rôles sur un même compte. Choisis l’espace dans lequel tu veux travailler.</p><a class="sp-hero-cta" href="#sp-use">Choisir mon espace <span aria-hidden="true">↓</span></a>';
   const renderState=()=>{
    target.innerHTML='<section id="sp-use" tabindex="-1"><p role="status">Vérification des accès Famille et Enseignement…</p></section>';
    return conn.verifierDoubleRole().then(()=>{
     const notice=document.getElementById("recette-status");
     if(notice)notice.textContent=" Les deux accès ont été vérifiés. Choisis l’espace que tu veux ouvrir.";
     context.innerHTML='<div><p class="kicker">PROFIL CONNECTÉ</p><strong>Parent et Enseignant</strong><p>Chaque espace conserve ses propres rattachements, activités et droits.</p></div>';
     target.innerHTML=renderDualSpaces();
     if(location.hash==="#sp-use")document.getElementById("sp-use")?.scrollIntoView?.({block:"start"});
    }).catch(()=>{
     const notice=document.getElementById("recette-status");
     if(notice)notice.textContent=" Accès non vérifiés.";
     context.innerHTML="";
     target.innerHTML='<section id="sp-use" tabindex="-1"><p role="status">Impossible de vérifier les accès du compte. Aucun espace n’a été ouvert.</p><a class="sp-main-link" href="/maquette-parcours/comptes-recette?maquette=espaces">Vérifier ma connexion</a></section>';
    });
   };
   renderState();
   return;
  }
  const connected=!!conn?.active, chosen=connected&&Object.hasOwn(profiles,conn.role);
  let profile=connected?null:demoPersonas.load(),role=connected?(chosen?conn.role:"solo"):profile.role;
  const summary=()=>Object.hasOwn(profiles,role)?profiles[role].label:profiles.solo.label;
  const draw=()=>{
   target.innerHTML=render(role,connected,connected?(conn.programme??role!=="solo"):false,!!conn?.schoolOnly);
   const main=document.getElementById("sp-hero-action");
   if(main)main.innerHTML=hero(role,connected,!!conn?.schoolOnly);
  };
  context.innerHTML=connected
   ?'<div><p class="kicker">PROFIL ACTIF · RECETTE</p><strong>'+esc(summary())+'</strong><p>Raccourcis du compte sélectionné. Les espaces vérifient ses droits à l’ouverture.</p></div>'
   :'<div><p class="kicker">APERÇU · DÉMO</p><strong id="sp-profile-name">'+esc(summary())+'</strong><p>Change de profil pour comparer les espaces, sans modifier les droits d’un compte.</p></div>'+
     '<label for="espaces-profil">Profil de démonstration<select id="espaces-profil">'+profilesKey.map(k=>'<option value="'+k+'"'+(role===k?' selected':'')+'>'+esc(profiles[k].label)+'</option>').join("")+'</select></label>';
  draw();
  const reset=document.getElementById("reset-demo");
  if(connected){if(reset)reset.hidden=true;}
  else {
   const picker=document.getElementById("espaces-profil");
   const update=()=>{
    document.getElementById("sp-profile-name").textContent=summary();
    picker.value=role;draw();
    document.getElementById("status").textContent="Espaces mis à jour pour le profil de démonstration "+summary()+".";
   };
   picker.addEventListener("change",e=>{
    const next=e.target.value;if(!Object.hasOwn(profiles,next))return;
    profile=demoPersonas.switchTo(profile,next);role=profile.role;update();
   });
   reset?.addEventListener("click",()=>{profile=demoPersonas.load();role=profile.role;update();});
  }
  if(location.hash==="#sp-use")document.getElementById("sp-use")?.scrollIntoView?.({block:"start"});
 }
 return {render,hero,init};
})();
spacesDirectory.init();
