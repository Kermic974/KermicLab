async function mountTeacherTrial(){
 const c=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 if(!c?.active)return;
 const endpoint="/maquette/essai-enseignant";
 let r;try{r=await c.request(endpoint);}catch{return;}
 if(!r?.cycle)return;
 const section=document.createElement("section");section.className="card";section.id="essai-enseignant";section.setAttribute("aria-label","Essai Enseignant");
 const add=(tag,txt)=>{const a=document.createElement(tag);a.textContent=txt;section.append(a);return a;};
 add("h2","Essai Enseignant · préproduction");
 const price=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(r.montant/100);
 const status=add("p","");status.setAttribute("role","status");
 if(r.cycle==="gratuit"){status.textContent="Tu restes sur le forfait gratuit pour cette recette. Aucun essai ni carte.";document.getElementById("compte-commandes-essais")?.append(section);return;}
 add("p","Essai gratuit de sept jours, puis "+price+" HT "+(r.cycle==="annual"?"par an":"par mois")+". Pas de carte ni de prélèvement. Arrêt sans carte à la fin de l’essai.");
 const btn=add("button","Confirmer mon essai de 7 jours");btn.type="button";btn.className="btn primary";
 const fmt=n=>new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Indian/Reunion"}).format(n*1000);
 const show=o=>{if(o.etat==="confirme"||o.etat==="expire"){btn.hidden=true;status.textContent=(o.etat==="expire"?"Essai terminé":"Essai confirmé via Stripe Sandbox")+" · du "+fmt(o.debut)+" au "+fmt(o.fin)+" · facture de test à 0 €.";}else status.textContent=o.etat==="en-cours"?"Vérification en cours. Tu peux ressayer sans créer de doublon.":"";};
 show(r);
 btn.addEventListener("click",async()=>{btn.disabled=true;status.textContent="Vérification auprès de Stripe Sandbox…";try{
  const fresh=await c.request(endpoint,"POST",{confirmation:"ESSAI-7J"});
  if(fresh?.etat!=="confirme"&&fresh?.etat!=="expire")throw Error();
  show(fresh);
 }catch{status.textContent="Essai non confirmé. Aucune activation n’est affichée sans reçu Stripe. Tu peux retrouver l’état ici après vérification.";}finally{btn.disabled=false;}});
 document.getElementById("compte-commandes-essais")?.append(section);
}
window.addEventListener("kermic:billing-open",()=>void mountTeacherTrial(),{once:true});
