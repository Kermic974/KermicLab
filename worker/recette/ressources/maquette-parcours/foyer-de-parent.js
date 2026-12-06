async function monterFoyerParent(){
 const connexion=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 if(!connexion?.active||!["parent","parent-foyer-generique-2","enfant","enfant-lina","enfant-noe","eleve-extension-6e-a-1"].includes(connexion.account))return;
 const view=document.body.dataset.module||document.body.dataset.view;
 if(!["agenda","parcours","progression","famille","compte"].includes(view)||document.getElementById("foyer-de-parent"))return;
 let d;try{d=await connexion.request("/maquette/foyer-de-parent");}catch{return;}
 if(!d?.fiches?.length)return;
 const e=(tag,t)=>{const a=document.createElement(tag);if(t)a.textContent=t;return a;};
 const h=e("section");h.className="card";h.id="foyer-de-parent";h.setAttribute("aria-label","Le Foyer de Parent");
 const fmt=x=>new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Indian/Reunion"}).format(new Date(x.length===10?x+"T12:00:00+04:00":x));
 const score=x=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:1}).format(x)+" %";
 h.append(e("h2","Foyer de Parent · "+(d.mode==="parent"?"Suivi des quatre enfants":"Mon parcours")),e("p","Démo fictive · Collège du Cardinal des Brumes, La Réunion. Les crédits enseignants n’autorisent pas l’IA : l’accord parental reste requis."));
 if(d.trial){
   const t=d.trial;
   h.append(e("h3","Parent + 4 enfants · "+(t.etat==="expire"?"Essai terminé":"Essai de sept jours")));
   h.append(e("p",fmt(t.debut)+" au "+fmt(t.fin)+" · 0 € pendant l’essai · tarif mensuel de référence : 8,98 € HT (7,99 € + 0,99 €)."));
   h.append(e("p",(t.source==="stripe-sandbox"?"Souscription de test confirmée dans Stripe Sandbox.":"Simulation locale de préproduction. Stripe non confirmé.")+" Offre gratuite avant l’essai. L’essai ne modifie aucun droit IA."));
 }
 for(const p of d.fiches){
   const box=e("article");box.append(e("h3",p.label+" · "+p.classe),e("p",p.interest+" · Métier exploré : "+p.jobName+"."));
   const s=p.stats;box.append(e("p",score(s.average)+" sur "+s.checks+" contrôles simulés · "+score(s.start)+" en début de parcours → "+score(s.recent)+" sur la période récente · "+s.notions[0]+"/"+s.notions[1]+" notions travaillées."));
   if(d.mode==="enfant"){
   const a=e("a","Voir les notions liées au métier");a.href="/maquette-parcours/parcours?metierFiltre="+encodeURIComponent(p.job)+"#notions";box.append(a);
   }
   if(p.support)box.append(e("p","Soutien demandé le "+fmt(p.support.requested)+" · "+p.support.subject+". Séance proposée le "+fmt(p.support.date)+" à "+p.support.time+" (à confirmer). "+p.support.goal));
   h.append(box);
 }
 if(d.historique?.length&&["agenda","progression","famille"].includes(view)){
   const groups=new Map;
   for(const x of d.historique){const m=x.day.slice(0,7);if(!groups.has(m))groups.set(m,[]);groups.get(m).push(x);}
   h.append(e("h3","Historique de démo depuis la rentrée"));
   for(const [m,g] of groups){
     const rows=e("details");const name=new Intl.DateTimeFormat("fr",{month:"long",year:"numeric",timeZone:"Indian/Reunion"}).format(new Date(m+"-15T12:00:00Z"));rows.append(e("summary",name+" · "+g.length+" activités"));
     const list=e("ul");for(const x of g)list.append(e("li",fmt(x.day)+" à "+x.time+" · "+x.duration+" min · "+({ecole:"École",personnel:"Maison",famille:"Famille"}[x.group]||"Activité")+" · "+x.title+(Number.isFinite(x.score)?" · "+score(x.score):"")));rows.append(list);h.append(rows);
   }
 }
 document.querySelector("main")?.append(h);
}
if(document.readyState==="complete")void monterFoyerParent();else document.addEventListener("DOMContentLoaded",()=>void monterFoyerParent(),{once:true});
