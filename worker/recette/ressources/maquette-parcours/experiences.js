/* Le jeu tourne dans un cadre isolé. Seuls le record/la tuile ou les deux jalons connus en sortent. */
(()=>{
 "use strict";
 const game=document.body.dataset.module==="jouer-2048"?"2048":"cercle";
 const demoKey="kermiclab:maquette:experiences:v1";
 const connected=recetteConnexion.liveHere;
 const get=id=>document.getElementById(id);
 const status=get("experience-status"), resume=get("experience-score"), target=get("experience-frame"), retry=get("experience-relancer");
 const from=typeof URLSearchParams==="function"?new URLSearchParams(location.search).get("notion"):null;
 const back=get("experience-notion");
 if(back&&from===(game==="2048"?"puissances":"trigo-cercle")){
  back.href="/maquette-parcours/parcours?notion="+encodeURIComponent(from)+"&onglet=experiences";back.hidden=false;
 }
 const blank={record:0,tuile:0,jalons:0}, rank=n=>[0,32,64,128,2048].reduce((r,v,i)=>n>=v?i:r,0);
 const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 function normalise(o){
  return o&&integer(o.record,1000000000)&&integer(o.tuile,131072)&&(o.tuile===0||o.tuile>=2&&!(o.tuile&(o.tuile-1)))&&integer(o.jalons,3)?
   {record:o.record,tuile:o.tuile,jalons:o.jalons}:null;
 }
 function lireRole(){
  try{
   const stored=JSON.parse(sessionStorage.getItem("kermiclab:maquette-parcours-v1"));
   return ["eleve","parent","prof","solo"].includes(stored?.role)?stored.role:"eleve";
  }catch{return "eleve";}
 }
 const storage=demoKey+":"+lireRole();
 const merge=(a,b)=>({record:Math.max(a.record,b.record),tuile:Math.max(a.tuile,b.tuile),jalons:a.jalons|b.jalons});
 const differs=(a,b)=>a.record!==b.record||a.tuile!==b.tuile||a.jalons!==b.jalons;
 let current=blank, persisted=blank, frame, busy=false, err=false, timer;
 function paint(){
  resume.textContent=game==="2048"?
   "Record : "+current.record+" points · Meilleure tuile : "+(current.tuile||"aucune"):
   "Jalons du Labo : "+((current.jalons&1?1:0)+(current.jalons&2?1:0))+"/2 · "+(current.jalons&1?"Angle droit acquis":"Angle droit à découvrir")+" · "+(current.jalons&2?"Jeu réussi":"Jeu à réussir");
 }
 async function save(){
  if(busy||!differs(current,persisted))return;
  busy=true;
  const snapshot=current;
  try{
   if(connected){
    status.textContent="Enregistrement dans la préprod…";
    const delta=game==="2048"?{experience:"2048",record:snapshot.record,tuile:snapshot.tuile}:{experience:"cercle",jalons:snapshot.jalons};
    const confirmed=normalise(await recetteConnexion.request("/maquette/experiences","PUT",delta));
    if(!confirmed)throw Error("progression-invalide");
    persisted=confirmed;
   } else{
    const last=normalise(JSON.parse(sessionStorage.getItem(storage)))||blank;
    persisted=merge(snapshot,last);sessionStorage.setItem(storage,JSON.stringify(persisted));
   }
   current=merge(current,persisted);err=false;
   status.textContent=connected?"Progression enregistrée pour ce compte de recette.":"Progression Démo enregistrée dans cet onglet.";
   retry.hidden=true;
   paint();
  }catch(e){err=true;status.textContent=connected?"Progression non enregistrée. "+recetteConnexion.explain(e):"Ce navigateur ne permet pas de garder la progression Démo.";retry.hidden=false;}
  finally{busy=false;if(!err&&differs(current,persisted))void save();}
 }
 function fromFrame(e){
  if(e.origin!=="null"||!frame||e.source!==frame.contentWindow||!e.data||typeof e.data!=="object")return;
  const d=e.data;
  if(game==="2048"){
   if(d.type==="kermiclab:trophees:pret"&&d.module==="2048"){
    frame.contentWindow.postMessage({type:"kermiclab:trophees:charger",module:"2048",etat:{debloque:rank(current.tuile),record:current.record,meilleureTuile:current.tuile}},"*");
    clearTimeout(timer);
    return;
   }
   if(d.type!=="kermiclab:trophees:progres"||d.module!=="2048"||d.genre!=="jeux")return;
   const candidate=normalise({record:d.etat?.record,tuile:d.etat?.meilleureTuile,jalons:0});if(!candidate)return;
   current=merge(current,candidate);
  }else{
   if(d.type!=="kermiclab:labo"||d.v!==1)return;
   if(d.action==="pret"){clearTimeout(timer);return;}
   if(d.action!=="reussite"||!["angle","jeu"].includes(d.jalon))return;
   current=merge(current,{...blank,jalons:d.jalon==="angle"?1:2});
  }
  paint();void save();
 }
 function open(){
  target.replaceChildren();
  frame=document.createElement("iframe");frame.title=game==="2048"?"Jeu 2048 complet":"Labo du cercle trigonométrique complet";
  frame.setAttribute("sandbox","allow-scripts");frame.referrerPolicy="no-referrer";frame.dataset.jeu=game;
  frame.src="/maquette-parcours/contenu-"+game+".html"+(game==="cercle"?"?mode=explore":"");
  target.append(frame);
  clearTimeout(timer);
  timer=setTimeout(()=>{if(!busy){status.textContent="L’activité n’a pas confirmé son chargement. Relance-la si nécessaire.";retry.hidden=false;}},6500);
 }
 async function init(){
  if(connected){
   try{
    current=normalise(await recetteConnexion.request("/maquette/experiences"));if(!current)throw Error("progression-invalide");
    recetteConnexion.note("Progression du compte de recette chargée.");
   }catch(e){status.textContent=recetteConnexion.explain(e);retry.hidden=false;return;}
  }else{
   try{current=normalise(JSON.parse(sessionStorage.getItem(storage)))||blank;}catch{current=blank;}
  }
  persisted=current;retry.hidden=false;paint();
  status.textContent=connected?"Progression de ce compte de recette. Les parties redémarrent, les records et jalons restent.":"Mode Démo : la progression reste dans cet onglet et ce profil simulé.";
  open();
 }
 recetteConnexion.mountNotice();
 window.addEventListener("message",fromFrame);
 retry.addEventListener("click",()=>{if(busy)return;if(err){void save();return;}if(frame)open();else void init();});
 void init();
})();
