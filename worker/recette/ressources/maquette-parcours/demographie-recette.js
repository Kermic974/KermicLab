async function mountDemoCohort(){
 const c=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 if(!c?.active)return;
 let d;try{d=await c.request("/maquette/demographie-recette");}catch{return;}
 if(!d?.nomFamille&&!d?.composition&&!d?.enfantHorsPlateforme)return;
 const s=document.createElement("section");s.className="card";s.id="identite-foyer-demo";
 const text=(tag,str)=>{const a=document.createElement(tag);a.textContent=str;s.append(a);};
 text("h2","Identité et foyer de démonstration");
 if(d.nomFamille)text("p","Nom de famille : "+d.nomFamille);
 if(d.composition)text("p","Composition du foyer : "+d.composition+".");
 if(d.enfantHorsPlateforme)text("p","Scénario fictif : un enfant de "+d.enfantHorsPlateforme.age+" ans, sans compte KermicLab. Aucun accès ni dossier élève associé.");
 document.querySelector("main")?.append(s);
}
if(document.readyState==="complete")void mountDemoCohort();else document.addEventListener("DOMContentLoaded",()=>void mountDemoCohort(),{once:true});
