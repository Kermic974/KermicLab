/* Only the current connected synthetic child may load their display preferences. */
(async()=>{
 try{
  const k=sessionStorage.getItem("kermiclab:maquette:recette");
  if(k!=="enfant"&&!/^(?:enfant|eleve)-[a-z0-9-]+$/.test(k||""))return;
  const s=JSON.parse(sessionStorage.getItem("kermiclab/personas/"+k+"/kermiclab:compte-local:session"))?.serveur;
  if(!s||!/^[-_A-Za-z0-9]{43}$/.test(s.jeton)||s.expire<=Date.now()/1000)return;
  const r=await fetch("/recette/personas-api/"+k+"/maquette/famille-controles",{headers:{authorization:"Bearer "+s.jeton},credentials:"same-origin",cache:"no-store",redirect:"error"});
  if(!r.ok)return;
  const x=await r.json(), el=document.documentElement;
  el.dataset.childText=["agrandi","tres-grand"].includes(x.texte)?x.texte:"standard";
  el.dataset.childContrast=String(x.contraste===true);
  el.dataset.childMotion=String(x.animations===true);
 }catch{}
})();
