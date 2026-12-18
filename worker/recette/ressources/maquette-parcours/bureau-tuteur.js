/* Le Bureau propose un conseil éditorial et un brouillon ; aucun transport de discussion ici. */
const bureauTuteur=(()=>{
 "use strict";
 const root="/maquette-parcours", url=root+"/bureau#bureau-tuteur";
 const options={
  commencer:{label:"Je ne sais pas par où commencer",hint:"Relis la consigne et dis avec tes mots ce que tu dois trouver. Choisis ensuite une première action que tu peux faire seul.",draft:"Aide-moi à démarrer un travail sans le faire à ma place. Pose-moi une question pour comprendre la consigne, puis propose une première étape que je peux essayer."},
  reprendre:{label:"J’ai commencé, mais je bloque",hint:"Relis ta dernière réponse et repère la première étape où tu n’es plus sûr. Si tu es en évaluation, garde ton brouillon et révise la notion à part.",draft:"Aide-moi à reprendre ma démarche. Pose une question à la fois pour repérer où je bloque, puis donne-moi un indice sans donner la réponse à mon évaluation."},
  progresser:{label:"Je veux savoir quoi revoir",hint:"Choisis un point que tu sais expliquer et un autre que tu veux vérifier. Essaie un exemple différent pour voir ce que tu as vraiment compris.",draft:"Aide-moi à choisir un point à consolider. Demande-moi d’abord ce que je sais expliquer, puis propose un exemple différent et une façon de vérifier ma compréhension."},
  accompagner:{label:"Aider sans faire à sa place",hint:"Demande à l’enfant ce qu’il ferait en premier. Écoute son raisonnement avant de proposer un exemple plus simple.",draft:"Propose-moi trois questions courtes pour accompagner un enfant dans son travail sans répondre à sa place. Commence par une question ouverte, sans demander d’informations personnelles."},
  retour:{label:"Préparer un retour qui fait progresser",hint:"Associe un point réussi, une seule erreur à retravailler et une prochaine action. Oriente vers un exercice différent plutôt qu’une correction à copier.",draft:"Aide-moi à préparer un retour pédagogique : un point réussi, un point à consolider et une activité courte pour la suite. Reste sur un exemple fictif."},
  rythme:{label:"Organiser une courte révision",hint:"Choisis une seule notion et un exemple à refaire sans aide. Prévois une courte pause avant de décider s’il faut continuer.",draft:"Aide-moi à organiser une courte révision, avec une seule notion et une façon de vérifier que j’ai compris. Donne-moi une démarche, pas un planning imposé."}
 };
 const sets={eleve:["commencer","reprendre","progresser"],parent:["accompagner","rythme","progresser"],prof:["retour","progresser","rythme"],solo:["rythme","reprendre","progresser"]};
 const goals=role=>sets[role]||sets.solo;
 const href=mode=>root+"/discuter?"+new URLSearchParams({depuis:"bureau",objectif:mode});
 function fromLocation(loc,role){
  if(loc.hash)return null;
  const q=new URLSearchParams(loc.search||"");
  if(q.get("depuis")!=="bureau")return null;
  const mode=q.get("objectif");
  if(!goals(role).includes(mode))return null;
  return {label:"Mon Bureau",returnTo:url,text:options[mode].draft,tutor:true};
 }
 if(location.pathname===root+"/bureau"&&location.hash==="#bureau-tuteur"){
  const view=document.getElementById("module-body");
  if(view){
   const scroll=()=>{const t=document.getElementById("bureau-tuteur");if(!t)return false;t.focus({preventScroll:true});t.scrollIntoView({block:"start"});return true;};
   if(!scroll()){const observer=new MutationObserver(()=>{if(scroll())observer.disconnect();});observer.observe(view,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),3500);}
  }
 }
 return {goals,options,href,fromLocation};
})();
