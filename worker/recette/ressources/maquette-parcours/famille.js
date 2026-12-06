"use strict";
globalThis.familyDashboard=(()=>{
 const root="/maquette-parcours", list=x=>Array.isArray(x)?x:[], escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion"}).format(new Date());
 const date=iso=>{
  const parsed=/^\d{4}-\d{2}-\d{2}$/.test(iso||"")?new Date(iso+"T12:00:00Z"):null;
  return parsed&&!Number.isNaN(+parsed)?new Intl.DateTimeFormat("fr-FR",{dateStyle:"long",timeZone:"UTC"}).format(parsed):"Sans échéance";
 };
 const icon=name=>{
  const paths={family:'<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 21v-2a6 6 0 0 1 12 0v2m2-6a4 4 0 0 1 6 4v2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 5h3"/>',review:'<rect x="5" y="4" width="14" height="17" rx="3"/><path d="m8 13 3 3 5-6"/>',work:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m-13 6h18"/>'};
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
 };
 const illustration='<svg viewBox="0 0 310 180" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="family-note-paper" x2="1" y2="1"><stop stop-color="#f6fbff"/><stop offset="1" stop-color="#d9e8fb"/></linearGradient></defs><path d="M38 115C8 73 60 17 130 30s124 19 145 60c27 53-41 67-99 69-49 2-108-3-138-44Z" fill="#ffffff1f"/><path d="M43 143c45-42 130 2 212-72" fill="none" stroke="#abd4ef" stroke-width="2" stroke-dasharray="5 6"/><g transform="translate(43 32) rotate(-8 70 50)"><rect x="4" y="6" width="132" height="100" rx="13" fill="#132f4d"/><rect width="132" height="100" rx="13" fill="url(#family-note-paper)"/><path d="M0 13A13 13 0 0 1 13 0h106a13 13 0 0 1 13 13v13H0Z" fill="#82c7df"/><path d="M29-5v12m74-12v12" stroke="#e9faff" stroke-width="5" stroke-linecap="round"/><rect x="15" y="38" width="20" height="13" rx="4" fill="#b9ddf8"/><rect x="44" y="38" width="20" height="13" rx="4" fill="#c2d5ee"/><rect x="73" y="38" width="44" height="13" rx="4" fill="#c2d5ee"/><rect x="15" y="60" width="20" height="13" rx="4" fill="#c2d5ee"/><rect x="44" y="60" width="20" height="13" rx="4" fill="#86cdb1"/><path d="m49 66 4 3 6-7" fill="none" stroke="#145b49" stroke-width="2" stroke-linecap="round"/><rect x="73" y="60" width="44" height="13" rx="4" fill="#c2d5ee"/></g><g transform="translate(160 69) rotate(7 52 35)"><rect x="3" y="6" width="103" height="68" rx="12" fill="#132f4d"/><rect width="103" height="68" rx="12" fill="#e1f4ec"/><circle cx="24" cy="23" r="8" fill="#468c75"/><circle cx="43" cy="29" r="6" fill="#69a992"/><path d="M10 47c1-11 24-11 26 0m3 0c1-6 13-6 15 0" fill="#468c7560"/><path d="M61 25h28m-28 11h20m-20 11h25" stroke="#71a895" stroke-width="3" stroke-linecap="round"/></g><path d="M245 42v14m-7-7h14m-191 92v13m-6-6h12" stroke="#bcebdd" stroke-width="2.6" stroke-linecap="round"/></svg>';
 const link=(href,label,style="secondary")=>'<a class="'+style+'" href="'+escape(href)+'">'+escape(label)+'</a>';
 const panel=(id,title,body)=>'<section id="'+id+'" class="card family-panel" tabindex="-1" aria-labelledby="'+id+'-titre"><h2 id="'+id+'-titre">'+escape(title)+'</h2>'+body+'</section>';
 function overview({parent,connected,people=[],entries=[],canAssign=false,reviewKnown=true,gestion=""}){
  const active=entries.filter(a=>!a.archived), open=active.filter(a=>!a.done);
  const day=today(), late=open.filter(a=>a.end&&a.end<day).sort((a,b)=>a.end.localeCompare(b.end,"fr")), overdue=late.length;
  const next=open.filter(a=>a.end&&a.end>=day).sort((a,b)=>a.end.localeCompare(b.end,"fr"))[0];
  const reviews=reviewKnown?active.filter(a=>a.review):[];
  const taskAnchor=parent?"#famille-travaux":"#famille-devoirs";
  const main=!parent?link(connected?root+"/bureau#bureau-travaux":taskAnchor,connected?"Ouvrir Faire mes travaux":"Voir mes devoirs","primary"):
   reviews.length?link("#famille-relecture","Relire les travaux remis","primary"):
   overdue?link("#famille-retards","Voir les travaux en retard","primary"):
   canAssign?link("#famille-attribuer","Attribuer un travail","primary"):link(gestion?"#famille-gestion":"#famille-enfants","Voir les rattachements","primary");
  const tiles=[
   ["work",String(open.length),overdue?"À faire · "+overdue+" en retard":"Travaux à faire",taskAnchor],
   ["calendar",next?date(next.end):"Aucune échéance",next?[next.title,next.person,next.origin].filter(Boolean).join(" · "):"Pas de travail à venir avec une date",next?taskAnchor:root+"/agenda?vue=kanban"],
   ["review",parent?(reviewKnown?String(reviews.length):"Indisponible"):String(active.filter(a=>a.done).length),parent?(connected?"Remises à relire par la famille":"Confirmations à donner"):"Travaux terminés",parent?"#famille-relecture":taskAnchor]
  ];
  return '<section class="family-hero" aria-labelledby="sommaire-famille"><div><p class="family-kicker">'+(parent?"TABLEAU DE BORD PARENT":"TABLEAU DE BORD ÉLÈVE")+(connected?" · RECETTE":" · DÉMO")+'</p><h2 id="sommaire-famille">'+(parent?"Accompagner au quotidien":"Mes travaux, au même endroit")+'</h2><p>'+(parent?"Choisis quoi faire en priorité : suivre les échéances, attribuer un travail ou relire une remise. Les travaux de classe partagés restent consultables à part.":"Repère ce qui est à rendre et distingue les travaux de ta famille de ceux de tes professeurs.")+'</p><div class="family-actions">'+main+(parent&&canAssign&&!main.includes("#famille-attribuer")?link("#famille-attribuer","Attribuer un travail"):"")+link(root+"/agenda?vue=kanban","Ouvrir Mon Agenda")+(parent&&connected?link(root+"/discuter?depuis=famille&conversation=professeurs","Voir les professeurs rattachés")+link("#famille-historique","Historique")+link("#famille-professeurs-ia","Professeurs IA"):"")+link(root+"/discuter?depuis=famille",parent?"Discuter avec Lia et les agents":"M’organiser avec Lia")+link(root,"Retour à l’accueil")+'</div></div><div class="family-art" aria-hidden="true">'+illustration+'</div></section>'+
   '<ul class="family-tiles" aria-label="Les repères de l’espace famille">'+tiles.map(([type,n,caption,url])=>'<li><a href="'+escape(url)+'">'+icon(type)+'<span><strong>'+escape(n)+'</strong><small>'+escape(caption)+'</small></span><span class="family-arrow" aria-hidden="true">→</span></a></li>').join("")+'</ul>'+
   (parent?'<nav class="family-jump" aria-label="Raccourcis famille">'+(overdue?link("#famille-retards","Retards"):"")+
    (gestion?link("#famille-gestion","Gérer ma famille"):"")+(connected?link("#scolarite","Suivre mes enfants"):"")+link(taskAnchor,"Travaux famille")+link("#famille-classe","Travaux de classe")+link("#famille-autorisations","Réglages")+'</nav>':"")+
   (overdue?panel("famille-retards","Échéances dépassées",'<ul class="family-late">'+late.slice(0,4).map(a=>'<li><strong>'+escape(a.title)+'</strong><span>'+escape([date(a.end),a.person,a.origin].filter(Boolean).join(" · "))+'</span></li>').join("")+'</ul>'+
    (overdue>4?'<p>'+overdue+' travaux en retard au total.</p>':"")+'<div class="family-actions">'+link(taskAnchor,parent?"Consulter les travaux de la famille":"Consulter mes travaux")+'</div>'):"")+
   (parent?gestion||panel("famille-enfants","Enfants rattachés",people.length?'<ul class="family-children">'+people.map(x=>'<li>'+icon("family")+'<div><strong>'+escape(x.label)+'</strong>'+(x.detail?'<span>'+escape(x.detail)+'</span>':"")+'</div></li>').join("")+'</ul>':'<p>Aucun enfant rattaché à ce compte. L’attribution n’est pas disponible.</p>'):"");
 }
 function parentEntries({activities,results,people,ack,title}){
  return list(activities).flatMap(a=>{
   const linked=list(people).filter(e=>a.enfantId?e.id===a.enfantId:a.famille===true||a.famille===1||list(results).some(r=>r.activite===a.id&&r.eleve===e.id));
   return linked.map(e=>{
    const r=list(results).find(r=>r.activite===a.id&&r.eleve===e.id), done=r?.termine===true;
    return {child:e.id,title:title(a),end:a.echeance||"",person:e.prenom||e.pseudo,archived:a.statut!=="active",done,review:done&&a.statut==="active"&&!ack("famille",a.id,e.id),origin:"Famille"};
   });
  });
 }
 function parentAgenda(seances){
  const next=list(seances).filter(e=>e&&typeof e.slot==="string"&&/^\d{4}-\d{2}-\d{2} · \d{2}:\d{2}$/.test(e.slot)&&!e.done).sort((a,b)=>a.slot.localeCompare(b.slot)).slice(0,4);
  const items=next.map(e=>{
   const [day,heure]=e.slot.split(" · ");
   return '<li><strong>'+escape(e.title)+'</strong><span>'+escape([e.job,date(day)+" à "+heure,e.duration+" min"].filter(Boolean).join(" · "))+'</span>'+link(root+"/agenda?vue=jour&date="+day,"Ouvrir cette journée")+'</li>';
  }).join("");
  return panel("famille-agenda","Mes tâches de parent",'<p>Ce sont tes créneaux, pas des devoirs ajoutés aux agendas des enfants.</p>'+
    (seances===null?'<p role="status">L’agenda personnel n’a pas pu être chargé.</p>':items?'<ul class="family-late">'+items+'</ul>':'<p>Aucune tâche personnelle ouverte.</p>')+
    '<div class="family-actions">'+link(root+"/agenda","Gérer mes tâches dans Mon Agenda")+'</div>');
 }
 function focusAnchor(){
  const hash=location.hash.slice(1);
  if(!/^famille-(attribuer|travaux|relecture|classe|enfants|gestion|devoirs|autorisations|retards|agenda)$/.test(hash))return;
  document.getElementById(hash)?.focus();
 }
 return Object.freeze({overview, panel, link, parentEntries, parentAgenda, focusAnchor, date});
})();
