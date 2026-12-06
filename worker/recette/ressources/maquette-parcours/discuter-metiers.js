/* Préparer un nouveau brouillon de démo à l’arrivée depuis Métiers.
   La recette connectée interprète déjà ces agents dans son propre composeur. */
(()=>{
 "use strict";
 if(document.body.dataset.module!=="discuter"||location.hash||recetteConnexion.liveHere)return;
 const key=new URLSearchParams(location.search).get("agent");
 const career=typeof careerTeaching!=="undefined"?careerTeaching.fromLocation(location):null;
 const guides={orientation:"Clara · orientation",metiers:"Mehdi · métiers"};
 if(!career&&!Object.hasOwn(guides,key))return;
 if(career&&career.agent!=="lia")agents[career.agent]=career.label;
 else if(!career)Object.assign(agents,guides);
 // Une valeur sans fil sélectionné évite d’insérer le brouillon dans un exemple existant.
 discussionId=":brouillon-metiers";
 chatDraft.set(undefined,{agent:career?.agent||key,text:career?.text||""});
 render();
 if(career){
  const n=document.createElement("aside"), p=document.createElement("p"), a=document.createElement("a");
  n.className="discussion-career";
  p.textContent=career.job+" · "+career.title+". Brouillon de démo : aucun professeur ni modèle n’est contacté.";
  a.href=career.jobUrl;a.textContent="Retour au métier";n.append(p,a);
  out.querySelector(".discussion-composer")?.before(n);
 }
 out.addEventListener("submit",e=>{
  if(e.target.dataset.form!=="chat"||thread()||state.threads.length<30)return;
  e.preventDefault();e.stopImmediatePropagation();say("Cet onglet contient déjà 30 fils.");
 },true);
})();
