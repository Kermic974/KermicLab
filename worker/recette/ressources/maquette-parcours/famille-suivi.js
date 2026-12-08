globalThis.familySchoolBoard=(()=>{
 "use strict";
 const lists=x=>Array.isArray(x)?x:[];
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const tabs={guide:"Accompagner",travaux:"Travaux",notions:"Notions",programme:"Programme"};
 const label={"a-decouvrir":"À découvrir","a-consolider":"À consolider","en-cours":"En cours","acquis":"Acquis","a-faire":"À faire",remis:"Remis",archive:"Archivé"};
 const progress=["a-decouvrir","a-consolider","en-cours","acquis"];
 const root="/maquette-parcours";
 const date=val=>/^\d{4}-\d{2}-\d{2}$/.test(val||"")?((d)=>Number.isFinite(+d)?d.toLocaleDateString("fr-FR",{dateStyle:"medium",timeZone:"UTC"}):"Sans échéance")(new Date(val+"T12:00:00Z")):"Sans échéance";
 const link=id=>typeof id==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(id)?root+"/parcours?notion="+encodeURIComponent(id):"";
 const glyph=(key)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+({guide:"M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM5 18v4m-2-2h4",travaux:"M8 5h8m-8 5h8m-8 5h5M5 3h14v18H5z",notions:"M4 20h16M6 17v-6m6 6V7m6 10V4",programme:"M4 7h16v13H4zM8 4v6m8-6v6M4 12h16",avatar:"M4 21c0-5 3-8 8-8s8 3 8 8M16 8a4 4 0 11-8 0 4 4 0 018 0"}[key])+'"/></svg>';
 const slug=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
 const tally=p=>{const a=lists(p.travaux).filter(v=>v.etat!=="archive");return [a.filter(v=>v.etat==="remis").length,a.length];};
 const chip=(type,text)=>'<span class="fs-chip fs-'+type+'">'+esc(text)+'</span>';
 function shell(data){
  return '<section class="card school-panel fs-board" id="scolarite" aria-labelledby="titre-scolarite" tabindex="-1"><header class="fs-hero"><span>'+glyph("notions")+'</span><div><p>ESPACE FAMILLE · SUIVI</p><h2 id="titre-scolarite">Travail et avancement de mes enfants</h2><p>Choisis un enfant pour retrouver ses travaux, ses notions et son programme. Ses discussions et notes privées restent privées.</p></div></header>'+
   (lists(data?.profils).length?'<div data-fs-main></div>':'<p>Aucun enfant rattaché.</p>')+'</section>';
 }
 function mount(node,data,subjectNames){
  if(!node||node.dataset.fsBound)return;
  const host=node.querySelector("[data-fs-main]");
  if(!host)return;
  node.dataset.fsBound="yes";
  const roster=lists(data?.profils);
  let i=0,state="guide",source="tout",workState="tout",notionState="tout",subject="tout",query="",page=1;
  const pretty=k=>subjectNames[k]||k;
  const reset=()=>{source=workState=notionState=subject="tout";query="";page=1;};
  const filters=(field,values,selected,name)=>'<label>'+name+'<select data-fs-filter="'+field+'">'+values.map(([k,v])=>'<option value="'+esc(k)+'"'+(selected===k?" selected":"")+'>'+esc(v)+'</option>').join("")+'</select></label>';
  const all=["tout","Tout afficher"];
  function work(p){
   const work=lists(p.travaux).filter(v=>(source==="tout"||v.origine===source)&&(workState==="tout"?v.etat!=="archive":v.etat===workState));
   return '<div class="fs-filters">'+filters("source",[all,["famille","Famille"],["classe","Classe"]],source,"Origine")+filters("work",[[ "tout","Actifs"],...["a-faire","remis","archive"].map(k=>[k,label[k]])],workState,"État")+'</div>'+
    (work.length?'<ul class="fs-items">'+work.slice(0,page*8).map(x=>'<li><div><strong>'+esc(x.titre)+'</strong><p>'+esc([date(x.echeance),x.nomProfesseur].filter(Boolean).join(" · "))+'</p></div><div class="fs-tags">'+chip(x.origine==="famille"?"famille":"classe",x.origine==="famille"?"Famille":"Classe")+chip(x.etat,label[x.etat]||"")+(x.score?chip("score",x.score.reussis+"/"+x.score.total):"")+(x.relu?chip("acquis","Relu"):"")+'</div></li>').join("")+'</ul>':'<p class="fs-empty">Aucun travail ne correspond à ces filtres.</p>')+more(work.length);
  }
  function more(n){return '<p class="fs-result" role="status">'+Math.min(n,page*8)+' sur '+n+'</p>'+(n>page*8?'<button type="button" class="secondary" data-fs-more>Voir 8 de plus</button>':"");}
  function notions(p){
   const entries=lists(p.notions), subjects=[...new Set(entries.map(n=>n.matiere).filter(x=>typeof x==="string"))].sort((a,b)=>pretty(a).localeCompare(pretty(b),"fr"));
   const filtered=entries.filter(n=>(subject==="tout"||n.matiere===subject)&&(notionState==="tout"||n.etat===notionState)&&slug(n.titre+" "+(pretty(n.matiere)||"")).includes(slug(query.trim())));
   return '<p><span class="demo-badge">Progression simulée</span> '+entries.length+' notions suivies'+(Number.isInteger(p.total)?" sur "+p.total+" au programme de ce niveau":"")+'.</p><div class="fs-progress" aria-label="Répartition des notions">'+progress.map(k=>{const n=entries.filter(v=>v.etat===k).length;return '<button type="button" class="fs-'+k+'" data-fs-progress="'+k+'" aria-pressed="'+(k===notionState)+'"><strong>'+n+'</strong> '+label[k]+'<meter min="0" max="'+Math.max(1,entries.length)+'" value="'+n+'" aria-hidden="true"></meter></button>';}).join("")+'</div>'+
    '<div class="fs-filters"><label>Rechercher une notion<input type="search" data-fs-search maxlength="80" value="'+esc(query)+'" placeholder="Ex. fractions"></label>'+filters("subject",[all,...subjects.map(k=>[k,pretty(k)])],subject,"Matière")+filters("notion",[all,...progress.map(k=>[k,label[k]])],notionState,"Positionnement")+'</div>'+
    (filtered.length?'<ul class="fs-items">'+filtered.slice(0,page*8).map(n=>'<li><div><strong>'+(link(n.id)?'<a href="'+link(n.id)+'">'+esc(n.titre)+'</a>':esc(n.titre))+'</strong><p>'+esc(pretty(n.matiere))+'</p></div><div class="fs-tags">'+chip(n.etat,label[n.etat]||"")+(Number.isInteger(n.score)?chip("score",n.score+" / 100"):"")+'</div></li>').join("")+'</ul>':'<p class="fs-empty">Aucune notion ne correspond à ces filtres.</p>')+more(filtered.length);
  }
  function programme(p){
   const x=p.programme;if(!x)return '<p class="fs-empty">Aucun programme de recette pour ce profil.</p>';
   if(x.dedie)return '<div class="fs-programme"><h3>Parcours de validation 3e</h3><div class="fs-tags">'+chip("classe",x.prepares+" notions préparées")+chip("classe",x.essais+" essais enregistrés")+chip("acquis",x.valides+" notions validées")+'</div><a class="secondary" href="'+root+'/programme-3e">Ouvrir le programme 3e</a></div>';
   const steps=lists(x.etapes);
   return '<p>Créneaux suggérés pour cette recette. Rien n’est ajouté à l’agenda sans action.</p>'+
    (steps.length?'<ol class="fs-items fs-timeline">'+steps.slice(0,page*8).map(v=>'<li><div><strong>'+esc(v.titre)+'</strong><p>'+esc([date(v.jour),v.minutes+" min",label[v.etat]].filter(Boolean).join(" · "))+'</p></div>'+(link(v.notions?.[0])?'<a class="secondary" href="'+link(v.notions[0])+'">Lire la notion</a>':"")+'</li>').join("")+'</ol>':'<p class="fs-empty">Aucune étape proposée.</p>')+more(steps.length);
  }
  function fmtCharge(min){
  if(!Number.isSafeInteger(min)||min<0)return "—";
  return min<60?min+" min":Math.floor(min/60)+" h"+(min%60?" "+String(min%60).padStart(2,"0"):"");
 }
 function chargeFuture(g,steps,max){
  const has=g?.chargeConnue&&steps.length===7, n=has&&steps.reduce((s,x)=>s+x.seances,0);
  const p=g?.previsionDemo, canDemo=Number.isSafeInteger(p?.seances)&&p.seances>0&&Number.isSafeInteger(p.minutes)&&p.minutes>0;
  const label='<h5>Prochains 7 jours · charge déclarée</h5>';
  const declaration=has&&n?'<ul class="fs-load-days">'+steps.map(x=>'<li><span>'+esc(date(x.date).split(" ").slice(0,2).join(" "))+'</span><meter min="0" max="'+max+'" value="'+x.minutes+'" aria-hidden="true"></meter><strong>'+esc(fmtCharge(x.minutes))+'</strong></li>').join("")+'</ul><p class="mini">Durées déclarées des séances prévues et non terminées.</p>':
   has?'<p>Aucune séance prévue n’a été déclarée dans l’agenda. Cela ne veut pas dire que l’enfant est libre.</p>':'<p>La charge déclarée de l’enfant n’est pas renseignée. Choisis un créneau avec lui.</p>';
  return label+declaration+(canDemo?'<p class="fs-charge-forecast"><strong>Prévision Démo (à part)</strong> · '+esc(fmtCharge(p.minutes))+' à la maison sur '+esc(p.seances)+' séances. Non déclarées, non réalisées.</p>':'');
 }
 function historiqueCharge(g){
  const h=g?.historiqueCharge;
  if(!Array.isArray(h?.semaines))return '<p>Les semaines précédentes n’ont pas pu être lues.</p>';
  const rows=h.semaines.filter(w=>/^\d{4}-\d{2}-\d{2}$/.test(w?.debut||"")&&/^\d{4}-\d{2}-\d{2}$/.test(w?.fin||"")).slice(0,3);
  const max=Math.max(60,...rows.map(w=>w.demo?.minutes||0));
  const ok=r=>Number.isSafeInteger(r?.minutes)&&r.minutes>0&&Number.isSafeInteger(r.seances)&&r.seances>0;
  return '<section class="fs-charge-history" aria-labelledby="titre-charge-history"><h5 id="titre-charge-history">Travail à la maison · semaines récentes</h5><p>Le temps saisi et le temps de démo sont distincts et ne s’additionnent pas.</p><ol>'+rows.map(w=>{
   const range=date(w.debut).split(" ").slice(0,2).join(" ")+" – "+date(w.fin).split(" ").slice(0,2).join(" ");
   return '<li><div class="fs-charge-week"><strong>'+esc(range)+'</strong><span>'+(w.encours?"Semaine en cours":"Semaine passée")+'</span></div><div class="fs-charge-readings"><p><b>Temps saisi</b><span>'+(ok(w.termine)?esc(fmtCharge(w.termine.minutes))+" · "+esc(w.termine.seances)+" séance"+(w.termine.seances>1?"s":""):"Non renseigné")+'</span></p><p><b>Réalisé · Démo</b><span>'+(ok(w.demo)?esc(fmtCharge(w.demo.minutes))+" · "+esc(w.demo.seances)+" séances":h.demoDisponible?"Non renseigné":"Indisponible")+'</span>'+(ok(w.demo)?'<meter value="'+w.demo.minutes+'" min="0" max="'+max+'" aria-hidden="true"></meter>':'')+'</p></div></li>';
  }).join("")+'</ol><p class="mini">Les titres, heures exactes, notes et le journal privé de l’enfant ne sont pas affichés.</p></section>';
 }

 function guide(p){
   const g=p.guide, steps=lists(g?.jours).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isInteger(x.minutes)&&Number.isInteger(x.seances)).slice(0,7);
   const pending=lists(p.travaux).filter(x=>x.etat==="a-faire");
   const next=pending.find(x=>x.echeance&&x.echeance>=g?.jour)||pending[0];
   const notions=lists(p.notions), consolidate=notions.find(n=>n.etat==="a-consolider"&&link(n.id)), prepare=consolidate||notions.find(n=>n.etat==="en-cours"&&link(n.id));
   const review=!p.travauxFamillePartages&&lists(p.travaux).find(x=>x.etat==="remis"&&!x.relu&&x.origine==="famille");
   const nearest=steps.find(x=>x.seances>0&&x.minutes>0&&x.minutes<=30&&(!next?.echeance||x.date<=next.echeance));
   const max=Math.max(60,...steps.map(x=>x.minutes));
   const nextCopy=next?"Commence par reformuler la consigne de « "+next.titre+" »"+(next.echeance?" (échéance : "+date(next.echeance)+")":"")+".":"Propose à l’enfant de choisir une notion et un objectif de séance.";
   const plan=root+"/agenda?"+new URLSearchParams({duree:"15",accompagnement:"coach",...(nearest?{date:nearest.date}:{})})+"#ag-form";
   const tile=(type,title,copy,actions)=>'<section><span class="fs-guide-icon">'+glyph(type)+'</span><h4>'+title+'</h4><p>'+esc(copy)+'</p><div class="fs-guide-actions">'+actions+'</div></section>';
   return '<div class="fs-load"><h4>Charge de travail et repères des semaines passées</h4>'+chargeFuture(g,steps,max)+historiqueCharge(g)+'</div><div class="fs-guide">'+
    tile("travaux","En autonomie",nextCopy,(prepare?'<a class="secondary" href="'+link(prepare.id)+'">Ouvrir une notion à revoir</a>':'<button type="button" class="secondary" data-fs-tab="travaux">Voir les travaux</button>'))+
    tile("notions","Avec un professeur IA ou Lia",prepare?"Quand une méthode bloque, essaie d’abord une question ciblée sur « "+prepare.titre+" ». Le guide de la notion fonctionne sans IA.":"Pour une question de méthode, choisis une notion ou demande à Lia de proposer une approche.",
      (prepare?'<a class="secondary" href="'+link(prepare.id)+'#discussion-notion">Ouvrir le guide du professeur</a>':'<button type="button" class="secondary" data-fs-tab="notions">Choisir une notion</button>')+
      '<a class="secondary" href="'+root+'/discuter?depuis=famille&amp;objectif=accompagner">Préparer une question à Lia</a>'+(p.contactEnfant?'<a class="secondary" data-family-prof-contact="'+esc(p.contactEnfant)+'" href="#famille-professeurs">Voir les professeurs rattachés</a>':""))+
    tile("programme","Avec un parent",review?"Relis « "+review.titre+" » avec l’enfant : demande-lui ce qu’il referait différemment.":
      nearest?"Le "+date(nearest.date)+" présente une charge déclarée plutôt légère. Propose un point de 15 minutes et vérifiez ensemble qu’il est disponible.":"Propose un point de 15 minutes pour identifier un blocage et convenir de la prochaine étape.",
      (review?'<a class="secondary" href="#famille-relecture">Relire une remise</a>':"")+'<a class="secondary" href="'+esc(plan)+'">Préparer un point dans mon agenda</a>')+
    '</div>';
  }
  function draw(focus){
   const p=roster[i], [done,total]=tally(p);
   host.innerHTML='<div class="fs-roster" role="group" aria-label="Choisir un enfant à suivre">'+roster.map((x,j)=>{const [r,t]=tally(x);return '<button type="button" data-fs-person="'+j+'" aria-pressed="'+(i===j)+'"><span class="fs-avatar fs-tone-'+(j%3)+'">'+glyph("avatar")+'</span><span><strong>'+esc(x.nom)+'</strong><small>'+esc(x.niveau||"Niveau non renseigné")+' · '+r+'/'+t+' remis</small></span></button>';}).join("")+'</div>'+
     '<div class="fs-inner"><div class="fs-name"><h3>'+esc(p.nom)+'</h3><p>'+done+' remis sur '+total+' travaux actifs</p>'+(p.travauxFamillePartages?'<p class="mini">Les travaux partagés du foyer sont inclus. Leur relecture reste réservée au parent qui les a attribués.</p>':'')+'</div><div class="fs-tabs" role="group" aria-label="Vue du suivi">'+Object.entries(tabs).map(([k,v])=>'<button type="button" data-fs-tab="'+k+'" aria-pressed="'+(state===k)+'">'+glyph(k)+esc(v)+'</button>').join("")+'</div>'+
     (state==="guide"?guide(p):state==="notions"?notions(p):state==="programme"?programme(p):work(p))+'</div>';
   if(focus)host.querySelector(focus)?.focus({preventScroll:true});
  }
  host.addEventListener("click",ev=>{
   const b=ev.target.closest("button");if(!b)return;
   if(b.matches("[data-fs-person]")){i=Number(b.dataset.fsPerson);reset();draw('[data-fs-person="'+i+'"]');}
   if(b.matches("[data-fs-tab]")){state=b.dataset.fsTab;reset();draw('.fs-tabs [data-fs-tab="'+state+'"]');}
   if(b.matches("[data-fs-progress]")){const k=b.dataset.fsProgress;notionState=notionState===k?"tout":k;page=1;draw('[data-fs-progress="'+k+'"]');}
   if(b.matches("[data-fs-more]")){page++;draw("[data-fs-more]");if(!host.querySelector("[data-fs-more]")){const target=host.querySelector(".fs-result");target?.setAttribute("tabindex","-1");target?.focus({preventScroll:true});}}
  });
  host.addEventListener("change",ev=>{
   const f=ev.target.dataset.fsFilter;if(!f)return;
   if(f==="source")source=ev.target.value;else if(f==="work")workState=ev.target.value;else if(f==="subject")subject=ev.target.value;else if(f==="notion")notionState=ev.target.value;
   page=1;draw('[data-fs-filter="'+f+'"]');
  });
  function search(ev){
   if(!ev.target.matches("[data-fs-search]")||ev.isComposing)return;
   const f=ev.target,p=f.selectionStart;query=f.value;page=1;draw("[data-fs-search]");
   try{host.querySelector("[data-fs-search]")?.setSelectionRange(p,p);}catch{}
  }
  host.addEventListener("input",search);
  host.addEventListener("compositionend",search);
  draw();
 }
 return Object.freeze({shell,mount});
})();
