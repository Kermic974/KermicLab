/* Coach local : les conseils dépendent uniquement de l’agenda déjà chargé. */
const agendaCoach=(()=>{
 const integers=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
 function plan({day,today,now,requested,chosen,blocks=[]}){
  if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<today)
   return {opinion:"Tu peux reprendre tranquillement à partir d’un jour à venir.", tip:"Choisis la date qui t’arrange ; le coach ne déplace aucune séance."};
  const known=blocks.filter(b=>integers(b.start,0,1439)&&integers(b.duration,1,720));
  const planned=known.reduce((sum,b)=>sum+b.duration,0);
  const duration=planned>=45?10:integers(requested,5,20)?requested:20;
  const fits=(start,n)=>integers(start,0,1439)&&start+n<=1440&&
   (day!==today||!integers(now,0,1439)||start>=now)&&known.every(b=>start+n<=b.start||start>=b.start+b.duration);
  const inputFit=integers(chosen,0,1439)&&fits(chosen,duration);
  const from=day===today&&integers(now,0,1439)?Math.max(8*60,Math.ceil((now+10)/15)*15):16*60;
  const starts=Array.from({length:Math.max(0,Math.floor((20*60-from)/15)+1)},(_,i)=>from+15*i);
  const found=inputFit?chosen:starts.find(s=>fits(s,duration));
  const opinion=planned>=45?"Cette journée a déjà du travail prévu. Un petit pas peut suffire.":
   planned>0?"Tu as déjà un créneau prévu. Garde de la marge autour de la prochaine séance.":"Mieux vaut une petite séance claire qu’un objectif trop large.";
  if(found===undefined)return {opinion,tip:"Pas de créneau proposé dans les heures vérifiées. Tu peux choisir un autre jour ou une durée plus courte."};
  return {opinion,tip:"Pars d’une seule action, puis garde une minute pour noter ce que tu feras ensuite. Vérifie que le créneau te convient : le coach ne voit que cet agenda.",time:String(Math.floor(found/60)).padStart(2,"0")+":"+String(found%60).padStart(2,"0"),duration};
 }
 function effort({plannedCount,completedCount,loggedCount,actual,goal,period="current"}){
  if(period==="future")return {opinion:"La semaine est à venir. Rien n’est attendu pour l’instant.",tip:"Place un petit créneau qui te convient, puis ajuste la semaine si besoin."};
  if(loggedCount===0&&completedCount>0)return {opinion:"Certaines séances sont marquées faites, mais leur durée n’est pas renseignée.",tip:"Si tu te souviens du temps passé, renseigne-le. Sinon, laisse l’information manquante plutôt que d’estimer à tout prix."};
  if(loggedCount===0&&plannedCount>0)return {opinion:"Du temps est prévu, mais aucun temps réalisé n’est renseigné. Cela ne veut pas dire que tu n’as pas travaillé.",tip:"À la fin d’une séance, note la durée réelle et une chose que tu sais mieux faire."};
  if(loggedCount===0)return {opinion:"Rien n’est renseigné pour cette semaine. C’est un point de départ, pas une note.",tip:"Si tu veux reprendre, une séance de 10 minutes sur une seule notion est déjà un bon début."};
  if(goal>0&&actual>=goal)return {opinion:"Ton repère de temps est atteint. Tu n’as rien à rattraper ni à dépasser.",tip:"Avant une autre séance, vérifie un point que tu sais expliquer, ou garde le reste du temps pour une pause."};
  if(goal>0&&period==="past")return {opinion:"Tu as consacré du temps à cette semaine. L’écart avec l’objectif n’efface pas ce que tu as fait.",tip:"Pour la prochaine semaine, ajuste l’objectif à ton rythme réel plutôt que de reporter les minutes restantes."};
  if(goal>0)return {opinion:"Tu as déjà avancé. Le repère de temps peut s’ajuster à ta semaine.",tip:"Choisis une seule prochaine action. Réduis le créneau ou l’objectif si le reste de la semaine est chargé."};
  return {opinion:"Le temps renseigné rend ton rythme visible, même sans objectif de minutes.",tip:"Garde le format de séance qui t’a aidé et note une chose à essayer la prochaine fois."};
 }
 return {plan,effort};
})();
