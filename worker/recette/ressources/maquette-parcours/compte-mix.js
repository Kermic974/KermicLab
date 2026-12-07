globalThis.accountMix=(()=>{
 const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const labels={solo:"Solo IA",parent:"Foyer Parent",enseignant:"Enseignant"}, origin={direct:"Forfait du compte",famille:"Rattachement au foyer",classe:"Rattachement à une classe"};
 function markup(x,{dual=false}={}){
  if(!x||!x.forfait)return "";
  const meters=(Array.isArray(x.quotas)?x.quotas:[]).filter(q=>Object.hasOwn(labels,q.perimetre)&&Object.hasOwn(origin,q.source)&&Number.isInteger(q.plafond)&&Number.isInteger(q.restant));
  const child=x.profil==="eleve";
  const title=child?"Accès de recette de l’élève":"Forfait de recette actif";
  const change=child?"Le forfait direct reste Gratuit. Un quota rattaché n’ouvre pas d’abonnement ni de droit réel.":"Ce forfait ne modifie ni les rôles, ni les liens, ni les droits de production.";
  const recap=meters.length?'<ul class="account-mix-meters">'+meters.map(q=>'<li><span><strong>'+labels[q.perimetre]+'</strong><small>'+origin[q.source]+'</small></span><strong>'+q.restant+' / '+q.plafond+'</strong></li>').join("")+'</ul>':'<p>Aucun échange IA inclus dans ce forfait.</p>';
  const switcher=dual?'<div class="actions"><a class="secondary" href="/maquette-parcours/famille">Ouvrir la vue Parent</a><a class="secondary" href="/maquette-parcours/enseigner">Ouvrir la vue Enseignant</a></div>':"";
  return '<section class="account-mix"><p class="account-tag">'+title+'</p><p><strong>'+safe(x.forfait.name)+'</strong> <span class="account-pill">Simulation</span></p>'+recap+
   (meters.length?'<p class="mini">Échanges restants / plafond mensuel · La Réunion.'+(child&&!x.iaAutorisee?' IA bloquée : accord parental manquant.':'')+'</p>':"")+'<p class="mini">'+change+'</p>'+switcher+'</section>';
 }
 return Object.freeze({markup});
})();
