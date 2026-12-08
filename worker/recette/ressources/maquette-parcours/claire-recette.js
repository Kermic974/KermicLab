/* Scénario de recette authentifié, seul le Worker décide de l'audience et du périmètre. */
async function monterClaireRecette(){
 const c=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 if(!c?.active)return;
 const page=document.body.dataset.module||document.body.dataset.view;
 if(!["agenda","parcours","progression","famille","enseigner","compte"].includes(page))return;
 const eligible=c.account==="enfant-foyer-claire"||["parent-foyer-a","parent-foyer-b"].includes(c.account)&&["agenda","progression","famille"].includes(page)||c.role==="prof"&&["agenda","enseigner"].includes(page);
 if(!eligible||document.getElementById("claire-parcours-recette"))return;
 let d;try{d=await c.request("/maquette/claire-parcours");}catch{return;}
 if(!d)return;
 const el=(tag,val)=>{const a=document.createElement(tag);if(val!==undefined)a.textContent=val;return a;};
 const root=el("section");root.className="card claire-recette";root.id="claire-parcours-recette";root.setAttribute("aria-label","Parcours de Claire");
 const fmt=v=>typeof v==="string"?new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Indian/Reunion"}).format(new Date(v+"T12:00:00Z")):"";
 const details=(title,body,open=false)=>{const box=el("details");box.open=open;box.append(el("summary",title),body);return box;};
 const link=(title,path)=>{const a=el("a",title);a.href="/maquette-parcours/"+path;return a;};
 const p=d.profil;
 root.append(el("h2",d.mode==="enseignant"?"3e B · Préparer les brevets blancs":"Claire Pollenrive · 3e B"),el("p","Scénario fictif de préproduction · La Réunion."));
 if(p){
  root.append(el("p","Fort potentiel · "+p.positionnement.nature+". Objectifs : gagner en synthèse à l’oral et argumenter davantage, sans pression sur la note."));
  if(page!=="agenda")root.append(el("p","Projet : devenir vétérinaire. L’équitation nourrit son carnet d’observation et ses liens entre SVT, physique-chimie et mathématiques."));
  if(page==="parcours"||page==="compte"){
   const choices=el("ul");for(const x of p.projet.pistes)choices.append(el("li",x));root.append(link("Ouvrir mon carnet Métiers","parcours#carnet-metiers"),el("span"," · "),link("Voir les notions liées au métier vétérinaire","parcours?metierFiltre=veterinaire#notions"),choices);
   if(p.positionnement.axes?.length){
    const axes=el("ul");for(const x of p.positionnement.axes)axes.append(el("li",x.nom+" : "+x.score+" / 100"));root.append(details("Mon positionnement du "+fmt(p.positionnement.date),axes));
   }
  }
  if(page==="famille"||d.mode==="parent")root.append(el("p","Nadia et Thomas sont fiers des efforts de Claire. Ils alternent un suivi hebdomadaire : Claire choisit le prochain pas, ses parents protègent ses temps de repos et d’équitation."));
  if(p.historique)root.append(el("p",p.historique.total+" activités de démo depuis la rentrée · "+p.historique.controles+" contrôles simulés · moyenne "+String(p.historique.moyenne).replace(".",",")+" %. Aucun de ces résultats n’est une note officielle."));
 }
 for(const x of d.exams||[]){
  const group=el("div");
  group.append(el("p",fmt(x.startDate)+" et "+fmt(x.endDate)+" · Notions retenues selon le programme prévisionnel arrêté au "+fmt(x.cutoff)+". "+x.approach));
  const l=el("ul");for(const s of x.slots)l.append(el("li",fmt(s.date)+" à "+s.heure+" · "+s.epreuve+" · "+s.minutes+" min"));
  group.append(l,el("p","Correction collective prévue le "+fmt(x.review.date)+"."));
  if(x.resultat&&x.resultat.simulation===true){
    const r=x.resultat;
    group.append(el("h4","Résultats simulés du premier brevet blanc · "+String(r.noteSur20).replace(".",",")+" / 20"),el("p",r.bareme));
    const ul=el("ul");for(const a of r.marks)ul.append(el("li",a.label+" · "+a.points+" / "+a.total+" : "+a.commentaire));group.append(ul);
    const next=el("ul");for(const advice of r.recommandations)next.append(el("li",advice));group.append(el("h4","Deux pistes pour le prochain brevet blanc"),next);
  }else if(d.mode!=="enseignant")group.append(el("p","Aucune note n’est enregistrée pour cette session."));

  for(const s of x.sujets||[]){
   group.append(el("h4",s.matiere+" · Proposition d’évaluation · barème / "+s.bareme));
   const u=el("ol");for(const a of s.questions)u.append(el("li",a.enonce+" ("+a.points+" pts). Attendu : "+a.attendu));group.append(u);
  }
  for(const s of x.contributions||[])group.append(el("p",s.matiere+" · "+s.role));
  root.append(details(x.title,group,page==="agenda"));
 }
 if(d.history?.length&&["agenda","progression","famille"].includes(page)){
  const months=new Map;
  for(const e of d.history){const k=e.day.slice(0,7);if(!months.has(k))months.set(k,[]);months.get(k).push(e);}
  root.append(el("h3",d.mode==="parent"?"Activité scolaire et points familiaux":"Activité depuis la rentrée"));
  if(d.mode==="parent")root.append(el("p","Les activités privées de Claire ne figurent pas dans cette vue."));
  for(const [m,records] of months){
   const b=el("div");const labels={ecole:"École",personnel:"Personnel",famille:"Famille"};
   for(const [group,l] of Object.entries(labels)){
    const rs=records.filter(e=>e.group===group);if(!rs.length)continue;
    const ul=el("ul");for(const e of rs)ul.append(el("li",fmt(e.day)+" · "+e.time+" · "+e.duration+" min · "+e.title+(e.score!==undefined?" · "+e.score+" / "+e.scoreSur+" (simulation)":"")));
    b.append(details(l+" · "+rs.length,ul));
   }
   root.append(details(new Intl.DateTimeFormat("fr-FR",{month:"long",year:"numeric",timeZone:"Indian/Reunion"}).format(new Date(m+"-15T12:00:00Z"))+" · "+records.length,b));
  }
  if(d.pointsAVenir?.length){const next=el("ul");for(const x of d.pointsAVenir)next.append(el("li",fmt(x.day)+" · "+x.title));root.append(details("Prochains points de suivi du foyer",next));}
 }
 const host=document.querySelector("main");if(!host||document.getElementById(root.id))return;
 host.append(root);
 if(location.hash==="#claire-parcours-recette")root.scrollIntoView();
}
if(document.readyState==="complete")void monterClaireRecette();else document.addEventListener("DOMContentLoaded",()=>void monterClaireRecette(),{once:true});
