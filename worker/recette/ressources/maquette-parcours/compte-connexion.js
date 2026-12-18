async function klGroupMountSchool(out,request){
 if(!out?.isConnected||out.querySelector('[data-kl-svt-consent]'))return;
 const el=(tag,copy)=>{const a=document.createElement(tag);if(copy!=null)a.textContent=copy;return a;};
 let state;
 try{state=await request('/maquette/consentement-expose');}catch{return;}
 if(!out.isConnected||out.querySelector('[data-kl-svt-consent]'))return;
 const root=el('section');root.className='card connected-card kl-account-preferences';root.dataset.klSvtConsent='';
 const report=el('p');report.setAttribute('role','status');
 const button=(copy,body)=>{
  const b=el('button',copy);b.type='button';b.className='secondary';
  b.addEventListener('click',async ev=>{
   if(!ev.isTrusted||b.disabled)return;b.disabled=true;
   try{await request('/maquette/consentement-expose','POST',body);state=await request('/maquette/consentement-expose');render();report.textContent='Décision enregistrée.';}
   catch{report.textContent='Décision non enregistrée.';}
   finally{b.disabled=false;}
  });
  return b;
 };
 function render(){
  const h=el('h2','Accords de l’exposé SVT'),context=el('p',state.titre+' · Aucun parent ni conseiller ne reçoit l’accès aux messages ou au livrable.');
  root.replaceChildren(h,context);
  if(state.prof){
   root.append(el('p',state.option?'Les élèves concernés peuvent solliciter leurs responsables.':'Les élèves concernés ne peuvent pas encore solliciter leurs responsables.'),
    button(state.option?'Suspendre les demandes parentales':'Autoriser les demandes parentales',{action:'prof',accord:!state.option}));
  }
  if(state.eleve){
   const copy=state.eleve.accord&&state.option?'Accord parental enregistré. Ton vote dans le groupe reste nécessaire.':state.eleve.demande?'Demande déjà transmise. Lia reste inactive tant que les accords requis manquent.':state.option?'Tu peux demander à tes responsables avant de voter.':'Le professeur n’a pas autorisé la demande pour le moment.';
   root.append(el('p',copy));if(state.option&&!state.eleve.demande)root.append(button('Demander à mes parents',{action:'demander'}));
  }
  for(const d of state.demandes||[]){
   const p=el('p',d.nom+' · '+(d.accord===true?'Accord donné':d.accord===false?'Refus enregistré':'En attente de ta décision'));
   if(state.option&&d.accord!==true)p.append(button('Autoriser pour cet exposé',{action:'parent',enfant:d.enfant,accord:true}));
   if(d.accord!==false)p.append(button(d.accord?'Retirer mon accord':'Refuser',{action:'parent',enfant:d.enfant,accord:false}));
   root.append(p);
  }
  root.append(report);
 }
 render();out.append(root);
}

const klClairePreferenceLabels={
 voix:[['Kore','Kore · posée'],['Sulafat','Sulafat · chaleureuse'],['Vindemiatrix','Vindemiatrix · douce']],
 palette:[['classique','Classique'],['lagon','Lagon'],['prune','Prune']],
 images:[['illustrations','Illustrations originales'],['gravure','Illustrations en monochrome'],['minimal','Icônes et moins d’images']]
};
function klClaireApplyPreferences(value){
 const body=document.body;
 if(!body)return;
 if(klClairePreferenceLabels.palette.some(([v])=>v===value?.palette))body.dataset.klPalette=value.palette;
 if(klClairePreferenceLabels.images.some(([v])=>v===value?.images))body.dataset.klImageTheme=value.images;
}
async function klClaireMountPreferences(out,{request,session}){
 if(!out?.isConnected||out.querySelector('[data-kl-claire-preferences]'))return;
 const initial=session()?.jeton;
 const alive=()=>out.isConnected&&initial&&session()?.jeton===initial;
 if(!alive())return;
 const el=(tag,copy)=>{const a=document.createElement(tag);if(copy!=null)a.textContent=copy;return a;};
 const root=el('section');root.className='card connected-card kl-account-preferences';root.dataset.klClairePreferences='';
 const form=el('form'); const status=el('p');status.setAttribute('role','status');
 const selects={};
 for(const [key,title] of [['voix','Voix de Lia'],['palette','Couleurs du site'],['images','Thème des images']]){
  const label=el('label',title),select=el('select');select.id='kl-pref-'+key;label.htmlFor=select.id;selects[key]=select;
  for(const [id,name] of klClairePreferenceLabels[key])select.append(new Option(name,id));
  const cell=el('div');cell.append(label,select);form.append(cell);
 }
 const save=el('button','Enregistrer mes préférences');save.type='submit';save.disabled=true;
 form.append(save);
 root.append(el('h2','Mes préférences'),el('p','Personnalise la voix de Lia et l’apparence de KermicLab. Le thème des images utilise le catalogue du site ; aucun import d’image.'),form,status);
 out.append(root);
 try{
  const p=await request('/maquette/preferences-claire');
  if(!alive())return;
  for(const [k,v] of Object.entries(selects))v.value=p[k];
  klClaireApplyPreferences(p);save.disabled=false;
 }catch{if(alive())status.textContent='Impossible de charger tes préférences.';}
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!alive()||save.disabled)return;
  save.disabled=true;status.textContent='';
  try{
   const p=await request('/maquette/preferences-claire','POST',Object.fromEntries(Object.entries(selects).map(([k,v])=>[k,v.value])));
   if(alive()){klClaireApplyPreferences(p);status.textContent='Préférences enregistrées.';}
  }catch{if(alive())status.textContent='Les préférences n’ont pas été enregistrées.';}
  finally{if(alive())save.disabled=false;}
 });
}

/* Called once Mon compte has authenticated this persona with the Worker. */
async function klPrivacyMount(out,request,who){
 if(!out||typeof request!=="function"||!who||out.querySelector("#mes-donnees-recette"))return;
 const el=(tag,label)=>{const x=document.createElement(tag);if(label)x.textContent=label;return x;};
 const root=el("section");root.className="card";root.id="mes-donnees-recette";root.setAttribute("aria-labelledby","privacy-recette-title");
 const title=el("h2","Mes données et mes demandes");title.id="privacy-recette-title";
 const intro=el("p","Préproduction uniquement. Télécharge les informations disponibles sur ton compte de recette ou demande la suppression de tes données.");
 const exportNote=el("p","Le rapport est privé et partiel : il porte sur le profil, l’offre et certaines traces liées à ce compte. Il ne contient pas les données d’autres personnes, les messages, ni les mots de passe. Conserve-le dans un endroit privé.");
 const download=el("button","Télécharger mon rapport (JSON)");download.type="button";download.className="secondary";
 const state=el("p","Vérification des demandes…");
 const status=el("p");status.setAttribute("role","status");status.setAttribute("aria-live","polite");status.tabIndex=-1;
 const actions=el("div");actions.className="actions";
 const checkpoint=el("div");checkpoint.hidden=true;
 const endpoint="/maquette/confidentialite";
 const states={
  pending:"Demande enregistrée. Tu peux te rétracter avant l’exécution.",
  priority:"Demande prioritaire. Le délai de rétractation est levé ; les contrôles de sécurité restent obligatoires.",
  blocked:"Demande en attente de vérification. La suppression n’a pas été effectuée.",
  prechecked:"Vérifications en cours. La suppression n’est pas encore confirmée.",
  cancelled:"Demande retirée. Aucune suppression n’a été effectuée.",
  completed:"Suppression de recette confirmée dans le périmètre contrôlé."
 };
 const intents={
  request:{name:"Demander la suppression",word:"DEMANDER",detail:"Un délai de 7 jours te permet de changer d’avis. Une demande n’est pas une confirmation de suppression."},
  priority:{name:"Demander la suppression au plus tôt",word:"ACCELERER",detail:"La demande sera traitée sans attendre 7 jours, après vérification. Une fois la suppression exécutée, tu ne pourras plus la retirer."},
  cancel:{name:"Retirer la demande",word:"RETIRER",detail:"Ta demande de suppression est retirée uniquement si elle n’a pas déjà été exécutée."}
 };
 const fmt=new Intl.DateTimeFormat("fr-FR",{dateStyle:"long",timeStyle:"short",timeZone:"Indian/Reunion"});
 let busy=false;
 function say(x){status.textContent=x;}
 function action(action){
  const btn=el("button",intents[action].name);btn.type="button";btn.className="secondary";
  btn.addEventListener("click",()=>confirm(action));
  return btn;
 }
 function render(data){
  const r=data?.demande;
  state.textContent=r&&states[r.state]?states[r.state]:"Aucune demande en cours.";
  if(r?.state==="pending"&&Number.isSafeInteger(r?.due_at)&&r.due_at>0)state.append(" Fin du délai : "+fmt.format(new Date(r.due_at*1000))+" (heure de La Réunion).");
  actions.replaceChildren();
  if(data?.gestion!==true){actions.append(el("p","La suppression en libre-service n’est pas disponible pour ce profil de recette. Tu peux consulter ton rapport."));return;}
  if(!r||r.state==="cancelled"){actions.append(action("request"),action("priority"));}
  else if(r.state==="pending"){actions.append(action("priority"),action("cancel"));}
  else if(r.state==="blocked"){if(r.mode==="standard")actions.append(action("priority"));actions.append(action("cancel"));}
  else if(r.state==="priority"){actions.append(action("cancel"));}
 }
 function confirm(action){
  if(busy)return;
  checkpoint.replaceChildren();
  const i=intents[action], form=el("form"), label=el("label","Pour confirmer, saisis "+i.word+" : "), input=el("input");
  input.required=true;input.maxLength=10;input.autocomplete="off";input.spellcheck=false;label.append(input);
  const yes=el("button","Confirmer");yes.type="submit";yes.className="primary";
  const no=el("button","Revenir");no.type="button";no.className="secondary";
  no.addEventListener("click",()=>{checkpoint.hidden=true;checkpoint.replaceChildren();});
  form.append(el("p",i.detail),label,yes,no);
  checkpoint.append(form);checkpoint.hidden=false;input.focus();
  form.addEventListener("submit",async e=>{
   e.preventDefault();
   if(input.value.trim().toUpperCase()!==i.word){say("Le mot de confirmation n’est pas correct.");return;}
   if(busy)return;busy=true;yes.disabled=true;no.disabled=true;say("Enregistrement…");
   try{
    const x=await request(endpoint,"POST",{action,confirmation:i.word});
    if(!x||!x.demande||!states[x.demande.state])throw Error();
    render(x);checkpoint.hidden=true;checkpoint.replaceChildren();
    say(x.demande.state==="completed"?"Suppression de recette confirmée.":"Demande mise à jour.");
   }catch{say("Changement non confirmé. Actualise l’état de la demande avant de réessayer.");}
   finally{busy=false;yes.disabled=false;no.disabled=false;}
  });
 }
 download.addEventListener("click",async()=>{
  if(busy)return;busy=true;download.disabled=true;say("Préparation du rapport privé…");
  try{
   const {rapport}=await request(endpoint,"POST",{action:"exporter"});
   if(!rapport||rapport.mode!=="preproduction"||typeof rapport.sections!=="object")throw Error();
   const blob=new Blob([JSON.stringify(rapport,null,2)],{type:"application/json;charset=utf-8"});
   const url=URL.createObjectURL(blob);
   const link=el("a");link.href=url;link.download="kermiclab-mes-donnees-recette.json";
   root.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
   say("Rapport de préproduction prêt à télécharger.");
  }catch{say("Le rapport n’a pas pu être téléchargé. Réessaie plus tard.");}
  finally{busy=false;download.disabled=false;}
 });
 root.append(title,intro,exportNote,download,state,actions,checkpoint,status);out.append(root);
 try{render(await request(endpoint));}catch{state.textContent="L’état de ta demande n’a pas pu être vérifié.";}
}

/* Options de présentation de la préprod : aucun quota ni droit n’est modifié ici. */
globalThis.maquetteAccount=(()=>{
 "use strict";
 const views=Object.freeze({kanban:"Kanban",jour:"Jour",semaine:"Semaine",mois:"Mois",liste:"Liste"});
 const root="/maquette-parcours", escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function key(scope){
  return /^(demo|recette):[-a-z0-9]{1,60}$/.test(scope||"")?"kermiclab:maquette:affichage:v1:"+scope:null;
 }
 function view(scope){
  try{const k=key(scope), v=k&&sessionStorage.getItem(k);return Object.hasOwn(views,v)?v:"kanban";}catch{return "kanban";}
 }
 function save(scope,value){
  try{const k=key(scope);if(!k||!Object.hasOwn(views,value))return false;
   sessionStorage.setItem(k,value);return sessionStorage.getItem(k)===value;
  }catch{return false;}
 }
 const jump=(href,label)=>'<a class="secondary" href="'+escape(href)+'">'+escape(label)+'</a>';
 const panels={
  "session-compte":["Accès","M5 6h14v12H5zM9 10h6m-6 4h3"],
  "preferences":["Affichage","M5 6h14M5 12h14M5 18h14M8 4v4m8 2v4m-5 2v4"],
  "offre-compte":["Offre","M4 6h16v13H4zM4 10h16m-12 5h3"],
  "donnees-compte":["Confidentialité","M12 3l7 3v5c0 4-3 7-7 10-4-3-7-6-7-10V6l7-3m-3 9 2 2 4-4"]
 };
 const icon=p=>'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>';
 const panel=(name,title,content)=>'<section id="'+name+'" class="card connected-card account-panel" tabindex="-1" aria-labelledby="titre-'+name+'"><div class="account-card-head"><span class="account-card-icon">'+icon(title==="Mes rattachements"?"M6 8h12m-9 4h6m-9 4h12":panels[name]?.[1]||panels["session-compte"][1])+'</span><div><p class="account-tag">'+escape(title==="Mes rattachements"?"Rôles":panels[name]?.[0]||"Repère")+'</p><h2 id="titre-'+name+'">'+escape(title)+'</h2></div></div>'+content+'</section>';
 function nav(learner=false){
  return '<nav class="account-nav" aria-label="Rubriques de Mon compte">'+
   [["session-compte","Session"],["preferences","Préférences"],["offre-compte",learner?"Rattachements":"Offre et quotas"],["donnees-compte","Données"]].map(([id,label])=>jump("#"+id,label)).join("")+'</nav>';
 }
 function quotaTiles(limits){
  if(!limits.length)return '<p>Le Worker n’a pas retourné de plafond pour cette offre.</p>';
  const labels={tokensSession:["Jetons","par session"],tokensAppel:["Jetons","par appel"],defisJour:["Défis","par jour"],cahiersJour:["Cahiers","par jour"],equipeJour:["Échanges avec les professeurs IA","par jour"]};
  return '<dl class="account-quotas" aria-label="Plafonds configurés">'+limits.map(([id,n])=>'<div><dt>'+escape(labels[id][0])+' <span>'+escape(labels[id][1])+'</span></dt><dd>'+new Intl.NumberFormat("fr-FR").format(n)+'</dd></div>').join("")+'</dl>';
 }
 const help={
  session:["Changer de compte","Pour passer à un autre compte de recette, ouvre le sélecteur. Fermer cette session ne supprime ni le compte ni ses données.","#session-compte","Gérer la session"],
  agenda:["Choisir ma vue Agenda","Liste pour vérifier les échéances, Kanban pour faire le point sur le travail, Mois pour prendre du recul. Le réglage s’applique à cet onglet.","#preferences","Choisir une vue"],
  offres:["Lire les quotas","Un plafond indique le maximum prévu, pas ce qu’il te reste. Les quotas du forfait simulé s’affichent à part et ne changent pas les droits du compte.","#offre-compte","Voir les plafonds"],
  rattachements:["Comprendre mes rôles","Élève désigne ton rattachement scolaire ; Enfant désigne ton lien avec ton foyer. Les deux rôles peuvent coexister.","#offre-compte","Voir mes rattachements"],
  donnees:["Comprendre mes données","Les travaux, les échanges pédagogiques et les fils avec Lia n’ont pas tous la même durée ni le même public. Vérifie le détail avant de partager.","#donnees-compte","Voir les données"]
 };
 function lia(role){
  return '<section class="account-lia" id="aide-compte-lia" aria-labelledby="account-lia-title" tabindex="-1" data-account-guide data-account-role="'+escape(role)+'">'+
   '<div class="account-lia-heading"><img src="'+root+'/identite-lia.svg" width="76" height="76" alt="" decoding="async"><div><p class="account-tag">LIA · GUIDE DU COMPTE</p><h2 id="account-lia-title">Besoin d’un repère ?</h2><p>Choisis un sujet. Le guide s’ouvre ici sans appel IA.</p></div></div>'+
   '<div class="account-lia-topics" role="group" aria-label="Sujets du guide Lia">'+Object.entries(help).filter(([k])=>role==="eleve"?k!=="offres":k!=="rattachements").map(([k,h])=>'<button type="button" class="secondary" data-account-topic="'+k+'" aria-pressed="'+(k===(role==="eleve"?"rattachements":"offres"))+'">'+escape(h[0])+'</button>').join("")+'</div>'+
   '<div class="account-lia-answer" data-account-answer aria-live="polite"></div></section>';
 }
 function answer(box,key,role){
  const h=help[key];
  const next=role==="eleve"?'<a class="secondary" href="'+root+'/aide">Consulter l’aide</a>':
   '<a class="secondary" href="'+root+'/discuter?depuis=compte&amp;sujet='+key+'">Préparer une question à Lia</a>';
  box.innerHTML='<p><strong>'+escape(h[0])+'</strong></p><p>'+escape(role==="eleve"&&key==="offres"?"Un plafond n’est pas un solde. Un parent gère les autorisations IA et les forfaits ne se changent pas depuis un compte élève.":h[1])+'</p>'+
   '<div class="actions">'+jump(h[2],h[3])+next+'</div>'+(role==="eleve"?"":'<p class="mini">Le brouillon est modifiable dans Discuter. Aucun renseignement du compte n’y est ajouté et rien n’est envoyé automatiquement.</p>');
 }
 function pref(scope,details){
  return panel("preferences","Profil et préférences",details+
   '<form class="account-prefs" data-account-prefs><label for="account-agenda-view">Vue par défaut de Mon Agenda</label>'+
   '<select id="account-agenda-view">'+Object.entries(views).map(([v,n])=>'<option value="'+v+'"'+(v===view(scope)?" selected":"")+'>'+n+'</option>').join("")+'</select>'+
   '<div class="actions"><button type="submit" class="primary">Enregistrer la préférence</button>'+jump(root+"/agenda","Ouvrir Mon Agenda")+'</div>'+
   '<p class="mini">Dans cet onglet seulement, pour ce profil. Un lien vers une journée ou une vue précise garde la priorité.</p><p data-account-pref-status role="status"></p></form>');
 }
 function bind(out,scope){
  const guide=out.querySelector("[data-account-guide]");
  if(guide){
   const b=guide.querySelector("[data-account-answer]"),role=guide.dataset.accountRole;
   answer(b,role==="eleve"?"rattachements":"offres",role);
   guide.addEventListener("click",ev=>{
    const button=ev.target.closest("[data-account-topic]"),key=button?.dataset.accountTopic;
    if(!Object.hasOwn(help,key))return;
    for(const n of guide.querySelectorAll("[data-account-topic]"))n.setAttribute("aria-pressed",String(n===button));
    answer(b,key,role);
   });
  }
  const form=out.querySelector("[data-account-prefs]");
  if(!form)return;
  form.addEventListener("submit",e=>{
   e.preventDefault();
   const v=form.querySelector("select").value;
   form.querySelector("[data-account-pref-status]").textContent=save(scope,v)?"Vue enregistrée : "+views[v]+".":"Impossible d’enregistrer la préférence dans cet onglet.";
  });
 }
 function focus(){
  const target=location.hash.slice(1);
  if(["session-compte","preferences","offre-compte","donnees-compte","aide-compte-lia"].includes(target))document.getElementById(target)?.focus();
 }
 return Object.freeze({view,save,nav,pref,panel,quotaTiles,lia,bind,focus});
})();
const connectedCatalogueSubject = {
 mathematiques:"Mathématiques", francais:"Français", histoire:"Histoire", geographie:"Géographie", emc:"EMC", svt:"SVT",
 "physique-chimie":"Physique-chimie", philosophie:"Philosophie", anglais:"Anglais", technologie:"Technologie",
 "arts-plastiques":"Arts plastiques", musique:"Musique", eps:"EPS", ses:"SES", sciences:"Sciences", economie:"Économie"
};
const connectedCatalogueLevel = {primaire:"Primaire",college:"Collège",seconde:"Seconde",premiere:"Première",terminale:"Terminale","cycle-2":"Cycle 2","cycle-3":"Cycle 3","cycle-4":"Cycle 4"};
function connectedCatalogueRows(data) {
 if(!data || !Array.isArray(data.notions) || !Array.isArray(data.labs) || !data.examples || typeof data.examples!=="object") {
  throw new Error("Catalogue de recette incomplet");
 }
 return {notions:data.notions.filter(row=>row.type==="notion"), games:data.notions.filter(row=>row.type==="jeu"), labs:data.labs};
}
function renderConnectedCatalogue({out,data,esc,card,button}) {
 const {notions}=connectedCatalogueRows(data);
 const titles=new Map(notions.map(n=>[n.id,n.titre]));
 const subjects=[...new Set(notions.map(n=>n.matiere))].sort((a,b)=>(connectedCatalogueSubject[a]||a).localeCompare(connectedCatalogueSubject[b]||b,"fr"));
 const levels=Object.keys(connectedCatalogueLevel).filter(level=>notions.some(n=>n.niveau===level));
 const pageSize=20;
 let page=1,selected="";
 const option=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
 const normalize=value=>String(value??"").toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 const nice=(key,labels)=>labels[key]||key;
 const p=t=>'<p>'+esc(t)+'</p>';
 const pList=list=>list.map(p).join("");
 out.innerHTML=card("Apprendre · Catalogue de référence",
  '<p>Le Worker sert un instantané de '+notions.length+' notions publiées. Deux notions disposent d’un aperçu de leçon et d’exercices : Fractions et Pythagore. Les autres fiches affichent leurs métadonnées.</p>'+
  '<form class="connected-filters" aria-label="Filtrer les notions">'+
  '<label class="module-control">Rechercher une notion <input type="search" data-cat-search placeholder="Ex. Pythagore, fractions"></label>'+
  '<label class="module-control">Matière <select data-cat-subject><option value="">Toutes les matières</option>'+
  subjects.map(x=>option(x,nice(x,connectedCatalogueSubject))).join("")+'</select></label>'+
  '<label class="module-control">Niveau <select data-cat-level><option value="">Tous les niveaux</option>'+
  levels.map(x=>option(x,nice(x,connectedCatalogueLevel))).join("")+'</select></label>'+
  '<button type="reset" class="secondary">Réinitialiser les filtres</button></form>'+
  '<p class="mini" aria-live="polite" data-cat-count></p><div data-cat-detail></div><div data-cat-results></div><div data-cat-pages></div>');
 const get=selector=>out.querySelector(selector);
 const form=get(".connected-filters"),search=get("[data-cat-search]"),subject=get("[data-cat-subject]"),level=get("[data-cat-level]");
 const detail=get("[data-cat-detail]"),results=get("[data-cat-results]"),pages=get("[data-cat-pages]"),count=get("[data-cat-count]");
 function show(focus=false){
  const words=normalize(search.value).trim().split(/\s+/).filter(Boolean);
  const hits=notions.filter(n=>(!subject.value||subject.value===n.matiere)&&(!level.value||level.value===n.niveau)&&
   words.every(w=>normalize([n.titre,n.id,nice(n.matiere,connectedCatalogueSubject),nice(n.niveau,connectedCatalogueLevel),...(n.classes||[])].join(" ")).includes(w)));
  const last=Math.max(1,Math.ceil(hits.length/pageSize));page=Math.max(1,Math.min(last,page));
  count.textContent=hits.length+" notion"+(hits.length===1?"":"s")+" sur "+notions.length+(hits.length>0&&last>1?" · Page "+page+"/"+last:"");
  results.innerHTML=hits.length?'<ul class="connected-results">'+hits.slice((page-1)*pageSize,page*pageSize).map(row=>
   '<li><button type="button" class="secondary" data-cat-id="'+esc(row.id)+'" aria-expanded="'+(row.id===selected)+'">'+esc(row.titre)+'</button>'+
   '<p class="mini">'+esc([nice(row.matiere,connectedCatalogueSubject),nice(row.niveau,connectedCatalogueLevel),data.examples[row.id]?"Aperçu de recette":""].filter(Boolean).join(" · "))+'</p></li>').join("")+'</ul>':
   '<p>Aucune notion ne correspond. Essaie un terme plus court ou enlève un filtre.</p>';
  pages.innerHTML=hits.length>pageSize?'<button type="button" class="secondary" data-cat-page="prev"'+(page===1?' disabled':'')+'>Page précédente</button> <button type="button" class="secondary" data-cat-page="next"'+(page===last?' disabled':'')+'>Page suivante</button>':"";
  if(focus)results.querySelector("button")?.focus();
 }
 function display(row){
  const ex=Object.hasOwn(data.examples,row.id)?data.examples[row.id]:null;
  const meta=[nice(row.matiere,connectedCatalogueSubject),nice(row.niveau,connectedCatalogueLevel),...(row.classes||[])].filter(Boolean).join(" · ");
  const prereq=(row.prerequis||[]).map(id=>titles.get(id)||id);
  let sample="";
  if(ex){
   sample='<p class="tag">Instantané éditorial · sans validation de devoir</p><h3>Leçon · '+esc(ex.lesson.titre)+'</h3>'+pList(ex.lesson.paragraphes)+
    '<h3>Exercices</h3>'+ex.exercises.map(x=>'<section><h4>'+esc(x.titre)+'</h4>'+p(x.question)+
     (x.choix.length?'<ul>'+x.choix.map(y=>'<li>'+esc(y)+'</li>').join("")+'</ul>':"")+
     (x.correction?'<details><summary>Voir la correction</summary>'+p(x.correction)+'</details>':"")+'</section>').join("")+
    '<h3>Défi · '+esc(ex.challenge.titre)+'</h3>'+pList(ex.challenge.histoire)+
    '<p>'+button("/maquette-parcours/parcours?notion="+encodeURIComponent(row.id),"Ouvrir la notion complète")+'</p>';
  } else sample='<p>Le contenu de la leçon et les exercices ne sont pas embarqués dans cette recette. Cette fiche présente uniquement les métadonnées publiques.</p>';
  detail.innerHTML='<section class="card" tabindex="-1" aria-label="'+esc(row.titre)+'"><h3>'+esc(row.titre)+'</h3>'+p(meta)+
   (row.niveaux?.length?p("Niveaux repères : "+row.niveaux.map(n=>nice(n,connectedCatalogueLevel)).join(", ")):"")+
   (prereq.length?p("Prérequis : "+prereq.join(", ")):"")+sample+
   '<button type="button" class="secondary" data-cat-close>Fermer la fiche</button></section>';
  detail.firstElementChild?.focus();
 }
 function resetResults() { page=1;selected="";detail.innerHTML="";show(); }
 form.addEventListener("submit",e=>e.preventDefault());
 form.addEventListener("reset",()=>setTimeout(resetResults,0));
 search.addEventListener("input",resetResults);
 subject.addEventListener("change",resetResults);
 level.addEventListener("change",resetResults);
 pages.addEventListener("click",e=>{
  const direction=e.target.closest("[data-cat-page]")?.dataset.catPage;if(!direction)return;
  page+=direction==="next"?1:-1;selected="";detail.innerHTML="";show(true);
 });
 results.addEventListener("click",e=>{
  const id=e.target.closest("[data-cat-id]")?.dataset.catId;
  const row=notions.find(n=>n.id===id);if(!row)return;
  selected=id;show();display(row);
 });
 detail.addEventListener("click",e=>{
  if(!e.target.closest("[data-cat-close]"))return;
  const id=selected;selected="";detail.innerHTML="";show();
  [...results.querySelectorAll("[data-cat-id]")].find(b=>b.dataset.catId===id)?.focus();
 });
 const notionDemandee=typeof URLSearchParams==="function"?new URLSearchParams(location.search||"").get("notion"):null;
 const arrivee=typeof notionDemandee==="string"&&/^[a-z0-9-]{1,100}$/.test(notionDemandee)?notions.find(n=>n.id===notionDemandee):null;
 if(arrivee){search.value=arrivee.titre;selected=arrivee.id;show();display(arrivee);}
 else show();
}
function renderConnectedAtelier({out,data,esc,card,button}) {
 const {games,labs}=connectedCatalogueRows(data);
 out.innerHTML=card("Atelier · Catalogue de préproduction",
  '<p>'+labs.length+' labos et '+games.length+' jeux disponibles dans la maquette.</p>'+
  button("/maquette-parcours/atelier#labs","Ouvrir les labos")+button("/maquette-parcours/atelier#jeux","Ouvrir les jeux"));
}
/* Le brouillon ne contient que les index des choix, et ne quitte jamais l’onglet. */
function renderStudentWork({host,activities,request,esc,refresh,explain,known,reviewsAvailable=true,account="enfant"}){
 const safeId=x=>typeof x==="string"&&/^[a-z0-9-]{1,70}$/i.test(x);
 const both=["famille","professeur"], origins={famille:"Famille",professeur:"Professeur"};
 const statusNames={pending:"À faire",done:"Terminés",all:"Tous"};
 const root="/maquette-parcours";
 const scope="kermiclab:maquette:"+account+":travaux:v2:";
 const sessionGet=k=>{try{return JSON.parse(sessionStorage.getItem(scope+k));}catch{return null;}};
 const sessionSet=(k,v)=>{try{sessionStorage.setItem(scope+k,JSON.stringify(v));return true;}catch{return false;}};
 const sessionRemove=k=>{try{sessionStorage.removeItem(scope+k);}catch{}};
 const idOf=x=>x.origine+":"+x.id;
 const dateHuman=day=>{
  if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))return "";
  const d=new Date(day+"T12:00:00Z");
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===day?new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(d):"";
 };
 const deadline=x=>dateHuman(x.date)?'<time datetime="'+esc(x.date)+'">'+esc(dateHuman(x.date))+'</time>':"Sans échéance";
 const grade=x=>{
  const r=x.result, n=r?.reussis??r?.meilleur;
  return Number.isInteger(n)&&Number.isInteger(r?.total)&&r.total>0&&n>=0&&n<=r.total?n+" / "+r.total:"";
 };
 const state=x=>x.done?"Terminé":x.late?"Échéance passée":!x.questions.length?"À consulter":"À faire";
 const klass=x=>x.done?"done":x.late?"late":"todo";
 const items=activities.filter(x=>safeId(x.id)&&both.includes(x.origine)).sort((a,b)=>{
  const rank=x=>x.done?3:x.late?2:x.questions.length?0:1;
  return rank(a)-rank(b)||(a.date||"9999").localeCompare(b.date||"9999")||a.title.localeCompare(b.title,"fr");
 });
 const label=(title,id,classes="secondary",attrs="")=>'<button type="button" class="'+classes+'" data-student-action="'+id+'" '+attrs+'>'+esc(title)+'</button>';
 const drafts=new Map();
 function getDraft(x){
  const k=idOf(x);
  if(drafts.has(k))return drafts.get(k);
  let d=sessionGet("brouillon:"+k);
  // A change to the set of questions invalidates the old answer indices.
  const source=JSON.stringify(x.questions.map(q=>q.slice(0,2)));
  const signature=Array.from(source).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
  if(!d||d.signature!==signature||!Array.isArray(d.answers)||d.answers.length!==x.questions.length||
    d.answers.some((v,i)=>v!==null&&(!Number.isInteger(v)||v<0||v>=x.questions[i][1].length))){
   d={signature,answers:x.questions.map(()=>null),index:0,seconds:0,opened:false};
  }
  if(!Number.isInteger(d.index)||d.index<0||d.index>=x.questions.length)d.index=0;
  if(!Number.isFinite(d.seconds)||d.seconds<0||d.seconds>7200)d.seconds=0;
  drafts.set(k,d);
  return d;
 }
 function persist(x,d){
  // The key is unique to the staged account/assignment; preserve answer choices only in this tab.
  if(!sessionSet("brouillon:"+idOf(x),d))storageAvailable=false;
 }
 let status="pending",origin="all",choice=null,view="overview",busy=false,feedback="",startedAt=0,storageAvailable=true;
 const handoff=sessionGet("remise");
 if(typeof handoff==="string"&&items.some(x=>idOf(x)===handoff&&x.done)){
  status="done";choice=handoff;feedback="Travail remis.";sessionRemove("remise");
 }
 if(!items.some(x=>!x.done)&&items.length)status="done";
 const search=typeof URLSearchParams==="function"?new URLSearchParams(location.search):null;
 const requested=search?.get("travail"), requestedOrigin=search?.get("origine");
 const fromAgenda=safeId(requested)&&both.includes(requestedOrigin)
   ?items.find(x=>x.id===requested&&x.origine===requestedOrigin):null;
 if(fromAgenda&&!choice){
  choice=idOf(fromAgenda);status=fromAgenda.done?"done":"pending";origin=fromAgenda.origine;
 }

 const filt=()=>items.filter(x=>(origin==="all"||origin===x.origine)&&(status==="all"||((status==="done")===x.done)));
 const picked=()=>filt().find(x=>idOf(x)===choice)||null;
 const icon='<svg viewBox="0 0 124 78" aria-hidden="true" focusable="false"><path d="M17 56C1 28 25 6 55 10c26 4 33-5 51 9 15 13 14 35-5 46-19 10-66 16-84-9Z" fill="#c6d9fc"/><g transform="rotate(-8 60 41)"><rect x="37" y="12" width="47" height="58" rx="8" fill="#fff"/><rect x="47" y="8" width="28" height="13" rx="5" fill="#3158ae"/><path d="M47 36h27M47 46h24m-24 10h13" stroke="#6888c5" stroke-width="2.4" stroke-linecap="round"/><circle cx="79" cy="58" r="13" fill="#276e60"/><path d="m73 58 4 4 8-8" stroke="#fff" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M19 30v10m-5-5h10M102 39v9m-4-4h9" stroke="#3b5fa6" stroke-width="1.8" stroke-linecap="round"/></svg>';
 function renderRow(x){
  const d=!x.done&&x.questions.length?getDraft(x):null;
  const n=d?.answers.filter(a=>a!==null).length||0;
  return '<li><button type="button" class="work-v2-pick" data-student-action="select" data-student-id="'+esc(idOf(x))+'"'+(idOf(x)===choice?' aria-current="true"':'')+'><span class="work-v2-pick-meta"><span class="work-v2-origin work-v2-origin--'+x.origine+'">'+origins[x.origine]+'</span><span class="work-v2-state work-v2-state--'+klass(x)+'">'+esc(state(x))+'</span></span><strong>'+esc(x.title)+'</strong><span class="work-v2-pick-date">'+(x.date?(x.late?'Échéance passée : ':'À rendre : '):"")+deadline(x)+(n?' · Brouillon '+n+'/'+x.questions.length:'')+'</span></button></li>';
 }
 const nomsNotions={fractions:"les fractions",pythagore:"le théorème de Pythagore"};
 // Après la remise : quoi revoir et où. Le détail des réponses n'existe que dans l'onglet de remise.
 function suite(x){
  const r=x.result, n=r?.reussis, total=r?.total;
  if(!Number.isInteger(n)||!Number.isInteger(total)||total<=0||n<0||n>total)return "";
  const notions=(x.notions||[]).filter(k=>/^[a-z0-9][a-z0-9-]{0,100}$/.test(k));
  const nom=k=>Object.hasOwn(nomsNotions,k)?nomsNotions[k]:"la notion";
  const liens=notions.map(k=>'<a class="secondary" href="'+root+'/parcours?notion='+encodeURIComponent(k)+'">Revoir '+esc(nom(k))+'</a> '+
   '<a class="secondary" href="'+root+'/agenda?notion='+encodeURIComponent(k)+'&amp;revision='+encodeURIComponent(nom(k))+'#ag-form">Planifier une révision</a>').join(" ");
  if(n===total)return '<div class="work-v2-next"><p>Toutes les réponses sont justes.</p>'+(liens?'<p class="work-v2-next-links">'+liens+'</p>':"")+'</div>';
  const detail=sessionGet("correction:"+idOf(x));
  const lignes=Array.isArray(detail)?detail.filter(c=>c&&typeof c.q==="string"&&typeof c.bonne==="string").slice(0,10):[];
  const reste=total-n;
  return '<div class="work-v2-next"><h5>À revoir</h5><p>'+reste+' question'+(reste>1?"s":"")+' à reprendre'+(notions.some(k=>Object.hasOwn(nomsNotions,k))?' sur '+notions.filter(k=>Object.hasOwn(nomsNotions,k)).map(k=>esc(nomsNotions[k])).join(" et "):"")+'.</p>'+
   (lignes.length?'<ol class="work-v2-correction">'+lignes.map(c=>'<li><strong>'+esc(c.q)+'</strong><p>Ta réponse : '+esc(typeof c.ta==="string"?c.ta:"Sans réponse")+'</p><p>Bonne réponse : '+esc(c.bonne)+'</p></li>').join("")+'</ol>'
    :'<p>Le détail des réponses reste dans l’onglet où le travail a été remis.</p>')+
   (liens?'<p class="work-v2-next-links">'+liens+'</p>':"")+'</div>';
 }
 function overview(x){
  if(x.done)return '<div class="work-v2-result"><h4>Travail remis</h4>'+(grade(x)?'<p><strong class="work-v2-score">'+esc(grade(x))+'</strong> bonnes réponses</p>':'<p>Score non communiqué.</p>')+
   (x.reviewed?'<p>'+esc(x.origine==="famille"?"Relu par la famille":"Relu par le professeur")+'</p>':reviewsAvailable?'<p>Pas encore de relecture signalée.</p>':'<p>La relecture n’a pas pu être vérifiée.</p>')+suite(x)+'</div>';
  if(x.late)return '<p class="work-v2-message">L’échéance est passée. Ce travail reste consultable ici, mais il n’est plus possible de le remettre dans la maquette.</p>';
  if(!x.questions.length)return '<p>Cette activité est consultable ici. Son évaluation n’est pas encore intégrée à la préproduction : aucune remise ou note n’est enregistrée.</p>'+
   (x.consigne?'<p><strong>Consigne :</strong> '+esc(x.consigne)+'</p>':'')+
   '<a class="secondary" href="'+root+'/parcours'+(x.notions?.length?'?notion='+encodeURIComponent(x.notions[0]):'#notions')+'">'+(x.notions?.length?'Revoir la première notion':'Ouvrir le catalogue des notions')+'</a>';
  const d=getDraft(x), n=d.answers.filter(v=>v!==null).length;
  return '<div class="work-v2-brief"><dl><div><dt>Questions</dt><dd>'+x.questions.length+'</dd></div><div><dt>Remise</dt><dd>Une seule</dd></div><div><dt>Réponses sauvegardées</dt><dd>'+n+' / '+x.questions.length+'</dd></div></dl><p>Tu peux revenir sur tes réponses avant la remise. Seuls le résultat et les compteurs seront transmis.</p></div>'+
   label(d.opened?"Reprendre l’évaluation":"Commencer l’évaluation","start","primary");
 }
 function journey(x,d){
  const q=x.questions[d.index], total=x.questions.length, answered=d.answers.filter(v=>v!==null).length;
  const status='<p class="work-v2-feedback" id="work-v2-feedback" role="'+(feedback.startsWith("Choisis")||feedback.startsWith("La remise n")?"alert":"status")+'">'+esc(feedback)+'</p>';
  const meter='<div class="work-v2-progress"><p>'+answered+' réponse'+(answered!==1?"s":"")+' sur '+total+'</p><progress max="'+total+'" value="'+answered+'" aria-label="Réponses renseignées"></progress></div>';
  if(view==="review")return meter+'<h4 id="work-v2-step" tabindex="-1">Relire avant de remettre</h4><p>Vérifie tes choix. Après la remise, tu ne pourras plus modifier cette évaluation.</p>'+
    '<ol class="work-v2-review">'+x.questions.map(([prompt,options],i)=>'<li><div><strong>'+esc(prompt)+'</strong><p>'+esc(options[d.answers[i]]||"Sans réponse")+'</p></div>'+label("Modifier la réponse "+(i+1),"edit","secondary",'data-index="'+i+'"'+(busy?" disabled":""))+'</li>').join("")+'</ol>'+
    '<form data-travaux-quiz="'+esc(x.id)+'" data-origine="'+x.origine+'" novalidate><div class="work-v2-step-actions">'+label("Retour aux questions","back","secondary",busy?"disabled":"")+
    '<button type="submit" class="primary"'+(busy?" disabled":"")+'>Remettre mes réponses</button></div>'+status+'</form>';
  return meter+'<form data-travaux-quiz="'+esc(x.id)+'" data-origine="'+x.origine+'" novalidate><fieldset class="work-v2-options"><legend id="work-v2-step" tabindex="-1"><span>Question '+(d.index+1)+' sur '+total+'</span>'+esc(q[0])+'</legend>'+
   q[1].map((opt,k)=>'<label><input type="radio" name="work-v2-answer" value="'+k+'"'+(d.answers[d.index]===k?" checked":"")+'><span>'+esc(opt)+'</span></label>').join("")+'</fieldset>'+status+'<div class="work-v2-step-actions">'+
   (d.index>0?label("Question précédente","previous"):"")+label("Faire une pause","pause")+
   '<button type="submit" class="primary">'+(d.index+1<total?"Question suivante":"Relire mes réponses")+'</button></div></form>';
 }
 function render(){
  const visible=filt(), shown=picked(), list=visible.map(renderRow).join(""), doneCount=items.filter(x=>x.done).length;
  const statusOpts=Object.entries(statusNames).map(([v,n])=>'<option value="'+v+'"'+(v===status?" selected":"")+'>'+esc(n)+'</option>').join("");
  const buckets=[["all","Tous les émetteurs"],...Object.entries(origins)].map(([v,n])=>'<option value="'+v+'"'+(v===origin?" selected":"")+'>'+esc(n)+'</option>').join("");
  host.innerHTML='<div class="work-v2"><div class="work-v2-intro"><div><p class="kicker">MON ESPACE DE TRAVAIL</p><p><strong>Choisis un travail, avance à ton rythme.</strong></p><p>'+items.filter(x=>!x.done&&x.questions.length).length+' à faire dans la maquette · '+doneCount+' terminé'+(doneCount!==1?"s":"")+'</p></div>'+icon+'</div>'+
   '<div class="work-v2-layout"><aside class="work-v2-queue" aria-labelledby="work-v2-list"><h3 id="work-v2-list">Mes travaux</h3><div class="work-v2-filters"><label>État <select id="work-v2-status"'+(busy?" disabled":"")+'>'+statusOpts+'</select></label><label>Origine <select id="work-v2-origin"'+(busy?" disabled":"")+'>'+buckets+'</select></label></div><p class="mini" id="work-v2-count" role="status">'+visible.length+(visible.length===1?" travail affiché":" travaux affichés")+'</p>'+(list?'<ul class="work-v2-list">'+list+'</ul>':'<p class="work-v2-empty">Aucun travail pour ces filtres.</p>')+'</aside>'+
   '<div class="work-v2-stage">'+(shown?'<header class="work-v2-stage-head"><p class="work-v2-origin work-v2-origin--'+shown.origine+'">'+origins[shown.origine]+'</p><h3 id="work-v2-title" tabindex="-1">'+esc(shown.title)+'</h3><p class="mini">'+deadline(shown)+' · '+esc(state(shown))+'</p></header>'+
   (view==="overview"||shown.done?overview(shown)+(feedback?'<p role="status" class="work-v2-feedback">'+esc(feedback)+'</p>':""):journey(shown,getDraft(shown))):'<p class="work-v2-empty">Choisis un travail dans la liste pour l’ouvrir.</p>')+
   '<p class="mini work-v2-local">'+(storageAvailable?"Ton brouillon reste dans cet onglet. Aucun résultat n’est transmis avant la remise.":"Le navigateur ne permet pas de garder le brouillon après un rechargement. Aucun résultat n’est transmis avant la remise.")+'</p></div></div></div>';
 }
 function focus(id){host.querySelector(id)?.focus();}
 function tick(d){
  if(!startedAt)return;
  d.seconds=Math.min(7200,d.seconds+Math.max(0,Math.floor((Date.now()-startedAt)/1000)));startedAt=0;
 }
 function switchTo(x){
  const old=picked();
  if(old&&!old.done&&old.questions.length){const prior=getDraft(old);tick(prior);persist(old,prior);}
  choice=x?idOf(x):null;view="overview";feedback="";startedAt=0;
 }
 function change(ev){
  const el=ev.target;if(busy)return;
  if(el.id==="work-v2-status"||el.id==="work-v2-origin"){
   const old=picked();if(old&&!old.done&&old.questions.length){const d=getDraft(old);tick(d);persist(old,d);}
   if(el.id==="work-v2-status"&&Object.hasOwn(statusNames,el.value))status=el.value;
   if(el.id==="work-v2-origin"&&(el.value==="all"||both.includes(el.value)))origin=el.value;
   switchTo(filt()[0]);render();focus("#"+el.id);return;
  }
  const x=picked();
  if(el.name==="work-v2-answer"&&x&&!x.done&&view==="question"){
   const d=getDraft(x), value=Number(el.value);
   if(Number.isInteger(value)&&value>=0&&value<x.questions[d.index][1].length){
    d.answers[d.index]=value;tick(d);startedAt=Date.now();persist(x,d);
    host.querySelector("progress").value=d.answers.filter(v=>v!==null).length;
    host.querySelector(".work-v2-progress p").textContent=host.querySelector("progress").value+" réponse(s) sur "+x.questions.length;
    const message=host.querySelector("#work-v2-feedback");if(message)message.textContent="";feedback="";
   }
  }
 }
 function click(ev){
  const b=ev.target.closest("button[data-student-action]");if(!b||busy)return;
  const a=b.dataset.studentAction;
  if(a==="select"){
   const x=filt().find(t=>idOf(t)===b.dataset.studentId);if(!x)return;
   switchTo(x);render();focus("#work-v2-title");return;
  }
  const x=picked();if(!x||x.done||!x.questions.length)return;
  const d=getDraft(x);feedback="";
  if(a==="start"){startedAt=Date.now();view="question";d.opened=true;persist(x,d);}
  else if(a==="previous"){d.index=Math.max(0,d.index-1);persist(x,d);}
  else if(a==="edit"){const i=Number(b.dataset.index);if(!Number.isInteger(i)||i<0||i>=x.questions.length)return;view="question";d.index=i;persist(x,d);}
  else if(a==="back"){view="question";persist(x,d);}
  else if(a==="pause"){tick(d);persist(x,d);view="overview";feedback="Brouillon gardé dans cet onglet. Rien n’a été remis.";}
  else return;
  render();focus(view==="overview"?"#work-v2-title":"#work-v2-step");
 }
 async function submit(ev){
  if(!ev.target.matches("form[data-travaux-quiz]"))return;
  ev.preventDefault();if(busy)return;
  const x=picked();if(!x||x.done||!x.questions.length)return;
  const d=getDraft(x);feedback="";
  if(view==="question"){
   if(d.answers[d.index]===null){
    feedback="Choisis une réponse pour continuer.";
    const live=host.querySelector("#work-v2-feedback");live.setAttribute("role","alert");live.textContent=feedback;focus('input[name="work-v2-answer"]');return;
   }
   if(d.index+1<x.questions.length)d.index++;
   else view="review";
   persist(x,d);render();focus("#work-v2-step");return;
  }
  if(view!=="review")return;
  const invalid=d.answers.indexOf(null);
  if(invalid>=0){d.index=invalid;view="question";feedback="Choisis une réponse à cette question avant de remettre.";render();focus("#work-v2-step");return;}
  tick(d);persist(x,d);
  const reussis=d.answers.reduce((n,value,i)=>n+(value===x.questions[i][2]?1:0),0);
  busy=true;feedback="Enregistrement sur la préproduction…";render();focus("#work-v2-step");
  try{
   const res=await request("/api/"+x.origine+"/resultats","PUT",{resultats:[{activite:x.id,reussis,total:x.questions.length,termine:true,dureeS:d.seconds}]});
   if(res?.enregistres!==1||(Array.isArray(res.refuses)&&res.refuses.length))throw Object.assign(new Error("confirmation-invalide"),{code:res?.refuses?.[0]?.raison||"confirmation-invalide",status:409});
  }catch(err){
   busy=false;feedback="La remise n’a pas été confirmée. "+(known[err.code]||explain(err)||"Réessaie.");render();focus("#work-v2-step");return;
  }
  busy=false;x.done=true;x.result={reussis,total:x.questions.length,termine:true};view="overview";status="done";choice=idOf(x);
  sessionSet("correction:"+choice,x.questions.map(([q,o,c],i)=>d.answers[i]===c?null:{q,ta:o[d.answers[i]]??null,bonne:o[c]}).filter(Boolean));drafts.delete(choice);sessionRemove("brouillon:"+choice);sessionSet("remise",choice);
  feedback="Travail remis.";render();focus("#work-v2-title");
  if(refresh)try{await refresh();document.getElementById("work-v2-title")?.focus();}catch{}
 }
 host.addEventListener("change",change);host.addEventListener("click",click);host.addEventListener("submit",submit);
 choice=choice|| (filt()[0]?idOf(filt()[0]):null);
 render();
 if(fromAgenda&&document.getElementById("bureau-travaux"))focus("#work-v2-title");
}
/* Activités attribuées et relectures liées aux comptes fictifs du Worker de recette. */
"use strict";
globalThis.renderConnectedWork = async function renderConnectedWork({host,who,raw,request,esc,card,refresh,explain}) {
 const list=v=>Array.isArray(v)?v:[];
 const notices={famille:"Famille",professeur:"Professeur"};
 const evaluationExtras={"accords":{"title":"Les accords dans la phrase","subject":"francais","questions":[["Quel groupe nominal est correctement accordé ?",["Des chat noir","Des chats noirs","Des chats noir"],1],["Complète : « Les feuilles ___ dans la cour. »",["tombe","tombes","tombent"],2],["Complète : « Une histoire ___ ».",["curieuse","curieux","curieuses"],0],["Dans « Les petites étoiles brillent », quel est le sujet de « brillent » ?",["petites","Les petites étoiles","brillent"],1],["Quelle phrase est correctement accordée ?",["Les fenêtres reste ouvertes.","Les fenêtre restent ouvertes.","Les fenêtres restent ouvertes."],2]]},"seismes-et-volcans":{"title":"Séismes, volcans et tectonique des plaques","subject":"svt","questions":[["Comment appelle-t-on le point en profondeur où commence la rupture lors d’un séisme ?",["Le foyer","L’épicentre","Le cratère"],0],["Qu’enregistre un sismomètre ?",["La température de la lave","Les vibrations du sol","La vitesse du vent"],1],["Comment appelle-t-on le magma qui atteint la surface ?",["Le granite","Le manteau","La lave"],2],["Où observe-t-on le plus souvent des séismes ?",["Près des limites de plaques","Seulement au centre des continents","Uniquement sous les volcans actifs"],0],["Comment appelle-t-on la zone où une plaque s’enfonce sous une autre ?",["Une zone de subduction","Un foyer sismique","Une chambre magmatique"],0]]},"arts-oeuvre-et-engagement-c4":{"title":"Arts plastiques : art, société et engagement","subject":"arts-plastiques","questions":[["Quel artiste a réalisé Guernica en 1937 ?",["Claude Monet","Pablo Picasso","Vincent van Gogh"],1],["Que dénonce Guernica à travers ses figures déformées et ses contrastes ?",["Les horreurs de la guerre","La disparition des musées","Les difficultés du sport"],0],["Laquelle de ces propositions illustre une forme d’art contemporain traitée dans la notion ?",["Uniquement un portrait à l’huile","Le cadre qui entoure un tableau","Une installation ou une performance"],2],["Pour comprendre une fresque dans l’espace public, quelle question est la plus utile ?",["Combien de vis comporte le mur ?","Comment le lieu et son public donnent-ils du sens à la fresque ?","Quelle est la taille du pinceau de l’artiste ?"],1],["Une classe veut attirer l’attention sur les déchets dans le quartier. Quel projet rend le mieux cette intention perceptible ?",["Une affiche illustrant les effets des déchets, présentée dans un lieu fréquenté","Une suite de nombres sans lien avec les déchets dans un carnet rangé","Une peinture abstraite sans lien avec le sujet, rangée après réalisation"],0]]},"tableaux-graphiques-cm":{"title":"Tableaux et graphiques","subject":"mathematiques","questions":[["Le tableau indique 3 mangues, 5 bananes et 2 ananas. Quel fruit est le plus nombreux ?",["Mangues","Bananes","Ananas"],1],["Une barre atteint la graduation 6. L’unité de l’axe vertical est le fruit. Que représente cette barre ?",["6 étals","La sixième catégorie","6 fruits"],2],["Téo relève 4 cagettes le matin et 3 l’après-midi. Combien de cagettes a-t-il relevées au total ?",["7","1","12"],0],["Les graduations sont 0, 2, 4, 6, 8. Quelle graduation vient juste après 4 ?",["5","6","8"],1],["Quelle information permet de comprendre ce qu’une barre compte ?",["Le nom et l’unité de l’axe","La couleur du cadre seule","La taille de la feuille"],0]]},"statistiques":{"title":"Les statistiques","subject":"mathematiques","questions":[["Au premier étal, 6 fruits sur 20 sont des mangues. Quelle est leur fréquence ?",["6 %","20 %","30 %"],2],["Liyana note les valeurs 4, 6 et 8. Quelle est leur moyenne ?",["6","8","18"],0],["Une série triée vaut 2, 4, 5, 9, 10. Quelle est sa médiane ?",["4","5","6"],1],["Deux étals présentent chacun 6 mangues. Le premier a 20 fruits, le second 12. Où la part de mangues est-elle la plus élevée ?",["Chez le premier","C’est égal","Chez le second"],2],["Les données viennent de deux étals, un seul samedi. Quelle conclusion est justifiée ?",["Le résultat décrit ces deux étals observés, pas tout le marché.","Cela prouve que le marché entier a toujours les mêmes proportions.","Il suffit de doubler les effectifs pour connaître tout le marché."],0]]}};
 const sujets={fractions:"Fractions",pythagore:"Théorème de Pythagore",...Object.fromEntries(Object.entries(evaluationExtras).map(([k,v])=>[k,v.title]))};
 const subjectOf={fractions:"mathematiques",pythagore:"mathematiques",...Object.fromEntries(Object.entries(evaluationExtras).map(([k,v])=>[k,v.subject]))};
 const bank={
  ...Object.fromEntries(Object.entries(evaluationExtras).map(([k,v])=>[k,v.questions])),
  fractions:[
   ["Combien valent 1/4 + 2/4 ?",["3/8","3/4","2/16"],1],
   ["Quelle fraction est égale à 1/2 ?",["2/4","1/4","2/3"],0],
   ["Quelle fraction est la plus grande ?",["1/8","3/8","5/8"],2],
   ["Combien valent les trois quarts de 12 ?",["3","8","9"],2],
   ["Comment simplifier 6/9 ?",["2/3","3/4","6/3"],0]
  ],
  pythagore:[
   ["Dans un triangle rectangle, comment appelle-t-on le côté opposé à l’angle droit ?",["La hauteur","L’hypoténuse","La médiane"],1],
   ["Un triangle est rectangle en A. Quelle égalité est vraie ?",["AB² = AC² + BC²","BC = AB + AC","BC² = AB² + AC²"],2],
   ["Les deux côtés de l’angle droit font 6 cm et 8 cm. Quelle est la longueur de l’hypoténuse ?",["10 cm","14 cm","100 cm"],0],
   ["L’hypoténuse mesure 13 cm et un côté de l’angle droit 5 cm. Quelle est la longueur de l’autre côté ?",["8 cm","12 cm","18 cm"],1],
   ["Un triangle a des côtés de 5, 12 et 13 cm. Que permet de conclure la réciproque du théorème ?",["Il est isocèle","Il est rectangle","Il est équilatéral"],1]
  ]
 };
 // Banques de consolidation familiale : une consolidation ne reprend pas les questions du devoir du professeur (PC25).
 const bankFamille={
  fractions:[
   ["Combien valent 2/5 + 1/5 ?",["3/10","3/5","2/25"],1],
   ["Quelle fraction est égale à 3/4 ?",["6/8","3/8","4/3"],0],
   ["Quelle fraction est la plus petite ?",["5/6","1/6","3/6"],1],
   ["Combien valent les deux tiers de 15 ?",["5","10","30"],1],
   ["Comment simplifier 8/12 ?",["2/3","3/4","4/8"],0]
  ],
  pythagore:[
   ["Le triangle ABC est rectangle en B. Quel côté est l’hypoténuse ?",["[AB]","[AC]","[BC]"],1],
   ["Les deux côtés de l’angle droit mesurent 3 cm et 4 cm. Quelle est la longueur de l’hypoténuse ?",["5 cm","7 cm","25 cm"],0],
   ["L’hypoténuse mesure 10 cm et un côté de l’angle droit 6 cm. Quelle est la longueur de l’autre côté ?",["4 cm","8 cm","16 cm"],1],
   ["Un triangle a des côtés de 6, 8 et 10 cm. Est-il rectangle ?",["Oui, car 6² + 8² = 10²","Non, car 6 + 8 ≠ 10","On ne peut pas savoir"],0],
   ["Un triangle a des côtés de 4, 5 et 6 cm. Que peut-on conclure ?",["Il est rectangle","Il n’est pas rectangle","Il est isocèle"],1]
  ]
 };
 const kinds={defi:"Défi",cahier:"Cahier",objectif:"Objectif",evaluation:"Évaluation"};
 const dateDuJour=new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion"}).format(new Date());
 const echeancePassee=a=>Boolean(a.echeance&&a.echeance<dateDuJour);
 const end=a=>a.echeance?' · avant le '+esc(a.echeance):"";
 const title=a=>a.parametres?.libelle||kinds[a.type]||"Travail";
 const score=r=>Number.isSafeInteger(r?.reussis)&&Number.isSafeInteger(r.total)&&r.total>0?esc(r.reussis)+"/"+esc(r.total):"Score non communiqué";
 // Ordre stable propre à chaque travail : deux travaux sur la même notion ne se ressemblent pas.
 const ordre=(id,n)=>{
  let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
  const t=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){h=Math.imul(h^(h>>>15),2246822507)>>>0;h=(h^(h>>>13))>>>0;const j=h%(i+1);[t[i],t[j]]=[t[j],t[i]];}
  return t;
 };
 // Une consolidation familiale prend sa banque propre quand elle existe ; sinon la banque commune de la notion.
 const banque=(k,origine)=>origine==="famille"&&Object.hasOwn(bankFamille,k)?bankFamille[k]:bank[k];
 const supported=(a,origine)=>{
  if (a.type!=="evaluation"||a.statut!=="active"||echeancePassee(a))return [];
  const n=a.parametres?.nbQuestions, keys=[...new Set(list(a.parametres?.notions))];
  if (!Number.isSafeInteger(n)||n<5||!keys.length||keys.some(k=>!Object.hasOwn(bank,k))||n>keys.length*5)return [];
  const pool=Array.from({length:n},(_,i)=>banque(keys[i%keys.length],origine)[Math.floor(i/keys.length)]);
  return ordre(a.id,pool.length).map(i=>pool[i]);
 };
 const family=globalThis.familyDashboard;
 const isChild=who.role==="eleve", adultOrigin={parent:"famille",prof:"professeur"}[who.role];
 if(!isChild&&!adultOrigin)return;
 let relectures=null, reviewError="";
 try{
  const data=await request("/maquette/relectures");
  if(!Array.isArray(data?.relectures))throw new Error("relectures-invalides");
  relectures=data.relectures;
 }catch(e){reviewError=explain(e);}
 const ack=(origine,activite,eleve)=>relectures?.find(r=>r.origine===origine&&r.activite===activite&&r.eleve===eleve&&r.revuLe);
 const reviewLabel=r=>'<span class="tag">Relu par '+(r.origine==="famille"?"la famille":"le professeur")+'</span>';
 const reviewWarning=relectures===null?'<p role="status">Relectures non chargées. '+esc(reviewError)+'</p>':"";
 const pending='<p data-travaux-status role="status" aria-live="polite"></p>';
 const backendError=code=>Object.assign(new Error(code),{code,status:409});
 const known={
  "quota-activites":"Le quota de travaux actifs est atteint.",
  "introuvable":"Le lien avec ce travail ou ce compte n’est plus disponible.",
  "deja-terminee":"Cette évaluation est déjà terminée sur le Worker. Actualise la page pour voir le résultat.",
  "echeance-invalide":"Choisis une échéance valide.",
  "notion-hors-profil":"Cette notion n’est pas comprise dans les matières autorisées pour ce compte.",
  "notion-hors-classe":"Cette notion ne correspond pas à la matière de la classe choisie.",
  "profil-requis":"Configure d’abord le profil professeur dans l’interface de recette actuelle.",
  "cible-invalide":"Choisis un destinataire et une notion.",
  "libelle-caracteres":"Utilise des lettres, des chiffres, des espaces ou un signe simple : apostrophe, point, tiret ou parenthèses.",
  "libelle-chiffres":"Évite les longues suites de chiffres dans l’intitulé.",
  "reponses-incompletes":"Réponds aux questions avant de remettre ton travail.",
  "travail-non-remis-ou-hors-perimetre":"Ce résultat n’est plus disponible pour la relecture.",
  "confirmation-invalide":"Le Worker n’a pas confirmé le changement."
 };
 function run(form,button,action,success,after){
  let busy=false;
  form.addEventListener("submit",async e=>{
   e.preventDefault();
   if(busy)return;
   busy=true;button.disabled=true;
   const box=form.querySelector("[data-travaux-status]");
   box.textContent="Enregistrement sur la préproduction…";
   try{
    await action(new FormData(form));
   }catch(error){
    box.textContent=known[error.code]||explain(error)||"Enregistrement non confirmé.";
    busy=false;button.disabled=false;
    return;
   }
   box.textContent=success;
   if(after){
    try{await after();}
    catch{box.textContent=success+" Actualise la page pour relire les données.";}
   }
  });
 }
 if(isChild){
  const activities=["famille","professeur"].flatMap(origine=>list(raw?.[origine]?.activites).map(a=>{
   const result=a.resultat||null;
   return {id:a.id,origine,title:title(a),date:a.echeance||"",done:result?.termine===true,late:echeancePassee(a),result,archived:a.statut==="archivee",reviewed:!!ack(origine,a.id,result?.eleve),questions:supported(a,origine),notions:[...new Set(list(a.parametres?.notions))].filter(k=>typeof k==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(k)).slice(0,8),consigne:typeof a.parametres?.consigne==="string"?a.parametres.consigne.slice(0,500):""};
  }));
  if(family){
   host.innerHTML=family.overview({parent:false,connected:true,entries:activities.map(a=>({title:a.title,end:a.date,done:a.done,archived:a.archived,origin:notices[a.origine]}))})+
    (globalThis.schoolDashboard?.familyRelation(who.scolarite)||"")+
    family.panel("famille-devoirs","Mes travaux de la famille et de la classe",'<div id="famille-moteur-eleve"></div>');
   host=host.querySelector("#famille-moteur-eleve");
  }
  await renderStudentWork({host,activities,request,esc,refresh,explain,known,account:who.account,reviewsAvailable:relectures!==null});
  family?.focusAnchor();
  return;
 }
 const source=raw?.[adultOrigin];
 const people=adultOrigin==="famille"?list(who.enfants):list(who.eleves);
 const classes=adultOrigin==="professeur"?list(who.classes):[];
 const name=e=>e.prenom||e.pseudo||e.nom||"Élève rattaché";
 const targets=[...people.map(e=>({label:name(e),cible:{[adultOrigin==="famille"?"enfantId":"eleveId"]:e.id}})),
  ...classes.map(c=>({label:"Classe : "+c.nom,cible:{classeId:c.id}}))];
 const teacherSubjects=list(who.prof?.profil?.matieres);
 const availableNotions=target=>{
  if(!target)return [];
  if(adultOrigin==="famille")return Object.entries(sujets).filter(([id])=>id!=="arts-oeuvre-et-engagement-c4");
  const targetClassId=target.cible.classeId||people.find(e=>e.id===target.cible.eleveId)?.classeId;
  const targetClass=targetClassId?classes.find(c=>c.id===targetClassId):null;
  if(targetClassId&&(!targetClass||typeof targetClass.matiere!=="string"))return [];
  return Object.entries(sujets).filter(([id])=>teacherSubjects.includes(subjectOf[id])&&(!targetClass||targetClass.matiere===subjectOf[id])&&(id!=="tableaux-graphiques-cm"||["CM1","CM2"].includes(targetClass?.niveau))&&(id!=="statistiques"||["5e","4e","3e"].includes(targetClass?.niveau))&&(id!=="arts-oeuvre-et-engagement-c4"||targetClass?.niveau==="3e"));
 };
 const writeNotions=(select,notions)=>{
  select.replaceChildren(new Option(notions.length?"Choisir…":"Aucune évaluation disponible pour ce destinataire","",true,true));
  for(const [id,title] of notions)select.add(new Option(title,id));
  select.disabled=!notions.length;
 };
 const enrol=targets.length?'<form data-travaux-attribuer><p>L’évaluation de recette contient cinq questions et s’enregistre dans les travaux du compte fictif concerné.</p>'+
  '<label class="list-search">Destinataire <select name="cible" required><option value="">Choisir…</option>'+targets.map((t,i)=>'<option value="'+i+'">'+esc(t.label)+'</option>').join("")+'</select></label>'+
  '<label class="list-search">Notion <select name="notion" required disabled><option value="">Choisis d’abord un destinataire…</option></select></label>'+
  '<label class="list-search">Intitulé (facultatif) <input name="libelle" maxlength="60"></label>'+
  '<label class="list-search">Échéance (facultative) <input name="echeance" type="date" min="'+dateDuJour+'"></label>'+
  '<button class="primary" type="submit">Attribuer l’évaluation</button>'+pending+'</form>':'<p>Aucun enfant, élève ou classe rattaché : aucune attribution possible.</p>';
 const activities=list(source?.activites);
 const results=list(source?.resultats);
 const personMap=new Map(people.map(e=>[e.id,name(e)]));
 const actions=[], reviewRows=[];
 const ordered=family?activities.filter(a=>a.enfantId?personMap.has(a.enfantId):a.famille===true||a.famille===1).sort((a,b)=>(a.statut==="archivee")-(b.statut==="archivee")||(a.echeance||"9999").localeCompare(b.echeance||"9999")):activities;
 const rows=ordered.map(a=>{
  const peopleResults=results.filter(r=>r.activite===a.id&&(!family||personMap.has(r.eleve)));
  const target=a.eleveId||a.enfantId?personMap.get(a.eleveId||a.enfantId):classes.find(c=>c.id===a.classeId)?.nom||(a.famille?"Famille rattachée":"");
  return '<li><strong>'+esc(title(a))+'</strong> <span class="mini">'+esc([kinds[a.type],target,a.statut==="archivee"?"Archivé":""].filter(Boolean).join(" · "))+end(a)+'</span>'+
   (family&&echeancePassee(a)&&a.statut==="active"&&(!peopleResults.length||peopleResults.some(r=>r.termine!==true))?'<span class="tag">Échéance passée</span>':"")+
   (peopleResults.length?'<ul class="connected-rows">'+peopleResults.map(r=>{
    const revis=ack(adultOrigin,a.id,r.eleve);
    const canReview=!who.coparent&&a.statut==="active"&&r.termine===true&&!revis&&relectures!==null&&Boolean(r.eleve);
    const i=canReview?actions.push({origine:adultOrigin,activite:a.id,eleve:r.eleve})-1:-1;
    const form=canReview?'<form data-travaux-relecture="'+i+'"><button type="submit" class="primary">Marquer comme relu</button>'+pending+'</form>':"";
    if(family&&canReview)reviewRows.push('<li><strong>'+esc(title(a))+'</strong><p>'+esc(personMap.get(r.eleve)||"Élève rattaché")+' · '+score(r)+'</p>'+form+'</li>');
    return '<li>'+esc(personMap.get(r.eleve)||"Élève rattaché")+' · '+(r.termine?'Terminé':'En cours')+' · '+score(r)+
     (revis?' '+reviewLabel(revis):canReview?(family?'<a href="#famille-relecture">À relire</a>':form):"")+'</li>';
   }).join("")+'</ul>':'<p class="mini">Aucun résultat remonté.</p>')+'</li>';
 }).join("");
 const shared=adultOrigin==="famille"?people.flatMap(e=>list(e.activitesProfesseurs).map(a=>
  '<li><strong>'+esc(title(a))+'</strong> · '+esc(name(e))+' · '+(a.resultat?.termine?'Terminé · '+score(a.resultat):'Attribué, non terminé')+'</li>')).join(""):"";
 host.innerHTML=card("Attribuer une évaluation",enrol)+
  card("Suivre les résultats",reviewWarning+(rows?'<ul class="connected-rows">'+rows+'</ul>':'<p>Aucun travail attribué.</p>'))+
  (shared?card("Travaux de classe partagés",'<p>Consultation uniquement. La relecture est réservée au professeur qui a attribué le travail.</p><ul>'+shared+'</ul>'):"");
 if(family&&adultOrigin==="famille"){
  const entries=family.parentEntries({activities,results,people,ack,title});
  const children=people.map(e=>{
   const current=entries.filter(a=>a.child===e.id&&!a.archived);
   const pending=current.filter(a=>!a.done).length;
   const done=current.length-pending;
   return {label:name(e),detail:pending+" à faire · "+done+" terminé"+(done>1?"s":"")};
  });
  host.innerHTML=family.overview({parent:true,connected:true,people:children,entries,canAssign:targets.length>0,reviewKnown:relectures!==null})+
   (Object.hasOwn(who,"scolarite")&&globalThis.schoolDashboard?schoolDashboard.adult(who.scolarite,"parent"):"")+
   family.parentAgenda(who.agendaPersonnel)+
   '<div class="family-work-grid">'+
   family.panel("famille-relecture","À relire",reviewWarning+(reviewRows.length?'<ul class="connected-rows">'+reviewRows.join("")+'</ul>':relectures===null?"":"<p>Aucune remise à relire pour le moment.</p>"))+
   family.panel("famille-attribuer","Attribuer une évaluation",enrol)+
   family.panel("famille-autorisations","Réglages et aide",'<p>Consulte ton compte et ton offre, ou ouvre le parcours 3e pour gérer l’accord IA d’une activité.</p><div class="family-actions">'+family.link("/maquette-parcours/compte","Ouvrir Mon compte")+family.link("/maquette-parcours/programme-3e","Voir le parcours 3e")+'</div>')+
   family.panel("famille-travaux","Travaux donnés par la famille",rows?'<ul class="connected-rows">'+rows+'</ul>':'<p>Aucun travail attribué.</p>')+
   family.panel("famille-classe","Travaux de classe partagés",'<p>En consultation uniquement. La relecture d’un travail de classe reste réservée au professeur qui l’a attribué.</p>'+(shared?'<ul class="connected-rows">'+shared+'</ul>':'<p>Aucun travail de classe partagé.</p>'))+'</div>';
  family.focusAnchor();
 }
 const assign=host.querySelector("[data-travaux-attribuer]");
 if(assign){
  const target=assign.elements.namedItem("cible"), notion=assign.elements.namedItem("notion");
  const submit=assign.querySelector("button");
  const getTarget=value=>value!==""&&/^\d+$/.test(value)?targets[Number(value)]:null;
  const syncOptions=()=>{
   const selected=getTarget(target.value);
   if(selected)writeNotions(notion,availableNotions(selected));
   else{
    notion.replaceChildren(new Option("Choisis d’abord un destinataire…","",true,true));
    notion.disabled=true;
   }
   submit.disabled=notion.disabled;
  };
  target.addEventListener("change",syncOptions);syncOptions();
  run(assign,submit,async data=>{
  const notion=data.get("notion"), selected=getTarget(data.get("cible")), cible=selected?.cible;
  if(!cible||!availableNotions(selected).some(([id])=>id===notion))throw backendError("cible-invalide");
  const libelle=String(data.get("libelle")||"").normalize("NFC").trim().replace(/\s+/g," ")||(notion==="arts-oeuvre-et-engagement-c4"?"Arts plastiques - Art société et engagement":"Évaluation - "+sujets[notion]), echeance=data.get("echeance");
  if(!/^[\p{L}\p{N} .'’()-]+$/u.test(libelle)||!/[\p{L}\p{N}]/u.test(libelle))throw backendError("libelle-caracteres");
  if(/\d{6,}/.test(libelle.replace(/\s/g,"")))throw backendError("libelle-chiffres");
  const response=await request("/api/"+adultOrigin+"/activites","POST",{type:"evaluation",cible,notions:[notion],libelle,nbQuestions:5,...(echeance?{echeance}:{})});
  if(typeof response?.id!=="string"||!response.id)throw backendError("confirmation-invalide");
 },"Évaluation attribuée.",refresh);
 }
 for(const form of host.querySelectorAll("[data-travaux-relecture]"))run(form,form.querySelector("button"),async()=>{
  const action=actions[Number(form.dataset.travauxRelecture)];
  const res=await request("/maquette/relectures","PUT",action);
  if(res?.origine!==action.origine||res?.activite!==action.activite||res?.eleve!==action.eleve||!res?.revuLe)
   throw backendError("confirmation-invalide");
 },"Relecture enregistrée.",refresh);
};
/* Same-origin connection to the already protected recipe personas. No production endpoint. */
const recetteConnexion=(()=>{
 "use strict";
 const marker="kermiclab:maquette:recette", path="/maquette-parcours";
 const personas={"enfant-foyer-svt-3eb-1":{"role":"eleve","label":"Inès Valombre · 3e B","niveau":"3e","foyer":true},"enfant-foyer-svt-3eb-2":{"role":"eleve","label":"Sami Belazur · 3e B","niveau":"3e","foyer":true},"parent-demo-svt-3eb-1":{"role":"parent","label":"Parent Valombre"},"parent-demo-svt-3eb-2":{"role":"parent","label":"Parent Belazur"},...{"prof-6e-a-francais":{"label":"Mila Sablefeuille · Français","role":"prof","niveau":"6e"},"prof-6e-a-histoire":{"label":"Rami Ventecime · Histoire-géographie / EMC","role":"prof","niveau":"6e"},"prof-6e-a-anglais":{"label":"Léna Brumeverte · Anglais","role":"prof","niveau":"6e"},"prof-6e-a-arts-plastiques":{"label":"Nora Corailune · Arts plastiques","role":"prof","niveau":"6e"},"prof-6e-a-musique":{"label":"Idriss Melodune · Éducation musicale","role":"prof","niveau":"6e"},"prof-6e-a-eps":{"label":"Jade Rivegrès · EPS","role":"prof","niveau":"6e"},"prof-6e-a-svt":{"label":"Sami Boisroche · SVT · Sciences en 6e","role":"prof","niveau":"6e"},"prof-6e-a-physique-chimie":{"label":"Éva Claircendre · Physique-chimie · Sciences en 6e","role":"prof","niveau":"6e"}},...{"fe-maya-p":{"role":"parent","label":"Maya Rivemer · Parent","dual":true},"fe-maya-t":{"role":"prof","label":"Maya Rivemer · Enseignant","dual":true},"fe-salome-p":{"role":"parent","label":"Salomé Passebois · Parent","dual":true},"fe-salome-t":{"role":"prof","label":"Salomé Passebois · Enseignant","dual":true},"fe-yanis-p":{"role":"parent","label":"Yanis Passebois · Parent","dual":true},"fe-yanis-t":{"role":"prof","label":"Yanis Passebois · Enseignant","dual":true},"fe-zoe-p":{"role":"parent","label":"Zoé Clairorme · Parent","dual":true},"fe-zoe-t":{"role":"prof","label":"Zoé Clairorme · Enseignant","dual":true},"fe-amir":{"role":"parent","label":"Amir Clairorme"},"fe-ilona":{"role":"prof","label":"Ilona Ormebrume"},"fe-nino":{"role":"eleve","label":"Nino Rivemer · 5e","niveau":"5e"},"fe-celia":{"role":"eleve","label":"Célia Vanelune · 5e","niveau":"5e","classOnly":true},"fe-ilan":{"role":"eleve","label":"Ilan Passebois · 5e","niveau":"5e"},"fe-eliott":{"role":"eleve","label":"Eliott Sablive · 4e","niveau":"4e","classOnly":true},"fe-lina":{"role":"eleve","label":"Lina Clairorme · 4e","niveau":"4e"},"fe-ambre":{"role":"eleve","label":"Ambre Nérivage · 4e","niveau":"4e","classOnly":true}},...{"mix-camille-p":{"role":"parent","label":"Camille Rochesaule · Parent","dual":true},"mix-camille-t":{"role":"prof","label":"Camille Rochesaule · Enseignant","dual":true},"mix-morgan-p":{"role":"parent","label":"Morgan Auberive · Parent","dual":true},"mix-morgan-t":{"role":"prof","label":"Morgan Auberive · Enseignant","dual":true},"mix-sacha":{"role":"parent","label":"Sacha Boisambre"},"mix-dorian":{"role":"prof","label":"Dorian Nacreval"},"mix-ana":{"label":"Ana Rochesaule · 5e","role":"eleve","niveau":"5e"},"mix-noa":{"label":"Noa Auberive · 5e","role":"eleve","niveau":"5e"},"mix-eden":{"label":"Éden Boisambre · 5e","role":"eleve","niveau":"5e"},"mix-milo":{"label":"Milo Rochesaule · 5e","role":"eleve","niveau":"5e"}},...{"solo-gratuit":{"role":"solo","label":"Solo témoin Gratuit"}},...{"parent-foyer-a":{"role":"parent","label":"Nadia Pollenrive","foyer":true},"parent-foyer-b":{"role":"parent","label":"Thomas Pollenrive","foyer":true,"coparent":true},"enfant-foyer-elo":{"role":"eleve","label":"Éloi Pollenrive · 5e","niveau":"5e"},"enfant-foyer-claire":{"role":"eleve","label":"Claire Pollenrive · 3e B","niveau":"3e","foyer":true},"eleve-effectif-2c9060d2-3":{"role":"eleve","label":"Aliya · 3e A","niveau":"3e","classOnly":true},"eleve-effectif-2c9060d2-4":{"role":"eleve","label":"Roxane · 3e A","niveau":"3e","classOnly":true},"eleve-effectif-2c9060d2-5":{"role":"eleve","label":"Victor Nair · 3e A","niveau":"3e","foyer":true},"eleve-effectif-2c9060d2-6":{"role":"eleve","label":"Énora · 3e A","niveau":"3e","classOnly":true},"eleve-effectif-2c9060d2-7":{"role":"eleve","label":"Kayden Nadar · 3e A","niveau":"3e","foyer":true},"eleve-effectif-2c9060d2-8":{"role":"eleve","label":"Amandine Moussajee · 3e A","niveau":"3e","foyer":true},"eleve-effectif-16b8127c-2":{"role":"eleve","label":"Marius · 4e A","niveau":"4e","classOnly":true},"eleve-effectif-16b8127c-3":{"role":"eleve","label":"Liyana Liang · 4e A","niveau":"4e","foyer":true},"eleve-effectif-16b8127c-4":{"role":"eleve","label":"Tiago · 4e A","niveau":"4e","classOnly":true},"eleve-effectif-16b8127c-5":{"role":"eleve","label":"Océane · 4e A","niveau":"4e","classOnly":true},"eleve-effectif-16b8127c-6":{"role":"eleve","label":"Rayan · 4e A","niveau":"4e","classOnly":true},"eleve-effectif-16b8127c-7":{"role":"eleve","label":"Zélie Marin · 4e A","niveau":"4e","foyer":true},"eleve-effectif-16b8127c-8":{"role":"eleve","label":"Bastien · 4e A","niveau":"4e","classOnly":true},"eleve-effectif-f749a283-4":{"role":"eleve","label":"Ilona · 4e B","niveau":"4e","classOnly":true},"eleve-effectif-f749a283-5":{"role":"eleve","label":"Yara · 4e B","niveau":"4e","classOnly":true},"eleve-effectif-f749a283-6":{"role":"eleve","label":"Liam · 4e B","niveau":"4e","classOnly":true},"eleve-effectif-f749a283-7":{"role":"eleve","label":"Dahlia · 4e B","niveau":"4e","classOnly":true},"eleve-effectif-f749a283-8":{"role":"eleve","label":"Antonin · 4e B","niveau":"4e","classOnly":true},"eleve-effectif-5544553d-2":{"role":"eleve","label":"Sélène Anselme · 5e B","niveau":"5e","foyer":true},"eleve-effectif-5544553d-3":{"role":"eleve","label":"Aurore Ferreira · 5e B","niveau":"5e","foyer":true},"eleve-effectif-5544553d-4":{"role":"eleve","label":"Dorian · 5e B","niveau":"5e","classOnly":true},"eleve-effectif-5544553d-5":{"role":"eleve","label":"Léonie Ramos · 5e B","niveau":"5e","foyer":true},"eleve-effectif-5544553d-6":{"role":"eleve","label":"Milan Ibrahim · 5e B","niveau":"5e","foyer":true},"eleve-effectif-5544553d-7":{"role":"eleve","label":"Éva · 5e B","niveau":"5e","classOnly":true},"eleve-effectif-5544553d-8":{"role":"eleve","label":"Sami González · 5e B","niveau":"5e","foyer":true},"eleve-effectif-a250653e-3":{"role":"eleve","label":"Manel · 5e A","niveau":"5e","classOnly":true},"eleve-effectif-a250653e-4":{"role":"eleve","label":"Ayden · 5e A","niveau":"5e","classOnly":true},"eleve-effectif-a250653e-5":{"role":"eleve","label":"Alix · 5e A","niveau":"5e","classOnly":true},"eleve-effectif-a250653e-6":{"role":"eleve","label":"Saël · 5e A","niveau":"5e","classOnly":true},"eleve-effectif-a250653e-7":{"role":"eleve","label":"Élina · 5e A","niveau":"5e","classOnly":true},"eleve-effectif-a250653e-8":{"role":"eleve","label":"Lyana Moussa · 5e A","niveau":"5e","foyer":true},"eleve-effectif-d4bf2f33-3":{"role":"eleve","label":"Corentin · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-d4bf2f33-4":{"role":"eleve","label":"Elsa · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-d4bf2f33-5":{"role":"eleve","label":"Anis · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-d4bf2f33-6":{"role":"eleve","label":"Iris · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-d4bf2f33-7":{"role":"eleve","label":"Léo · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-d4bf2f33-8":{"role":"eleve","label":"Jeanne · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-12c91f4c-3":{"role":"eleve","label":"Alana · Première B","niveau":"Première","classOnly":true},"eleve-effectif-12c91f4c-4":{"role":"eleve","label":"Younes · Première B","niveau":"Première","classOnly":true},"eleve-effectif-12c91f4c-5":{"role":"eleve","label":"Aya · Première B","niveau":"Première","classOnly":true},"eleve-effectif-12c91f4c-6":{"role":"eleve","label":"Clara · Première B","niveau":"Première","classOnly":true},"eleve-effectif-12c91f4c-7":{"role":"eleve","label":"Liv · Première B","niveau":"Première","classOnly":true},"eleve-effectif-12c91f4c-8":{"role":"eleve","label":"Naël · Première B","niveau":"Première","classOnly":true},"eleve-effectif-5af11f7a-6":{"role":"eleve","label":"Élise · Première A","niveau":"Première","classOnly":true},"eleve-effectif-5af11f7a-7":{"role":"eleve","label":"Noémie · Première A","niveau":"Première","classOnly":true},"eleve-effectif-5af11f7a-8":{"role":"eleve","label":"Paco · Première A","niveau":"Première","classOnly":true},"eleve-effectif-606045e5-3":{"role":"eleve","label":"Elisa · Seconde B","niveau":"Seconde","classOnly":true},"eleve-effectif-606045e5-4":{"role":"eleve","label":"Zayn Andriamanga · Seconde B","niveau":"Seconde","foyer":true},"eleve-effectif-606045e5-5":{"role":"eleve","label":"Maya · Seconde B","niveau":"Seconde","classOnly":true},"eleve-effectif-606045e5-6":{"role":"eleve","label":"Charlie · Seconde B","niveau":"Seconde","classOnly":true},"eleve-effectif-606045e5-7":{"role":"eleve","label":"Elsaïm · Seconde B","niveau":"Seconde","classOnly":true},"eleve-effectif-606045e5-8":{"role":"eleve","label":"Cassandre · Seconde B","niveau":"Seconde","classOnly":true},"eleve-effectif-0f59b9dd-6":{"role":"eleve","label":"Maélys · Seconde A","niveau":"Seconde","classOnly":true},"eleve-effectif-0f59b9dd-7":{"role":"eleve","label":"Chloé · Seconde A","niveau":"Seconde","classOnly":true},"eleve-effectif-0f59b9dd-8":{"role":"eleve","label":"Lino · Seconde A","niveau":"Seconde","classOnly":true},"eleve-effectif-ba67845c-3":{"role":"eleve","label":"Flora · Terminale B","niveau":"Terminale","classOnly":true},"eleve-effectif-ba67845c-4":{"role":"eleve","label":"Anaya · Terminale B","niveau":"Terminale","classOnly":true},"eleve-effectif-ba67845c-5":{"role":"eleve","label":"Séraphin Andriamanga · Terminale B","niveau":"Terminale","foyer":true},"eleve-effectif-ba67845c-6":{"role":"eleve","label":"Iona · Terminale B","niveau":"Terminale","classOnly":true},"eleve-effectif-ba67845c-7":{"role":"eleve","label":"Sevan · Terminale B","niveau":"Terminale","classOnly":true},"eleve-effectif-ba67845c-8":{"role":"eleve","label":"Elya · Terminale B","niveau":"Terminale","classOnly":true},"eleve-effectif-bbf5c178-5":{"role":"eleve","label":"Lison · Terminale A","niveau":"Terminale","classOnly":true},"eleve-effectif-bbf5c178-6":{"role":"eleve","label":"Maé · Terminale A","niveau":"Terminale","classOnly":true},"eleve-effectif-bbf5c178-7":{"role":"eleve","label":"Malo · Terminale A","niveau":"Terminale","classOnly":true},"eleve-effectif-bbf5c178-8":{"role":"eleve","label":"Lena · Terminale A","niveau":"Terminale","classOnly":true}},...{"eleve-extension-6e-a-1":{"role":"eleve","label":"Mina · 6e A","niveau":"6e","classOnly":true},"eleve-extension-6e-a-2":{"role":"eleve","label":"Jules · 6e A","niveau":"6e","classOnly":true},"eleve-extension-5e-a-1":{"role":"eleve","label":"Inès · 5e A","niveau":"5e","classOnly":true},"eleve-extension-5e-b-1":{"role":"eleve","label":"Sacha · 5e B","niveau":"5e","classOnly":true},"eleve-extension-4e-b-1":{"role":"eleve","label":"Yasmine Chan · 4e B","niveau":"4e","foyer":true},"eleve-extension-4e-b-2":{"role":"eleve","label":"Eden Robert · 4e B","niveau":"4e","foyer":true},"eleve-extension-3e-a-1":{"role":"eleve","label":"Milo Marin · 3e A","niveau":"3e","foyer":true},"eleve-extension-seconde-a-1":{"role":"eleve","label":"Nora · Seconde A","niveau":"Seconde","classOnly":true},"eleve-extension-seconde-a-2":{"role":"eleve","label":"Ilyan · Seconde A","niveau":"Seconde","classOnly":true},"eleve-extension-seconde-a-3":{"role":"eleve","label":"Salomé · Seconde A","niveau":"Seconde","classOnly":true},"eleve-extension-seconde-b-1":{"role":"eleve","label":"Isaac · Seconde B","niveau":"Seconde","classOnly":true},"eleve-extension-seconde-b-2":{"role":"eleve","label":"Zoé · Seconde B","niveau":"Seconde","classOnly":true},"eleve-extension-premiere-a-1":{"role":"eleve","label":"Livia · Première A","niveau":"Première","classOnly":true},"eleve-extension-premiere-a-2":{"role":"eleve","label":"Adem · Première A","niveau":"Première","classOnly":true},"eleve-extension-premiere-a-3":{"role":"eleve","label":"Axelle · Première A","niveau":"Première","classOnly":true},"eleve-extension-premiere-b-1":{"role":"eleve","label":"Elias · Première B","niveau":"Première","classOnly":true},"eleve-extension-premiere-b-2":{"role":"eleve","label":"Tess · Première B","niveau":"Première","classOnly":true},"eleve-extension-terminale-a-1":{"role":"eleve","label":"Maëlle · Terminale A","niveau":"Terminale","classOnly":true},"eleve-extension-terminale-a-2":{"role":"eleve","label":"Gabriel · Terminale A","niveau":"Terminale","classOnly":true},"eleve-extension-terminale-b-1":{"role":"eleve","label":"Sara · Terminale B","niveau":"Terminale","classOnly":true},"eleve-extension-terminale-b-2":{"role":"eleve","label":"Nils · Terminale B","niveau":"Terminale","classOnly":true}},...{"parent-prof-p":{"role":"parent","label":"Parent et Professeur · Famille","dual":true},"parent-prof-t":{"role":"prof","label":"Parent et Professeur · Enseigner","dual":true},"solo-base":{"role":"solo","label":"Solo sans IA · Robin"},"solo-ia":{"role":"solo","label":"Solo avec IA · Alex"},"enfant-mix-famille":{"role":"eleve","label":"Maë · Foyer Parent + Enseignant","niveau":"5e"},"eleve-mix-classe":{"role":"eleve","label":"Lou · Classe du double profil","niveau":"4e","classOnly":true}},enfant:{role:"eleve",label:"Enfant-élève"},parent:{role:"parent",label:"Parent"},professeur:{role:"prof",label:"Professeur"},solo:{role:"solo",label:"Solo"},"enfant-lina":{role:"eleve",label:"Lina · 5e",niveau:"5e"},"enfant-noe":{role:"eleve",label:"Noé · 4e",niveau:"4e"},"prof-soutien":{role:"prof",label:"Professeur de soutien"},...{"eleve-cp-1":{"role":"eleve","label":"Anouk · CP","classOnly":true,"niveau":"CP"},"eleve-cp-2":{"role":"eleve","label":"Samy · CP","classOnly":true,"niveau":"CP"},"eleve-ce1-1":{"role":"eleve","label":"Iris · CE1","classOnly":true,"niveau":"CE1"},"eleve-ce1-2":{"role":"eleve","label":"Nino · CE1","classOnly":true,"niveau":"CE1"},"eleve-ce2-1":{"role":"eleve","label":"Maya · CE2","classOnly":true,"niveau":"CE2"},"eleve-ce2-2":{"role":"eleve","label":"Elio · CE2","classOnly":true,"niveau":"CE2"},"eleve-cm1-1":{"role":"eleve","label":"Nina Aden · CM1","niveau":"CM1","foyer":true},"eleve-cm1-2":{"role":"eleve","label":"Téo Liang · CM1","niveau":"CM1","foyer":true},"eleve-cm2-1":{"role":"eleve","label":"Lola · CM2","classOnly":true,"niveau":"CM2"},"eleve-cm2-2":{"role":"eleve","label":"Yanis · CM2","classOnly":true,"niveau":"CM2"},"prof-cp":{"role":"prof","label":"Professeur de CP · Primaire"},"prof-ce1":{"role":"prof","label":"Professeur de CE1 · Primaire"},"prof-ce2":{"role":"prof","label":"Professeur de CE2 · Primaire"},"prof-cm1":{"role":"prof","label":"Professeur de CM1 · Primaire"},"prof-cm2":{"role":"prof","label":"Professeur de CM2 · Primaire"},"prof-college-francais":{"role":"prof","label":"Français · Collège"},"prof-college-histoire-geo":{"role":"prof","label":"Histoire-géo · Collège"},"prof-college-anglais":{"role":"prof","label":"Anglais · Collège"},"prof-college-svt":{"role":"prof","label":"SVT · Collège"},"prof-college-physique-chimie":{"role":"prof","label":"Physique-chimie · Collège"},"prof-college-technologie":{"role":"prof","label":"Technologie · Collège"},"prof-college-arts":{"role":"prof","label":"Arts plastiques · Collège"},"prof-college-eps":{"role":"prof","label":"EPS · Collège"},"eleve-seconde-1":{"role":"eleve","label":"Aïna · Seconde","classOnly":true,"niveau":"Seconde"},"eleve-seconde-2":{"role":"eleve","label":"Malik · Seconde","classOnly":true,"niveau":"Seconde"},"eleve-premiere-1":{"role":"eleve","label":"Sofia · Première","classOnly":true,"niveau":"Première"},"eleve-premiere-2":{"role":"eleve","label":"Noam · Première","classOnly":true,"niveau":"Première"},"eleve-terminale-1":{"role":"eleve","label":"Léa · Terminale","classOnly":true,"niveau":"Terminale"},"eleve-terminale-2":{"role":"eleve","label":"Ismaël · Terminale","classOnly":true,"niveau":"Terminale"},"prof-lycee-maths":{"role":"prof","label":"Maths · Lycée"},"prof-lycee-francais":{"role":"prof","label":"Français · Lycée"},"prof-lycee-histoire-geo":{"role":"prof","label":"Histoire-géo · Lycée"},"prof-lycee-anglais":{"role":"prof","label":"Anglais · Lycée"},"prof-lycee-svt":{"role":"prof","label":"SVT · Lycée"},"prof-lycee-physique-chimie":{"role":"prof","label":"Physique-chimie · Lycée"},"prof-lycee-ses":{"role":"prof","label":"SES · Lycée"},"prof-lycee-philosophie":{"role":"prof","label":"Philosophie · Lycée"}}};Object.assign(personas,{"parent":{"role":"parent","label":"Parent 1"},"parent-foyer-generique-2":{"role":"parent","label":"Parent 2","coparent":true},"enfant":{"role":"eleve","label":"Enfant 1 · 3e","niveau":"3e","foyer":true},"enfant-noe":{"role":"eleve","label":"Enfant 2 · 4e","niveau":"4e","foyer":true},"enfant-lina":{"role":"eleve","label":"Enfant 3 · 5e","niveau":"5e","foyer":true},"eleve-extension-6e-a-1":{"role":"eleve","label":"Enfant 4 · 6e A","niveau":"6e","foyer":true}});(()=>{const d={"students":[["fe-eliott","00a14865-f9f1-4b2f-a6ee-c8b7645e01b9","Eliott Sablive M'Baye","M'Baye","4e"],["eleve-effectif-16b8127c-2","01adbf79-ca26-4659-a5cb-dfda4716f407","Marius N'Goma","N'Goma","4e"],["eleve-extension-seconde-b-2","0504d0e7-5bbd-4209-aed5-4af965f1d2e2","Zoé Haddad","Haddad","seconde"],["eleve-effectif-16b8127c-5","0549fa55-a40e-4d6d-a51e-a0ffe2798edf","Océane Anselme","Anselme","4e"],["eleve-effectif-2c9060d2-8","06596bf0-2334-4201-a018-569424a2e649","Amandine Moussajee","Moussajee","3e"],["eleve-effectif-ba67845c-3","06b2e451-7696-4905-a7be-0f6ef6a2f65e","Flora Ah-Kiem","Ah-Kiem","terminale"],["eleve-extension-premiere-a-3","0bde1111-096c-4624-ae4c-1cabad3c4ae5","Axelle Payet","Payet","premiere"],["eleve-mix-classe","0e2abbc4-d50f-49df-ae4b-bf216bcfe837","Lou Dorval","Dorval","4e"],["eleve-seconde-1","1013ee01-a3cc-457d-ac9d-e846811ddcb8","Aïna Boyer","Boyer","seconde"],["eleve-effectif-12c91f4c-6","10977b8d-37da-4572-a8f6-a17e432601e1","Clara Martins","Martins","premiere"],["eleve-terminale-1","10b16324-cb52-45b2-a30f-f6d0efbc1bed","Léa Mariani","Mariani","terminale"],["eleve-effectif-2c9060d2-5","149b3666-60cf-4264-a179-201614cae23f","Victor Nair","Nair","3e"],["enfant-lina","186167bc-db9b-4c3c-946e-6f7b9f272b2c","Enfant 3","Parent","5e"],["eleve-effectif-606045e5-5","18beb045-1d8f-4d2e-a125-8d7101d4f3ec","Maya Valmont","Valmont","seconde"],["eleve-effectif-a250653e-5","1cdaacbc-a5d5-4807-a5d3-8ecf0b328a8c","Alix Barrett-Barrett","Barrett-Barrett","5e"],["eleve-ce1-2","1fd3e5f5-480d-4966-ac60-9552ae5b3489","Nino Haddad","Haddad","CE1"],["eleve-effectif-16b8127c-7","2014afbe-2ca1-46d8-aac2-81d9cc069484","Zélie Marin","Marin","4e"],["eleve-effectif-a250653e-8","24b073de-47bd-4cab-a2de-0a8bd17cf944","Lyana Moussa","Moussa","5e"],["eleve-effectif-a250653e-4","27b3f5ea-6545-4d63-a6c6-78eabe1e1ec0","Ayden Meriç","Meriç","5e"],["fe-ilan","289e4cd9-e986-44a6-a196-6e5ea03bef6a","Ilan Passebois","Passebois","5e"],["eleve-terminale-2","2a424891-eedb-4c76-ad84-d55ea8446d21","Ismaël Ferreira","Ferreira","terminale"],["eleve-effectif-16b8127c-8","30c2747b-9252-4225-a60d-aeb5fa3a098f","Bastien Barrett-Leong","Barrett-Leong","4e"],["eleve-effectif-ba67845c-7","33340c98-0ba7-4eb3-ab57-b845ae0089ef","Sevan Robert","Robert","terminale"],["eleve-cp-1","35371b9d-38f6-48ee-a418-865e98f04a27","Anouk Cissé","Cissé","CP"],["eleve-effectif-bbf5c178-8","35600aba-514c-4522-ac5c-627a5c73dc90","Lena Chan","Chan","terminale"],["eleve-extension-4e-b-2","36598891-a7f6-4020-a442-f971ce8361e2","Eden Robert","Robert","4e"],["eleve-effectif-5af11f7a-8","3a956659-09b7-42af-a7a8-f9ea6a0a0fe4","Paco Patel","Patel","premiere"],["eleve-effectif-5544553d-3","3e5f38f6-5f7a-4417-aed8-4c8092231179","Aurore Ferreira","Ferreira","5e"],["eleve-effectif-5af11f7a-7","41d06f51-c694-40fc-a4b9-6a5a8bf6068d","Noémie Okafor","Okafor","premiere"],["enfant","448e726d-4c48-450e-ba67-86d5422472a1","Enfant 1","Parent","3e"],["eleve-effectif-bbf5c178-6","458d2235-9231-428b-a4a2-6851acb5d545","Maé Roy","Roy","terminale"],["eleve-effectif-f749a283-4","489fbdfa-cb97-4fd6-adb3-f2ff1e824f0c","Ilona Morel","Morel","4e"],["eleve-extension-terminale-b-1","4a1c074b-ab0f-4e22-a869-83218420bed0","Sara Diallo","Diallo","terminale"],["mix-eden","4a84dca9-a6a9-4173-a032-d65802582114","Éden Boisambre","Boisambre","5e"],["eleve-effectif-12c91f4c-7","511143e8-acc1-4f6e-a636-ab67921edc61","Liv Rahmani","Rahmani","premiere"],["eleve-extension-6e-a-2","5263ef8e-3b00-46b8-a3bc-bc81ed276776","Jules Suzuki","Suzuki","6e"],["eleve-premiere-2","530f1c20-7d1f-4146-a3c9-71885c69f3a9","Noam Kouadio","Kouadio","premiere"],["eleve-effectif-bbf5c178-5","54440b16-28f0-4d31-aba2-1633b8b3f398","Lison Leong","Leong","terminale"],["eleve-effectif-606045e5-4","56b681fd-0f96-42c9-a2be-ccbfe447b4af","Zayn Andriamanga","Andriamanga","seconde"],["eleve-effectif-2c9060d2-7","58b9b475-b9e8-4a89-a333-48f84b81e047","Kayden Nadar","Nadar","3e"],["eleve-extension-seconde-a-1","5c85c7d0-c60e-4262-a702-2a45dc5a823c","Nora Velayoudom","Velayoudom","seconde"],["eleve-ce1-1","5d063f87-510b-4e0e-a978-819366ec18b4","Iris Rivière","Rivière","CE1"],["eleve-cm1-2","6084bcbf-df79-4d3b-a096-0c09ed4c956c","Téo Liang","Liang","CM1"],["eleve-ce2-2","661c5d59-5dd8-4962-a278-e75446780961","Elio Patel","Patel","CE2"],["eleve-extension-terminale-b-2","6730545e-8453-4a76-afbc-3a712c55a4eb","Nils Hafiz","Hafiz","terminale"],["mix-milo","675528ea-329a-4b38-a3bb-ee2bdd60666f","Milo Rochesaule","Rochesaule","5e"],["eleve-effectif-ba67845c-6","6781937d-b1fd-403d-a18b-4eb678428604","Iona Cissé","Cissé","terminale"],["eleve-effectif-2c9060d2-4","68ab91ec-08b6-4f55-a8fd-dea5155177e8","Roxane Salim","Salim","3e"],["eleve-effectif-d4bf2f33-6","6c1740df-b334-4c8c-a5a7-732c34f92098","Iris Bachelier","Bachelier","6e"],["eleve-premiere-1","6d3ec102-bf4e-4bde-a60e-a609673481e0","Sofia Mendez","Mendez","premiere"],["mix-noa","6e3233ab-8026-4b0d-a1f5-b298cfea9acc","Noa Auberive","Auberive","5e"],["eleve-effectif-5544553d-2","74117dd9-8a63-473a-aa89-63f7000356f6","Sélène Anselme","Anselme","5e"],["enfant-mix-famille","776f122f-0e2e-4b08-acf0-63a6dfb7b758","Maë Srinivasan","Srinivasan","5e"],["eleve-effectif-d4bf2f33-5","7776b121-1758-4b45-a3b3-321d572161d9","Anis Barrett","Barrett","6e"],["enfant-noe","78781334-4646-4494-9948-890dbff4505a","Enfant 2","Parent","4e"],["eleve-effectif-5544553d-7","79bcf7f9-8d4a-4458-a157-d5e28118fc84","Éva Daoud","Daoud","5e"],["eleve-effectif-bbf5c178-7","7a4454b6-c3b6-48b6-ac56-3e4054093f8b","Malo Tung","Tung","terminale"],["eleve-extension-premiere-a-2","8041fa9a-9cbf-4b33-ad50-83cfd1ab2c29","Adem Leong","Leong","premiere"],["eleve-cm2-2","81d09c04-4e19-4fc5-a7ae-f987f0b6ecbf","Yanis Nkomo","Nkomo","CM2"],["eleve-effectif-ba67845c-4","823cb6b2-ac3c-4e9a-a5a6-e496b4a34328","Anaya Vo","Vo","terminale"],["eleve-effectif-606045e5-6","8625c03a-55f8-41cc-a150-0f8439a08fa7","Charlie El Mansouri","El Mansouri","seconde"],["eleve-effectif-f749a283-6","8c626ad7-a2e4-482c-a2d9-92623a6fbfea","Liam Lavergne","Lavergne","4e"],["fe-nino","8c981cbf-6468-4098-a9ae-344640b32718","Nino Rivemer","Rivemer","5e"],["eleve-effectif-2c9060d2-6","8d0986f7-f8b9-4550-a2fa-89dacc752484","Énora Sow","Sow","3e"],["eleve-effectif-12c91f4c-3","8f1bfd8b-3108-4e8d-abe0-4cf845287e15","Alana Chan","Chan","premiere"],["eleve-effectif-12c91f4c-4","8f831e0e-9148-4526-afb0-4e9db6607f33","Younes Cherif","Cherif","premiere"],["eleve-effectif-0f59b9dd-6","903bacb7-1ad5-400c-a397-672a37e78b62","Maélys Laurent","Laurent","seconde"],["eleve-effectif-5544553d-6","9180413d-11d5-4f0e-a297-dcba9eb29b3f","Milan Ibrahim","Ibrahim","5e"],["fe-ambre","918f8d22-25a6-45e9-a019-fd373aeecb91","Ambre Nérivage Bachelier","Bachelier","4e"],["eleve-effectif-16b8127c-6","92c89592-6cd1-49d4-a502-6fe6a7cd330a","Rayan Boukari-Boukari","Boukari-Boukari","4e"],["eleve-effectif-a250653e-3","963fc66a-2fe6-4843-ad66-dc696f87262e","Manel Teixeira","Teixeira","5e"],["eleve-effectif-0f59b9dd-7","97a2ab8a-2bc9-45db-ac7c-bf91433be1d9","Chloé Bensaïd","Bensaïd","seconde"],["eleve-effectif-5544553d-4","98ce6e24-f4c7-404f-a618-0f734fcbc439","Dorian Konaté","Konaté","5e"],["fe-celia","9b0ab0b5-1e85-4b94-a0bd-89ce71ed2133","Célia Vanelune Tung","Tung","5e"],["eleve-effectif-d4bf2f33-7","a016f2de-986e-445d-afbb-305d4059f88b","Léo Nguyen","Nguyen","6e"],["eleve-extension-4e-b-1","a0655f76-4ef5-4314-a1e7-7d45bf0d9f11","Yasmine Chan","Chan","4e"],["eleve-effectif-0f59b9dd-8","a17225f5-88bb-4685-a25a-e3635b017ed5","Lino González","González","seconde"],["eleve-effectif-5544553d-5","a5affded-05c9-47ac-a4fe-df30ff2ce39d","Léonie Ramos","Ramos","5e"],["eleve-effectif-d4bf2f33-4","a5d54e20-5665-45bc-a022-0cefa6ae4c64","Elsa Payet","Payet","6e"],["eleve-effectif-a250653e-7","a8969167-6fca-4cda-a0c1-f7c566c5a7f8","Élina Samson","Samson","5e"],["eleve-effectif-12c91f4c-8","a90ab78c-6a1a-4b96-a1a5-979a2acd103d","Naël M'Baye","M'Baye","premiere"],["eleve-extension-premiere-a-1","aadf8ddb-7953-40a2-a4e6-e6dd473b1804","Livia Ramassamy","Ramassamy","premiere"],["eleve-effectif-ba67845c-8","abed3889-2e94-4dc0-a86f-86442648eaea","Elya Anselme","Anselme","terminale"],["eleve-extension-premiere-b-2","ad499e9e-7cad-47de-a495-46f53d61a622","Tess Ferreira","Ferreira","premiere"],["eleve-extension-premiere-b-1","b2c78bbe-6ef8-4463-a01a-b7a48fd3f886","Elias George","George","premiere"],["eleve-effectif-606045e5-7","b3df66bc-8095-498b-ab7e-651b53d7977b","Elsaïm Santos","Santos","seconde"],["eleve-effectif-606045e5-3","b88f8876-ad02-4e4b-a293-8efdfb56fbb6","Elisa Delaunay","Delaunay","seconde"],["eleve-cm2-1","b9216715-e3aa-4985-a637-c18460cbd4e0","Lola Lebreton","Lebreton","CM2"],["eleve-effectif-d4bf2f33-3","bbb74d93-9154-4e42-a786-4c10bcd3d175","Corentin Robert","Robert","6e"],["eleve-effectif-f749a283-8","bec9840a-a8da-44d7-ac32-ecb9ddca374c","Antonin Devi","Devi","4e"],["eleve-effectif-16b8127c-4","c033105f-3ebb-4905-a894-25ca64f9e5e5","Tiago Jaffar","Jaffar","4e"],["mix-ana","c2888cdf-b359-483d-ac19-8c6a1aacf3f2","Ana Rochesaule","Rochesaule","5e"],["eleve-cp-2","c569d648-2e69-4554-ae86-c1e05695a761","Samy Tung","Tung","CP"],["eleve-seconde-2","c6705bbc-8d1b-42e7-a622-91d04b58cc7c","Malik Chow","Chow","seconde"],["eleve-effectif-f749a283-7","c7729328-b9be-49e6-aacf-f10959bb787b","Dahlia Benali","Benali","4e"],["fe-lina","c8b505c4-5965-41a9-acc0-50444ac0e835","Lina Clairorme","Clairorme","4e"],["eleve-effectif-2c9060d2-3","c8c84136-a012-4334-a5d8-9f73a8e9d15d","Aliya Mahé","Mahé","3e"],["eleve-extension-terminale-a-2","cea581e3-f428-4f80-afc1-43a729333848","Gabriel Picard","Picard","terminale"],["enfant-foyer-claire","d18d8ccd-e720-47b1-a500-ddf7f240f86d","Claire Pollenrive","Pollenrive","3e"],["eleve-extension-6e-a-1","d38f606c-5796-47b4-a088-9649f6114b44","Enfant 4","Parent","6e"],["eleve-effectif-606045e5-8","d468dc55-2b87-4942-a706-48d4bc2b5448","Cassandre Yi","Yi","seconde"],["eleve-effectif-d4bf2f33-8","d60ecf67-3fdb-433c-a783-206b022ee735","Jeanne Mariani","Mariani","6e"],["eleve-extension-seconde-b-1","d8468d1b-0c50-4dd9-a5dd-6956897b19cd","Isaac Cabral","Cabral","seconde"],["eleve-extension-5e-a-1","d987e14a-cc7f-4917-a912-c1e2e9ca8bf7","Inès Perera","Perera","5e"],["enfant-foyer-elo","e378f0b4-9681-4808-aabf-bd0e9d7b73ce","Éloi Pollenrive","Pollenrive","5e"],["eleve-effectif-f749a283-5","e3807d00-148f-46d6-a972-88e0028deb78","Yara Cissé","Cissé","4e"],["eleve-extension-terminale-a-1","e3bf38d2-e923-48cd-a6af-38edae8cd2be","Maëlle Kaya","Kaya","terminale"],["eleve-ce2-1","e53b25f2-d9b9-4bd6-a432-76a83ef48c0b","Maya Hoarau","Hoarau","CE2"],["eleve-extension-seconde-a-3","e7638665-2d64-4c6f-ab21-e8d2ffe99db4","Salomé Boukari","Boukari","seconde"],["eleve-effectif-16b8127c-3","e9570a68-1bfb-4878-aa8e-1c081e10b181","Liyana Liang","Liang","4e"],["eleve-extension-seconde-a-2","ec2ee706-4811-465f-ac3d-af51b31a4c48","Ilyan Bello","Bello","seconde"],["eleve-effectif-a250653e-6","ee3d6fdf-745f-495f-ac97-4c355e21cc4d","Saël Bandara","Bandara","5e"],["eleve-effectif-5af11f7a-6","f1e53394-a59a-459b-a2ba-1cdb33aeeb10","Élise Santos-Santos","Santos-Santos","premiere"],["eleve-effectif-5544553d-8","f5b8d87a-8fcc-48d0-a0fb-736e0e6f0c71","Sami González","González","5e"],["eleve-extension-3e-a-1","f7e831cf-86b1-4682-a5fa-c32b0f01b1f2","Milo Marin","Marin","3e"],["eleve-effectif-ba67845c-5","fdad5441-1f46-4906-afaa-d61752143805","Séraphin Andriamanga","Andriamanga","terminale"],["eleve-extension-5e-b-1","fe9959fb-4ac2-4f82-ae5e-0355ed292355","Sacha Haïk","Haïk","5e"],["eleve-cm1-1","fef32779-179f-4da2-ac27-918f4e3ee0df","Nina Aden","Aden","CM1"],["eleve-effectif-12c91f4c-5","ff541c1d-4858-4a13-ab76-9b7c19f98bda","Aya Rivière","Rivière","premiere"]],"parents":[["parent-demo-8a1ca40e-1","36c1f7f7-044f-43e1-a375-184e86a4e66c","Sana Tung","Tung"],["parent-demo-8a1ca40e-2","e5f4d480-5381-4f6a-a917-c1c02d1e7e2a","Shana Tung","Tung"],["parent-demo-f8a21163-1","abbf62f2-f03f-49f5-a4a1-28fe259d5ba5","Camille Ferreira","Ferreira"],["parent-demo-f8a21163-2","6eb580a9-6372-458b-a08f-f085a309dff4","Shana Gomes","Gomes"],["parent-demo-b11261c9-1","5f232c52-7d2f-46d1-afae-6052b4833170","Sana Anselme","Anselme"],["parent-demo-b11261c9-2","c7d3c1f3-7cdf-411c-ad1f-63b37a5c4b0d","Sacha Alves","Alves"],["parent-demo-a047eb55-1","c7a2b939-4ac1-428d-a6dc-8d609f01af37","Louise Chan","Chan"],["parent-demo-a047eb55-2","38a72955-5335-4268-aa4c-067caa88c85b","Inès Chan","Chan"],["parent-demo-f6a9f3fd-1","6a48a490-77ce-49f9-af5b-c31c40c7eca5","Éva Robert","Robert"],["parent-demo-f6a9f3fd-2","304236c6-5eb3-4503-a14f-d332b81431ee","Kévin Singh","Singh"],["parent-demo-a43ba1a4-1","ad48629a-a50b-4fd5-a2cf-cd129f415afe","Adèle Cissé","Cissé"],["parent-demo-a43ba1a4-2","b70e301c-f383-4972-a6ca-e06238c55a67","Aya Ramananjato","Ramananjato"],["parent-demo-90d9e2d2-1","de991c02-415c-4e25-a367-449ebc70aa2f","Aya Andriamanga","Andriamanga"],["parent-demo-90d9e2d2-2","4c449431-61fd-4dcb-a476-19abe01cf4aa","Monia Andriamanga","Andriamanga"],["parent-demo-136434a8-1","82a88b73-274d-4b52-ad2a-cf4c487ab5ab","Sonia Mariani","Mariani"],["parent-demo-136434a8-2","c4d29a3a-a7b2-421d-ad8c-1f1d2e10553c","Yuna Chane-Teng","Chane-Teng"],["parent-demo-4c4f8cbd-1","e3fc3dd5-3f4d-447d-a6e5-697a20e78ac7","Maya González","González"],["parent-demo-4c4f8cbd-2","9810c29e-0eed-435f-ad04-dec78b816aa5","Camille Durand","Durand"],["parent-demo-16ea1364-1","b701686b-9c2f-4fd1-a023-d05b62d1e138","Kévin Rivière","Rivière"],["parent-demo-16ea1364-2","50aa680d-b601-4483-a54d-d5bc264c0bbb","Adèle Rivière","Rivière"],["parent-demo-e10eade4-1","38f957df-e11e-43c4-a69a-2c5243943983","Camille Liang","Liang"],["parent-demo-e10eade4-2","7f35d9bf-0997-4576-ab03-bff5cabfbccb","Céleste Aït-Mansour","Aït-Mansour"],["parent-demo-7af2597c-1","0a0482f2-75a9-496a-a8b2-9a8294634d0b","Inès Marin","Marin"],["parent-demo-7af2597c-2","7cefab65-bf6d-46ab-aae1-5dd39251b8ef","Louise Fernandes","Fernandes"],["parent-demo-7c771778-1","bb7603f1-f456-4178-a532-39b545beb2e7","Sana Haddad","Haddad"],["parent-demo-7c771778-2","5b961e7d-2b38-4449-a0aa-4ce28352f876","Monia Haddad","Haddad"],["parent-demo-b9a13292-1","f5dd979d-684a-4b58-ae30-7d050608f673","Naël Patel","Patel"],["parent-demo-b9a13292-2","0ba606bf-5cc8-43ac-a314-fd1ae22665c5","Louise Nour","Nour"],["parent-demo-ad8ff607-1","a9ba7f6d-b001-4aa3-ad82-505f3c700d5b","Milan M'Baye","M'Baye"],["parent-demo-ad8ff607-2","4bf60ffd-2547-429b-a5f6-ba6949030936","Adèle Zhou","Zhou"],["parent-demo-32dfa386-1","20a62f94-9b35-452f-abe5-914adb7a89e4","Aya Bachelier","Bachelier"],["parent-demo-32dfa386-2","0f9d4da7-7d4e-40aa-a146-1f6dddfcaaf5","Monia Bachelier","Bachelier"],["parent-demo-be5fe626-1","08ca7499-2fc6-4813-a686-9c3d528ff227","Rayane Payet","Payet"],["parent-demo-be5fe626-2","20feb20c-049f-419d-a1e8-0748b10480ed","Inès Louis","Louis"],["parent-demo-9012f49f-1","f9bf695b-9bc5-4e5e-aa33-8f15c303127d","Yanis Leong","Leong"],["parent-demo-9012f49f-2","08eeb8b2-8f90-42ec-a0dc-eb24f950aaeb","Éva Suleiman","Suleiman"],["parent-demo-fbb6b8c2-1","3ffd941c-64bb-4ab5-aa02-fff1b7ee5828","Monia Moussa","Moussa"],["parent-demo-fbb6b8c2-2","790db48c-de55-446e-af93-e6893c5a7c15","Adèle Moussa","Moussa"],["parent-demo-8e573da9-1","8f74cd20-2d13-4f19-a378-951bb3a31068","Naël Ramos","Ramos"],["parent-demo-ad658f32-1","07479140-da47-46da-a642-ea51389ca083","Céleste Delaunay","Delaunay"],["parent-demo-6184ace7-1","0d4e77fc-7e72-437a-ad48-8f471fc3c36f","Robin Nadar","Nadar"],["parent-demo-3b05e3d0-1","6bb490a5-6ffb-4460-af79-1e0572af8ad1","Sonia Rahmani","Rahmani"],["parent-demo-350408a7-1","b79f6f3a-a217-49af-a7be-378d13b41b1f","Yanis Vo","Vo"],["parent-demo-b09f59a4-1","1b368dc3-66fc-452e-aebf-3f5085b1377e","Camille Ah-Kiem","Ah-Kiem"],["parent-demo-69be374e-1","9c2931ca-308b-46e2-a9cb-ce493b2046e9","Sacha Velayoudom","Velayoudom"],["parent-demo-95241c3c-1","1126652f-41e9-4889-aa8a-a8e6094346ab","Naël Valmont","Valmont"],["parent-demo-f9717ec6-1","4d9a67d2-f0ac-44f5-a842-5c50f184f985","Yuna Boukari","Boukari"],["parent-demo-132729e5-1","97979cc9-6e9a-4a98-a02c-2a7afa1c07c0","Esteban Dorval","Dorval"],["parent-demo-17825b98-1","2a378d17-620d-49c7-a72f-4c2bfe6d23bf","Téo Chow","Chow"],["parent-demo-7e46e947-1","ca1b8eb7-947a-4583-a431-d52e057fa4cb","Yuna Ibrahim","Ibrahim"],["parent-demo-e894f3ad-1","6a8e9b0b-3ff4-49fd-ad2f-dcfd6759827e","Louise Laurent","Laurent"],["parent-demo-ea211c91-1","0c30dea3-1748-47be-a615-cfcfe1e63182","Rayane Samson","Samson"],["parent-demo-b625ec8b-1","5a05fb7c-c674-499d-ae07-778ee769ebef","Naël Daoud","Daoud"],["parent-demo-d5d17b77-1","66bccaaf-5a5f-46ad-a22f-2356c0b9df31","Léonie Picard","Picard"],["parent-demo-3b647cc2-1","bfb07806-34de-4d8f-aba0-5d86cda0bb6c","Éva Suzuki","Suzuki"],["parent-demo-c5f08b27-1","d58174cb-4244-4852-a314-b6b38cf0163e","Naël Ramassamy","Ramassamy"],["parent-demo-1d7aa776-1","857c89d3-3d09-4307-a5c0-4d9dc144068a","Maya Lavergne","Lavergne"],["parent-demo-de8cce0f-1","7868d981-dbc5-4cec-aab1-9b520d566c7b","Noan Kouadio","Kouadio"],["parent-demo-ba436e31-1","026881e5-d56e-48db-acd8-c28477505ba8","Anaïs Lebreton","Lebreton"],["parent-demo-e03587fc-1","912a1674-49ba-414c-a554-19c886d63ebf","Léonie Perera","Perera"],["parent-demo-b0d4ee57-1","69eff9b4-aa00-43e3-add2-feb2fe18b73f","Ibrahim Devi","Devi"],["parent-demo-c289e307-1","5ad92698-6922-4928-a0a6-c1183ddf8ccc","Camille Diallo","Diallo"],["parent-demo-32e9991a-1","b87f85e9-49bd-4f89-ac44-e7d3c87eb0a0","Léonie Bello","Bello"],["parent-demo-abde87f5-1","576a2009-a80a-4b98-a232-bec6a4cec1dc","Camille Cabral","Cabral"],["parent-demo-e82337d0-1","59a82ecc-d441-4a98-acee-4e7a7f28b858","Léonie Hafiz","Hafiz"],["parent-demo-aa98ca23-1","53f17670-c872-45d0-af65-f3133ee669b1","Sana N'Goma","N'Goma"],["parent-demo-cd974cc4-1","1532f1e3-0bb1-446b-a12e-8915b1e94817","Céleste Barrett","Barrett"],["parent-demo-f2dc8d91-1","6f1dacde-567b-4fa4-ab92-dfc74fbc6b93","Malik Aden","Aden"],["parent-demo-9546218c-1","057da5f8-a983-402d-aae1-3b9725794588","Naël Nair","Nair"],["parent-demo-97e1f4ad-1","d8ff39cd-542b-4a99-ac0c-a079e8252ad1","Sacha Haïk","Haïk"],["parent-demo-0c908e8d-1","034fc80d-f8c9-4607-a861-1eb76ea3e19a","Kévin Salim","Salim"],["parent-demo-234c71f1-1","cdc12e51-694b-4117-a90a-63e6881438df","Inès El Mansouri","El Mansouri"],["parent-demo-63c5cfa7-1","a5e51b4e-fa96-493f-a3a0-0ef46ccc4094","Anaïs Meriç","Meriç"],["parent-demo-951aa7b3-1","606472cc-6808-49ec-a1fd-b231ea49e35b","Maya Mendez","Mendez"],["parent-demo-c1c02e89-1","4e9e7191-0ba5-4152-afbd-2c321ad10d06","Éva Boyer","Boyer"],["parent-demo-485d115f-1","cc1e8224-a2cc-49fc-abb0-3172655b0f1b","Téo Yi","Yi"],["parent-demo-20ae2d18-1","5f720802-6595-435e-a279-f744df998c9e","Shana Cherif","Cherif"],["parent-demo-64d82d9e-1","fc5fec35-15dd-4547-a033-410df29b8e7a","Monia Jaffar","Jaffar"],["parent-demo-b9cfa7ca-1","0c1b088c-815b-46d8-a607-a70b727ebb66","Diego Bensaïd","Bensaïd"],["parent-demo-f1f0124d-1","49747153-a80f-4cea-ac70-aba3fc77c044","Céleste George","George"],["parent-demo-72ae75cf-1","bc5aa023-36ea-439c-aa3f-f5241b3cd361","Shana Teixeira","Teixeira"],["parent-demo-b99b197c-1","ad7e0c6d-39aa-43dd-a0ee-926078302b86","Rayane Hoarau","Hoarau"],["parent-demo-2a255030-1","8c43dd58-cb05-4d0f-acb9-aa2215b021b5","Iris Kaya","Kaya"],["parent-demo-a09c29e9-1","e85b78f2-fc4f-4498-a494-3050a0cc6a06","Camille Mahé","Mahé"],["parent-demo-739a0c1f-1","abd407f6-6e3d-486c-a5a6-ba828387009e","Camille Benali","Benali"],["parent-demo-55b60e8b-1","4266f4e5-3e25-408b-aed2-988c8849c84c","Inès Nkomo","Nkomo"],["parent-demo-1e2999c0-1","3bc24b27-5831-42b0-a8dd-89692c7bb120","Naël Santos","Santos"],["parent-demo-9f2aa226-1","0a568aad-4d5d-4bd8-ae9b-1d6eb6f8c978","Sacha Martins","Martins"],["parent-demo-fba25b11-1","52551993-cbef-492d-a3cc-931c6a7430b5","Anaïs Konaté","Konaté"],["parent-demo-6121ae9b-1","d2d61f60-10bc-4a6f-af20-b54bed4300cc","Iris Nguyen","Nguyen"],["parent-demo-bbb9ac3c-1","acccfc04-2f8d-4cf8-abc4-4d58cb8e9805","Kévin Morel","Morel"],["parent-demo-db69929d-1","de241ec1-6bc7-4a0e-aae4-90282631541e","Esteban Okafor","Okafor"],["parent-demo-597891b7-1","621dfecf-ce4d-4aee-ad39-bcb40fe3907e","Aya Bandara","Bandara"],["parent-demo-f6ced516-1","fc687231-3b66-4947-a984-c837690552c5","Ibrahim Moussajee","Moussajee"],["parent-demo-3e0b48b7-1","82972dc4-a391-4480-a36a-cfa4ec3ab6f7","Kévin Roy","Roy"],["parent-demo-3f8d0fca-1","860b00bc-fa8e-4130-a45e-58d29f2713a8","Kévin Sow","Sow"],["parent-demo-03125b91-1","42173317-44c4-43fd-aea5-2d9f4ada6024","Yanis Barrett-Barrett","Barrett-Barrett"],["parent-demo-15c4e81c-1","0a98ee95-d0bf-4160-a88d-4ec2148a6a27","Téo Barrett-Leong","Barrett-Leong"],["parent-demo-18e2769c-1","17ab0ff3-1303-4e16-a821-8474c2e1e159","Céleste Santos-Santos","Santos-Santos"],["parent-demo-f2ed5a7a-1","e198bf7b-e427-46e2-a9b6-c433e85cb763","Riwan Boukari-Boukari","Boukari-Boukari"]]};for(const [k,,label,familyName,niveau] of d.students){if(personas[k])Object.assign(personas[k],{label,familyName});} for(const [k,,label,familyName] of d.parents){personas[k]={label,familyName,role:"parent"};}})();Object.assign(personas,{"solo-grand-parent-jeanne":{"label":"Jeanne Pollenrive","role":"solo"},"solo-grand-parent-rene":{"label":"René Ferreira","role":"solo"},"solo-grand-parent-aminata":{"label":"Aminata Cissé","role":"solo"},"solo-grand-parent-lucien":{"label":"Lucien Rivemer","role":"solo"}});
 const routes=new Set(["accueil","agenda","parcours","programme-3e","bureau","discuter","famille","enseigner","apprendre","suivi","espaces","atelier","metiers","nouveautes","profil","aide","compte","jouer-2048","labo-cercle","labo-atomes","labo-titrage","jouer-sudoku","jouer-belote","jouer-demineur","jouer-echecs","jouer-mots-croises","jouer-mots-fleches","jouer-pendu","jouer-poker-texas-holdem","labo-business-plan","labo-quantique","labo-marche-ses","labo-systeme-solaire","labo-remediation-tdah","feuille-de-route","confidentialite","mentions-legales","boite-a-idees"]);
 const live=new Set(["programme-3e","parcours","agenda","bureau","discuter","famille","enseigner","apprendre","compte","atelier","jouer-2048","labo-cercle"]);
 const view=document.body.dataset.module||document.body.dataset.view||"accueil";
 const get=k=>{try{return sessionStorage.getItem(k);}catch{return null;}};
 const write=(k,v)=>{try{if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v);}catch{}};
 const selectedId=get(marker), dualPairs={...{"fe-maya-p":["fe-maya-p","fe-maya-t"],"fe-maya-t":["fe-maya-p","fe-maya-t"],"fe-salome-p":["fe-salome-p","fe-salome-t"],"fe-salome-t":["fe-salome-p","fe-salome-t"],"fe-yanis-p":["fe-yanis-p","fe-yanis-t"],"fe-yanis-t":["fe-yanis-p","fe-yanis-t"],"fe-zoe-p":["fe-zoe-p","fe-zoe-t"],"fe-zoe-t":["fe-zoe-p","fe-zoe-t"]},...{"mix-camille-p":["mix-camille-p","mix-camille-t"],"mix-camille-t":["mix-camille-p","mix-camille-t"],"mix-morgan-p":["mix-morgan-p","mix-morgan-t"],"mix-morgan-t":["mix-morgan-p","mix-morgan-t"]},"parent-prof-p":["parent-prof-p","parent-prof-t"],"parent-prof-t":["parent-prof-p","parent-prof-t"]}, pair=Object.hasOwn(dualPairs,selectedId)?dualPairs[selectedId]:null, dual=!!pair;
 const id=dual&&view==="famille"?pair[0]:dual&&view==="enseigner"?pair[1]:selectedId;
 const current=Object.hasOwn(personas,id)?personas[id]:null;

 const active=!!current&&location.protocol!=="file:";
 const hasProgramme=["enfant","parent","professeur"].includes(id);
 const scoreFixture=id==="enfant";
 if(current?.role==="eleve")live.add("suivi");
 const viewPath=path+(routes.has(view)&&view!=="accueil"?"/"+view:"");
 const chooser="/maquette-parcours/comptes-recette?maquette="+(routes.has(view)?view:"accueil");
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const sessionKey=alias=>"kermiclab/personas/"+alias+"/kermiclab:compte-local:session";
 function liveSession(alias){
  try{
   const raw=get(sessionKey(alias)),s=JSON.parse(raw)?.serveur;
   return s&&/^[-_A-Za-z0-9]{43}$/.test(s.jeton)&&Number.isFinite(s.expire)&&s.expire>Date.now()/1000?{raw,value:s}:null;
  }catch{return null;}
 }
 function session(){
  if(!active)return null;
  return (liveSession(id)||(dual?liveSession(selectedId):null))?.value||null;
 }
 function keepVerifiedCompartment(){
  if(!active||!dual||id===selectedId||!["famille","enseigner"].includes(view)||get(marker)!==selectedId)return;
  // Identity has already confirmed both roles for this account. Keep the token only in this tab,
  // under the paired alias, and do not change another account selected while verification was pending.
  const currentSession=liveSession(id)||liveSession(selectedId);
  if(!currentSession)return;
  write(sessionKey(id),currentSession.raw);
  // Do not advance the alias if storage is unavailable or if the session could not be saved.
  if(get(sessionKey(id))===currentSession.raw)write(marker,id);
 }

 const allow=new Set(["GET /maquette/consentement-expose","POST /maquette/consentement-expose","GET /maquette/preferences-claire","POST /maquette/preferences-claire","POST /maquette/lia-dictee","GET /maquette/abonnement-sandbox","GET /maquette/changement-essai","POST /maquette/changement-essai","GET /maquette/foyer-de-parent","GET /maquette/claire-parcours","GET /maquette/roles-compte","GET /maquette/offres-mix","GET /maquette/forfait-recette","POST /maquette/forfait-recette","GET /maquette/confidentialite","POST /maquette/confidentialite","GET /api/compte-local/souscription","POST /api/compte-local/deconnexion","GET /api/famille/moi","GET /api/professeur/moi","GET /api/famille/tableau",
  "GET /api/famille/mes-activites","GET /api/professeur/mes-activites","GET /api/professeur/mes-professeurs","GET /api/professeur/classes",
  "GET /api/professeur/eleves","GET /api/professeur/activites","GET /api/catalogue","GET /maquette/agenda","GET /maquette/carnet-metiers","PUT /maquette/carnet-metiers","GET /maquette/scolarite","GET /maquette/famille-echanges","POST /maquette/famille-echanges","GET /maquette/lia-mode","POST /maquette/lia-mode","PUT /maquette/agenda","POST /api/lia",
  "GET /maquette/programme-3e","POST /maquette/programme-3e","GET /maquette/catalogue","GET /maquette/progression","GET /maquette/experiences","PUT /maquette/experiences","GET /maquette/relectures","PUT /maquette/relectures","POST /api/famille/activites","POST /api/professeur/activites","PUT /api/famille/resultats","PUT /api/professeur/resultats"]);
 const err=(status,code)=>Object.assign(new Error(code||"worker-indisponible"),{status,code:code||"worker-indisponible"});
 async function request(endpoint,method="GET",body){
  const s=session();
  if(!s)throw err(401,"session-expiree");
  if(!allow.has(method+" "+endpoint))throw err(403,"route-non-autorisee");
  let r;
  try{
   r=await fetch("/recette/personas-api/"+id+endpoint,{method,credentials:"same-origin",redirect:"error",cache:"no-store",...(method==="PUT"&&endpoint==="/maquette/experiences"?{keepalive:true}:{}),
    headers:{authorization:"Bearer "+s.jeton,...(body===undefined?{}:{"content-type":"application/json"})},
    ...(body===undefined?{}:{body:JSON.stringify(body)})});
  }catch{throw err(0,"connexion-worker");}
  if(endpoint==="/api/compte-local/deconnexion"&&method==="POST"){
   if(r.status===204)return null;
   throw err(r.status,"deconnexion-non-confirmee");
  }
  let data;
  try{data=await r.json();}catch{throw err(r.status,"reponse-worker-invalide");}
  if(!r.ok||data?.erreur)throw err(r.status,data?.erreur);
  return data;
 }
 let identityPromise;
 function identity(){
  identityPromise??=(async()=>{
   const famille=await request("/api/famille/moi");
   const prof=current.role==="prof"||dual?await request("/api/professeur/moi"):null;
   const school=current.classOnly?await request("/api/professeur/mes-professeurs"):null;
   const student=current.classOnly?Array.isArray(school?.professeurs)&&school.professeurs.length>0&&!famille.enfant:!!famille.enfant;
   const matches=current.role==="eleve"?student&&!famille.parent:current.role==="parent"?famille.parent===true&&!famille.enfant:
    current.role==="prof"?prof?.professeur===true:!famille.enfant&&!famille.parent&&famille.enfants===0;
   if(!matches||dual&&(famille.parent!==true||prof?.professeur!==true))throw err(403,"profil-inattendu");
   keepVerifiedCompartment();
   return {famille,prof,schoolOnly:current.classOnly===true,role:current.role,label:current.label,account:id};
  })();
  return identityPromise;
 }
 const list=x=>Array.isArray(x)?x:[];
 const activation=["active","actif","assigne","en-cours","assignée"];
 const task=(a,origin,resultat=null)=>({
  id:String(a.id??""),origin,title:a.parametres?.libelle||a.libelle||a.titre||({objectif:"Objectif",evaluation:"Évaluation",defi:"Défi",cahier:"Cahier"}[a.type]||"Travail"),
  end:a.echeance||"",status:resultat?.termine||a.resultat?.termine?"done":activation.includes(a.statut)||!a.statut?"todo":"archive",
  kind:({objectif:"Objectif",evaluation:"Évaluation",defi:"Défi",cahier:"Cahier"}[a.type]||"Travail"),
  ...(Number.isInteger((resultat||a.resultat)?.meilleur)&&Number((resultat||a.resultat)?.total)>0?{score:(resultat||a.resultat).meilleur,total:(resultat||a.resultat).total}:{})
 });
 function joinTasks(payload,origin){
  const found=new Map(list(payload?.resultats).map(r=>[r.activite||r.activiteId,r]));
  return list(payload?.activites).map(a=>task(a,origin,found.get(a.id)));
 }
 let portfolioPromise;
 function portfolio(){
  portfolioPromise??=(async()=>{
   const who=await identity();
   if(who.role==="eleve"){
    const [famille,prof]=await Promise.all([who.schoolOnly?Promise.resolve({activites:[]}):request("/api/famille/mes-activites"),request("/api/professeur/mes-activites")]);
    return {...who,raw:{famille,professeur:prof},missions:[...joinTasks(famille,"famille"),...joinTasks(prof,"enseigner")]};
   }
   if(current.role==="parent"){
    const data=await request("/api/famille/tableau");
    const enfants=list(data.enfants);
    return {...who,coparent:data.coparent===true,raw:{famille:data},enfants,missions:joinTasks(data,"famille"),travauxClasses:enfants.flatMap(e=>list(e.activitesProfesseurs).map(a=>task(a,"enseigner")))};
   }
   if(who.role==="prof"){
    const [classes,eleves,activites]=await Promise.all([request("/api/professeur/classes"),request("/api/professeur/eleves"),request("/api/professeur/activites")]);
    return {...who,raw:{professeur:activites},classes:list(classes.classes),eleves:list(eleves.eleves),missions:joinTasks(activites,"enseigner")};
   }
   return {...who,missions:[]};
  })();
  return portfolioPromise;
 }
 const errors={
  "offre-ia-quota":"Le plafond mensuel d’échanges IA est atteint dans ce périmètre.",
  "offre-ia-indisponible":"Le forfait de recette n’inclut pas d’échanges IA pour ce périmètre.",
  "famille-ia-non-autorisee":"L’offre ou les autorisations parentales ne permettent pas cet échange. Les guides de notion restent disponibles.",
  "session-expiree":"Session de recette expirée. Rouvre un compte de recette.","non-connecte":"Session de recette expirée ou fermée.",
  "profil-inattendu":"Le rôle renvoyé par le Worker ne correspond pas au compte choisi.",
  "connexion-worker":"Le Worker n’a pas pu être joint. Vérifie que Cloudflare Access est encore ouvert.",
  "conflit-agenda":"L’agenda a été modifié dans un autre onglet. Recharge la page avant de réessayer.",
  "abonnement-requis":"L’offre actuelle de ce compte ne permet pas Lia en recette.",
  "lia-indisponible":"Le Worker indique que Lia n’est pas disponible.",
  "lia-quota":"Le quota de Lia pour ce compte est atteint.","quota-atteint":"Le quota de Lia pour ce compte est atteint.",
  "donnees-invalides":"Le Worker a refusé la séance : vérifie la date, le créneau ou les durées."
 };
 function explain(e){
  if(Object.hasOwn(errors,e?.code))return errors[e.code];
  if(e?.code==="lia-sonnet-indisponible")return "Sonnet n’est pas disponible en préprod. Le récapitulatif local de l’onglet Résumé reste accessible.";
  if(e?.code==="reponse-worker-invalide")return "Le Worker a répondu, mais les données reçues ne sont pas celles attendues.";
  if(Number.isInteger(e?.status)&&e.status>=400)return "La requête de recette a échoué (HTTP "+e.status+").";
  return "L’écran de recette n’a pas pu se charger. Recharge la page pour réessayer.";
 }
 const badge='<span class="demo-badge">Démo</span>';
 const button=(href,label)=>'<a class="secondary" href="'+href+'">'+esc(label)+'</a>';
 const card=(title,body)=>'<article class="card connected-card"><h2>'+esc(title)+'</h2>'+body+'</article>';
 const line=(title,note="")=>'<li><strong>'+esc(title)+'</strong>'+(note?' <span class="mini">'+esc(note)+'</span>':'')+'</li>';
 const lines=(values,build,empty)=>values.length?'<ul class="connected-rows">'+values.slice(0,100).map(build).join("")+'</ul>':"<p>"+esc(empty)+"</p>";
 const activities=items=>lines(items.filter(m=>m.status!=="archive"),m=>line(m.title,[m.origin==="famille"?"Famille":"Classe",m.kind,m.end?"échéance "+m.end:"",m.status==="done"?"Terminé":"À faire",m.total?m.score+"/"+m.total:""].filter(Boolean).join(" · ")),"Aucun travail actif dans ce compte.");
 function showFailure(out,error){
  out.innerHTML=card("Connexion à la recette",'<p role="alert">'+esc(explain(error))+'</p>'+button(chooser,"Rouvrir un compte de recette"));
  note(explain(error),true);
 }
 function mountNotice(){
  if(active&&id==='enfant-foyer-claire'&&session()){
   const specific=session().jeton;
   void request('/maquette/preferences-claire').then(p=>{if(session()?.jeton===specific)klClaireApplyPreferences(p);}).catch(()=>{});
  }
  const target=document.getElementById("recette-connexion");if(!target)return;
  target.hidden=false;
  if(!active){
   target.innerHTML='<div>'+badge+' <strong>Mode démo</strong><span> Les exemples fictifs restent dans cet onglet. Utilise-les pour la prise en main ou la documentation.</span></div>'+button(chooser,"Connecter un compte de recette");
   return;
  }
  target.innerHTML='<div><strong>Mode connecté à la préprod · '+esc(current.label)+'</strong><span id="recette-status" role="status">'+(live.has(view)?" Vérification du compte…":" "+badge+" Les exemples de cette page restent locaux ; le compte sert uniquement aux pages connectées.")+'</span></div><div class="actions">'+button(chooser,"Changer de compte")+'<button type="button" class="secondary" id="quitter-recette">Revenir à la démo</button></div>';
  document.getElementById("quitter-recette").addEventListener("click",()=>{write(marker,null);location.assign(viewPath);});
  if(live.has(view))for(const name of ["module-role","demo-profile"]){const el=document.getElementById(name);if(el){el.disabled=true;el.value=current.role;if(view==="compte"||view==="suivi"||view==="bureau"||view==="agenda"||view==="programme-3e"||view==="famille")el.closest(".module-context")?.setAttribute("hidden","");}}
  if(!session())note("Session expirée. Rouvre un compte de recette.",true);
  const footer=document.getElementById("mode-recette-pied");
  if(footer)footer.textContent="Le Worker utilise uniquement les comptes et données de recette. La recherche Web est désactivée.";
 }
 function note(text,isError=false){
  const el=document.getElementById("recette-status");if(!el)return;
  el.textContent=" "+text;
  if(isError)el.setAttribute("data-error","true");else el.removeAttribute("data-error");
 }
 async function showChat(out){
  const cap=await request("/maquette/lia-mode").catch(()=>null);
  mountRecipeDiscussion(out,{id,role:current.role,schoolOnly:current.classOnly,request,explain,real:cap?.reel===true,authorized:cap?.autorise===true,sonnet:cap?.sonnet===true,blockedIA:cap?.accessible===false||current.role==="eleve"&&cap?.parental!==true});
 }
 async function showRoles(out,who){
  if(view==="famille"&&(!["eleve","parent"].includes(who.role)||who.schoolOnly)||view==="enseigner"&&who.role!=="prof"){
   out.innerHTML=card("Cet espace ne correspond pas au compte actif","<p>Le Worker applique les droits du compte de recette.</p>"+button(chooser,"Ouvrir un autre compte"));
   return;
  }
  const rel=who.schoolOnly?card("Élève rattaché à une classe",'<p>'+esc(who.label)+'</p>'):who.role==="eleve"?card("Rattachement vérifié",'<p>'+esc(who.famille.enfant.prenom)+' · tranche '+esc(who.famille.enfant.trancheAge)+'</p>'):who.role==="parent"?card("Enfants rattachés",lines(who.enfants,e=>line(e.prenom,e.trancheAge),"Aucun enfant rattaché.")):who.role==="prof"?
   card("Classes et élèves",lines(who.classes,c=>line(c.nom,c.niveau+" · "+c.eleves+" élève(s)"),"Aucune classe.")+lines(who.eleves,e=>line(e.pseudo),"Aucun élève.")):card("Compte Solo","<p>Aucun rattachement famille. Aucun devoir attribué.</p>");
  const editable=view==="famille"||view==="enseigner"||view==="bureau"&&who.role==="eleve";
  if(view==="bureau"){
   const [agenda,progres]=await Promise.all([
    request("/maquette/agenda").then(x=>Array.isArray(x?.seances)?x.seances:null).catch(()=>null),
    scoreFixture?request("/maquette/progression").catch(()=>null):Promise.resolve(null)
   ]);
   const extras=rel;
   const work=who.travauxClasses?.length?'<details class="desk-agent-shared"><summary>Travaux de classe partagés</summary>'+activities(who.travauxClasses)+'</details>':"";
   const liaison=(()=>{
    try{
     const threads=JSON.parse(get("kermiclab:maquette:discussions-recette:v1:"+id));
     const last=Array.isArray(threads)?threads[0]:null;
     if(!last||typeof last.id!=="string"||!/^[-a-z0-9]{1,65}$/.test(last.id)||typeof last.title!=="string")return "";
     return '<div class="desk-agent-recap"><h4>Dernière discussion de cet onglet</h4><p>'+esc(last.title.slice(0,70))+'</p>'+button(path+"/discuter#fil="+encodeURIComponent(last.id),"Ouvrir le fil")+'</div>';
    }catch{return "";}
   })();
 out.innerHTML=bureauUi.render({role:who.role,label:who.label,connected:true,schoolOnly:who.schoolOnly,missions:who.missions,appointments:agenda||[],agendaUnavailable:agenda===null,progress:progres,workAnchor:editable,extras,supports:{lia:liaison,work}})+
    (editable?'<section class="desk-work" id="bureau-travaux" tabindex="-1" aria-labelledby="titre-bureau-travaux"><h2 id="titre-bureau-travaux">Faire mes travaux</h2><p>Retrouve les activités de la famille et des professeurs. Tu peux reprendre ton brouillon et relire tes réponses avant la remise.</p><div id="recette-travaux" class="module-grid" aria-label="Travaux de recette connectés"><p role="status">Chargement des travaux…</p></div></section>':"");
  }else if(view==="enseigner"&&id==="prof-soutien"){
   const school=await request("/maquette/scolarite").catch(()=>null);
   const subjects=list(who.prof?.profil?.matieres);
   const disciplines=subjects.map(m=>connectedCatalogueSubject[m]||m);
   out.innerHTML='<div class="module-grid">'+
    card("Soutien individuel · Toutes les matières",'<p>Compte fictif pour vérifier le suivi des élèves rattachés. Le professeur de soutien IA est un projet complémentaire à Lia, pas un interlocuteur actif.</p>'+
      (disciplines.length?'<p>'+disciplines.length+' matières : '+esc(disciplines.join(", "))+'.</p>':'<p role="status">Le profil de matières n’a pas été confirmé par le Worker.</p>')+
      '<div class="actions">'+button(path+"/parcours#notions","Choisir une notion de soutien")+button(path+"/agenda","Ouvrir Mon Agenda")+button(path+"/aide#projet-soutien","Voir le projet de soutien IA")+'</div>')+
    card("Élèves accompagnés",lines(who.eleves,e=>line(e.pseudo),"Aucun élève."))+
    '</div>'+schoolDashboard.adult(school,"soutien")+'<div id="recette-travaux" class="module-grid" aria-label="Travaux de soutien"><p role="status">Chargement des travaux…</p></div>';
  }else if(view==="famille"&&globalThis.familyDashboard){
   out.innerHTML='<div id="recette-travaux" aria-label="Tableau de bord famille connecté"><p role="status">Chargement des travaux…</p></div>';
   const [agenda,scolarite]=await Promise.all([
    who.role==="parent"?request("/maquette/agenda").then(x=>Array.isArray(x?.seances)?x.seances:null).catch(()=>null):null,
    request("/maquette/scolarite").catch(()=>null)
   ]);
   who={...who,agendaPersonnel:agenda,scolarite};
  }else out.innerHTML='<div class="module-grid">'+rel+
   (editable?"":card("Travaux du compte · Worker",activities(who.missions)))+
   (!editable&&who.travauxClasses?.length?card("Travaux de classe partagés",activities(who.travauxClasses)):"")+
   card("Outils du compte",button(path+"/agenda","Ouvrir Mon Agenda")+button(path+"/discuter","Discuter avec Lia")+(who.role==="eleve"?button(path+"/suivi","Consulter Mon suivi"):"")+
    (who.role==="parent"?button(path+"/famille","Ouvrir Famille"):who.role==="prof"?button(path+"/enseigner","Ouvrir Espace prof"):"")+
    button(path+"/compte","Gérer Mon compte"))+'</div>'+
    (editable?'<div id="recette-travaux" class="module-grid" aria-label="Travaux de recette connectés"><p role="status">Chargement des travaux…</p></div>':"");
  if(editable) await globalThis.renderConnectedWork({host:document.getElementById("recette-travaux"),who,raw:who.raw||{},request,esc,card,explain,
   async refresh(){portfolioPromise=null;try{await showRoles(out,await portfolio());}catch(error){showFailure(out,error);throw error;}}});
  if(view==="enseigner"&&who.role==="prof")globalThis.familyTeacherChat?.mount(out,request);
 }
/* Read-only quota panel for the connected stage account. */
globalThis.accountQuota=(()=>{
 const fmt=new Intl.NumberFormat("fr-FR");
 const labels={solo:"Solo IA",parent:"Foyer Parent",enseignant:"Enseignant"};
 const sources={direct:"Forfait du compte",famille:"Quota rattaché au foyer",classe:"Quota rattaché à la classe"};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function dates(period){
  if(typeof period!=="string"||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(period))return null;
  const [y,m]=period.split("-").map(Number), cur=new Date(Date.UTC(y,m-1,1)), next=new Date(Date.UTC(y,m,1));
  const month=new Intl.DateTimeFormat("fr-FR",{month:"long",year:"numeric",timeZone:"UTC"}).format(cur);
  const day=new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(next);
  return {month,day};
 }
 function row(q,blocked){
  const n=fmt.format(q.utilise), p=fmt.format(q.plafond), r=fmt.format(q.restant), ratio=Math.min(100,Math.round(q.utilise*100/q.plafond));
  const extra=q.source!=="direct"&&q.restant<Math.max(0,q.plafond-q.utilise);
  const status=blocked?"IA bloquée":q.restant===0?"Épuisé":extra?"Solde partagé limité":ratio>=80?"Presque épuisé":"Disponible";
  return '<li class="quota-usage-item'+(q.restant===0?' quota-usage-empty':'')+'">'+
    '<div class="quota-usage-label"><div><strong>'+labels[q.perimetre]+'</strong><small>'+sources[q.source]+'</small></div><span class="quota-usage-state">'+status+'</span></div>'+
    '<progress aria-label="'+labels[q.perimetre]+' : échanges consommés" max="'+q.plafond+'" value="'+Math.min(q.plafond,q.utilise)+'"></progress>'+
    '<div class="quota-usage-numbers"><span><strong>'+n+' / '+p+'</strong> consommés</span><span><strong>'+r+'</strong> restants</span></div>'+
    (extra?'<small>Le solde disponible dépend aussi des échanges utilisés sur le forfait partagé.</small>':"")+'</li>';
 }
 function markup(x){
  if(!x||!x.forfait||!Array.isArray(x.quotas))return '<p>La consommation est momentanément indisponible. Aucun solde n’est estimé.</p>';
  const when=dates(x.periode);
  if(!x.quotas.length)return '<p>Aucun échange IA n’est inclus pour ce compte.</p>'+(when?'<p class="mini">Période : '+esc(when.month)+' · La Réunion.</p>':"");
  const valid=x.quotas.filter(q=>q&&Object.hasOwn(labels,q.perimetre)&&Object.hasOwn(sources,q.source)&&
   Number.isSafeInteger(q.plafond)&&q.plafond>0&&Number.isSafeInteger(q.utilise)&&q.utilise>=0&&Number.isSafeInteger(q.restant)&&q.restant>=0&&q.restant<=q.plafond);
  const error=valid.length!==x.quotas.length?'<p class="mini">Certains compteurs n’ont pas pu être lus.</p>':"";
  return (when?'<p class="quota-usage-period"><strong>'+esc(when.month)+'</strong><span>Remise à zéro le '+esc(when.day)+' à 00 h 00 · La Réunion</span></p>':'<p class="mini">Période non communiquée par le Worker.</p>')+
   (valid.length?'<ul class="quota-usage-list">'+valid.map(q=>row(q,x.profil==="eleve"&&x.iaAutorisee===false)).join("")+'</ul>':"")+error+
   (x.profil==="eleve"&&x.iaAutorisee===false?'<p class="mini">Ce solde ne vaut pas autorisation : les échanges IA restent bloqués.</p>':"")+
   '<p class="mini">Compteurs d’échanges du forfait de recette, distincts des plafonds de jetons et des limites par jour.</p>';
 }
 function panel(ui,x){
  return ui.panel("consommation-compte","Suivi de consommation",'<div data-quota-usage>'+markup(x)+'</div><div class="actions"><button type="button" class="secondary" data-quota-refresh>Actualiser les compteurs</button></div><p role="status" data-quota-status class="mini"></p>');
 }
 function bind(out,request,dual){
  const b=out.querySelector("[data-quota-refresh]");if(!b)return;
  b.addEventListener("click",async()=>{
   const area=out.querySelector("[data-quota-usage]"),status=out.querySelector("[data-quota-status]");
   b.disabled=true;status.textContent="Lecture des compteurs…";
   try{
    const x=await request("/maquette/offres-mix");
    if(!x?.forfait||!Array.isArray(x.quotas))throw Error("compteurs-indisponibles");
    area.innerHTML=markup(x);
    const recap=out.querySelector(".account-mix"); if(recap&&globalThis.accountMix?.markup)recap.outerHTML=accountMix.markup(x,{dual});
    status.textContent="Compteurs actualisés.";
   }catch{status.textContent="Actualisation impossible. Les dernières valeurs affichées n’ont pas changé.";}
   finally{b.disabled=false;}
  });
 }
 return Object.freeze({panel,bind,markup});
})();

 const offreLimits=["tokensSession","tokensAppel","defisJour","cahiersJour","equipeJour"];
 function learnerAccountPanel(ui,profile){
  const r=Array.isArray(profile?.roles)?profile.roles:[],enfant=r.includes("enfant"),eleve=r.includes("eleve");
  const school=Array.isArray(profile?.classes)?profile.classes.filter(x=>x?.nom):[];
  const topics={mathematiques:"Mathématiques",francais:"Français",anglais:"Anglais",histoire:"Histoire-géographie",technologie:"Technologie",svt:"SVT","physique-chimie":"Physique-chimie"};
  const strip=(!eleve&&!enfant?'<p role="status">Tes rattachements n’ont pas pu être confirmés. Tu peux toujours retrouver ton travail dans Mon Bureau.</p>':
   '<div class="learner-account-roles">'+
   (eleve?'<article><span class="learner-role-pill">Élève</span><h3>Ma scolarité</h3>'+
    (school.length?'<ul>'+school.map(c=>'<li>'+esc(c.nom)+(c.matiere?' <small>'+esc(topics[c.matiere]||c.matiere)+'</small>':"")+'</li>').join("")+'</ul>':'<p>Tu es rattaché à un enseignant.</p>')+
    button(path+"/suivi","Voir mon suivi scolaire")+'</article>':"")+
   (enfant?'<article><span class="learner-role-pill">Enfant</span><h3>Mon foyer</h3><p>Tu peux retrouver les travaux et les repères donnés par ta famille.</p>'+button(path+"/famille","Ouvrir mon espace Famille")+'</article>':"")+'</div>');
  return ui.panel("offre-compte","Mes rattachements",strip+
   '<div class="actions">'+button(path+"/bureau#bureau-travaux","Retrouver mes travaux")+button(path+"/progression","Voir ma progression")+'</div>'+
   (enfant?'<p class="mini">Tes parents ou responsables gèrent tes autorisations. Tes rôles ne dépendent pas d’un forfait.</p>':'<p class="mini">Tes rôles ne dépendent pas d’un forfait.</p>'));
 }

 function compteEtablissements(ui,d){
  const kinds={primaire:"Primaire",college:"Collège",lycee:"Lycée"};
  const labels={eleve:"Ma scolarité",famille:"Scolarité de mes enfants",enseignant:"Mes classes",soutien:"Élèves accompagnés"};
  const values=(x)=>Array.isArray(x)?x.filter(x=>x?.fictif===true&&x?.statut==="prive"&&Object.hasOwn(kinds,x.type)):[];
  const rows=values(d?.rattaches), catalog=values(d?.reference);
  const title=rows.length?"Mes établissements":"Établissements de la démo";
  const html=(rows.length?rows:catalog).map(x=>'<li class="etablissement-compte__ligne"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 21h18M5 21V10l7-5 7 5v11m-9 0v-5h4v5m-2-9h.01"/></svg><div><strong>'+esc(x.nom)+'</strong><span>'+esc(kinds[x.type])+' · Privé · '+esc(x.territoire)+'</span>'+(x.agrementSimule===true?'<small>Agrément Éducation nationale simulé</small>':'')+(rows.length?'<small>'+esc((Array.isArray(x.liens)?x.liens:[]).filter(k=>Object.hasOwn(labels,k)).map(k=>labels[k]).join(" · "))+'</small>':"")+'</div></li>').join("");
  return ui.panel("etablissements-compte",title,'<p class="mini">'+(rows.length?"Établissements fictifs de préproduction.":"Aucun rattachement scolaire établi sur ce compte. Les établissements ci-dessous sont des repères de démo, pas des inscriptions.")+'</p><ul class="etablissement-compte">'+html+'</ul>');
 }

 async function showAccount(out,who){await klBaseShowAccount(out,who);if(id==='enfant-foyer-claire')void klClaireMountPreferences(out,{request,session});void klGroupMountSchool(out,request);}
 async function klBaseShowAccount(out,who){
  const profil=await request("/maquette/roles-compte").catch(()=>null);
  const jeune=who.role==="eleve"||profil?.roles?.some(r=>r==="eleve"||r==="enfant")===true;
  const adulte=!jeune&&profil?.adulteGestion===true;
  const nature=jeune?"Profil de démo · accès personnel":who.schoolOnly?"Rattaché à une classe":who.role==="eleve"?"Rattaché à une famille":who.role==="parent"?
   Number(who.famille.enfants||0)+" enfant"+(Number(who.famille.enfants||0)===1?" rattaché":"s rattachés"):who.role==="prof"?"Accès professeur vérifié":"Compte sans rattachement famille";
  const ui=globalThis.maquetteAccount, scope="recette:"+id;
  const sessionPanel=ui.panel("session-compte","Session et accès",'<div class="account-id"><p class="account-pill">Compte de recette connecté</p><p><strong>'+esc(who.label)+'</strong><span>'+esc(nature)+'</span></p></div>'+
   '<p>Utilise le sélecteur privé pour passer à un autre compte. Fermer la session ne supprime pas tes données.</p><div class="actions">'+
   button(chooser,"Changer de compte")+'<button type="button" class="secondary" data-account-logout>Fermer cette session</button></div><p data-account-logout-status role="status"></p>');
  const privacy=ui.panel("donnees-compte","Compte et données",
   '<dl class="account-data"><div><dt>Dans cet onglet</dt><dd>Fils de discussion avec Lia.</dd></div><div><dt>Sur le compte de recette</dt><dd>Agenda et travaux enregistrés en préprod. Les messages pédagogiques ne sont visibles que des comptes rattachés au fil.</dd></div><div><dt>Pas de service commercial</dt><dd>Recherche Web et paiement réel indisponibles en recette.</dd></div></dl>'+
   '<div class="actions">'+button(path+"/agenda","Voir mon agenda")+button(path+"/confidentialite","Lire la confidentialité")+'</div>');
  const change=adulte?'':"";
  const mix=jeune?null:await request("/maquette/offres-mix").catch(()=>null);
  const mixCard=globalThis.accountMix?.markup(mix,{dual:current.dual})||"";
  let offerPanel;
  if(jeune)offerPanel=learnerAccountPanel(ui,profil);
  else try{
   const status=await request("/api/compte-local/souscription");
   const offer=status.actuelle;
   if(!offer||typeof offer.libelle!=="string")throw err(200,"offre-non-retournee");
   const limits=offreLimits.filter(k=>Number.isInteger(offer.limites?.[k])&&offer.limites[k]>=0).map(k=>[k,offer.limites[k]]);
   const roles=list(status.roles).map(r=>r.libelle||r.id).filter(Boolean);
   offerPanel=ui.panel("offre-compte","Offre et plafonds",mixCard+'<p class="account-offer-label"><strong>'+esc(offer.libelle)+'</strong></p>'+
    (roles.length?"<p><strong>Rôles effectifs :</strong> "+esc(roles.join(", "))+"</p>":"")+ui.quotaTiles(limits)+
    '<p class="mini">Limites techniques du compte, distinctes du solde mensuel de recette ci-dessus.</p>'+
    (offer.description?'<details class="account-offer-detail"><summary>Détail de cette offre</summary><p>'+esc(offer.description)+'</p></details>':"")+change);
  }catch(e){offerPanel=ui.panel("offre-compte","Offre et plafonds",mixCard+'<p role="status">L’offre n’a pas pu être lue pour ce compte.</p>'+change);}
  const profile=ui.pref(scope,"<p>Choisis comment tu veux retrouver ton planning. Ce réglage ne change ni ton profil ni tes droits.</p>");
  out.innerHTML=ui.lia(jeune?"eleve":who.role)+ui.nav(jeune)+'<div class="module-grid account-grid">'+sessionPanel+profile+offerPanel+'<div class="account-detail-stack">' +privacy+(profil?.etablissements?compteEtablissements(ui,profil.etablissements):'')+(jeune?"":accountQuota.panel(ui,mix))+'</div></div>';
  ui.bind(out,scope);
  if(!jeune)accountQuota.bind(out,request,current.dual);
  if(!jeune&&(adulte||who.role==="solo"))globalThis.offresCompte?.mount(profil,who.role==="solo");
  void klPrivacyMount(out,request,who);
  const logout=out.querySelector("[data-account-logout]");
  logout?.addEventListener("click",async()=>{
   logout.disabled=true;
   const box=out.querySelector("[data-account-logout-status]");
   box.textContent="Fermeture de la session en cours…";
   try{
    await request("/api/compte-local/deconnexion","POST");
   }catch(error){
    if(error.status!==401){logout.disabled=false;box.textContent="La session n’a pas pu être fermée. "+explain(error);return;}
   }
   write("kermiclab/personas/"+id+"/kermiclab:compte-local:session",null);
   if(dual)for(const alias of pair)write("kermiclab/personas/"+alias+"/kermiclab:compte-local:session",null);
   write(marker,null);
   location.assign(path+"/compte");
  });
 }
 function atelierMount(out,data){
  out.dispatchEvent(new CustomEvent("recette-atelier-ready",{detail:data}));
 }
 async function start(out,{agenda}){
  if(!active||!live.has(view))return false;
  out.innerHTML='<p role="status">Connexion au Worker de préproduction…</p>';
  try{
   const who=await identity();
   note("Compte vérifié par le Worker.");
   if(view==="compte")await showAccount(out,who);
   else if(view==="suivi"){
    const school=await request("/maquette/scolarite").catch(()=>null);
    out.innerHTML=schoolDashboard.child(school);
    if(location.hash==="#programme-scolaire")document.getElementById("programme-scolaire")?.focus();
   }
   else if(view==="discuter")await showChat(out);
   else if(view==="apprendre")renderConnectedCatalogue({out,data:await request("/maquette/catalogue"),esc,card,button});
   else if(view==="atelier"){
    const data=await request("/maquette/catalogue");
    out.textContent="";
    atelierMount(out,data);
   }
   else if(view==="agenda"){
    const [model,agendaDoc,programmeData]=await Promise.all([portfolio(),request("/maquette/agenda"),
     hasProgramme?request("/maquette/programme-3e").catch(()=>null):Promise.resolve(null)]);
    agenda(model,agendaDoc,programmeData);
   }else await showRoles(out,await portfolio());
  }catch(error){showFailure(out,error);}
  return true;
 }
 async function parcoursData(){
  const who=await identity();
  note("Compte vérifié par le Worker.");
  const progress=scoreFixture?request("/maquette/progression").catch(()=>null):Promise.resolve(null);
  const [data,progres]=await Promise.all([request("/maquette/catalogue"),progress]);
  return {data,progress:progres,role:who.role};
 }
 return {active,role:current?.role,schoolOnly:current?.classOnly===true,account:id,niveau:current?.niveau,programme:hasProgramme,scoreFixture,parcoursData,liveHere:active&&live.has(view),request,explain,mountNotice,start,note};
})();
