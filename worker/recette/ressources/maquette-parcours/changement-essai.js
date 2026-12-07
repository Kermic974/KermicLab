async function klMountTrialChange(){
 const c=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 if(!c?.active)return;
 const path="/maquette/changement-essai";
 let state;try{state=await c.request(path);}catch{return;}
 const panel=document.createElement("section");panel.className="card";panel.id="recette-changement-essai";
 const el=(tag,txt)=>{const x=document.createElement(tag);x.textContent=txt;panel.append(x);return x;};
 el("h2","Changement de forfait · Stripe Sandbox");
 el("p","Recette isolée : Visa fictive, essai de 7 jours, facture initiale à 0 €. Ne saisis aucune carte réelle.");
 el("p",state.nom+" · "+new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(state.prix/100)+" "+(state.cycle==="annuel"?"par an":"par mois")+" après essai.");
 const status=el("p","");status.setAttribute("role","status");
 const button=el("button","");button.className="btn primary";button.type="button";
 function display(){
  const paid=state.etat==="essai";
  status.textContent=state.etat==="annule"?"Essai annulé dans Stripe Sandbox · forfait Gratuit rétabli · 0 € débité.":paid?"Essai confirmé dans Stripe Sandbox · forfait "+state.nom+" · facture de 0 €.":state.etat==="en-cours"?"Vérification Stripe en cours · forfait Gratuit.":"Forfait actuel : Gratuit.";
  button.hidden=state.etat==="annule";
  button.textContent=paid?"Annuler mon essai de recette":"Démarrer mon essai de recette";
 }
 display();
 button.addEventListener("click",async()=>{
  const action=state.etat==="essai"?"annuler":"commencer";
  if(action==="annuler"&&!window.confirm("Annuler l’essai Stripe Sandbox et revenir au forfait Gratuit ?"))return;
  button.disabled=true;status.textContent="Vérification auprès de Stripe Sandbox…";
  try{const x=await c.request(path,"POST",{action,confirmation:"STRIPE-SANDBOX"});if(!x?.etat)throw Error();state=x;display();}
  catch(e){status.textContent="Stripe n’a pas confirmé le changement. État précédent conservé.";}
  finally{button.disabled=false;}
 });
 document.getElementById("compte-commandes-essais")?.append(panel);
}
window.addEventListener("kermic:billing-open",()=>void klMountTrialChange(),{once:true});
