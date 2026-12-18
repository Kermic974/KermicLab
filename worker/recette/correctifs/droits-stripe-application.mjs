// La recette est construite depuis le fragment applicatif figé. Reprendre les
// adaptations des sources seulement sur le candidat recette ; en cas de nouvelle
// importation, toute ancre ambiguë doit faire échouer le build, pas changer les droits.
import { droitsStripeQa, offreStripeQa, planSoloSandbox } from "../../src/droits-stripe-qa.js";

export function integrerDroitsStripeApplication(fragment) {
  function remplacer(ancien,nouveau,nombre=1) {
    if(fragment.split(ancien).length!==nombre+1)throw Error("Point d’insertion des droits Stripe non reconnu : "+ancien.slice(0,65));
    fragment=fragment.replaceAll(ancien,()=>nouveau);
  }
  remplacer('let c=a.find(p=>p.id===s)?.role??null,l=GE(o,c)',
    'let droitsSandbox=await droitsStripeQa(e,r,t),offreSandbox=offreStripeQa(droitsSandbox,a);if(offreSandbox)s=offreSandbox.id;let c=offreSandbox?.role??a.find(p=>p.id===s)?.role??null,l=GE(o,c)');
  remplacer('return{manuels:o,niveau:s,roleOffre:c,roles:l,permissions:HD(l,u)}',
    'return{manuels:o,niveau:s,roleOffre:c,roles:l,permissions:offreSandbox?.id==="solo-base"?HD(l,u).filter(p=>!p.startsWith("ia.")):HD(l,u),...(offreSandbox?{offreSandbox,droitsSandbox}:{})}');
  remplacer('let a=t.souscriptions.find(l=>l.id===o.niveau)??t.souscriptions.find(l=>l.id===fr)',
    'let a=o.offreSandbox??t.souscriptions.find(l=>l.id===o.niveau)??t.souscriptions.find(l=>l.id===fr)');
  remplacer('historique:c}}async function CC','historique:c,...(o.droitsSandbox?{periodePayeeFin:o.droitsSandbox.fin,annulationProgrammee:o.droitsSandbox.annulationProgrammee}:{})}}async function CC');
  remplacer('n.souscriptions.find(s=>s.id===i.niveau)??null;return{env:er(r,o),offre:o}',
    'i.offreSandbox??n.souscriptions.find(s=>s.id===i.niveau)??null;return{env:er(r,o),offre:o}');
  remplacer('offre:i.souscriptions.find(s=>s.id===o.niveau)??null,reglages:i',
    'offre:o.offreSandbox??i.souscriptions.find(s=>s.id===o.niveau)??null,reglages:i',2);
  remplacer('souscriptions:ol.souscriptions})','souscriptions:F.offreSandbox?[...ol.souscriptions,F.offreSandbox]:ol.souscriptions})');
  remplacer('souscriptions:We.souscriptions})','souscriptions:U.offreSandbox?[...We.souscriptions,U.offreSandbox]:We.souscriptions})');
  remplacer('m=(l&&u?await c1(e,r):{env:r,offre:null}).env;if(!c)',
    'contexteStripeIa=(l&&u?await c1(e,r):{env:r,offre:null}),m=contexteStripeIa.env;if(contexteStripeIa.offre?.id==="solo-base")l=!1;if(!c)');
  remplacer('p=a?Math.min(l.POSITIONNEMENT_GENERATIONS_JOUR','p=o.offre?.id==="solo-base"?0:a?Math.min(l.POSITIONNEMENT_GENERATIONS_JOUR');
  remplacer('l=Math.min(zv(s),c?.cahiersJour??zv(s))','l=o.offre?.id==="solo-base"?0:Math.min(zv(s),c?.cahiersJour??zv(s))');
  return 'const PLANS={"solo-base":["Solo sans IA",99],"solo-ia":["Solo avec IA",499]};\nconst planSoloSandbox='+planSoloSandbox.toString()+';\n'+
    droitsStripeQa.toString()+"\n"+offreStripeQa.toString()+"\n"+fragment;
}
