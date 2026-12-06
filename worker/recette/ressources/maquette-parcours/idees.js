(()=>{
 "use strict";
 const f=document.getElementById("idea-local"),box=document.getElementById("idee-texte"),status=document.getElementById("idee-etat");
 if(!f||!box||!status)return;
 const persona=typeof recetteConnexion==="undefined"?"demo":recetteConnexion.persona;
 let scope=typeof persona==="string"&&/^[a-z0-9-]{1,80}$/.test(persona)?persona:"demo";
 // Keep each fictional account's draft separate; never fall back to another account's draft.
 try{const id=sessionStorage.getItem("kermiclab:maquette:recette");if(id&&/^[a-z0-9-]{1,80}$/.test(id))scope=id;}catch{}
 const key="kermiclab:maquette:idee-locale:v1:"+scope;
 const clear=document.getElementById("idea-clear");
 try{box.value=(sessionStorage.getItem(key)||"").slice(0,800);}catch{}
 for(const control of f.querySelectorAll("textarea,button"))control.disabled=false;
 f.addEventListener("submit",e=>{
  e.preventDefault();
  const idea=box.value.trim();if(!idea){status.textContent="Écris une idée avant de la garder.";return;}
  try{sessionStorage.setItem(key,idea);status.textContent="Brouillon gardé dans cet onglet. Rien n’a été envoyé.";}
  catch{status.textContent="Le navigateur n’a pas pu garder ce brouillon. Rien n’a été envoyé.";}
 });
 clear.addEventListener("click",()=>{
  try{sessionStorage.removeItem(key);box.value="";status.textContent="Brouillon effacé.";box.focus();}
  catch{status.textContent="Le navigateur n’a pas pu effacer le brouillon.";}
 });
})();
