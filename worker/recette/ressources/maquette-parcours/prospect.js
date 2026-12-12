const ProspectKermic=(()=>{
 const roles=Object.freeze({
  eleve:{nom:"Élève",demo:"Éloi",intro:"Planifier tes devoirs, retrouver tes notions et explorer des métiers.",offres:[],route:"/maquette-parcours/parcours"},
  parent:{nom:"Parent",demo:"Nadia",intro:"Accompagner mes enfants et suivre leur travail.",offres:["parent","gratuit"],route:"/maquette-parcours/famille"},
  prof:{nom:"Enseignant",demo:"Julien",intro:"Préparer des activités et suivre mes élèves.",offres:["enseignant","gratuit"],route:"/maquette-parcours/enseigner"},
  duo:{nom:"Parent et enseignant",demo:"Deux espaces distincts",intro:"Garder mon foyer et mes classes séparés dans un seul compte.",offres:["parent-prof","gratuit"],route:"/maquette-parcours/espaces"},
  solo:{nom:"Solo",demo:"Apprendre en autonomie",intro:"Me former à mon rythme, avec ou sans IA.",offres:["solo-base","solo-ia","gratuit"],route:"/maquette-parcours/parcours"},
  etablissement:{nom:"Établissement",demo:"Équipe pédagogique",intro:"Découvrir le fonctionnement pour plusieurs classes.",offres:[],route:"/maquette-parcours/enseigner"}
 });
 const plans=Object.freeze({
  gratuit:{nom:"Gratuit",mois:0,tag:"Sans IA · accès de base"},
  "solo-base":{nom:"Solo sans IA",mois:99,tag:"Parcours en autonomie, sans IA"},
  "solo-ia":{nom:"Solo avec IA",mois:499,tag:"60 échanges IA par mois"},
  parent:{nom:"Parent",mois:799,tag:"3 enfants inclus · 150 échanges IA par mois",famille:true},
  enseignant:{nom:"Enseignant",mois:2499,tag:"500 échanges IA par mois"},
  "parent-prof":{nom:"Parent + Enseignant",mois:2999,tag:"3 enfants inclus · 150 échanges foyer + 500 enseignant par mois",famille:true}
 });
 const cycles=Object.freeze({hebdomadaire:"Semaine",mensuel:"Mois",annuel:"An"});
 function tarif(role,offre,cycle,enfants){
  if(!Object.hasOwn(roles,role)||!roles[role].offres.includes(offre)||!Object.hasOwn(cycles,cycle))return null;
  const p=plans[offre];if(p.famille&&(!Number.isInteger(enfants)||enfants<1||enfants>50))return null;
  const extra=p.famille?Math.max(0,enfants-3):0;
  const mois=p.mois+extra*99, semaine=p.mois>0?Math.max(50,Math.round(p.mois/3))+extra*33:0;
  const cents=cycle==="annuel"?10*mois:cycle==="hebdomadaire"?semaine:mois;
  return {cents,mois,extra,essai:p.mois>0?7:0,arrondi:cycle==="hebdomadaire"&&mois%3!==0};
 }
 return Object.freeze({roles,plans,cycles,tarif});
})();
if(typeof module!=="undefined")module.exports=ProspectKermic;

const PROSPECT_CASES={
 "solo":{"nom":"Camille Démo","courriel":"camille.solo@example.invalid","test":"Comparer Solo sans IA et Solo avec IA ; vérifier le tarif semaine."},
 "parent":{"nom":"Alex Démo","courriel":"alex.foyer@example.invalid","test":"Foyer de quatre enfants : trois inclus et un supplément."},
 "prof":{"nom":"Lou Démo","courriel":"lou.enseignant@example.invalid","test":"Choisir Enseignant ; vérifier que le choix ne donne aucun rôle réel."},
 "duo":{"nom":"Sacha Démo","courriel":"sacha.duo@example.invalid","test":"Comparer Parent + Enseignant sur trois rythmes ; les deux espaces restent séparés."},
 "eleve":{"nom":"Noa Démo","courriel":null,"test":"Voir la démo élève et passer par un parent ou une invitation ; aucun achat enfant."},
 "etablissement":{"nom":"Équipe Démo","courriel":null,"test":"Voir le parcours de prise de contact sans tarif inventé ni message envoyé."}
}
;
function parcoursProspect(){
 "use strict";
 const conn=typeof recetteConnexion==="undefined"?null:recetteConnexion;
 if(conn?.active)return;
 const root="/maquette-parcours", accountPath=root+"/compte#creer-un-compte";
 const here=document.body.dataset.module;
 const el=(t,v)=>{const a=document.createElement(t);if(v)a.textContent=v;return a;};
 const anchor=(url,label,cls="secondary")=>{const a=el("a",label);a.href=url;a.className=cls;return a;};
 if(here!=="compte"){
  if(location.pathname!==root)return;
  const hero=document.querySelector("main");if(!hero)return;
  const intro=el("section");intro.className="kl-prospect";
  intro.append(el("h2","Découvre KermicLab, puis crée ton espace"),
   el("p","La démo est ouverte sans compte. Les profils et leurs activités sont fictifs ; rien n’est repris dans ton espace personnel."));
  const links=el("div");links.className="kp-actions";links.append(anchor(accountPath,"Créer mon compte","primary"),anchor(root+"/parcours","Explorer la démo"));intro.append(links);
  const target=hero.querySelector("h1")?.closest("section");if(target)target.after(intro);else hero.prepend(intro);
  return;
 }
 const M=ProspectKermic, D=PROSPECT_CASES;
 const main=document.getElementById("contenu-module")||document.querySelector("main");if(!main)return;
 const box=el("section");box.className="kl-prospect";box.id="creer-un-compte";box.setAttribute("aria-labelledby","kp-titre");
 const title=el("h2","Créer mon compte");title.id="kp-titre";box.append(title,el("p","Préproduction · simulation sans données personnelles, compte réel ni paiement. La démo reste accessible sans inscription."));
 const stepbar=el("ol");stepbar.className="kp-nav";stepbar.setAttribute("aria-label","Étapes de création");
 const cards=el("div");const live=el("p");live.className="kp-status";live.setAttribute("role","status");
 const fixture=el("details");fixture.className="kp-fixture";fixture.append(el("summary","Jeu de recette : 6 scénarios fictifs"));
 const checks=el("ul");
 for(const [id,x] of Object.entries(D)){
  const li=el("li");li.append(el("strong",M.roles[id].nom+" · "+x.nom),el("p",x.test));checks.append(li);
 }
 fixture.append(el("p","Jeu réservé à la préparation de la recette. Les coordonnées en example.invalid ne sont pas envoyées et aucune donnée de démo n’est importée dans un compte."),checks);
 box.append(stepbar,cards,live,fixture);
 const pos=main.querySelector(".module-intro");if(pos)pos.after(box);else main.prepend(box);
 const old=document.getElementById("offres-cible");if(old)old.hidden=true;
 const state={etape:1,profil:"",cycle:"mensuel",offre:"",enfants:3,requete:""};
 const euro=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
 const money=x=>euro.format(x/100);
 const button=(label,fn,primary=false)=>{const b=el("button",label);b.type="button";b.className=primary?"primary":"secondary";b.addEventListener("click",fn);return b;};
 const choose=(group,v,checked,name,copy,change)=>{
  const lab=el("label");lab.className="kp-card";
  const i=el("input");i.type="radio";i.name=group;i.value=v;i.checked=checked;i.addEventListener("change",()=>change(v));
  const txt=el("span");txt.append(el("strong",name));if(copy)txt.append(el("span",copy));lab.append(i,txt);return lab;
 };
 const selector=(legend,cls)=>{const f=el("fieldset"),l=el("legend",legend),g=el("div");g.className=cls;f.append(l,g);return [f,g];};
 const actions=()=>{const d=el("div");d.className="kp-actions";cards.append(d);return d;};
 const step=(i)=>{state.etape=i;live.textContent="";draw(true);};
 const clearReceipt=()=>{state.requete="";};
 function draw(focus=false){
  cards.replaceChildren();stepbar.replaceChildren();
  for(const [i,t] of ["1. Mon profil","2. Mon offre","3. Mon compte"].entries()){
   const li=el("li",t);if(i+1===state.etape)li.setAttribute("aria-current","step");stepbar.append(li);
  }
  const h=el("h3",["Comment veux-tu utiliser KermicLab ?","Choisis une offre et un rythme","Vérifie ton compte de recette"][state.etape-1]);h.tabIndex=-1;cards.append(h);
  if(state.etape===1){
   const [f,g]=selector("Choisir un profil","kp-grid");f.addEventListener("keydown",ev=>{if(ev.key==="Enter"&&state.profil)step(2);});cards.append(f);
   const preview=el("p");cards.append(preview);
   const buttons=actions(),next=button("Continuer vers les offres",()=>step(2),true);buttons.append(next);
   function refresh(){next.disabled=!state.profil;preview.replaceChildren();if(state.profil){
    const p=M.roles[state.profil];preview.append(el("strong","Exemple de démo : "+p.demo+" · "),anchor(p.route,"Explorer ce profil sans compte"));
    next.textContent=p.offres.length?"Continuer vers les offres":state.profil==="eleve"?"Voir mes options élève":"Voir l’option Établissement";
   }}
   for(const [id,p] of Object.entries(M.roles))g.append(choose("kp-profil",id,state.profil===id,p.nom,p.intro,v=>{state.profil=v;state.offre=M.roles[v].offres[0]||"";state.enfants=3;state.cycle="mensuel";clearReceipt();refresh();}));
   refresh();
  }else if(state.etape===2){
   const r=M.roles[state.profil];if(!r?.offres.length){
    h.textContent=state.profil==="eleve"?"Démarrer en tant qu’élève":"Découvrir l’option Établissement";
    cards.append(el("p",state.profil==="eleve"?"Tu peux découvrir la démo sans compte. Pour un usage réel, demande à un parent de créer son espace ou utilise l’invitation d’un adulte habilité. Aucun achat côté élève.":"L’offre Établissement se définit avec l’équipe. Aucun tarif standard ni message de contact n’est simulé ici."));
    const b=actions();b.append(button("Changer de profil",()=>step(1)),
     state.profil==="eleve"?button("Continuer comme parent",()=>{state.profil="parent";state.offre="parent";state.enfants=3;state.cycle="mensuel";clearReceipt();step(2);},true):anchor(root+"/aide","Je suis intéressé : voir l’aide","primary"),
     anchor(r.route,"Rester en démo"));
   }else{
    cards.append(el("p","Offres payantes : 7 jours d’essai dès la confirmation. Aucune carte ni aucun renouvellement en préprod. Le forfait Gratuit reste sans IA et sans date d’expiration."));
    const [cy,cg]=selector("Rythme de facturation","kp-radios");cards.append(cy);
    const [f,g]=selector("Offres pour le profil "+r.nom,"kp-grid");cards.append(f);
    const kids=el("label","Nombre d’enfants à accompagner ");
    const input=el("input");input.type="number";input.min="1";input.max="50";input.value=String(state.enfants);kids.append(input);cards.append(kids);
    const total=el("p");total.className="kp-summary";total.setAttribute("aria-live","polite");cards.append(total);
    cards.append(el("p","Le prix de la semaine correspond au tiers du mensuel, arrondi au centime, avec un minimum de 0,50 € par paiement. Un an coûte 10 mois. Tarifs de référence hors taxes et frais. Aucun prélèvement en préprod."));
    const b=actions(),next=button("Continuer vers mon compte",()=>step(3),true);b.append(button("Retour au profil",()=>step(1)),next,anchor(r.route,"Explorer la démo"));
    function refresh(){
     kids.hidden=!M.plans[state.offre]?.famille;input.disabled=kids.hidden;
     const tarif=M.tarif(state.profil,state.offre,state.cycle,state.enfants);
     for(const price of g.querySelectorAll("[data-kp-price]")){
      const x=M.tarif(state.profil,price.dataset.kpPrice,state.cycle,state.enfants);
      price.textContent=x?money(x.cents)+" / "+M.cycles[state.cycle].toLowerCase():"";
     }
     total.textContent=tarif?(tarif.essai?"0 € aujourd’hui · essai de 7 jours · puis "+money(tarif.cents)+" / "+M.cycles[state.cycle].toLowerCase()+(tarif.extra?" · "+tarif.extra+" enfant(s) au-delà des 3 inclus":""):"0 € · Offre gratuite permanente, sans IA."):"Indique un nombre entier d’enfants entre 1 et 50.";
     next.disabled=!tarif;
    }
    for(const [id,t] of Object.entries(M.cycles))cg.append(choose("kp-cycle",id,state.cycle===id,t,"",v=>{state.cycle=v;clearReceipt();refresh();}));
    for(const id of r.offres){
     const x=M.plans[id],o=choose("kp-offre",id,state.offre===id,x.nom,x.tag,v=>{state.offre=v;clearReceipt();refresh();});
     const price=el("small");price.dataset.kpPrice=id;o.lastChild.append(price);g.append(o);
    }
    input.addEventListener("input",()=>{state.enfants=input.valueAsNumber;clearReceipt();refresh();});refresh();
   }
  }else{
   const r=M.roles[state.profil],f=D[state.profil],v=M.tarif(state.profil,state.offre,state.cycle,state.enfants);
   if(!r||!f||!v)return step(2);
   const summary=el("p",r.nom+" · "+M.plans[state.offre].nom+" · "+(v.essai?"7 jours gratuits, puis "+money(v.cents)+" par "+M.cycles[state.cycle].toLowerCase():"accès gratuit permanent"));summary.className="kp-summary";cards.append(summary);
   const fields=el("div");fields.className="kp-fields";
   for(const [name,value] of [["Nom fictif",f.nom],["Courriel de test",f.courriel]]){
    const lab=el("label",name),i=el("input");i.value=value;i.readOnly=true;lab.append(i);fields.append(lab);
   }
   const check=el("label");check.className="kp-check";const i=el("input");i.type="checkbox";check.append(i,document.createTextNode(" Je confirme qu’il s’agit d’une simulation de création de compte."));fields.append(check);
   cards.append(fields,el("p","Aucun mot de passe n’est demandé. La vérification d’adresse et l’ouverture d’un vrai compte ne font pas partie de cette recette."));
   const b=actions(),back=button("Modifier l’offre",()=>step(2)),send=button(v.essai?"Démarrer les 7 jours (démo)":"Confirmer la simulation",async()=>{
    send.disabled=true;back.disabled=true;i.disabled=true;live.textContent="Calcul de la simulation…";
    try{
     state.requete ||= crypto.randomUUID();
     const res=await fetch(root+"/prospect-recette",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({profil:state.profil,offre:state.offre,cycle:state.cycle,enfants:M.plans[state.offre].famille?state.enfants:0,requete:state.requete})});
     if(!res.ok)throw Error();const x=await res.json();if(x.simulation!==true||x.prix?.cents!==v.cents||!x.reference)throw Error();
     if(v.essai){
      if(x.essai?.jours!==7||x.essai?.prelevement!==false||!Number.isFinite(Date.parse(x.essai.fin)))throw Error();
      const fin=new Intl.DateTimeFormat("fr-FR",{dateStyle:"full",timeStyle:"short",timeZone:"Indian/Reunion"}).format(new Date(x.essai.fin));
      live.textContent=(x.essai.etat==="expire"?"Essai expiré le ":"Fin d’essai simulée le ")+fin+" (La Réunion). 0 € débité, aucun droit IA accordé. Rien n’est conservé. Référence temporaire : "+x.reference+".";
     }else{
      live.textContent="Offre Gratuite simulée · "+x.reference+". Rien n’est conservé. Aucun compte réel, paiement ni droit IA n’a été activé.";
     }
     b.append(anchor(r.route,"Retour à la démo"));
    }catch{live.textContent="La simulation n’a pas pu être confirmée. Tu peux réessayer.";send.disabled=!i.checked;i.disabled=false;}
    finally{back.disabled=false;}
   },true);
   i.addEventListener("change",()=>{send.disabled=!i.checked;});send.disabled=true;b.append(back,send);
  }
  if(focus)h.focus({preventScroll:true});
 }
 draw();if(location.hash==="#creer-un-compte")box.scrollIntoView({block:"start"});
}
if(document.readyState==="complete")parcoursProspect();else document.addEventListener("DOMContentLoaded",parcoursProspect,{once:true});
