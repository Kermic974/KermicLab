export const page=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>À petits pas · Pilotage KermicLab</title><style>
:root{color:#193b33;background:#edf5ee;font:1rem/1.5 system-ui,sans-serif}
body{max-width:45rem;margin:auto;padding:1.3rem}h1{line-height:1.15}section,form,article{background:white;border:1px solid #aebfb5;border-radius:1rem;padding:1rem;margin:1rem 0}label{display:block;margin:.5rem 0}input,button,select{font:inherit;padding:.45rem;max-width:100%;box-sizing:border-box}button{background:#245749;color:white;border:0;border-radius:.45rem;min-height:44px;cursor:pointer;margin:.25rem .4rem .1rem 0}a{color:#205649}
</style><script type="module" src="/interface.js"></script></head><body>
<p>À petits pas · Espace projet</p><h1>Pilotage KermicLab</h1>
<p>Uniquement les mini-étapes KermicLab. Le carnet personnel n’est ni lu ni importé.</p>
<form id="connexion" novalidate><label>Clé de l’espace projet <input id="cle" type="password" maxlength="128" autocomplete="off"></label>
<button>Ouvrir mon espace</button></form>
<p id="message" role="status" aria-live="polite"></p>
<div id="session" hidden><button type="button" id="actualiser">Actualiser</button><button type="button" id="fermer">Fermer la session</button>
<form id="creation" hidden><h2>Nouvelle mini-étape</h2><label>Titre <input name="titre" required minlength="3" maxlength="150"></label>
<label>Domaine <select name="domaine"><option value="life">Life</option><option value="web">Web</option><option value="com">COM</option><option value="back-office">Back Office</option></select></label>
<label>Responsable <select name="acteur"><option value="dot">Dot</option><option value="codex">Codex</option><option value="arbitrage">Arbitrage</option></select></label><button>Ajouter</button></form>
<h2>Mini-étapes</h2><div id="etapes"></div></div></body></html>`;

export const interfaceJs=`
const el=id=>document.getElementById(id);
const libelles={a_faire:'À faire',en_cours:'En cours',bloque:'Bloquée',termine:'Terminée',dot:'Dot',codex:'Codex',arbitrage:'Arbitrage',web:'Web',life:'Life',com:'COM','back-office':'Back Office'};
let cle='',numero=0;
function message(txt){el('message').textContent=txt;}
async function appeler(url,corps){
 const r=await fetch(url,{method:corps?'POST':'GET',credentials:'omit',cache:'no-store',
  headers:{Authorization:'Bearer '+cle,...(corps?{'Content-Type':'application/json'}:{})},body:corps?JSON.stringify(corps):undefined});
 if(!r.ok)throw Error(({401:'Clé non reconnue.',403:'Cette action ne t’est pas attribuée.',409:'L’étape a changé. Actualise avant de réessayer.',400:'Vérifie les champs et le lien de preuve.'})[r.status]||'Service indisponible.');
 return r.json();
}
function fermer(){numero++;cle='';el('cle').value='';el('etapes').replaceChildren();el('creation').reset();el('creation').hidden=true;el('session').hidden=true;el('connexion').hidden=false;message('Session fermée.');el('cle').focus();}
function ajouterBalise(parent,type,txt){const n=document.createElement(type);n.textContent=txt;parent.append(n);return n;}
async function afficher(){
 const n=++numero,d=await appeler('/api/etapes');
 if(n!==numero||!cle)return;
 el('connexion').hidden=true;el('session').hidden=false;el('creation').hidden=d.acteur!=='arbitrage';
 const zone=el('etapes');zone.replaceChildren();
 if(!d.etapes.length)ajouterBalise(zone,'p','Aucune mini-étape pour le moment.');
 if(d.etapes.length===200)ajouterBalise(zone,'p','Affichage limité aux 200 premières mini-étapes.');
 for(const e of d.etapes){
  const c=ajouterBalise(zone,'article','');
  ajouterBalise(c,'h3',e.titre);ajouterBalise(c,'p',[e.domaine,e.acteur,e.statut].map(k=>libelles[k]).join(' · '));
  if(e.preuve){const a=ajouterBalise(c,'a','Voir la preuve');a.href=e.preuve;a.rel='noreferrer';}
  if(e.acteur!==d.acteur||e.statut==='termine')continue;
  const preuve=document.createElement('input');preuve.type='url';preuve.maxLength=300;
  if(e.statut==='en_cours'){const l=ajouterBalise(c,'label','Lien de preuve pour terminer ');l.append(preuve);}
  for(const s of e.statut==='en_cours'?['bloque','termine']:e.statut==='bloque'?['en_cours']:['en_cours','bloque']){
   const b=ajouterBalise(c,'button',({en_cours:'Démarrer',bloque:'Signaler un blocage',termine:'Terminer'})[s]);
   b.onclick=async()=>{b.disabled=true;const jeton=cle;try{
    await appeler('/api/progression',{id:e.id,evenement:crypto.randomUUID(),revision:e.revision,statut:s,...(s==='termine'?{preuve:preuve.value.trim()}:{})});
    if(jeton===cle){await afficher();message('Mini-étape mise à jour.');}
   }catch(x){if(jeton===cle)message(x.message);}finally{b.disabled=false;}};
  }
 }
}
el('connexion').onsubmit=async ev=>{ev.preventDefault();cle=el('cle').value.trim();el('cle').value='';try{await afficher();if(cle){message('Espace KermicLab ouvert.');el('actualiser').focus();}}catch(x){cle='';message(x.message);}};
el('fermer').onclick=fermer;
el('actualiser').onclick=()=>afficher().catch(e=>message(e.message));
let creationEnCours=false;
el('creation').onsubmit=async ev=>{ev.preventDefault();if(creationEnCours)return;creationEnCours=true;const jeton=cle;
 try{await appeler('/api/etapes',{...Object.fromEntries(new FormData(ev.target)),id:crypto.randomUUID()});if(jeton===cle){ev.target.reset();await afficher();message('Mini-étape ajoutée.');}}
 catch(x){if(jeton===cle)message(x.message);}finally{creationEnCours=false;}
};
`;
