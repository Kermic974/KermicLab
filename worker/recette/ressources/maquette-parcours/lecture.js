/* Sandboxed published experience, intentionally without shared scores or external network. */
(()=>{
"use strict";
const root="/maquette-parcours";
const specs={
 "labo-atomes":{id:"atomes",title:"Atomes, molécules et particules",section:"labs",notions:[["atomes-et-molecules","Atomes et molécules"],["univers-et-atome-l","L’univers et l’atome"]]},
 "labo-titrage":{id:"titrage",title:"Titrage pH-métrique",section:"labs",notions:[["acides-et-bases","Acides et bases"],["acides-bases-et-ph-l","Acides, bases et pH"]]},
 ...{"jouer-belote":{"id":"belote","title":"Belote","section":"jeux","notions":[["probabilites","Les probabilités"],["denombrement","Le dénombrement"]]},"jouer-demineur":{"id":"demineur","title":"Démineur","section":"jeux","notions":[["probabilites","Les probabilités"]]},"jouer-echecs":{"id":"echecs","title":"Échecs","section":"jeux","notions":[]},"jouer-mots-croises":{"id":"mots-croises","title":"Mots croisés","section":"jeux","notions":[]},"jouer-mots-fleches":{"id":"mots-fleches","title":"Mots fléchés","section":"jeux","notions":[]},"jouer-pendu":{"id":"pendu","title":"Le pendu","section":"jeux","notions":[]},"jouer-poker-texas-holdem":{"id":"poker-texas-holdem","title":"Poker Texas Hold'em","section":"jeux","notions":[["probabilites","Les probabilités"],["denombrement","Le dénombrement"],["probabilites-conditionnelles","Probabilités conditionnelles"]]},"jouer-sudoku":{"id":"sudoku","title":"Sudoku","section":"jeux","notions":[]},"labo-business-plan":{"id":"business-plan","title":"Lab Business Plan","section":"labs","notions":[["ses-economie-et-croissance-l","Croissance, cycles et soutenabilité"]]},"labo-quantique":{"id":"quantique","title":"Physique quantique","section":"labs","notions":[["diffraction-et-interferences","Diffraction et interférences"]]},"labo-marche-ses":{"id":"marche-ses","title":"Marché, offre et demande","section":"labs","notions":[["ses-marches-et-prix-l","Marché, prix et défaillances"]]},"labo-systeme-solaire":{"id":"systeme-solaire","title":"Le système solaire","section":"labs","notions":[["terre-dans-le-systeme-solaire-6e","La Terre dans le système solaire en 6e"],["terre-et-systeme-solaire-cm","La Terre, la Lune et le système solaire"]]},"labo-remediation-tdah":{"id":"remediation-tdah","title":"À petits pas · Organisation et attention","section":"labs","notions":[["problemes-a-etapes-cm","Résoudre des problèmes à plusieurs étapes"],["ecrire-et-reecrire-c4","Écrire, argumenter et réécrire au collège"],["eps-endurance-et-sante-c4","EPS : endurance, force et santé au collège"],["algorithmes-programmation-cm","Algorithmes et programmation"],["temps","Le temps"],["conception-et-prototypage-c4","Technologie : concevoir, prototyper, tester"]]}}
};
const spec=specs[document.body.dataset.module];if(!spec)return;
const status=document.getElementById("experience-status"),target=document.getElementById("experience-frame");
const catalog=document.getElementById("experience-retour");
if(catalog)catalog.href=root+"/atelier?selection="+spec.id+"#"+spec.section;
const retry=document.getElementById("experience-relancer"),back=document.getElementById("experience-notion");
const notion=new URLSearchParams(location.search).get("notion");
const metier=new URLSearchParams(location.search).get("metier"), keepMetier=/^[a-z0-9][a-z0-9-]{0,100}$/.test(metier||"");
function returnTo(id,tab){return root+"/parcours?"+new URLSearchParams({notion:id,...(tab?{onglet:tab}:{}),...(keepMetier?{metier}:{})});}
const biblio=document.getElementById("experience-liens");
if(spec.notions.some(n=>n[0]===notion)){back.href=returnTo(notion,"experiences");back.hidden=false;}
for(const [id,title] of spec.notions){
 const a=document.createElement("a");a.href=returnTo(id);a.className="secondary";a.textContent=title;biblio?.append(a);
}
let frame,timer;
function open(){
 clearTimeout(timer);
 status.textContent="Chargement de l’expérience…";
 frame=document.createElement("iframe");frame.title=spec.title;frame.setAttribute("sandbox","allow-scripts");frame.referrerPolicy="no-referrer";
 frame.src=root+"/contenu-"+spec.id+".html";target.replaceChildren(frame);
 timer=setTimeout(()=>{status.textContent="L’expérience n’a pas confirmé le chargement. Tu peux la relancer.";},7500);
}
function ready(e){
 if(!frame||e.source!==frame.contentWindow||e.origin!=="null")return;
 const d=e.data;
 if(spec.id==="remediation-tdah"&&d?.type==="kermiclab:recette:notion"&&typeof d.notion==="string"&&spec.notions.some(n=>n[0]===d.notion)){
  location.assign(root+"/parcours?notion="+encodeURIComponent(d.notion));return;
 }
 const ok=spec.section==="jeux"?(d?.type==="kermiclab:trophees:pret"&&d.module===spec.id):(d?.type==="kermiclab:labo"&&d.v===1&&d.action==="pret");
 if(!ok)return;
 if(spec.section==="jeux")frame.contentWindow.postMessage({type:"kermiclab:trophees:charger",module:spec.id,etat:null},"*");
 clearTimeout(timer);status.textContent="Prêt. La partie ou la manipulation reste dans cette page ; aucun score n’est transcrit.";
}
if(recetteConnexion.active)recetteConnexion.mountNotice();
window.addEventListener("message",ready);
retry.hidden=false;retry.addEventListener("click",open);
open();
})();
