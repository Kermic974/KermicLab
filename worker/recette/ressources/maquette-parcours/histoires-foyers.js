async function klMountHistoireFoyer(){
 const c=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 if(!c?.active)return;
 const root=document.querySelector("main");if(!root||document.getElementById("histoire-foyer"))return;
 const view=document.body.dataset.module||document.body.dataset.view;
 if(!["agenda","famille","parcours","progression","bureau","compte"].includes(view))return;
 let d;try{d=await c.request("/maquette/histoire-foyer");}catch{return;}
 if(!d?.projet||!d.mode)return;
 const e=(tag,t)=>{const a=document.createElement(tag);if(t)a.textContent=t;return a;};
 const h=e("section");h.id="histoire-foyer";h.className="card";h.setAttribute("aria-label",d.mode==="solo"?"Histoire du profil indépendant":"Histoire du foyer");
 h.append(e("p",d.mode==="solo"?"PARCOURS INDÉPENDANT · DÉMO":"HISTOIRE DU FOYER · DÉMO"),e("h2",d.projet));
 if(d.contexte)h.append(e("p",d.contexte));
 if(d.objectif)h.append(e("p","Objectif : "+d.objectif));
 if(d.soloProfil){
  const f=d.soloProfil;
  const plans={"solo-ia":"Solo avec IA","solo-base":"Solo sans IA","gratuit":"Gratuit"};
  h.append(e("h3",f.nom+" · "+f.age+" ans · "+(plans[f.plan]||"Offre de recette")));
  h.append(e("p",f.metierNom?"Métier visé : "+f.metierNom:"Notion à retrouver : "+f.objectifApprentissage),e("p",f.rythme));
  h.append(e("p",f.lien?"Lien avec "+f.lien.nom+" : "+f.lien.type+" ("+f.lien.etat+"). Aucune inscription ni réservation.":"Parcours autonome, sans rattachement à un établissement."));
  const link=e("a",f.metierNom?"Voir cet objectif dans mon carnet métiers":"Explorer les notions dans Mon Parcours");link.href=f.metierNom?"/maquette-parcours/parcours#carnet-metiers":"/maquette-parcours/parcours#notions";h.append(link);
 }
 if(d.guide){const link=e("a","Lire l’histoire détaillée dans le guide");link.href="/maquette-parcours/guide-parcours#"+encodeURIComponent(d.guide);h.append(link);}
 if(d.enfants.length){
  const l=e("ul");for(const p of d.enfants){
   const li=e("li");li.append(e("strong",p.nom+" · "+p.classe+" · "+p.etablissement));
   if(!d.guide)li.append(e("p",p.notion+" : "+p.mission));l.append(li);
  }h.append(l);
 }
 const fmt=x=>new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Indian/Reunion"}).format(new Date(x+"T12:00:00+04:00"));
 for(const [t,list] of [["Dernières étapes",d.historique],["Prochaine étape",d.aVenir]]){
  if(!list?.length)continue;const box=e("details");box.open=t==="Prochaine étape";box.append(e("summary",t));const ul=e("ul");
  for(const x of list){const li=e("li");li.append(e("strong",fmt(x.date)+" · "+x.heure+" · "+x.titre),e("p",x.detail));ul.append(li);}
  box.append(ul);h.append(box);
 }
 root.append(h);
}
if(document.readyState==="complete")void klMountHistoireFoyer();else document.addEventListener("DOMContentLoaded",()=>void klMountHistoireFoyer(),{once:true});
