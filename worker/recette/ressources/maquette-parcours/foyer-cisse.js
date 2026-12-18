const klCisseAliases=["parent-demo-a43ba1a4-1","parent-demo-a43ba1a4-2","eleve-cp-1","eleve-effectif-f749a283-5","eleve-effectif-ba67845c-6","prof-cp","prof-lycee-maths","parent-prof-t"];
async function klMountCisse(){
 const c=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 if(!c?.active||!klCisseAliases.includes(c.account))return;
 let d;try{d=await c.request("/maquette/carnet-pluie");}catch{return;}
 if(!d?.fiches?.length)return;
 const root=document.querySelector("main");if(!root||document.getElementById("cisse-carnet"))return;
 const view=document.body.dataset.module||document.body.dataset.view;
 if(!["agenda","famille","parcours","progression","enseigner","suivi"].includes(view))return;
 const e=(tag,t)=>{const a=document.createElement(tag);if(t)a.textContent=t;return a;};
 const h=e("section");h.id="cisse-carnet";h.className="card";h.setAttribute("aria-label","Carnet de pluie des Cissé–Ramananjato");
 h.append(e("p","PROJET DE DÉMONSTRATION"),e("h2","Le carnet de pluie"),e("p",d.mode==="enseignant"?"Retour pédagogique simulé sur l’élève dont tu assures le suivi. Aucune note scolaire ni messagerie n’est modifiée.":"Un carnet passe d’une maison à l’autre : trois enfants ont chacun leur manière de raconter la pluie à La Réunion."));
 for(const p of d.fiches){
  const card=e("article");card.append(e("h3",p.nom+" · "+p.classe),e("p",p.objectif),e("p","Repères du projet : "+p.points.map(x=>x+"/4").join(" → ")+" (pas des notes scolaires)."));
  if(p.intérêt)card.append(e("p",p.intérêt));
  card.append(e("small",p.ecole+" · "+p.enseignant));h.append(card);
 }
 const format=new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Indian/Reunion"}), date=x=>format.format(new Date(x+"T12:00:00+04:00"));
 for(const [t,list] of [["Historique du projet",d.historique],["Suite prévue",d.aVenir]]){
  if(!list?.length)continue;
  const block=e("details");block.open=t==="Suite prévue";block.append(e("summary",t+" · "+list.length));
  const ul=e("ul");for(const v of list){const li=e("li");li.append(e("strong",date(v.day)+" · "+v.title),e("p",v.detail));ul.append(li);}
  block.append(ul);h.append(block);
 }
 const link=e("a","Lire l’histoire du foyer dans le guide");link.href="/maquette-parcours/guide-parcours#foyer-cisse";h.append(link);
 root.append(h);
}
if(document.readyState==="complete")void klMountCisse();else document.addEventListener("DOMContentLoaded",()=>void klMountCisse(),{once:true});
