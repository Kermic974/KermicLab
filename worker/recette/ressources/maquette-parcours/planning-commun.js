globalThis.planningCommun=Object.freeze({lire:async function lirePlanningCommun(request,account){
 const demo=["enfant-foyer-elo","parent-foyer-a","parent-foyer-b"].includes(account);
 const [schoolLayer,eloiDemo]=await Promise.all([
  request("/maquette/calque-ecole").catch(()=>null),
  demo?request("/maquette/agenda-demo-eloi").catch(()=>null):null
 ]);
 return {schoolLayer,eloiDemo,planningPartiel:schoolLayer===null||demo&&eloiDemo===null};
},construire:function construirePlanningCommun(layers={}){
 const x=layers.eloiDemo, list=v=>Array.isArray(v)?v:[];
 const classKinds={cours:"Cours",evaluation:"Évaluation prévue",diagnostic:"Diagnostic",bilan:"Bilan",entrainement:"Entraînement",revision:"Révision",remediation:"Remédiation",projet:"Projet"};
 const past=new Set(x?.simulation?list(x.events).flatMap(e=>e.forecastId?[e.forecastId]:[]):[]);
 const courses=list(layers.schoolLayer?.classes).flatMap(c=>list(c.events).filter(e=>!past.has(e.id)).map(e=>({
  id:e.id,kind:"prevision",calque:"ecole",day:e.date,hour:e.heure,duration:e.duree,title:e.titre,
  detail:[c.nom,classKinds[e.type]||"Séance","Prévision, pas un travail à remettre"].join(" · "),notion:e.notion,done:false
 })));
 const demo=x?.simulation?[...list(x.events),...list(x.parentWork),...list(x.planning)].map(e=>({
  id:e.id,kind:e.prevu||e.parentWork&&!e.done?"prevision":"trace",calque:e.group,day:e.day,hour:e.time,duration:e.basedOn?null:e.duration,title:e.title,
  detail:[e.prevu?"Prévision du compte Démo":null,e.type==="Présentiel"?"Cours avec le professeur (présentiel)":e.group==="personnel"?e.type+" à la maison":e.type,e.subject,e.detail].filter(Boolean).join(" · ")+" · "+e.duration+" min",
  notion:e.notion,done:e.prevu?false:e.parentWork?e.done:true,demo:true,parentWork:e.parentWork===true
 })):[];
 return [...courses,...demo];
},versBureau:function versBureauPlanning(rows){
 const valid=e=>typeof e?.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(e.day)&&typeof e.hour==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(e.hour)&&typeof e.title==="string";
 return (Array.isArray(rows)?rows:[]).filter(valid).map(e=>({
  ...e,slot:e.day+" · "+e.hour,job:e.calque==="ecole"?"Professeur":e.calque==="famille"?"Famille":"Travail personnel",
  actual:e.demo&&e.calque==="personnel"&&e.done===true?e.duration:null,
  prevision:e.kind==="prevision"
 }));
}});