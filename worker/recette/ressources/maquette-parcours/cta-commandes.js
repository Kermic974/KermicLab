(() => {
 "use strict";
 const t=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const states={trialing:"Essai en cours",active:"Actif",canceled:"Annulé",annule:"Annulé",confirme:"Confirmé",essai:"Essai en cours","en-cours":"En rapprochement",past_due:"Paiement en retard",unpaid:"Impayé",incomplete:"Incomplet",incomplete_expired:"Incomplet et expiré",paused:"En pause"};
 const date=n=>Number.isSafeInteger(n)&&n>0?new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Indian/Reunion"}).format(new Date(n*1000)):null;
 function bind(){
  const root=document.getElementById("compte-commandes");
  if(!root||root.dataset.bound==="oui")return false;
  const button=root.querySelector("[data-billing-open]"),panel=root.querySelector("#compte-commandes-panneau"),info=root.querySelector("#compte-commandes-etat");
  if(!button||!panel||!info)return false;
  root.dataset.bound="oui";
  const offer=document.getElementById("offre-compte"); if(offer&&!offer.contains(root))offer.append(root);
  const c=typeof recetteConnexion==="undefined"?null:recetteConnexion;
  if(c?.active&&c.role==="eleve"){root.hidden=true;return true;}
  let open=false, working=false, initialized=false;
  async function load(){
   if(working||!c?.active)return;
   working=true;info.textContent="Lecture des commandes et souscriptions…";
   try{
    const r=await c.request("/maquette/abonnement-sandbox");
    if(!Array.isArray(r?.abonnements)||!Array.isArray(r?.commandes))throw Error();
    info.replaceChildren();
    info.append(t("h3","Commandes et souscriptions Stripe Sandbox"));
    info.append(t("p",r.source==="stripe-sandbox"?"Statuts vérifiés auprès de Stripe Sandbox.":r.source==="dernier-recu"?"Stripe n’a pas répondu : seuls les derniers reçus de recette sont affichés.":"Aucun abonnement Stripe Sandbox n’est lié à ce compte."));
    if(r.foyerGereParAutre)info.append(t("p","L’abonnement du foyer est géré par l’autre adulte. Aucun second abonnement n’est nécessaire."));
    if(r.abonnements.length){
     const rows=t("ul");
     for(const a of r.abonnements){const d=date(a.fin);rows.append(t("li",[a.offre,a.cycle,states[a.etat]||"À vérifier",d&&["trialing","essai"].includes(a.etat)?"fin d’essai le "+d:null].filter(Boolean).join(" · ")));}
     info.append(rows);
    }
    if(r.commandes.length){
     info.append(t("h4","Historique des commandes"));
     const rows=t("ul");
     for(const a of r.commandes)rows.append(t("li",[a.offre,states[a.etat]||"À vérifier",a.initiale===0?"0 €":null,date(a.date)].filter(Boolean).join(" · ")));
     info.append(rows);
    }
    const b=t("button","Actualiser les statuts"); b.type="button";b.className="secondary";b.addEventListener("click",load);info.append(b);
   }catch{
    info.textContent="Le statut Stripe n’a pas pu être vérifié. Aucun changement n’a été lancé.";
    const b=t("button","Réessayer");b.type="button";b.className="secondary";b.addEventListener("click",load);info.append(b);
   }finally{working=false;}
  }
  function toggle(value){
   open=value;panel.hidden=!open;button.setAttribute("aria-expanded",String(open));button.textContent=open?"Fermer le parcours":"Choisir une offre";
   if(open){
    if(!initialized){globalThis.klOffresInit?.();globalThis.kermicCouponMount?.();window.dispatchEvent(new Event("kermic:billing-open"));initialized=true;}
    void load();
    panel.focus({preventScroll:true});
   }else button.focus();
  }
  panel.tabIndex=-1;
  button.addEventListener("click",()=>toggle(!open));
  root.addEventListener("keydown",ev=>{if(open&&ev.key==="Escape"&&!ev.defaultPrevented){ev.preventDefault();toggle(false);}});
  if(["#offres-cible","#compte-commandes-panneau","#coupon-demo"].includes(location.hash))toggle(true);
  return true;
 }
 globalThis.klBillingMount=bind;
 if(document.readyState==="complete")bind();else window.addEventListener("load",bind,{once:true});
})();
