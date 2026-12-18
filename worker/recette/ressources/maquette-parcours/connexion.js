async function klGroupMountSchool(out,request){
 if(!out?.isConnected||out.querySelector('[data-kl-svt-consent]'))return;
 const el=(tag,copy)=>{const a=document.createElement(tag);if(copy!=null)a.textContent=copy;return a;};
 let state;
 try{state=await request('/maquette/consentement-expose');}catch{return;}
 if(!out.isConnected||out.querySelector('[data-kl-svt-consent]'))return;
 const root=el('section');root.className='card connected-card kl-account-preferences';root.dataset.klSvtConsent='';
 const report=el('p');report.setAttribute('role','status');
 const button=(copy,body)=>{
  const b=el('button',copy);b.type='button';b.className='secondary';
  b.addEventListener('click',async ev=>{
   if(!ev.isTrusted||b.disabled)return;b.disabled=true;
   try{await request('/maquette/consentement-expose','POST',body);state=await request('/maquette/consentement-expose');render();report.textContent='Décision enregistrée.';}
   catch{report.textContent='Décision non enregistrée.';}
   finally{b.disabled=false;}
  });
  return b;
 };
 function render(){
  const h=el('h2','Accords de l’exposé SVT'),context=el('p',state.titre+' · Aucun parent ni conseiller ne reçoit l’accès aux messages ou au livrable.');
  root.replaceChildren(h,context);
  if(state.prof){
   root.append(el('p',state.option?'Les élèves concernés peuvent solliciter leurs responsables.':'Les élèves concernés ne peuvent pas encore solliciter leurs responsables.'),
    button(state.option?'Suspendre les demandes parentales':'Autoriser les demandes parentales',{action:'prof',accord:!state.option}));
  }
  if(state.eleve){
   const copy=state.eleve.accord&&state.option?'Accord parental enregistré. Ton vote dans le groupe reste nécessaire.':state.eleve.demande?'Demande déjà transmise. Lia reste inactive tant que les accords requis manquent.':state.option?'Tu peux demander à tes responsables avant de voter.':'Le professeur n’a pas autorisé la demande pour le moment.';
   root.append(el('p',copy));if(state.option&&!state.eleve.demande)root.append(button('Demander à mes parents',{action:'demander'}));
  }
  for(const d of state.demandes||[]){
   const p=el('p',d.nom+' · '+(d.accord===true?'Accord donné':d.accord===false?'Refus enregistré':'En attente de ta décision'));
   if(state.option&&d.accord!==true)p.append(button('Autoriser pour cet exposé',{action:'parent',enfant:d.enfant,accord:true}));
   if(d.accord!==false)p.append(button(d.accord?'Retirer mon accord':'Refuser',{action:'parent',enfant:d.enfant,accord:false}));
   root.append(p);
  }
  root.append(report);
 }
 render();out.append(root);
}

const klClairePreferenceLabels={
 voix:[['Kore','Kore · posée'],['Sulafat','Sulafat · chaleureuse'],['Vindemiatrix','Vindemiatrix · douce']],
 palette:[['classique','Classique'],['lagon','Lagon'],['prune','Prune']],
 images:[['illustrations','Illustrations originales'],['gravure','Illustrations en monochrome'],['minimal','Icônes et moins d’images']]
};
function klClaireApplyPreferences(value){
 const body=document.body;
 if(!body)return;
 if(klClairePreferenceLabels.palette.some(([v])=>v===value?.palette))body.dataset.klPalette=value.palette;
 if(klClairePreferenceLabels.images.some(([v])=>v===value?.images))body.dataset.klImageTheme=value.images;
}
async function klClaireMountPreferences(out,{request,session}){
 if(!out?.isConnected||out.querySelector('[data-kl-claire-preferences]'))return;
 const initial=session()?.jeton;
 const alive=()=>out.isConnected&&initial&&session()?.jeton===initial;
 if(!alive())return;
 const el=(tag,copy)=>{const a=document.createElement(tag);if(copy!=null)a.textContent=copy;return a;};
 const root=el('section');root.className='card connected-card kl-account-preferences';root.dataset.klClairePreferences='';
 const form=el('form'); const status=el('p');status.setAttribute('role','status');
 const selects={};
 for(const [key,title] of [['voix','Voix de Lia'],['palette','Couleurs du site'],['images','Thème des images']]){
  const label=el('label',title),select=el('select');select.id='kl-pref-'+key;label.htmlFor=select.id;selects[key]=select;
  for(const [id,name] of klClairePreferenceLabels[key])select.append(new Option(name,id));
  const cell=el('div');cell.append(label,select);form.append(cell);
 }
 const save=el('button','Enregistrer mes préférences');save.type='submit';save.disabled=true;
 form.append(save);
 root.append(el('h2','Mes préférences'),el('p','Personnalise la voix de Lia et l’apparence de KermicLab. Le thème des images utilise le catalogue du site ; aucun import d’image.'),form,status);
 out.append(root);
 try{
  const p=await request('/maquette/preferences-claire');
  if(!alive())return;
  for(const [k,v] of Object.entries(selects))v.value=p[k];
  klClaireApplyPreferences(p);save.disabled=false;
 }catch{if(alive())status.textContent='Impossible de charger tes préférences.';}
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!alive()||save.disabled)return;
  save.disabled=true;status.textContent='';
  try{
   const p=await request('/maquette/preferences-claire','POST',Object.fromEntries(Object.entries(selects).map(([k,v])=>[k,v.value])));
   if(alive()){klClaireApplyPreferences(p);status.textContent='Préférences enregistrées.';}
  }catch{if(alive())status.textContent='Les préférences n’ont pas été enregistrées.';}
  finally{if(alive())save.disabled=false;}
 });
}

async function mountTuteursRecette(out,request,{role,beside=false}={}){
 if(!out||!["parent","eleve"].includes(role))return;
 const root=document.createElement("section");root.className="card ft-ia";root.id="famille-professeurs-ia";root.setAttribute("aria-labelledby","ft-ia-title");
 const oldRoot=document.getElementById(root.id);
 const onDiscussion=beside&&location.pathname.replace(/\/$/,"")==="/maquette-parcours/discuter";
 if(onDiscussion){
  document.getElementById("discuter-tuteurs-details")?.remove();oldRoot?.remove();
  const fold=document.createElement("details");fold.id="discuter-tuteurs-details";fold.className="card ft-ia";
  const caption=document.createElement("summary");caption.textContent=role==="parent"?"Gérer les professeurs IA de mes enfants":"Gérer mes professeurs IA";
  root.classList.remove("card","ft-ia");
  fold.append(caption,root);
  fold.open=location.hash==="#famille-professeurs-ia"||location.hash==="#discuter-tuteurs-details";
  const main=out.closest("main")||out.parentElement;
  if(main)main.append(fold);else out.after(fold);
 }else{oldRoot?.remove();if(beside)out.before(root);else out.append(root);}
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const title=role==="parent"?"Professeurs IA de mes enfants":"Mes professeurs IA";
 const head='<header><p class="eyebrow">APPUI PERSONNALISÉ</p><h2 id="ft-ia-title">'+title+'</h2><p>'+(role==="parent"?"Choisis les professeurs IA à rattacher à chaque enfant. Les conversations de l’enfant restent privées.":"Retrouve les professeurs choisis pour toi et ceux que tu as ajoutés.")+' Ils sont distincts des professeurs humains. Ajouter un professeur IA n’envoie aucun message.</p></header>';
 const endpoint="/maquette/professeurs-ia-enfant";
 const sc={
  "prof-college-maths":[["Éloi","Quand je vois 24 et 36, je ne sais pas par où commencer."],["Guide Maths","Écris quelques diviseurs de 24 et de 36. Lesquels apparaissent des deux côtés ?"],["Éloi","Je vais garder deux colonnes et entourer les diviseurs communs."]],
  "prof-college-francais":[["Éloi","J’ai mon avis sur le texte, mais mon argument reste vague."],["Guide Français","Choisis un détail du texte, puis explique le lien avec ton avis en une phrase."],["Éloi","Je vais écrire « parce que… » et ajouter un exemple précis."]],
  "prof-college-technologie":[["Éloi","C’est moi qui ai ajouté Technologie. J’aimerais construire un prototype."],["Guide Technologie","Fixe une fonction simple, dessine deux idées, puis décide comment tester la première."],["Éloi","Je vais comparer les deux dessins avec le même test."]]
 };
 const historyDecision='<details class="ft-story"><summary>Scène fictive du 1er décembre · la décision des parents</summary><p><b>Nadia :</b> « On autorise l’aide IA pour qu’Éloi trouve des pistes, pas des réponses toutes faites. La souscription Parent sera confirmée séparément. »</p><p><b>Thomas :</b> « D’accord. Gardons un point le dimanche pour voir ce qui l’aide. Laissons-le aussi choisir une matière par envie. »</p><p class="mini">Exemple scénarisé, aucun message envoyé.</p></details>';
 let data=null,busy=false;
 const launchChat=t=>Object.hasOwn({"prof-college-maths":{"label":"Prof de maths · collège","notion":"pythagore","title":"Pythagore"},"prof-college-svt":{"label":"Prof de SVT · collège","notion":"genetique-et-heredite","title":"Génétique et hérédité"},"prof-college-francais":{"label":"Prof de français · collège","notion":"ecrire-et-reecrire-c4","title":"Écrire, argumenter et réécrire"}},t.id)?'/maquette-parcours/discuter?'+new URLSearchParams({tuteur:t.id}):'';
 const launch=t=>typeof t.notion==="string"&&/^[a-z0-9-]+$/.test(t.notion)?"/maquette-parcours/parcours?"+new URLSearchParams({notion:t.notion})+"#discussion-notion":"/maquette-parcours/parcours#notions";
 function render(message=""){
  const list=Array.isArray(data?.enfants)?data.enfants:[];
  root.innerHTML=head+(list.length?list.map((x,i)=>{
   const date=x.decision?.jour_decision==="2026-12-01"?'<p class="ft-decision"><b>Décision de démo · 1er décembre 2026.</b> Nadia et Thomas ont accepté l’accès IA d’Éloi dans le scénario de démo. L’accord parental est indépendant de la souscription.</p>'+historyDecision:"";
   const status=x.actif?"Autorisation parentale et offre vérifiées · Vérifie le mode du fil avant d’envoyer.":!x.offre?"Aucune offre avec accès IA liée à ce compte.":"Accord parental incomplet ou retiré.";
   const rows=x.tuteurs.map(t=>'<li class="ft-tuteur"><span class="ft-initial" aria-hidden="true">'+esc(t.label.charAt(0))+'</span><div><h4>'+esc(t.label)+'</h4><p>'+esc((t.motif==="soutien"?"Renfort pédagogique":t.motif==="interet"?"Matière préférée · Démo":"Choix libre")+" · "+(t.origine==="enfant"?(role==="parent"?"Ajouté par l’enfant":"Ajouté par moi"):"Ajouté par un parent"))+'</p>'+(role==="eleve"&&x.actif?'<a class="secondary" href="'+esc(launch(t))+'">Ouvrir le guide · '+esc(t.label)+'</a>':'')+(role==="eleve"&&x.actif&&launchChat(t)?' <a class="secondary" href="'+esc(launchChat(t))+'">Discuter · '+esc(t.label)+'</a>':'')+
    (role==="eleve"&&x.actif&&t.simulation&&sc[t.id]?'<details class="ft-story"><summary>Exemple de discussion simulée</summary>'+sc[t.id].map(([q,a])=>'<p><b>'+esc(q)+' :</b> '+esc(a)+'</p>').join("")+'</details>':'')+'</div>'+
    (role==="parent"||t.origine==="enfant"?'<button class="secondary" type="button" data-ft-remove="'+esc(t.id)+'" data-ft-i="'+i+'" aria-label="Retirer '+esc(t.label)+'">Retirer</button>':'')+'</li>').join("");
   const rest=x.catalogue.filter(t=>!x.tuteurs.some(v=>v.id===t.id));
   return '<section class="ft-child"><h3>'+esc(x.prenom)+'</h3><p class="ft-status">'+esc(status)+'</p>'+date+'<ul class="ft-grid">'+rows+'</ul>'+
    (x.actif&&rest.length?'<form data-ft-i="'+i+'"><label>Professeur IA à ajouter <select required name="agent"><option value="">Choisir une matière</option>'+rest.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.label)+'</option>').join("")+'</select></label><button class="primary" type="submit">Rattacher le professeur IA</button></form>':'')+'</section>';
  }).join(""):'<p>Aucun enfant rattaché pour cette vue.</p>')+'<p data-ft-message role="status" tabindex="-1">'+esc(message)+'</p>';
 }
 async function mutate(i,action,agent){
  if(busy||!data?.enfants?.[i]||!agent)return;
  busy=true;const input=root.querySelector("[data-ft-message]");if(input)input.textContent="Enregistrement…";
  try{const x=await request(endpoint,"PUT",{enfant:data.enfants[i].id,action,agent});if(!Array.isArray(x?.enfants))throw Error();data=x;render(action==="ajouter"?"Professeur IA rattaché.":"Professeur IA retiré.");root.querySelector("[data-ft-message]")?.focus();}
  catch{render("Le changement n’a pas été confirmé. Vérifie le rattachement, l’offre et les autorisations.");}
  finally{busy=false;}
 }
 root.innerHTML=head+'<p role="status">Chargement des professeurs IA…</p>';
 root.addEventListener("submit",e=>{if(!e.target.matches("[data-ft-i]"))return;e.preventDefault();void mutate(Number(e.target.dataset.ftI),"ajouter",new FormData(e.target).get("agent"));});
 root.addEventListener("click",e=>{const b=e.target.closest("[data-ft-remove]");if(!b)return; if(b.dataset.ftConfirm==="oui")void mutate(Number(b.dataset.ftI),"retirer",b.dataset.ftRemove);else{b.dataset.ftConfirm="oui";b.textContent="Confirmer le retrait";b.setAttribute("aria-label","Confirmer le retrait");}});
 try{data=await request(endpoint);render();}
 catch{root.innerHTML=head+'<p role="status">La liste de professeurs IA n’a pas pu être lue.</p>';}
}

const programmeParentModele=(function creerModeleProgrammeParent(){
 const types={point:'Point de suivi',sollicitation:'Prise de nouvelles',ensemble:'Travail ensemble'};
 const civil=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
 const move=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
 const dow=d=>((new Date(d+'T12:00:00Z').getUTCDay()+6)%7)+1;
 const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Indian/Reunion',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 function normaliser(xs,jour){
  if(!civil(jour)||!Array.isArray(xs)||xs.length>3)return null;
  const list=[],seen=new Set(),dateRange=move(jour,366);
  for(const x of xs){
   if(!x||!Object.hasOwn(types,x.type)||seen.has(x.type)||!civil(x.debut)||x.debut<'2026-01-01'||x.debut>dateRange||
    !Array.isArray(x.jours)||x.jours.length<1||x.jours.length>3||new Set(x.jours).size!==x.jours.length||x.jours.some(d=>!Number.isInteger(d)||d<1||d>7)||
    ![1,2].includes(x.semaines)||!Number.isInteger(x.duree)||x.duree<5||x.duree>90||
    typeof x.heure!=='string'||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.heure)||Number(x.heure.slice(0,2))*60+Number(x.heure.slice(3))+x.duree>1440)return null;
   seen.add(x.type);list.push({type:x.type,debut:x.debut,jours:[...x.jours].sort(),semaines:x.semaines,duree:x.duree,heure:x.heure});
  }
  return list;
 }
 function projet(r,jour,nb=62){
  const regles=normaliser(r.regles,jour),out=[];
  for(const x of regles||[]){
   let first=x.debut;while(!x.jours.includes(dow(first)))first=move(first,1);const anchor=move(first,1-dow(first));
   for(let i=0;i<nb;i++){
    const d=move(jour,i);
    if(d<x.debut||!x.jours.includes(dow(d)))continue;
    const week=Math.floor((Date.parse(d+'T12:00:00Z')-Date.parse(anchor+'T12:00:00Z'))/604800000);
    if(week%x.semaines)continue;
    out.push({id:'programme-parent:'+r.id+':'+x.type+':'+d,kind:'prevision',calque:'famille',day:d,hour:x.heure,duration:x.duree,title:types[x.type]+' · '+r.prenom,detail:'Programme parental · '+x.duree+' min · '+(x.semaines===2?'Une semaine sur deux':'Chaque semaine'),done:false,programmeParent:true});
   }
  }
  return out.sort((a,b)=>(a.day+a.hour+a.id).localeCompare(b.day+b.hour+b.id));
 }
 return {types,civil,move,today,normaliser,projet};
})();
function mountProgrammeParent(out,initial,save,apply){
 const m=programmeParentModele,root=document.createElement("section");
 document.getElementById("programme-parent")?.remove();root.className="card ag-parent-programme";root.id="programme-parent";root.setAttribute("aria-labelledby","ag-pp-title");out.after(root);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const dates=new Intl.DateTimeFormat("fr-FR",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"});
 const jour=m.civil(initial?.jour)?initial.jour:m.today();
 const defaults={point:{jours:[3],semaines:1,duree:15,heure:"18:00"},sollicitation:{jours:[1,5],semaines:1,duree:5,heure:"17:30"},ensemble:{jours:[6],semaines:2,duree:30,heure:"10:00"}};
 const presets={leger:["point"],regulier:["sollicitation","point"],collectif:["sollicitation","point","ensemble"]};
 const prefill=k=>Object.hasOwn(presets,k)?presets[k].map(type=>({type,debut:jour,...defaults[type]})):null;
 const applied=prefill(new URLSearchParams(location.search).get("modele"));
 let child=initial?.enfants?.[0],draft=null,busy=false;
 const heading='<header><p class="eyebrow">PRÉVOIR SANS SURCHARGER</p><h2 id="ag-pp-title">Mon programme de suivi parental</h2><p>Choisissez un rythme pour chaque enfant. Les créneaux se renouvellent dans votre agenda sur les 62 prochains jours. Cela n’envoie ni invitation, ni rappel, ni devoir à l’enfant.</p><div class="actions"><a class="secondary" href="/maquette-parcours/discuter?depuis=agenda&amp;objectif=suivi-parent">Choisir mon rythme avec Lia</a></div></header>';
 const fields=rules=>Object.keys(m.types).map(type=>{
  const active=rules.find(x=>x.type===type),e=active||{type,debut:jour,...defaults[type]};
  return '<fieldset data-pp-type="'+type+'"><legend>'+esc(m.types[type])+'</legend><label><input name="actif" type="checkbox" '+(active?"checked":"")+'> Inclure ce rendez-vous</label><div class="ag-pp-fields"><label>Début <input name="debut" type="date" value="'+esc(e.debut)+'"></label><label>Répétition <select name="semaines"><option value="1">Chaque semaine</option><option value="2" '+(e.semaines===2?"selected":"")+'>Une semaine sur deux</option></select></label><label>Heure <input name="heure" type="time" value="'+esc(e.heure)+'"></label><label>Durée (min) <input name="duree" type="number" min="5" max="90" value="'+esc(e.duree)+'"></label></div><div class="ag-pp-days" role="group" aria-label="Jours : '+esc(m.types[type])+'">'+["Lun.","Mar.","Mer.","Jeu.","Ven.","Sam.","Dim."].map((l,i)=>'<label><input name="jours" type="checkbox" value="'+(i+1)+'" '+(e.jours.includes(i+1)?"checked":"")+'> '+l+'</label>').join("")+'</div></fieldset>';
 }).join("");
 function render(rules,notice=""){
  draft=null;
  if(!child){root.innerHTML=heading+'<p role="status">'+(initial?"Aucun enfant n’est rattaché à ce compte.":"Impossible de charger le programme parental. Actualisez pour réessayer.")+'</p>';return;}
  root.innerHTML=heading+'<p class="mini">Les créneaux récurrents comptent dans le prévu, pas dans le réalisé. Pour arrêter un programme, décochez ses rendez-vous et confirmez.</p><label>Pour quel enfant ? <select data-pp-child>'+initial.enfants.map(c=>'<option value="'+esc(c.id)+'" '+(c.id===child.id?"selected":"")+'>'+esc(c.prenom)+'</option>').join("")+'</select></label><div class="actions ag-pp-presets"><button type="button" class="secondary" data-pp-preset="leger">Rythme léger</button><button type="button" class="secondary" data-pp-preset="regulier">Rythme régulier</button><button type="button" class="secondary" data-pp-preset="collectif">Travail en famille</button></div><form><div class="ag-pp-grid">'+fields(rules)+'</div><div class="actions"><button class="primary" type="submit">Prévisualiser</button></div><div data-pp-preview></div><p data-pp-status role="status" tabindex="-1">'+esc(notice)+'</p></form>';
 }
 const tell=x=>{const el=root.querySelector("[data-pp-status]");if(el)el.textContent=x;};
 root.addEventListener("change",ev=>{
  if(busy)return;
  if(ev.target.matches("[data-pp-child]")){child=initial.enfants.find(c=>c.id===ev.target.value);render(child?.regles||[]);root.querySelector("[data-pp-child]")?.focus();return;}
  if(draft){draft=null;root.querySelector("[data-pp-preview]").replaceChildren();tell("Réglages modifiés. Prévisualisez à nouveau avant de confirmer.");}
 });
 root.addEventListener("submit",ev=>{
  ev.preventDefault();if(!child||busy)return;
  const rows=[...root.querySelectorAll("[data-pp-type]")].flatMap(f=>{
   const v=n=>f.querySelector('[name="'+n+'"]').value;
   return f.querySelector('[name="actif"]').checked?[{type:f.dataset.ppType,debut:v("debut"),heure:v("heure"),semaines:Number(v("semaines")),duree:Number(v("duree")),jours:[...f.querySelectorAll('[name="jours"]:checked')].map(e=>Number(e.value))}]:[];
  });
  const preview=root.querySelector("[data-pp-preview]");preview.replaceChildren();draft=m.normaliser(rows,jour);
  if(!draft){tell("Vérifiez les dates, les durées et sélectionnez de un à trois jours par rendez-vous.");return;}
  const projected=m.projet({...child,regles:draft},jour,14),others=initial.enfants.filter(c=>c.id!==child.id).flatMap(c=>m.projet(c,jour,14));
  const min=h=>Number(h.slice(0,2))*60+Number(h.slice(3));
  const overlap=projected.some((a,i)=>[...projected.slice(i+1),...others].some(b=>a.day===b.day&&min(a.hour)<min(b.hour)+b.duration&&min(b.hour)<min(a.hour)+a.duration));
  const total=projected.reduce((acc,e)=>acc+e.duration,0);
  preview.innerHTML='<section class="ag-pp-preview" aria-label="Prévisualisation du programme"><strong>'+projected.length+' créneau'+(projected.length===1?"":"x")+' sur 14 jours · '+total+' min prévues</strong>'+(overlap?"<p>Des créneaux récurrents se chevauchent. Modifiez les horaires avant de confirmer.</p>":"")+(projected.length?'<ul>'+projected.slice(0,12).map(e=>'<li>'+esc(dates.format(new Date(e.day+"T12:00:00Z"))+" · "+e.hour+" · "+e.title+" · "+e.duration+" min")+'</li>').join("")+'</ul>':!draft.length?"<p>Ce réglage retire les créneaux récurrents de cet enfant.</p>":"<p>Le programme commence après cette période.</p>")+'<button type="button" class="primary" data-pp-save '+(overlap?"disabled":"")+'>Confirmer dans mon agenda</button></section>';
  tell("Aperçu uniquement. Rien n’a été enregistré.");preview.querySelector("[data-pp-save]")?.focus();
 });
 root.addEventListener("click",async ev=>{
  if(busy||!child)return;
  const preset=ev.target.closest("[data-pp-preset]");if(preset){render(prefill(preset.dataset.ppPreset),"Modèle chargé comme brouillon.");root.querySelector("[type=submit]")?.focus();return;}
  const btn=ev.target.closest("[data-pp-save]");if(!btn||btn.disabled||!draft)return;
  const snapshot=draft;busy=true;tell("Confirmation du programme…");
  const controls=[...root.querySelectorAll("input,select,button")].filter(e=>!e.disabled);for(const el of controls)el.disabled=true;
  try{
   const response=await save({enfant:child.id,revision:child.revision,regles:snapshot,confirmer:true});
   if(!Array.isArray(response?.enfants))throw Error("programme non confirmé");
   initial=response;child=initial.enfants.find(c=>c.id===child.id)||initial.enfants[0];apply?.(response);
   const u=new URL(location.href);u.searchParams.delete("modele");history.replaceState(null,"",u.href);
   render(child?.regles||[],"Programme confirmé. Les créneaux ont été mis à jour.");root.querySelector("[data-pp-status]")?.focus();
  }catch(e){tell(e?.status===409?"Des créneaux se chevauchent ou une autre modification a été enregistrée. Vérifiez le planning et actualisez avant de confirmer.":"Programme non confirmé. Le brouillon reste affiché.");}
  finally{busy=false;for(const el of controls)el.disabled=false;}
 });
 render(applied||child?.regles||[],applied?"Modèle Lia chargé comme brouillon. Rien n’est planifié sans votre confirmation.":child?.regles?.length?"Programme enregistré dans votre agenda.":"");
 if(location.hash==="#programme-parent")root.scrollIntoView({block:"start"});
}

function afficherEchangesScolaires({contacts,cap,notions,esc}){
 const root="/maquette-parcours", path=url=>root+url;
 const link=(url,copy)=>'<a class="secondary" href="'+esc(path(url))+'">'+esc(copy)+'</a>';
 const list=Array.isArray(contacts?.fils)?contacts.fils:null;
 const profs=(list||[]).filter(p=>p?.contexte==="classe"&&/^[a-f0-9]{64}$/.test(p.fil)&&p.titre).slice(0,12);
 const label={reviser:"Préparer un cours",blocage:"Débloquer un devoir",retour:"Comprendre un retour"};
 const teacher=profs.length?'<ul class="suivi-ex-teachers">'+profs.map(p=>'<li><div><strong>'+esc(p.titre)+'</strong><small>'+esc(p.classe||"Professeur rattaché")+'</small></div>'+link("/discuter?"+new URLSearchParams({depuis:"suivi",classeFil:p.fil}),"Écrire à "+p.titre)+'</li>').join("")+'</ul>': '<p class="suivi-ex-note">'+(list?"Aucun fil de classe autorisé pour ce compte.":"Aucun fil de classe n’a pu être chargé pour ce compte.")+'</p>';
 const seen=new Set(), fromCatalogue=(Array.isArray(notions)?notions:[]).filter(n=>n?.titre&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(n.id||"")&&!seen.has(n.id)&&seen.add(n.id));
 const seeded=fromCatalogue.find(n=>n.etat==="a-consolider")||fromCatalogue[0];
 const ia=cap?.parental===true&&cap?.accessible===true;
 function tile(type,num,k,h,body){
  return '<article class="card suivi-ex-card suivi-ex-'+type+'"><div class="suivi-ex-type"><b aria-hidden="true">'+num+'</b><span>'+k+'</span></div><h3>'+h+'</h3>'+body+'</article>';
 }
 return '<section id="aide-scolaire" class="suivi-ex" aria-labelledby="titre-aide-scolaire"><header><p class="suivi-overline">ÉCHANGES PÉDAGOGIQUES</p><h2 id="titre-aide-scolaire">À qui demander de l’aide ?</h2><p>Une consigne ou un retour : ton professeur. Une notion à revoir : le guide de la notion. Une méthode de travail : Lia.</p></header><div class="suivi-ex-grid">'+
 tile("classe","01","FIL DE CLASSE · HUMAIN","Mon professeur",'<p>Pose une question sur un devoir, un cours ou un retour. Le fil reste séparé des conversations avec l’IA.</p>'+teacher)+
 tile("notion","02","GUIDE DE NOTION · SANS IA","M’entraîner sur une notion",'<p>Retrouve le guide pédagogique du professeur associé, avec des questions et des indices sans appel à l’IA.</p>'+(seeded?'<strong class="suivi-ex-current">'+esc(seeded.titre)+'</strong>'+link("/parcours?"+new URLSearchParams({notion:seeded.id})+"#discussion-notion","Ouvrir le guide"):"")+link("/parcours#notions","Choisir une notion"))+
 tile("lia","03",ia?(cap.reel===true&&cap.autorise===true?"TUTRICE IA · BROUILLON":"TUTRICE · MODE RECETTE"):"TUTRICE · NON DISPONIBLE","Préparer avec Lia",'<p>'+(ia?"Prépare une question que tu peux modifier avant de l’envoyer. Aucun résultat ni message privé n’est repris.":"Lia n’est pas accessible pour ce compte. Le guide de notion reste disponible sans IA.")+'</p>'+(ia?'<div class="suivi-ex-buttons">'+Object.entries(label).map(([k,v])=>link("/discuter?"+new URLSearchParams({depuis:"suivi",objectif:k}),v)).join("")+'</div>':link("/parcours#notions","Réviser sans IA")))+'</div></section>';
}
function afficherMonSuivi({who,school,calque,demo,agenda,missions,contacts,cap,now=new Date()}={}){
 const root="/maquette-parcours", l=a=>Array.isArray(a)?a:[], esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const iso=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s);
 const hour=s=>typeof s==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
 const fmt=new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion",year:"numeric",month:"2-digit",day:"2-digit"});
 const hm=new Intl.DateTimeFormat("fr-FR",{timeZone:"Indian/Reunion",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 const date=val=>iso(val)?new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"}).format(new Date(val+"T12:00:00Z")):"Sans date";
 const shift=(d,n)=>new Date(Date.parse(d+"T12:00:00Z")+n*86400000).toISOString().slice(0,10);
 const time=n=>n<60?n+" min":Math.floor(n/60)+" h"+(n%60?" "+String(n%60).padStart(2,"0"):"");
 const day=fmt.format(now), clock=hm.format(now), before=shift(day,-6), through=shift(day,6);
 const when=(d,t)=>'<time datetime="'+esc(d)+(hour(t)?"T"+esc(t)+"+04:00":"")+'">'+esc(date(d)+(hour(t)?" · "+t:""))+'</time>';
 const link=(url,copy,main=false,label="")=>'<a class="'+(main?"primary":"secondary")+'" href="'+esc(root+url)+'"'+(label?' aria-label="'+esc(label)+'"':"")+'>'+esc(copy)+'</a>';
 const agendaDay=d=>"/agenda?date="+encodeURIComponent(d)+"&vue=jour#ag-calendar";
 const icon=name=>{
  const paths={school:'M4 5h16v13H4zM8 9h8m-8 4h5',work:'M6 4h11l2 2v14H6zM9 10h7m-7 4h7m-7 3h4',time:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18m0 4v5l3 2',move:'M4 18l5-6 4 3 6-8m-5 0h5v5'};
  return '<svg class="suivi-live-icon" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
 };
 const p=school?.vue==="eleve"?l(school.profils)[0]:null;
 const cls=[...new Set([p?.niveau,p?.classe].filter(Boolean))].join(" · ");
 const classes=l(calque?.classes).flatMap(c=>l(c.events).map(e=>({id:e.id,title:e.titre,day:e.date,hour:e.heure,duration:e.duree,subject:c.nom})));
 const seeded=l(demo?.planning).filter(e=>e.group==="ecole"&&e.prevu===true).map(e=>({...e,hour:e.time}));
 const courses=[...classes,...seeded].filter(e=>e.title&&iso(e.day)&&hour(e.hour)&&(e.day>day||e.day===day&&e.hour>=clock))
  .sort((a,b)=>(a.day+a.hour).localeCompare(b.day+b.hour)||a.title.localeCompare(b.title,"fr"))
  .filter((e,i,a)=>a.findIndex(v=>v.day===e.day&&v.hour===e.hour&&v.title===e.title)===i);
 const course=courses[0], countDay=course?courses.filter(e=>e.day===course.day).length:0;
 const native=l(agenda?.seances).map(e=>{const [d,t]=String(e.slot??"").split(" · ");return {...e,day:d,hour:t};}).filter(e=>iso(e.day)&&hour(e.hour));
 const slots=new Set(native.map(e=>e.day+"T"+e.hour)), seen=new Set();
 const home=native.concat([...l(demo?.events),...l(demo?.planning)].flatMap(e=>{
  if(e.group!=="personnel"||e.parentWork||!iso(e.day)||!hour(e.time)||!e.id||seen.has(e.id)||slots.has(e.day+"T"+e.time))return [];
  if(!Number.isInteger(e.duration)||e.duration<1||e.duration>720)return [];
  seen.add(e.id);
  return [{...e,hour:e.time,done:e.prevu!==true,actual:e.prevu===true?0:e.duration}];
 }));
 const mins=home.filter(e=>e.done&&e.day>=before&&e.day<=day&&Number.isInteger(e.actual)&&e.actual>0&&e.actual<=720).reduce((a,e)=>a+e.actual,0);
 const nextHome=home.filter(e=>!e.done&&e.title&&(e.day>day||e.day===day&&e.hour>=clock)).sort((a,b)=>(a.day+a.hour).localeCompare(b.day+b.hour))[0];
 const validM=Array.isArray(missions), assigned=l(missions).filter(x=>x.title&&!["archive","done"].includes(x.status))
 .sort((a,b)=>(iso(a.end)?a.end:"9999").localeCompare(iso(b.end)?b.end:"9999")||a.title.localeCompare(b.title,"fr"));
 const remit=l(missions).filter(x=>x.status==="done").length, late=assigned.filter(x=>iso(x.end)&&x.end<day).length;
 const direct=w=>/^[a-f0-9-]{36}$/i.test(w.id||"")?"/bureau?travail="+encodeURIComponent(w.id)+"&origine="+(w.origin==="enseigner"?"professeur":"famille")+"#bureau-travaux":"/bureau#bureau-travaux";
 const scopes=new Set(assigned.map(w=>w.origin));
 const due=assigned.filter(w=>iso(w.end)&&w.end>=day&&w.end<=through).length;
 const plural=(n,s,p=s+"s")=>n+" "+(n===1?s:p);
 const titleCopy=late?"Reprendre un travail en retard":assigned.length?"Choisir un travail à faire":course?"Préparer le prochain cours":"Choisir ton prochain petit pas";
 const cta=assigned[0]?link(direct(assigned[0]),"Ouvrir mon premier travail",true):course?link(agendaDay(course.day),"Voir le programme de la journée",true):link("/agenda#ag-calendar","Ouvrir Mon Agenda",true);
 const schoolCopy=course?'<strong>'+esc(course.title)+'</strong><p>'+when(course.day,course.hour)+(countDay>1?' · '+esc(plural(countDay,"cours à venir ce jour-là","cours à venir ce jour-là")):"")+'</p>'+link(agendaDay(course.day),"Voir cette journée"):
 '<strong>'+(Array.isArray(calque?.classes)||demo?.simulation?"Aucun cours à venir dans l’agenda":"Planning des cours indisponible")+'</strong><p>Consulte les autres dates ou tes créneaux personnels.</p>'+link("/agenda?filtre=cours#ag-calendar","Voir mes cours");
 const workCopy=validM?'<strong>'+esc(plural(assigned.length,"travail à faire","travaux à faire"))+'</strong><p>'+esc(plural(due,"échéance","échéances")+" dans les 7 prochains jours"+(late?" · "+plural(late,"retard"):""))+'</p>'+link("/bureau#bureau-travaux","Ouvrir mes travaux"):'<strong>Travaux non chargés</strong><p>Le nombre de travaux reste inconnu.</p>'+link("/bureau#bureau-travaux","Vérifier Mon Bureau");
 const timeCopy=agenda||demo?.simulation?'<strong>'+esc(time(mins))+'</strong><p>Temps renseigné sur les 7 derniers jours, hors cours et journal privé.'+(demo?.simulation?' Historique du compte Démo.':'')+'</p>'+(nextHome?'<p><b>Prochain créneau à la maison</b><br>'+esc(nextHome.title)+' · '+when(nextHome.day,nextHome.hour)+'</p>':"")+link("/agenda#ag-effort","Voir mon effort"):
 '<strong>Temps non chargé</strong><p>Les durées ne sont pas estimées.</p>'+link("/agenda#ag-effort","Vérifier Mon Agenda");
 const tiles=[["school","Prochain cours",schoolCopy],["work","Mes travaux",workCopy],["time","Travail personnel",timeCopy]].map(([k,t,c])=>'<article class="card suivi-tile suivi-tile--'+k+'"><div class="suivi-tile-head">'+icon(k)+'<h3>'+t+'</h3></div>'+c+'</article>').join("");
 const workRows=assigned.slice(0,4).map(w=>{
  const isSchool=w.origin==="enseigner", state=iso(w.end)&&w.end<day?"En retard":"À faire";
  return '<li><div><span class="suivi-tag suivi-tag--'+(isSchool?"school":"home")+'">'+(isSchool?"École":"Famille")+'</span><strong>'+esc(w.title)+'</strong><small>'+esc(state)+' · '+(iso(w.end)?when(w.end):"Sans échéance")+'</small></div>'+link(direct(w),"Ouvrir le travail",false,"Ouvrir : "+w.title)+'</li>';
 }).join("");
 const remarks=scopes.size>1?"École et famille sont distinguées pour chaque travail.":"Les travaux affichés sont ceux attribués à ton compte.";
 return '<section id="programme-scolaire" class="suivi-live" tabindex="-1" aria-labelledby="titre-scolarite">'+
 '<header class="card suivi-cap"><div><p class="suivi-overline">À FAIRE ENSUITE</p><h2 id="titre-scolarite">'+esc(titleCopy)+'</h2><p>'+esc([cls,who?.label].filter(Boolean).join(" · "))+'</p></div><div>'+cta+'</div></header>'+
 '<div class="suivi-tiles">'+tiles+'</div>'+afficherEchangesScolaires({contacts,cap,notions:p?.notions,esc})+'<div class="suivi-details"><section class="card suivi-list" aria-labelledby="suivi-travaux"><h3 id="suivi-travaux">Échéances et travaux</h3>'+
 '<p>'+esc(validM?(assigned.length?remarks:"Aucun travail actif à faire n’est enregistré. "+plural(remit,"travail remis","travaux remis")+"."):"Les travaux n’ont pas pu être vérifiés. Réessaie depuis Mon Bureau.")+'</p>'+
 (workRows?'<ul>'+workRows+'</ul>':'')+link("/bureau#bureau-travaux",assigned.length>4?"Voir les "+assigned.length+" travaux":"Voir tous mes travaux")+'</section>'+
 '<aside class="card suivi-orient" aria-labelledby="suivi-reperes">'+icon("move")+'<h3 id="suivi-reperes">Faire le point, puis avancer</h3><p>Pour les résultats, les badges et le positionnement par matière, ouvre Ma progression. Pour reprendre une notion, retourne dans Mon parcours.</p>'+
 link("/progression","Voir Ma progression")+link("/parcours#notions","Reprendre une notion")+(school?.rattachementFamille?link("/famille","Voir l’espace Famille"):"")+
 '</aside></div></section>';
}
/* Options de présentation de la préprod : aucun quota ni droit n’est modifié ici. */
globalThis.maquetteAccount=(()=>{
 "use strict";
 const views=Object.freeze({kanban:"Kanban",jour:"Jour",semaine:"Semaine",mois:"Mois",liste:"Liste"});
 const root="/maquette-parcours", escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function key(scope){
  return /^(demo|recette):[-a-z0-9]{1,60}$/.test(scope||"")?"kermiclab:maquette:affichage:v1:"+scope:null;
 }
 function view(scope){
  try{const k=key(scope), v=k&&sessionStorage.getItem(k);return Object.hasOwn(views,v)?v:"kanban";}catch{return "kanban";}
 }
 function save(scope,value){
  try{const k=key(scope);if(!k||!Object.hasOwn(views,value))return false;
   sessionStorage.setItem(k,value);return sessionStorage.getItem(k)===value;
  }catch{return false;}
 }
 const jump=(href,label)=>'<a class="secondary" href="'+escape(href)+'">'+escape(label)+'</a>';
 const panel=(name,title,content)=>'<section id="'+name+'" class="card connected-card account-panel" tabindex="-1" aria-labelledby="titre-'+name+'"><h2 id="titre-'+name+'">'+escape(title)+'</h2>'+content+'</section>';
 function nav(){
  return '<nav class="account-nav" aria-label="Rubriques de Mon compte">'+
   [["session-compte","Session"],["preferences","Préférences"],["offre-compte","Offre et quotas"],["donnees-compte","Données"]].map(([id,label])=>jump("#"+id,label)).join("")+'</nav>';
 }
 function pref(scope,details){
  return panel("preferences","Profil et préférences",details+
   '<form class="account-prefs" data-account-prefs><label for="account-agenda-view">Vue par défaut de Mon Agenda</label>'+
   '<select id="account-agenda-view">'+Object.entries(views).map(([v,n])=>'<option value="'+v+'"'+(v===view(scope)?" selected":"")+'>'+n+'</option>').join("")+'</select>'+
   '<div class="actions"><button type="submit" class="primary">Enregistrer la préférence</button>'+jump(root+"/agenda","Ouvrir Mon Agenda")+'</div>'+
   '<p class="mini">Dans cet onglet seulement, pour ce profil. Un lien vers une journée ou une vue précise garde la priorité.</p><p data-account-pref-status role="status"></p></form>');
 }
 function bind(out,scope){
  const form=out.querySelector("[data-account-prefs]");
  if(!form)return;
  form.addEventListener("submit",e=>{
   e.preventDefault();
   const v=form.querySelector("select").value;
   form.querySelector("[data-account-pref-status]").textContent=save(scope,v)?"Vue enregistrée : "+views[v]+".":"Impossible d’enregistrer la préférence dans cet onglet.";
  });
 }
 function focus(){
  const target=location.hash.slice(1);
  if(["session-compte","preferences","offre-compte","donnees-compte"].includes(target))document.getElementById(target)?.focus();
 }
 return Object.freeze({view,save,nav,pref,panel,bind,focus});
})();
globalThis.schoolDashboard=(()=>{
 "use strict";
 const root="/maquette-parcours", list=a=>Array.isArray(a)?a:[];
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const labels={"a-decouvrir":"À découvrir","a-consolider":"À consolider","en-cours":"En cours","acquis":"Acquis","a-faire":"À faire","remis":"Remis","archive":"Archivé"};
 const sujets={mathematiques:"Mathématiques",francais:"Français",histoire:"Histoire",geographie:"Géographie",emc:"EMC",svt:"SVT","physique-chimie":"Physique-chimie",anglais:"Anglais",technologie:"Technologie","arts-plastiques":"Arts plastiques",musique:"Musique",eps:"EPS",ses:"SES",philosophie:"Philosophie"};
 const isId=s=>typeof s==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(s);
 const click=(url,l)=>'<a class="secondary" href="'+esc(url)+'">'+esc(l)+'</a>';
 const date=day=>{
  const d=/^\d{4}-\d{2}-\d{2}$/.test(day||"")?new Date(day+"T12:00:00Z"):null;
  return d&&Number.isFinite(+d)?new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"UTC"}).format(d):"Sans échéance";
 };
 function workblock(profile,origin,title){
  const travaux=list(profile.travaux).filter(x=>x.origine===origin);
  const items=travaux.map(x=>'<li><strong>'+esc(x.titre)+'</strong><span>'+esc([x.nomProfesseur,date(x.echeance),labels[x.etat],x.score?x.score.reussis+"/"+x.score.total:"",x.relu?"Relu":""].filter(Boolean).join(" · "))+'</span></li>').join("");
  return '<section><h4>'+title+'</h4>'+(items?'<ul class="school-rows">'+items+'</ul>':'<p>Aucun travail dans cette catégorie.</p>')+'</section>';
 }
 function knowledge(p){
  if(!p.avancement)return '<p>Aucun programme de recette pour ce compte.</p>';
  const entries=list(p.notions);
  const stats='<ul class="school-stats">'+["a-decouvrir","a-consolider","en-cours","acquis"].map(k=>'<li><strong>'+esc(p.avancement[k]??0)+'</strong> '+esc(labels[k])+'</li>').join("")+'</ul>';
  const groups=new Map();
  entries.forEach(n=>{if(!groups.has(n.matiere))groups.set(n.matiere,[]);groups.get(n.matiere).push(n);});
  const contents=[...groups].sort(([a],[b])=>(sujets[a]||a).localeCompare(sujets[b]||b,"fr")).map(([s,rows])=>'<section><h4>'+esc(sujets[s]||s)+'</h4><ul class="school-rows">'+rows.map(n=>'<li><strong>'+(isId(n.id)?'<a href="'+root+'/parcours?notion='+encodeURIComponent(n.id)+'">'+esc(n.titre)+'</a>':esc(n.titre))+'</strong><span>'+esc(labels[n.etat]||"")+(Number.isInteger(n.score)?" · "+esc(n.score)+" / 100":"")+'</span></li>').join("")+'</ul></section>').join("");
  return '<p><span class="demo-badge">Progression simulée</span> '+entries.length+' notions dans ce suivi, sur '+esc(p.total)+' publiées pour ce niveau.</p>'+stats+
   '<details class="school-detail"><summary>Progression par matière ('+groups.size+')</summary><div class="school-grid">'+contents+'</div></details>';
 }
 function programme(p,mayOpen){
  const how=p.programme;
  if(!how)return "";
  if(how.dedie)return '<section><h4>Parcours de validation 3e</h4><p>'+esc(how.prepares)+' notions préparées · '+esc(how.essais)+' essais enregistrés · '+esc(how.valides)+' notions validées.</p>'+(mayOpen?click(root+"/programme-3e","Ouvrir le programme 3e"):"")+'</section>';
  const steps=list(how.etapes).map(row=>'<li><strong>'+esc(row.titre)+'</strong><span>'+esc([date(row.jour),row.minutes+" min",labels[row.etat]].filter(Boolean).join(" · "))+'</span>'+
   (isId(row.notions?.[0])?'<a href="'+root+'/parcours?notion='+encodeURIComponent(row.notions[0])+'">Lire la notion</a>':"")+'</li>').join("");
  return '<section><h4>Programme proposé</h4><p>Créneaux suggérés pour cette recette. Rien n’est ajouté à l’agenda sans action.</p><details class="school-detail"><summary>Voir les '+list(how.etapes).length+' étapes</summary><ol class="school-rows">'+steps+'</ol></details></section>';
 }
 function profile(p,mode,i){
  const work=list(p.travaux), active=work.filter(x=>x.etat!=="archive"), done=active.filter(x=>x.etat==="remis").length;
  return '<details class="school-person"'+(mode==="parent"&&i===0?" open":"")+'><summary><strong>'+esc(p.nom)+'</strong><span>'+esc([p.niveau,done+" remis sur "+active.length+" travaux actifs"].filter(Boolean).join(" · "))+'</span></summary>'+
    '<div class="school-inside">'+knowledge(p)+programme(p,mode==="parent")+
    '<div class="school-grid">'+(mode==="parent"?workblock(p,"famille","Travail donné par la famille"):"")+workblock(p,"classe",mode==="soutien"?"Travail attribué par le soutien":"Travail de classe partagé")+'</div></div></details>';
 }
 function adult(data,mode){
  const title=mode==="parent"?"Travail et avancement de mes enfants":"Avancement des élèves accompagnés";
  const subtitle=mode==="parent"?"Chaque fiche distingue le travail en famille, le travail de classe et la progression par matière. Les discussions et notes privées des enfants ne sont pas incluses.":"Le suivi est limité aux élèves rattachés au soutien. Seuls les travaux attribués par ce compte apparaissent ici.";
  if(data?.vue!==mode)return '<section class="card school-panel" aria-label="'+title+'"><h2>'+title+'</h2><p role="status">Le suivi n’a pas pu être chargé.</p></section>';
  return '<section class="card school-panel" id="scolarite" aria-labelledby="titre-scolarite"><h2 id="titre-scolarite">'+title+'</h2><p>'+subtitle+'</p>'+
   (list(data.profils).map((p,i)=>profile(p,mode,i)).join("")||"<p>Aucun élève rattaché.</p>")+'</section>';
 }
 function child(data){
  const p=data?.vue==="eleve"?list(data.profils)[0]:null;
  if(!p)return '<section class="card school-panel"><h2>Mon programme et mon suivi</h2><p role="status">Le programme n’a pas pu être chargé.</p>'+click(root+"/parcours#notions","Ouvrir les notions")+'</section>';
  return '<section class="card school-panel" id="programme-scolaire" tabindex="-1" aria-labelledby="titre-scolarite"><h2 id="titre-scolarite">Mon programme · '+esc(p.niveau)+'</h2><p>'+esc(p.nom)+' · '+esc(p.classe||p.tranche)+'</p>'+
   knowledge(p)+programme(p,true)+'<div class="actions">'+click(root+"/parcours#notions","Ouvrir les notions")+click(root+"/bureau#bureau-travaux","Faire mes travaux")+(data.rattachementFamille?click(root+"/famille","Voir l’espace famille"):"")+'</div></section>'+
   '<section class="card school-panel"><h2>Mes travaux et mes retours</h2><p>'+ (data.rattachementFamille?"Le parent rattaché peut suivre les travaux et l’avancement partagés. Son agenda personnel ne fait pas partie de mon planning.":"Mon suivi correspond à ma classe.")+'</p><div class="school-grid">'+
   (data.rattachementFamille?workblock(p,"famille","Travail donné par la famille"):"")+workblock(p,"classe","Travail de classe")+'</div></section>';
 }
 function familyRelation(data){
  if(data?.vue!=="eleve"||!data.rattachementFamille)return "";
  const p=list(data.profils)[0];
  return '<aside class="card school-panel"><h2>Mon suivi avec ma famille</h2><p>'+esc(p?.niveau||"")+' · Ton parent voit l’avancement que tu partages et les résultats des travaux. Tes discussions et notes restent privées.</p>'+click(root+"/suivi#programme-scolaire","Voir mon programme et ma progression")+'</aside>';
 }
 return Object.freeze({adult,child,familyRelation});
})();
/* Catalogue public embarqué dans la recette. Aucun contenu de compte n'entre ici. */
const connectedCatalogueSubject = {
 mathematiques:"Mathématiques", francais:"Français", histoire:"Histoire", geographie:"Géographie", emc:"EMC", svt:"SVT",
 "physique-chimie":"Physique-chimie", philosophie:"Philosophie", anglais:"Anglais", technologie:"Technologie",
 "arts-plastiques":"Arts plastiques", musique:"Musique", eps:"EPS", ses:"SES", sciences:"Sciences", economie:"Économie"
};
const connectedCatalogueLevel = {primaire:"Primaire",college:"Collège",seconde:"Seconde",premiere:"Première",terminale:"Terminale","cycle-2":"Cycle 2","cycle-3":"Cycle 3","cycle-4":"Cycle 4"};
function connectedCatalogueRows(data) {
 if(!data || !Array.isArray(data.notions) || !Array.isArray(data.labs) || !data.examples || typeof data.examples!=="object") {
  throw new Error("Catalogue de recette incomplet");
 }
 return {notions:data.notions.filter(row=>row.type==="notion"), games:data.notions.filter(row=>row.type==="jeu"), labs:data.labs};
}
function renderConnectedCatalogue({out,data,esc,card,button}) {
 const {notions}=connectedCatalogueRows(data);
 const titles=new Map(notions.map(n=>[n.id,n.titre]));
 const subjects=[...new Set(notions.map(n=>n.matiere))].sort((a,b)=>(connectedCatalogueSubject[a]||a).localeCompare(connectedCatalogueSubject[b]||b,"fr"));
 const levels=Object.keys(connectedCatalogueLevel).filter(level=>notions.some(n=>n.niveau===level));
 const pageSize=20;
 let page=1,selected="";
 const option=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
 const normalize=value=>String(value??"").toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 const nice=(key,labels)=>labels[key]||key;
 const p=t=>'<p>'+esc(t)+'</p>';
 const pList=list=>list.map(p).join("");
 out.innerHTML=card("Apprendre · Catalogue de référence",
  '<p>Le Worker sert un instantané de '+notions.length+' notions publiées. Deux notions disposent d’un aperçu de leçon et d’exercices : Fractions et Pythagore. Les autres fiches affichent leurs métadonnées.</p>'+
  '<form class="connected-filters" aria-label="Filtrer les notions">'+
  '<label class="module-control">Rechercher une notion <input type="search" data-cat-search placeholder="Ex. Pythagore, fractions"></label>'+
  '<label class="module-control">Matière <select data-cat-subject><option value="">Toutes les matières</option>'+
  subjects.map(x=>option(x,nice(x,connectedCatalogueSubject))).join("")+'</select></label>'+
  '<label class="module-control">Niveau <select data-cat-level><option value="">Tous les niveaux</option>'+
  levels.map(x=>option(x,nice(x,connectedCatalogueLevel))).join("")+'</select></label>'+
  '<button type="reset" class="secondary">Réinitialiser les filtres</button></form>'+
  '<p class="mini" aria-live="polite" data-cat-count></p><div data-cat-detail></div><div data-cat-results></div><div data-cat-pages></div>');
 const get=selector=>out.querySelector(selector);
 const form=get(".connected-filters"),search=get("[data-cat-search]"),subject=get("[data-cat-subject]"),level=get("[data-cat-level]");
 const detail=get("[data-cat-detail]"),results=get("[data-cat-results]"),pages=get("[data-cat-pages]"),count=get("[data-cat-count]");
 function show(focus=false){
  const words=normalize(search.value).trim().split(/\s+/).filter(Boolean);
  const hits=notions.filter(n=>(!subject.value||subject.value===n.matiere)&&(!level.value||level.value===n.niveau)&&
   words.every(w=>normalize([n.titre,n.id,nice(n.matiere,connectedCatalogueSubject),nice(n.niveau,connectedCatalogueLevel),...(n.classes||[])].join(" ")).includes(w)));
  const last=Math.max(1,Math.ceil(hits.length/pageSize));page=Math.max(1,Math.min(last,page));
  count.textContent=hits.length+" notion"+(hits.length===1?"":"s")+" sur "+notions.length+(hits.length>0&&last>1?" · Page "+page+"/"+last:"");
  results.innerHTML=hits.length?'<ul class="connected-results">'+hits.slice((page-1)*pageSize,page*pageSize).map(row=>
   '<li><button type="button" class="secondary" data-cat-id="'+esc(row.id)+'" aria-expanded="'+(row.id===selected)+'">'+esc(row.titre)+'</button>'+
   '<p class="mini">'+esc([nice(row.matiere,connectedCatalogueSubject),nice(row.niveau,connectedCatalogueLevel),data.examples[row.id]?"Aperçu de recette":""].filter(Boolean).join(" · "))+'</p></li>').join("")+'</ul>':
   '<p>Aucune notion ne correspond. Essaie un terme plus court ou enlève un filtre.</p>';
  pages.innerHTML=hits.length>pageSize?'<button type="button" class="secondary" data-cat-page="prev"'+(page===1?' disabled':'')+'>Page précédente</button> <button type="button" class="secondary" data-cat-page="next"'+(page===last?' disabled':'')+'>Page suivante</button>':"";
  if(focus)results.querySelector("button")?.focus();
 }
 function display(row){
  const ex=Object.hasOwn(data.examples,row.id)?data.examples[row.id]:null;
  const meta=[nice(row.matiere,connectedCatalogueSubject),nice(row.niveau,connectedCatalogueLevel),...(row.classes||[])].filter(Boolean).join(" · ");
  const prereq=(row.prerequis||[]).map(id=>titles.get(id)||id);
  let sample="";
  if(ex){
   sample='<p class="tag">Instantané éditorial · sans validation de devoir</p><h3>Leçon · '+esc(ex.lesson.titre)+'</h3>'+pList(ex.lesson.paragraphes)+
    '<h3>Exercices</h3>'+ex.exercises.map(x=>'<section><h4>'+esc(x.titre)+'</h4>'+p(x.question)+
     (x.choix.length?'<ul>'+x.choix.map(y=>'<li>'+esc(y)+'</li>').join("")+'</ul>':"")+
     (x.correction?'<details><summary>Voir la correction</summary>'+p(x.correction)+'</details>':"")+'</section>').join("")+
    '<h3>Défi · '+esc(ex.challenge.titre)+'</h3>'+pList(ex.challenge.histoire)+
    '<p>'+button("/maquette-parcours/parcours?notion="+encodeURIComponent(row.id),"Ouvrir la notion complète")+'</p>';
  } else sample='<p>Le contenu de la leçon et les exercices ne sont pas embarqués dans cette recette. Cette fiche présente uniquement les métadonnées publiques.</p>';
  detail.innerHTML='<section class="card" tabindex="-1" aria-label="'+esc(row.titre)+'"><h3>'+esc(row.titre)+'</h3>'+p(meta)+
   (row.niveaux?.length?p("Niveaux repères : "+row.niveaux.map(n=>nice(n,connectedCatalogueLevel)).join(", ")):"")+
   (prereq.length?p("Prérequis : "+prereq.join(", ")):"")+sample+
   '<button type="button" class="secondary" data-cat-close>Fermer la fiche</button></section>';
  detail.firstElementChild?.focus();
 }
 function resetResults() { page=1;selected="";detail.innerHTML="";show(); }
 form.addEventListener("submit",e=>e.preventDefault());
 form.addEventListener("reset",()=>setTimeout(resetResults,0));
 search.addEventListener("input",resetResults);
 subject.addEventListener("change",resetResults);
 level.addEventListener("change",resetResults);
 pages.addEventListener("click",e=>{
  const direction=e.target.closest("[data-cat-page]")?.dataset.catPage;if(!direction)return;
  page+=direction==="next"?1:-1;selected="";detail.innerHTML="";show(true);
 });
 results.addEventListener("click",e=>{
  const id=e.target.closest("[data-cat-id]")?.dataset.catId;
  const row=notions.find(n=>n.id===id);if(!row)return;
  selected=id;show();display(row);
 });
 detail.addEventListener("click",e=>{
  if(!e.target.closest("[data-cat-close]"))return;
  const id=selected;selected="";detail.innerHTML="";show();
  [...results.querySelectorAll("[data-cat-id]")].find(b=>b.dataset.catId===id)?.focus();
 });
 const notionDemandee=typeof URLSearchParams==="function"?new URLSearchParams(location.search||"").get("notion"):null;
 const arrivee=typeof notionDemandee==="string"&&/^[a-z0-9-]{1,100}$/.test(notionDemandee)?notions.find(n=>n.id===notionDemandee):null;
 if(arrivee){search.value=arrivee.titre;selected=arrivee.id;show();display(arrivee);}
 else show();
}
function renderConnectedAtelier({out,data,esc,card,button}) {
 const {games,labs}=connectedCatalogueRows(data);
 out.innerHTML=card("Atelier · Catalogue de préproduction",
  '<p>'+labs.length+' labos et '+games.length+' jeux disponibles dans la maquette.</p>'+
  button("/maquette-parcours/atelier#labs","Ouvrir les labos")+button("/maquette-parcours/atelier#jeux","Ouvrir les jeux"));
}
/* Le brouillon ne contient que les index des choix, et ne quitte jamais l’onglet. */
function renderStudentWork({host,activities,request,esc,refresh,explain,known,reviewsAvailable=true,account="enfant"}){
 const safeId=x=>typeof x==="string"&&/^[a-z0-9-]{1,70}$/i.test(x);
 const both=["famille","professeur"], origins={famille:"Famille",professeur:"Professeur"};
 const statusNames={pending:"À faire",done:"Terminés",all:"Tous"};
 const root="/maquette-parcours";
 const scope="kermiclab:maquette:"+account+":travaux:v2:";
 const sessionGet=k=>{try{return JSON.parse(sessionStorage.getItem(scope+k));}catch{return null;}};
 const sessionSet=(k,v)=>{try{sessionStorage.setItem(scope+k,JSON.stringify(v));return true;}catch{return false;}};
 const sessionRemove=k=>{try{sessionStorage.removeItem(scope+k);}catch{}};
 const idOf=x=>x.origine+":"+x.id;
 const dateHuman=day=>{
  if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))return "";
  const d=new Date(day+"T12:00:00Z");
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===day?new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(d):"";
 };
 const deadline=x=>dateHuman(x.date)?'<time datetime="'+esc(x.date)+'">'+esc(dateHuman(x.date))+'</time>':"Sans échéance";
 const grade=x=>{
  const r=x.result, n=r?.reussis??r?.meilleur;
  return Number.isInteger(n)&&Number.isInteger(r?.total)&&r.total>0&&n>=0&&n<=r.total?n+" / "+r.total:"";
 };
 const state=x=>x.done?"Terminé":x.late?"Échéance passée":!x.questions.length?"À consulter":"À faire";
 const klass=x=>x.done?"done":x.late?"late":"todo";
 const items=activities.filter(x=>safeId(x.id)&&both.includes(x.origine)).sort((a,b)=>{
  const rank=x=>x.done?3:x.late?2:x.questions.length?0:1;
  return rank(a)-rank(b)||(a.date||"9999").localeCompare(b.date||"9999")||a.title.localeCompare(b.title,"fr");
 });
 const label=(title,id,classes="secondary",attrs="")=>'<button type="button" class="'+classes+'" data-student-action="'+id+'" '+attrs+'>'+esc(title)+'</button>';
 const drafts=new Map();
 function getDraft(x){
  const k=idOf(x);
  if(drafts.has(k))return drafts.get(k);
  let d=sessionGet("brouillon:"+k);
  // A change to the set of questions invalidates the old answer indices.
  const source=JSON.stringify(x.questions.map(q=>q.slice(0,2)));
  const signature=Array.from(source).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
  if(!d||d.signature!==signature||!Array.isArray(d.answers)||d.answers.length!==x.questions.length||
    d.answers.some((v,i)=>v!==null&&(!Number.isInteger(v)||v<0||v>=x.questions[i][1].length))){
   d={signature,answers:x.questions.map(()=>null),index:0,seconds:0,opened:false};
  }
  if(!Number.isInteger(d.index)||d.index<0||d.index>=x.questions.length)d.index=0;
  if(!Number.isFinite(d.seconds)||d.seconds<0||d.seconds>7200)d.seconds=0;
  drafts.set(k,d);
  return d;
 }
 function persist(x,d){
  // The key is unique to the staged account/assignment; preserve answer choices only in this tab.
  if(!sessionSet("brouillon:"+idOf(x),d))storageAvailable=false;
 }
 let status="pending",origin="all",choice=null,view="overview",busy=false,feedback="",startedAt=0,storageAvailable=true;
 const handoff=sessionGet("remise");
 if(typeof handoff==="string"&&items.some(x=>idOf(x)===handoff&&x.done)){
  status="done";choice=handoff;feedback="Travail remis.";sessionRemove("remise");
 }
 if(!items.some(x=>!x.done)&&items.length)status="done";
 const search=typeof URLSearchParams==="function"?new URLSearchParams(location.search):null;
 const requested=search?.get("travail"), requestedOrigin=search?.get("origine");
 const fromAgenda=safeId(requested)&&both.includes(requestedOrigin)
   ?items.find(x=>x.id===requested&&x.origine===requestedOrigin):null;
 if(fromAgenda&&!choice){
  choice=idOf(fromAgenda);status=fromAgenda.done?"done":"pending";origin=fromAgenda.origine;
 }

 const filt=()=>items.filter(x=>(origin==="all"||origin===x.origine)&&(status==="all"||((status==="done")===x.done)));
 const picked=()=>filt().find(x=>idOf(x)===choice)||null;
 const icon='<svg viewBox="0 0 124 78" aria-hidden="true" focusable="false"><path d="M17 56C1 28 25 6 55 10c26 4 33-5 51 9 15 13 14 35-5 46-19 10-66 16-84-9Z" fill="#c6d9fc"/><g transform="rotate(-8 60 41)"><rect x="37" y="12" width="47" height="58" rx="8" fill="#fff"/><rect x="47" y="8" width="28" height="13" rx="5" fill="#3158ae"/><path d="M47 36h27M47 46h24m-24 10h13" stroke="#6888c5" stroke-width="2.4" stroke-linecap="round"/><circle cx="79" cy="58" r="13" fill="#276e60"/><path d="m73 58 4 4 8-8" stroke="#fff" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M19 30v10m-5-5h10M102 39v9m-4-4h9" stroke="#3b5fa6" stroke-width="1.8" stroke-linecap="round"/></svg>';
 function renderRow(x){
  const d=!x.done&&x.questions.length?getDraft(x):null;
  const n=d?.answers.filter(a=>a!==null).length||0;
  return '<li><button type="button" class="work-v2-pick" data-student-action="select" data-student-id="'+esc(idOf(x))+'"'+(idOf(x)===choice?' aria-current="true"':'')+'><span class="work-v2-pick-meta"><span class="work-v2-origin work-v2-origin--'+x.origine+'">'+origins[x.origine]+'</span><span class="work-v2-state work-v2-state--'+klass(x)+'">'+esc(state(x))+'</span></span><strong>'+esc(x.title)+'</strong><span class="work-v2-pick-date">'+(x.date?(x.late?'Échéance passée : ':'À rendre : '):"")+deadline(x)+(n?' · Brouillon '+n+'/'+x.questions.length:'')+'</span></button></li>';
 }
 const nomsNotions={fractions:"les fractions",pythagore:"le théorème de Pythagore"};
 // Après la remise : quoi revoir et où. Le détail des réponses n'existe que dans l'onglet de remise.
 function suite(x){
  const r=x.result, n=r?.reussis, total=r?.total;
  if(!Number.isInteger(n)||!Number.isInteger(total)||total<=0||n<0||n>total)return "";
  const notions=(x.notions||[]).filter(k=>/^[a-z0-9][a-z0-9-]{0,100}$/.test(k));
  const nom=k=>Object.hasOwn(nomsNotions,k)?nomsNotions[k]:"la notion";
  const liens=notions.map(k=>'<a class="secondary" href="'+root+'/parcours?notion='+encodeURIComponent(k)+'">Revoir '+esc(nom(k))+'</a> '+
   '<a class="secondary" href="'+root+'/agenda?notion='+encodeURIComponent(k)+'&amp;revision='+encodeURIComponent(nom(k))+'#ag-form">Planifier une révision</a>').join(" ");
  if(n===total)return '<div class="work-v2-next"><p>Toutes les réponses sont justes.</p>'+(liens?'<p class="work-v2-next-links">'+liens+'</p>':"")+'</div>';
  const detail=sessionGet("correction:"+idOf(x));
  const lignes=Array.isArray(detail)?detail.filter(c=>c&&typeof c.q==="string"&&typeof c.bonne==="string").slice(0,10):[];
  const reste=total-n;
  return '<div class="work-v2-next"><h5>À revoir</h5><p>'+reste+' question'+(reste>1?"s":"")+' à reprendre'+(notions.some(k=>Object.hasOwn(nomsNotions,k))?' sur '+notions.filter(k=>Object.hasOwn(nomsNotions,k)).map(k=>esc(nomsNotions[k])).join(" et "):"")+'.</p>'+
   (lignes.length?'<ol class="work-v2-correction">'+lignes.map(c=>'<li><strong>'+esc(c.q)+'</strong><p>Ta réponse : '+esc(typeof c.ta==="string"?c.ta:"Sans réponse")+'</p><p>Bonne réponse : '+esc(c.bonne)+'</p></li>').join("")+'</ol>'
    :'<p>Le détail des réponses reste dans l’onglet où le travail a été remis.</p>')+
   (liens?'<p class="work-v2-next-links">'+liens+'</p>':"")+'</div>';
 }
 function overview(x){
  if(x.done)return '<div class="work-v2-result"><h4>Travail remis</h4>'+(grade(x)?'<p><strong class="work-v2-score">'+esc(grade(x))+'</strong> bonnes réponses</p>':'<p>Score non communiqué.</p>')+
   (x.reviewed?'<p>'+esc(x.origine==="famille"?"Relu par la famille":"Relu par le professeur")+'</p>':reviewsAvailable?'<p>Pas encore de relecture signalée.</p>':'<p>La relecture n’a pas pu être vérifiée.</p>')+suite(x)+'</div>';
  if(x.late)return '<p class="work-v2-message">L’échéance est passée. Ce travail reste consultable ici, mais il n’est plus possible de le remettre dans la maquette.</p>';
  if(!x.questions.length)return '<p>Cette activité est consultable ici. Son évaluation n’est pas encore intégrée à la préproduction : aucune remise ou note n’est enregistrée.</p>'+
   (x.consigne?'<p><strong>Consigne :</strong> '+esc(x.consigne)+'</p>':'')+
   '<a class="secondary" href="'+root+'/parcours'+(x.notions?.length?'?notion='+encodeURIComponent(x.notions[0]):'#notions')+'">'+(x.notions?.length?'Revoir la première notion':'Ouvrir le catalogue des notions')+'</a>';
  const d=getDraft(x), n=d.answers.filter(v=>v!==null).length;
  return '<div class="work-v2-brief"><dl><div><dt>Questions</dt><dd>'+x.questions.length+'</dd></div><div><dt>Remise</dt><dd>Une seule</dd></div><div><dt>Réponses sauvegardées</dt><dd>'+n+' / '+x.questions.length+'</dd></div></dl><p>Tu peux revenir sur tes réponses avant la remise. Seuls le résultat et les compteurs seront transmis.</p></div>'+
   label(d.opened?"Reprendre l’évaluation":"Commencer l’évaluation","start","primary");
 }
 function journey(x,d){
  const q=x.questions[d.index], total=x.questions.length, answered=d.answers.filter(v=>v!==null).length;
  const status='<p class="work-v2-feedback" id="work-v2-feedback" role="'+(feedback.startsWith("Choisis")||feedback.startsWith("La remise n")?"alert":"status")+'">'+esc(feedback)+'</p>';
  const meter='<div class="work-v2-progress"><p>'+answered+' réponse'+(answered!==1?"s":"")+' sur '+total+'</p><progress max="'+total+'" value="'+answered+'" aria-label="Réponses renseignées"></progress></div>';
  if(view==="review")return meter+'<h4 id="work-v2-step" tabindex="-1">Relire avant de remettre</h4><p>Vérifie tes choix. Après la remise, tu ne pourras plus modifier cette évaluation.</p>'+
    '<ol class="work-v2-review">'+x.questions.map(([prompt,options],i)=>'<li><div><strong>'+esc(prompt)+'</strong><p>'+esc(options[d.answers[i]]||"Sans réponse")+'</p></div>'+label("Modifier la réponse "+(i+1),"edit","secondary",'data-index="'+i+'"'+(busy?" disabled":""))+'</li>').join("")+'</ol>'+
    '<form data-travaux-quiz="'+esc(x.id)+'" data-origine="'+x.origine+'" novalidate><div class="work-v2-step-actions">'+label("Retour aux questions","back","secondary",busy?"disabled":"")+
    '<button type="submit" class="primary"'+(busy?" disabled":"")+'>Remettre mes réponses</button></div>'+status+'</form>';
  return meter+'<form data-travaux-quiz="'+esc(x.id)+'" data-origine="'+x.origine+'" novalidate><fieldset class="work-v2-options"><legend id="work-v2-step" tabindex="-1"><span>Question '+(d.index+1)+' sur '+total+'</span>'+esc(q[0])+'</legend>'+
   q[1].map((opt,k)=>'<label><input type="radio" name="work-v2-answer" value="'+k+'"'+(d.answers[d.index]===k?" checked":"")+'><span>'+esc(opt)+'</span></label>').join("")+'</fieldset>'+status+'<div class="work-v2-step-actions">'+
   (d.index>0?label("Question précédente","previous"):"")+label("Faire une pause","pause")+
   '<button type="submit" class="primary">'+(d.index+1<total?"Question suivante":"Relire mes réponses")+'</button></div></form>';
 }
 function render(){
  const visible=filt(), shown=picked(), list=visible.map(renderRow).join(""), doneCount=items.filter(x=>x.done).length;
  const statusOpts=Object.entries(statusNames).map(([v,n])=>'<option value="'+v+'"'+(v===status?" selected":"")+'>'+esc(n)+'</option>').join("");
  const buckets=[["all","Tous les émetteurs"],...Object.entries(origins)].map(([v,n])=>'<option value="'+v+'"'+(v===origin?" selected":"")+'>'+esc(n)+'</option>').join("");
  host.innerHTML='<div class="work-v2"><div class="work-v2-intro"><div><p class="kicker">MON ESPACE DE TRAVAIL</p><p><strong>Choisis un travail, avance à ton rythme.</strong></p><p>'+items.filter(x=>!x.done&&x.questions.length).length+' à faire dans la maquette · '+doneCount+' terminé'+(doneCount!==1?"s":"")+'</p></div>'+icon+'</div>'+
   '<div class="work-v2-layout"><aside class="work-v2-queue" aria-labelledby="work-v2-list"><h3 id="work-v2-list">Mes travaux</h3><div class="work-v2-filters"><label>État <select id="work-v2-status"'+(busy?" disabled":"")+'>'+statusOpts+'</select></label><label>Origine <select id="work-v2-origin"'+(busy?" disabled":"")+'>'+buckets+'</select></label></div><p class="mini" id="work-v2-count" role="status">'+visible.length+(visible.length===1?" travail affiché":" travaux affichés")+'</p>'+(list?'<ul class="work-v2-list">'+list+'</ul>':'<p class="work-v2-empty">Aucun travail pour ces filtres.</p>')+'</aside>'+
   '<div class="work-v2-stage">'+(shown?'<header class="work-v2-stage-head"><p class="work-v2-origin work-v2-origin--'+shown.origine+'">'+origins[shown.origine]+'</p><h3 id="work-v2-title" tabindex="-1">'+esc(shown.title)+'</h3><p class="mini">'+deadline(shown)+' · '+esc(state(shown))+'</p></header>'+
   (view==="overview"||shown.done?overview(shown)+(feedback?'<p role="status" class="work-v2-feedback">'+esc(feedback)+'</p>':""):journey(shown,getDraft(shown))):'<p class="work-v2-empty">Choisis un travail dans la liste pour l’ouvrir.</p>')+
   '<p class="mini work-v2-local">'+(storageAvailable?"Ton brouillon reste dans cet onglet. Aucun résultat n’est transmis avant la remise.":"Le navigateur ne permet pas de garder le brouillon après un rechargement. Aucun résultat n’est transmis avant la remise.")+'</p></div></div></div>';
 }
 function focus(id){host.querySelector(id)?.focus();}
 function tick(d){
  if(!startedAt)return;
  d.seconds=Math.min(7200,d.seconds+Math.max(0,Math.floor((Date.now()-startedAt)/1000)));startedAt=0;
 }
 function switchTo(x){
  const old=picked();
  if(old&&!old.done&&old.questions.length){const prior=getDraft(old);tick(prior);persist(old,prior);}
  choice=x?idOf(x):null;view="overview";feedback="";startedAt=0;
 }
 function change(ev){
  const el=ev.target;if(busy)return;
  if(el.id==="work-v2-status"||el.id==="work-v2-origin"){
   const old=picked();if(old&&!old.done&&old.questions.length){const d=getDraft(old);tick(d);persist(old,d);}
   if(el.id==="work-v2-status"&&Object.hasOwn(statusNames,el.value))status=el.value;
   if(el.id==="work-v2-origin"&&(el.value==="all"||both.includes(el.value)))origin=el.value;
   switchTo(filt()[0]);render();focus("#"+el.id);return;
  }
  const x=picked();
  if(el.name==="work-v2-answer"&&x&&!x.done&&view==="question"){
   const d=getDraft(x), value=Number(el.value);
   if(Number.isInteger(value)&&value>=0&&value<x.questions[d.index][1].length){
    d.answers[d.index]=value;tick(d);startedAt=Date.now();persist(x,d);
    host.querySelector("progress").value=d.answers.filter(v=>v!==null).length;
    host.querySelector(".work-v2-progress p").textContent=host.querySelector("progress").value+" réponse(s) sur "+x.questions.length;
    const message=host.querySelector("#work-v2-feedback");if(message)message.textContent="";feedback="";
   }
  }
 }
 function click(ev){
  const b=ev.target.closest("button[data-student-action]");if(!b||busy)return;
  const a=b.dataset.studentAction;
  if(a==="select"){
   const x=filt().find(t=>idOf(t)===b.dataset.studentId);if(!x)return;
   switchTo(x);render();focus("#work-v2-title");return;
  }
  const x=picked();if(!x||x.done||!x.questions.length)return;
  const d=getDraft(x);feedback="";
  if(a==="start"){startedAt=Date.now();view="question";d.opened=true;persist(x,d);}
  else if(a==="previous"){d.index=Math.max(0,d.index-1);persist(x,d);}
  else if(a==="edit"){const i=Number(b.dataset.index);if(!Number.isInteger(i)||i<0||i>=x.questions.length)return;view="question";d.index=i;persist(x,d);}
  else if(a==="back"){view="question";persist(x,d);}
  else if(a==="pause"){tick(d);persist(x,d);view="overview";feedback="Brouillon gardé dans cet onglet. Rien n’a été remis.";}
  else return;
  render();focus(view==="overview"?"#work-v2-title":"#work-v2-step");
 }
 async function submit(ev){
  if(!ev.target.matches("form[data-travaux-quiz]"))return;
  ev.preventDefault();if(busy)return;
  const x=picked();if(!x||x.done||!x.questions.length)return;
  const d=getDraft(x);feedback="";
  if(view==="question"){
   if(d.answers[d.index]===null){
    feedback="Choisis une réponse pour continuer.";
    const live=host.querySelector("#work-v2-feedback");live.setAttribute("role","alert");live.textContent=feedback;focus('input[name="work-v2-answer"]');return;
   }
   if(d.index+1<x.questions.length)d.index++;
   else view="review";
   persist(x,d);render();focus("#work-v2-step");return;
  }
  if(view!=="review")return;
  const invalid=d.answers.indexOf(null);
  if(invalid>=0){d.index=invalid;view="question";feedback="Choisis une réponse à cette question avant de remettre.";render();focus("#work-v2-step");return;}
  tick(d);persist(x,d);
  const reussis=d.answers.reduce((n,value,i)=>n+(value===x.questions[i][2]?1:0),0);
  busy=true;feedback="Enregistrement sur la préproduction…";render();focus("#work-v2-step");
  try{
   const res=await request("/api/"+x.origine+"/resultats","PUT",{resultats:[{activite:x.id,reussis,total:x.questions.length,termine:true,dureeS:d.seconds}]});
   if(res?.enregistres!==1||(Array.isArray(res.refuses)&&res.refuses.length))throw Object.assign(new Error("confirmation-invalide"),{code:res?.refuses?.[0]?.raison||"confirmation-invalide",status:409});
  }catch(err){
   busy=false;feedback="La remise n’a pas été confirmée. "+(known[err.code]||explain(err)||"Réessaie.");render();focus("#work-v2-step");return;
  }
  busy=false;x.done=true;x.result={reussis,total:x.questions.length,termine:true};view="overview";status="done";choice=idOf(x);
  sessionSet("correction:"+choice,x.questions.map(([q,o,c],i)=>d.answers[i]===c?null:{q,ta:o[d.answers[i]]??null,bonne:o[c]}).filter(Boolean));drafts.delete(choice);sessionRemove("brouillon:"+choice);sessionSet("remise",choice);
  feedback="Travail remis.";render();focus("#work-v2-title");
  if(refresh)try{await refresh();document.getElementById("work-v2-title")?.focus();}catch{}
 }
 host.addEventListener("change",change);host.addEventListener("click",click);host.addEventListener("submit",submit);
 choice=choice|| (filt()[0]?idOf(filt()[0]):null);
 render();
 if(fromAgenda&&document.getElementById("bureau-travaux"))focus("#work-v2-title");
}
/* Activités attribuées et relectures liées aux comptes fictifs du Worker de recette. */
"use strict";
globalThis.renderConnectedWork = async function renderConnectedWork({host,who,raw,request,esc,card,refresh,explain}) {
 const list=v=>Array.isArray(v)?v:[];
 const notices={famille:"Famille",professeur:"Professeur"};
 const evaluationExtras={"accords":{"title":"Les accords dans la phrase","subject":"francais","questions":[["Quel groupe nominal est correctement accordé ?",["Des chat noir","Des chats noirs","Des chats noir"],1],["Complète : « Les feuilles ___ dans la cour. »",["tombe","tombes","tombent"],2],["Complète : « Une histoire ___ ».",["curieuse","curieux","curieuses"],0],["Dans « Les petites étoiles brillent », quel est le sujet de « brillent » ?",["petites","Les petites étoiles","brillent"],1],["Quelle phrase est correctement accordée ?",["Les fenêtres reste ouvertes.","Les fenêtre restent ouvertes.","Les fenêtres restent ouvertes."],2]]},"seismes-et-volcans":{"title":"Séismes, volcans et tectonique des plaques","subject":"svt","questions":[["Comment appelle-t-on le point en profondeur où commence la rupture lors d’un séisme ?",["Le foyer","L’épicentre","Le cratère"],0],["Qu’enregistre un sismomètre ?",["La température de la lave","Les vibrations du sol","La vitesse du vent"],1],["Comment appelle-t-on le magma qui atteint la surface ?",["Le granite","Le manteau","La lave"],2],["Où observe-t-on le plus souvent des séismes ?",["Près des limites de plaques","Seulement au centre des continents","Uniquement sous les volcans actifs"],0],["Comment appelle-t-on la zone où une plaque s’enfonce sous une autre ?",["Une zone de subduction","Un foyer sismique","Une chambre magmatique"],0]]},"arts-oeuvre-et-engagement-c4":{"title":"Arts plastiques : art, société et engagement","subject":"arts-plastiques","questions":[["Quel artiste a réalisé Guernica en 1937 ?",["Claude Monet","Pablo Picasso","Vincent van Gogh"],1],["Que dénonce Guernica à travers ses figures déformées et ses contrastes ?",["Les horreurs de la guerre","La disparition des musées","Les difficultés du sport"],0],["Laquelle de ces propositions illustre une forme d’art contemporain traitée dans la notion ?",["Uniquement un portrait à l’huile","Le cadre qui entoure un tableau","Une installation ou une performance"],2],["Pour comprendre une fresque dans l’espace public, quelle question est la plus utile ?",["Combien de vis comporte le mur ?","Comment le lieu et son public donnent-ils du sens à la fresque ?","Quelle est la taille du pinceau de l’artiste ?"],1],["Une classe veut attirer l’attention sur les déchets dans le quartier. Quel projet rend le mieux cette intention perceptible ?",["Une affiche illustrant les effets des déchets, présentée dans un lieu fréquenté","Une suite de nombres sans lien avec les déchets dans un carnet rangé","Une peinture abstraite sans lien avec le sujet, rangée après réalisation"],0]]},"tableaux-graphiques-cm":{"title":"Tableaux et graphiques","subject":"mathematiques","questions":[["Le tableau indique 3 mangues, 5 bananes et 2 ananas. Quel fruit est le plus nombreux ?",["Mangues","Bananes","Ananas"],1],["Une barre atteint la graduation 6. L’unité de l’axe vertical est le fruit. Que représente cette barre ?",["6 étals","La sixième catégorie","6 fruits"],2],["Téo relève 4 cagettes le matin et 3 l’après-midi. Combien de cagettes a-t-il relevées au total ?",["7","1","12"],0],["Les graduations sont 0, 2, 4, 6, 8. Quelle graduation vient juste après 4 ?",["5","6","8"],1],["Quelle information permet de comprendre ce qu’une barre compte ?",["Le nom et l’unité de l’axe","La couleur du cadre seule","La taille de la feuille"],0]]},"statistiques":{"title":"Les statistiques","subject":"mathematiques","questions":[["Au premier étal, 6 fruits sur 20 sont des mangues. Quelle est leur fréquence ?",["6 %","20 %","30 %"],2],["Liyana note les valeurs 4, 6 et 8. Quelle est leur moyenne ?",["6","8","18"],0],["Une série triée vaut 2, 4, 5, 9, 10. Quelle est sa médiane ?",["4","5","6"],1],["Deux étals présentent chacun 6 mangues. Le premier a 20 fruits, le second 12. Où la part de mangues est-elle la plus élevée ?",["Chez le premier","C’est égal","Chez le second"],2],["Les données viennent de deux étals, un seul samedi. Quelle conclusion est justifiée ?",["Le résultat décrit ces deux étals observés, pas tout le marché.","Cela prouve que le marché entier a toujours les mêmes proportions.","Il suffit de doubler les effectifs pour connaître tout le marché."],0]]}};
 const sujets={fractions:"Fractions",pythagore:"Théorème de Pythagore",...Object.fromEntries(Object.entries(evaluationExtras).map(([k,v])=>[k,v.title]))};
 const subjectOf={fractions:"mathematiques",pythagore:"mathematiques",...Object.fromEntries(Object.entries(evaluationExtras).map(([k,v])=>[k,v.subject]))};
 const bank={
  ...Object.fromEntries(Object.entries(evaluationExtras).map(([k,v])=>[k,v.questions])),
  fractions:[
   ["Combien valent 1/4 + 2/4 ?",["3/8","3/4","2/16"],1],
   ["Quelle fraction est égale à 1/2 ?",["2/4","1/4","2/3"],0],
   ["Quelle fraction est la plus grande ?",["1/8","3/8","5/8"],2],
   ["Combien valent les trois quarts de 12 ?",["3","8","9"],2],
   ["Comment simplifier 6/9 ?",["2/3","3/4","6/3"],0]
  ],
  pythagore:[
   ["Dans un triangle rectangle, comment appelle-t-on le côté opposé à l’angle droit ?",["La hauteur","L’hypoténuse","La médiane"],1],
   ["Un triangle est rectangle en A. Quelle égalité est vraie ?",["AB² = AC² + BC²","BC = AB + AC","BC² = AB² + AC²"],2],
   ["Les deux côtés de l’angle droit font 6 cm et 8 cm. Quelle est la longueur de l’hypoténuse ?",["10 cm","14 cm","100 cm"],0],
   ["L’hypoténuse mesure 13 cm et un côté de l’angle droit 5 cm. Quelle est la longueur de l’autre côté ?",["8 cm","12 cm","18 cm"],1],
   ["Un triangle a des côtés de 5, 12 et 13 cm. Que permet de conclure la réciproque du théorème ?",["Il est isocèle","Il est rectangle","Il est équilatéral"],1]
  ]
 };
 // Banques de consolidation familiale : une consolidation ne reprend pas les questions du devoir du professeur (PC25).
 const bankFamille={
  fractions:[
   ["Combien valent 2/5 + 1/5 ?",["3/10","3/5","2/25"],1],
   ["Quelle fraction est égale à 3/4 ?",["6/8","3/8","4/3"],0],
   ["Quelle fraction est la plus petite ?",["5/6","1/6","3/6"],1],
   ["Combien valent les deux tiers de 15 ?",["5","10","30"],1],
   ["Comment simplifier 8/12 ?",["2/3","3/4","4/8"],0]
  ],
  pythagore:[
   ["Le triangle ABC est rectangle en B. Quel côté est l’hypoténuse ?",["[AB]","[AC]","[BC]"],1],
   ["Les deux côtés de l’angle droit mesurent 3 cm et 4 cm. Quelle est la longueur de l’hypoténuse ?",["5 cm","7 cm","25 cm"],0],
   ["L’hypoténuse mesure 10 cm et un côté de l’angle droit 6 cm. Quelle est la longueur de l’autre côté ?",["4 cm","8 cm","16 cm"],1],
   ["Un triangle a des côtés de 6, 8 et 10 cm. Est-il rectangle ?",["Oui, car 6² + 8² = 10²","Non, car 6 + 8 ≠ 10","On ne peut pas savoir"],0],
   ["Un triangle a des côtés de 4, 5 et 6 cm. Que peut-on conclure ?",["Il est rectangle","Il n’est pas rectangle","Il est isocèle"],1]
  ]
 };
 const kinds={defi:"Défi",cahier:"Cahier",objectif:"Objectif",evaluation:"Évaluation"};
 const dateDuJour=new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion"}).format(new Date());
 const echeancePassee=a=>Boolean(a.echeance&&a.echeance<dateDuJour);
 const end=a=>a.echeance?' · avant le '+esc(a.echeance):"";
 const title=a=>a.parametres?.libelle||kinds[a.type]||"Travail";
 const score=r=>Number.isSafeInteger(r?.reussis)&&Number.isSafeInteger(r.total)&&r.total>0?esc(r.reussis)+"/"+esc(r.total):"Score non communiqué";
 // Ordre stable propre à chaque travail : deux travaux sur la même notion ne se ressemblent pas.
 const ordre=(id,n)=>{
  let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
  const t=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){h=Math.imul(h^(h>>>15),2246822507)>>>0;h=(h^(h>>>13))>>>0;const j=h%(i+1);[t[i],t[j]]=[t[j],t[i]];}
  return t;
 };
 // Une consolidation familiale prend sa banque propre quand elle existe ; sinon la banque commune de la notion.
 const banque=(k,origine)=>origine==="famille"&&Object.hasOwn(bankFamille,k)?bankFamille[k]:bank[k];
 const supported=(a,origine)=>{
  if (a.type!=="evaluation"||a.statut!=="active"||echeancePassee(a))return [];
  const n=a.parametres?.nbQuestions, keys=[...new Set(list(a.parametres?.notions))];
  if (!Number.isSafeInteger(n)||n<5||!keys.length||keys.some(k=>!Object.hasOwn(bank,k))||n>keys.length*5)return [];
  const pool=Array.from({length:n},(_,i)=>banque(keys[i%keys.length],origine)[Math.floor(i/keys.length)]);
  return ordre(a.id,pool.length).map(i=>pool[i]);
 };
 const family=globalThis.familyDashboard;
 const isChild=who.role==="eleve", adultOrigin={parent:"famille",prof:"professeur"}[who.role];
 if(!isChild&&!adultOrigin)return;
 let relectures=null, reviewError="";
 try{
  const data=await request("/maquette/relectures");
  if(!Array.isArray(data?.relectures))throw new Error("relectures-invalides");
  relectures=data.relectures;
 }catch(e){reviewError=explain(e);}
 const ack=(origine,activite,eleve)=>relectures?.find(r=>r.origine===origine&&r.activite===activite&&r.eleve===eleve&&r.revuLe);
 const reviewLabel=r=>'<span class="tag">Relu par '+(r.origine==="famille"?"la famille":"le professeur")+'</span>';
 const reviewWarning=relectures===null?'<p role="status">Relectures non chargées. '+esc(reviewError)+'</p>':"";
 const pending='<p data-travaux-status role="status" aria-live="polite"></p>';
 const backendError=code=>Object.assign(new Error(code),{code,status:409});
 const known={
  "quota-activites":"Le quota de travaux actifs est atteint.",
  "introuvable":"Le lien avec ce travail ou ce compte n’est plus disponible.",
  "deja-terminee":"Cette évaluation est déjà terminée sur le Worker. Actualise la page pour voir le résultat.",
  "echeance-invalide":"Choisis une échéance valide.",
  "notion-hors-profil":"Cette notion n’est pas comprise dans les matières autorisées pour ce compte.",
  "notion-hors-classe":"Cette notion ne correspond pas à la matière de la classe choisie.",
  "profil-requis":"Configure d’abord le profil professeur dans l’interface de recette actuelle.",
  "cible-invalide":"Choisis un destinataire et une notion.",
  "libelle-caracteres":"Utilise des lettres, des chiffres, des espaces ou un signe simple : apostrophe, point, tiret ou parenthèses.",
  "libelle-chiffres":"Évite les longues suites de chiffres dans l’intitulé.",
  "reponses-incompletes":"Réponds aux questions avant de remettre ton travail.",
  "travail-non-remis-ou-hors-perimetre":"Ce résultat n’est plus disponible pour la relecture.",
  "confirmation-invalide":"Le Worker n’a pas confirmé le changement."
 };
 function run(form,button,action,success,after){
  let busy=false;
  form.addEventListener("submit",async e=>{
   e.preventDefault();
   if(busy)return;
   busy=true;button.disabled=true;
   const box=form.querySelector("[data-travaux-status]");
   box.textContent="Enregistrement sur la préproduction…";
   try{
    await action(new FormData(form));
   }catch(error){
    box.textContent=known[error.code]||explain(error)||"Enregistrement non confirmé.";
    busy=false;button.disabled=false;
    return;
   }
   box.textContent=success;
   if(after){
    try{await after();}
    catch{box.textContent=success+" Actualise la page pour relire les données.";}
   }
  });
 }
 if(isChild){
  const activities=["famille","professeur"].flatMap(origine=>list(raw?.[origine]?.activites).map(a=>{
   const result=a.resultat||null;
   return {id:a.id,origine,title:title(a),date:a.echeance||"",done:result?.termine===true,late:echeancePassee(a),result,archived:a.statut==="archivee",reviewed:!!ack(origine,a.id,result?.eleve),questions:supported(a,origine),notions:[...new Set(list(a.parametres?.notions))].filter(k=>typeof k==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(k)).slice(0,8),consigne:typeof a.parametres?.consigne==="string"?a.parametres.consigne.slice(0,500):""};
  }));
  if(family){
   host.innerHTML=family.overview({parent:false,connected:true,entries:activities.map(a=>({title:a.title,end:a.date,done:a.done,archived:a.archived,origin:notices[a.origine]}))})+
    (globalThis.schoolDashboard?.familyRelation(who.scolarite)||"")+
    family.panel("famille-devoirs","Mes travaux de la famille et de la classe",'<div id="famille-moteur-eleve"></div>');
   host=host.querySelector("#famille-moteur-eleve");
  }
  await renderStudentWork({host,activities,request,esc,refresh,explain,known,account:who.account,reviewsAvailable:relectures!==null});
  family?.focusAnchor();
  return;
 }
 const source=raw?.[adultOrigin];
 const people=adultOrigin==="famille"?list(who.enfants):list(who.eleves);
 const classes=adultOrigin==="professeur"?list(who.classes):[];
 const name=e=>e.prenom||e.pseudo||e.nom||"Élève rattaché";
 const targets=[...people.map(e=>({label:name(e),cible:{[adultOrigin==="famille"?"enfantId":"eleveId"]:e.id}})),
  ...classes.map(c=>({label:"Classe : "+c.nom,cible:{classeId:c.id}}))];
 const teacherSubjects=list(who.prof?.profil?.matieres);
 const availableNotions=target=>{
  if(!target)return [];
  if(adultOrigin==="famille")return Object.entries(sujets).filter(([id])=>id!=="arts-oeuvre-et-engagement-c4").filter(([id])=>list(raw?.famille?.notionsEvaluables).includes(id));
  const targetClassId=target.cible.classeId||people.find(e=>e.id===target.cible.eleveId)?.classeId;
  const targetClass=targetClassId?classes.find(c=>c.id===targetClassId):null;
  if(targetClassId&&(!targetClass||typeof targetClass.matiere!=="string"))return [];
  return Object.entries(sujets).filter(([id])=>teacherSubjects.includes(subjectOf[id])&&(!targetClass||targetClass.matiere===subjectOf[id])&&(id!=="tableaux-graphiques-cm"||["CM1","CM2"].includes(targetClass?.niveau))&&(id!=="statistiques"||["5e","4e","3e"].includes(targetClass?.niveau))&&(id!=="arts-oeuvre-et-engagement-c4"||targetClass?.niveau==="3e"));
 };
 const writeNotions=(select,notions)=>{
  select.replaceChildren(new Option(notions.length?"Choisir…":"Aucune évaluation disponible pour ce destinataire","",true,true));
  for(const [id,title] of notions)select.add(new Option(title,id));
  select.disabled=!notions.length;
 };
 const enrol=targets.length?'<form data-travaux-attribuer><p>L’évaluation de recette contient cinq questions et s’enregistre dans les travaux du compte fictif concerné.</p>'+
  '<label class="list-search">Destinataire <select name="cible" required><option value="">Choisir…</option>'+targets.map((t,i)=>'<option value="'+i+'">'+esc(t.label)+'</option>').join("")+'</select></label>'+
  '<label class="list-search">Notion <select name="notion" required disabled><option value="">Choisis d’abord un destinataire…</option></select></label>'+
  '<label class="list-search">Intitulé (facultatif) <input name="libelle" maxlength="60" aria-describedby="titre-travail-format titre-travail-erreur"></label><p class="mini" id="titre-travail-format">Lettres, chiffres, espaces, apostrophe, point, tiret et parenthèses. Pas de crochets ni de longues suites de chiffres.</p><p id="titre-travail-erreur" class="mini" role="status"></p>'+
  '<label class="list-search">Échéance (facultative) <input name="echeance" type="date" min="'+dateDuJour+'"></label>'+
  '<button class="primary" type="submit">Attribuer l’évaluation</button>'+pending+'</form>':'<p>Aucun enfant, élève ou classe rattaché : aucune attribution possible.</p>';
 const activities=list(source?.activites);
 const results=list(source?.resultats);
 const personMap=new Map(people.map(e=>[e.id,name(e)]));
 const actions=[], reviewRows=[];
 const ordered=family?activities.filter(a=>a.enfantId?personMap.has(a.enfantId):a.famille===true||a.famille===1).sort((a,b)=>(a.statut==="archivee")-(b.statut==="archivee")||(a.echeance||"9999").localeCompare(b.echeance||"9999")):activities;
 const rows=ordered.map(a=>{
  const peopleResults=results.filter(r=>r.activite===a.id&&(!family||personMap.has(r.eleve)));
  const target=a.eleveId||a.enfantId?personMap.get(a.eleveId||a.enfantId):classes.find(c=>c.id===a.classeId)?.nom||(a.famille?"Famille rattachée":"");
  return '<li><strong>'+esc(title(a))+'</strong> <span class="mini">'+esc([kinds[a.type],target,a.statut==="archivee"?"Archivé":""].filter(Boolean).join(" · "))+end(a)+'</span>'+
   (family&&echeancePassee(a)&&a.statut==="active"&&(!peopleResults.length||peopleResults.some(r=>r.termine!==true))?'<span class="tag">Échéance passée</span>':"")+
   (peopleResults.length?'<ul class="connected-rows">'+peopleResults.map(r=>{
    const revis=ack(adultOrigin,a.id,r.eleve);
    const canReview=!who.coparent&&a.statut==="active"&&r.termine===true&&!revis&&relectures!==null&&Boolean(r.eleve);
    const i=canReview?actions.push({origine:adultOrigin,activite:a.id,eleve:r.eleve})-1:-1;
    const form=canReview?'<form data-travaux-relecture="'+i+'"><button type="submit" class="primary">Marquer comme relu</button>'+pending+'</form>':"";
    if(family&&canReview)reviewRows.push('<li><strong>'+esc(title(a))+'</strong><p>'+esc(personMap.get(r.eleve)||"Élève rattaché")+' · '+score(r)+'</p>'+form+'</li>');
    return '<li>'+esc(personMap.get(r.eleve)||"Élève rattaché")+' · '+(r.termine?'Terminé':'En cours')+' · '+score(r)+
     (revis?' '+reviewLabel(revis):canReview?(family?'<a href="#famille-relecture">À relire</a>':form):"")+'</li>';
   }).join("")+'</ul>':'<p class="mini">Aucun résultat remonté.</p>')+'</li>';
 }).join("");
 const shared=adultOrigin==="famille"?people.flatMap(e=>list(e.activitesProfesseurs).map(a=>
  '<li><strong>'+esc(title(a))+'</strong> · '+esc(name(e))+' · '+(a.resultat?.termine?'Terminé · '+score(a.resultat):'Attribué, non terminé')+'</li>')).join(""):"";
 host.innerHTML=card("Attribuer une évaluation",enrol)+
  card("Suivre les résultats",reviewWarning+(rows?'<ul class="connected-rows">'+rows+'</ul>':'<p>Aucun travail attribué.</p>'))+
  (shared?card("Travaux de classe partagés",'<p>Consultation uniquement. La relecture est réservée au professeur qui a attribué le travail.</p><ul>'+shared+'</ul>'):"");
 if(family&&adultOrigin==="famille"){
  const entries=family.parentEntries({activities,results,people,ack,title});
  const children=people.map(e=>{
   const current=entries.filter(a=>a.child===e.id&&!a.archived);
   const pending=current.filter(a=>!a.done).length;
   const done=current.length-pending;
   return {label:name(e),detail:pending+" à faire · "+done+" terminé"+(done>1?"s":"")};
  });
  host.innerHTML=family.overview({parent:true,connected:true,people:children,entries,canAssign:targets.length>0,reviewKnown:relectures!==null})+
   (Object.hasOwn(who,"scolarite")&&globalThis.schoolDashboard?schoolDashboard.adult(who.scolarite,"parent"):"")+
   family.parentAgenda(who.agendaPersonnel)+
   '<div class="family-work-grid">'+
   family.panel("famille-relecture","À relire",reviewWarning+(reviewRows.length?'<ul class="connected-rows">'+reviewRows.join("")+'</ul>':relectures===null?"":"<p>Aucune remise à relire pour le moment.</p>"))+
   family.panel("famille-attribuer","Attribuer une évaluation",enrol)+
   family.panel("famille-autorisations","Réglages et aide",'<p>Consulte ton compte et ton offre, ou ouvre le parcours 3e pour gérer l’accord IA d’une activité.</p><div class="family-actions">'+family.link("/maquette-parcours/compte","Ouvrir Mon compte")+family.link("/maquette-parcours/programme-3e","Voir le parcours 3e")+'</div>')+
   family.panel("famille-travaux","Travaux donnés par la famille",rows?'<ul class="connected-rows">'+rows+'</ul>':'<p>Aucun travail attribué.</p>')+
   family.panel("famille-classe","Travaux de classe partagés",'<p>En consultation uniquement. La relecture d’un travail de classe reste réservée au professeur qui l’a attribué.</p>'+(shared?'<ul class="connected-rows">'+shared+'</ul>':'<p>Aucun travail de classe partagé.</p>'))+'</div>';
  family.focusAnchor();
 }
 const assign=host.querySelector("[data-travaux-attribuer]");
 if(assign){
  const target=assign.elements.namedItem("cible"), notion=assign.elements.namedItem("notion");
  const submit=assign.querySelector("button"), libelleChamp=assign.elements.namedItem("libelle");
  const validationTitre=()=>{
   const value=String(libelleChamp.value||"").normalize("NFC").trim().replace(/\s+/g," ");
   const invalid=value&&(!/^[\p{L}\p{N} .'’()-]+$/u.test(value)||!/[\p{L}\p{N}]/u.test(value))?"libelle-caracteres":
    /\d{6,}/.test(value.replace(/\s/g,""))?"libelle-chiffres":"";
   const message=invalid?known[invalid]:"";
   libelleChamp.setCustomValidity(message);
   if(invalid)libelleChamp.setAttribute("aria-invalid","true");else libelleChamp.removeAttribute("aria-invalid");
   assign.querySelector("#titre-travail-erreur").textContent=message;
  };
  libelleChamp.addEventListener("input",validationTitre);validationTitre();
  const getTarget=value=>value!==""&&/^\d+$/.test(value)?targets[Number(value)]:null;
  const syncOptions=()=>{
   const selected=getTarget(target.value);
   if(selected)writeNotions(notion,availableNotions(selected));
   else{
    notion.replaceChildren(new Option("Choisis d’abord un destinataire…","",true,true));
    notion.disabled=true;
   }
   submit.disabled=notion.disabled;
  };
  target.addEventListener("change",syncOptions);syncOptions();
  run(assign,submit,async data=>{
  const notion=data.get("notion"), selected=getTarget(data.get("cible")), cible=selected?.cible;
  if(!cible||!availableNotions(selected).some(([id])=>id===notion))throw backendError("cible-invalide");
  const libelle=String(data.get("libelle")||"").normalize("NFC").trim().replace(/\s+/g," ")||(notion==="arts-oeuvre-et-engagement-c4"?"Arts plastiques - Art société et engagement":"Évaluation - "+sujets[notion]), echeance=data.get("echeance");
  if(!/^[\p{L}\p{N} .'’()-]+$/u.test(libelle)||!/[\p{L}\p{N}]/u.test(libelle))throw backendError("libelle-caracteres");
  if(/\d{6,}/.test(libelle.replace(/\s/g,"")))throw backendError("libelle-chiffres");
  const response=await request("/api/"+adultOrigin+"/activites","POST",{type:"evaluation",cible,notions:[notion],libelle,nbQuestions:5,...(echeance?{echeance}:{})});
  if(typeof response?.id!=="string"||!response.id)throw backendError("confirmation-invalide");
 },"Évaluation attribuée.",refresh);
 }
 for(const form of host.querySelectorAll("[data-travaux-relecture]"))run(form,form.querySelector("button"),async()=>{
  const action=actions[Number(form.dataset.travauxRelecture)];
  const res=await request("/maquette/relectures","PUT",action);
  if(res?.origine!==action.origine||res?.activite!==action.activite||res?.eleve!==action.eleve||!res?.revuLe)
   throw backendError("confirmation-invalide");
 },"Relecture enregistrée.",refresh);
};
/* Same-origin connection to the already protected recipe personas. No production endpoint. */
const recetteConnexion=(()=>{
 "use strict";
 const marker="kermiclab:maquette:recette", path="/maquette-parcours";
 const personas={"enfant-foyer-effectifs-40dc38be":{"role":"eleve","label":"Élie Lebreton · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-1c8fa82e":{"role":"eleve","label":"Cléo Delaunay · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-05960a30":{"role":"eleve","label":"Tania Martins · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-9f5033f0":{"role":"eleve","label":"Marin Barrett-Leong · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-08f7f704":{"role":"eleve","label":"Gabin Bensaïd · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-03bea7f9":{"role":"eleve","label":"Yasmine Samson · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-b03008c9":{"role":"eleve","label":"Zia Valmont · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-a9755f3e":{"role":"eleve","label":"Amir Barrett · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-d67909f1":{"role":"eleve","label":"Massin Santos-Santos · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-252581a5":{"role":"eleve","label":"Awa Ah-Kiem · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-2b44af0c":{"role":"eleve","label":"Sohan Chow · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-e6db45c2":{"role":"eleve","label":"Amaya Santos · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-4102f1db":{"role":"eleve","label":"Tao Barrett-Barrett · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-96a2f96d":{"role":"eleve","label":"Priya Nkomo · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-c1708ee3":{"role":"eleve","label":"Maeva George · 3e B","niveau":"3e","foyer":true},"enfant-foyer-effectifs-babb50a5":{"role":"eleve","label":"Noé Salim · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-30321e99":{"role":"eleve","label":"Manon Nair · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-89a1aa90":{"role":"eleve","label":"Néo Nadar · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-0aba86af":{"role":"eleve","label":"Matéo Boukari · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-ff7b59c1":{"role":"eleve","label":"Nahel Boyer · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-56f79397":{"role":"eleve","label":"Noor Konaté · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-455d0d3f":{"role":"eleve","label":"Céline N'Goma · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-14694c10":{"role":"eleve","label":"Sohan Cabral · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-128f68c0":{"role":"eleve","label":"Aya Hafiz · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-b68fb01a":{"role":"eleve","label":"Nino Daoud · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-efc7f167":{"role":"eleve","label":"Rayan Diallo · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-160f1eac":{"role":"eleve","label":"Julian Cherif · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-53fcd597":{"role":"eleve","label":"Kim Mendez · 4e","niveau":"4e","foyer":true},"enfant-foyer-effectifs-b2bf87d0":{"role":"eleve","label":"Andréa Bandara · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-b04d70ef":{"role":"eleve","label":"Wayan Picard · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-e6a63351":{"role":"eleve","label":"Zia Devi · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-17176ae5":{"role":"eleve","label":"Enora Laurent · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-67046146":{"role":"eleve","label":"Ishan Aden · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-b6c51d86":{"role":"eleve","label":"Maloya Rahmani · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-6378f5b3":{"role":"eleve","label":"Nina Kouadio · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-37abb21e":{"role":"eleve","label":"Kélya Roy · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-5e9cf26c":{"role":"eleve","label":"Maïko Lavergne · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-b45c8158":{"role":"eleve","label":"Cléo Sow · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-ad7d2db0":{"role":"eleve","label":"Maryam Kaya · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-881e4e06":{"role":"eleve","label":"Leïla Ramos · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-153af740":{"role":"eleve","label":"Samuel Perera · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-a0fa36c4":{"role":"eleve","label":"Tiana Dorval · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-866cee00":{"role":"eleve","label":"Vivien Velayoudom · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-e1fd2cf3":{"role":"eleve","label":"Zohra Benali · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-c1913f12":{"role":"eleve","label":"Tiago Meriç · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-b14f50cf":{"role":"eleve","label":"Tao Hoarau · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-a5db2cbd":{"role":"eleve","label":"Tianna Vo · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-0fe6b653":{"role":"eleve","label":"Sofiane Bello · 4e","niveau":"4e","foyer":true},"enfant-foyer-effectifs-825c6159":{"role":"eleve","label":"Élio Morel · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-3ba0d05c":{"role":"eleve","label":"Swann Teixeira · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-7ea32e31":{"role":"eleve","label":"Iman Suzuki · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-7306d8d2":{"role":"eleve","label":"Anaëlle Ibrahim · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-87130252":{"role":"eleve","label":"Sélima Yi · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-19b29caa":{"role":"eleve","label":"Massin El Mansouri · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-862e8f2e":{"role":"eleve","label":"Nassim Nguyen · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-8b6b0878":{"role":"eleve","label":"Yuna Ramassamy · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-ff2cdb02":{"role":"eleve","label":"Nour Haïk · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-291c7cdf":{"role":"eleve","label":"Tess Okafor · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-5054b609":{"role":"eleve","label":"Enzo Boukari-Boukari · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-c1e34c2b":{"role":"eleve","label":"Lucas Mahé · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-b4c202d0":{"role":"eleve","label":"Marin Jaffar · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-22a2377d":{"role":"eleve","label":"Océane Moussajee · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-d714b9a4":{"role":"eleve","label":"Léna Lebreton · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-d05acb55":{"role":"eleve","label":"Amandine Salim · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-7573138b":{"role":"eleve","label":"Alban Nair · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-a7508aaf":{"role":"eleve","label":"Naomie Delaunay · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-d5cff69a":{"role":"eleve","label":"Saïd Martins · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-b6590cf1":{"role":"eleve","label":"Elina Bensaïd · 4e","niveau":"4e","foyer":true},"enfant-foyer-effectifs-73c44abb":{"role":"eleve","label":"Maeva Boukari · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-dceb010b":{"role":"eleve","label":"Noé Barrett-Leong · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-7c62f540":{"role":"eleve","label":"Manon Samson · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-e3a8c9db":{"role":"eleve","label":"Andréa Nadar · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-84e3fe01":{"role":"eleve","label":"Matéo Valmont · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-67e221d4":{"role":"eleve","label":"Nahel Barrett · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-38d15c7d":{"role":"eleve","label":"Noor Santos-Santos · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-54386ebd":{"role":"eleve","label":"Amaury Ah-Kiem · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-e65b89df":{"role":"eleve","label":"Meryem Chow · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-bfb2571c":{"role":"eleve","label":"Alya Santos · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-4e2b7e7e":{"role":"eleve","label":"Aïdan Barrett-Barrett · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-f16c31c4":{"role":"eleve","label":"Léan George · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-9fe6495f":{"role":"eleve","label":"Asma Nkomo · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-ac09bc64":{"role":"eleve","label":"Ismaël Boyer · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-9293a9ab":{"role":"eleve","label":"Isao Diallo · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-b7b2bc97":{"role":"eleve","label":"Yasmine Cherif · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-549562b1":{"role":"eleve","label":"Loïs Konaté · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-e5f31334":{"role":"eleve","label":"Dalia Cabral · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-ee96de5a":{"role":"eleve","label":"Amaury Hafiz · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-d9cb85e1":{"role":"eleve","label":"Elian Bandara · 4e","niveau":"4e","foyer":true},"enfant-foyer-effectifs-2f4219ec":{"role":"eleve","label":"Hugo N'Goma · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-de61b25b":{"role":"eleve","label":"Kélya Daoud · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-1e617c89":{"role":"eleve","label":"Maïko Mendez · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-96fc6753":{"role":"eleve","label":"Cléo Picard · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-cc050af6":{"role":"eleve","label":"Maryam Devi · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-f7e6dc2c":{"role":"eleve","label":"Leïla Laurent · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-70e27a9a":{"role":"eleve","label":"Samuel Aden · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-79e2c078":{"role":"eleve","label":"Inaya Rahmani · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-8874d5b4":{"role":"eleve","label":"Eva Kouadio · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-cd597614":{"role":"eleve","label":"Elise Roy · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-02e88688":{"role":"eleve","label":"Amaya Lavergne · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-df77b3be":{"role":"eleve","label":"Kenji Sow · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-6ff44718":{"role":"eleve","label":"Wassim Kaya · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-521b409c":{"role":"eleve","label":"Ana Morel · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-2941db97":{"role":"eleve","label":"Nawal Hoarau · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-6725b0f7":{"role":"eleve","label":"Zélie Vo · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-b293a6f1":{"role":"eleve","label":"Louise Ramos · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-ac4cc9d8":{"role":"eleve","label":"Malo Perera · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-6e0a78c6":{"role":"eleve","label":"Amir Velayoudom · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-f7d92a0b":{"role":"eleve","label":"Li Teixeira · 4e","niveau":"4e","foyer":true},"enfant-foyer-effectifs-239f581e":{"role":"eleve","label":"Akira Dorval · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-c6bc751a":{"role":"eleve","label":"Yuna Meriç · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-242b1f40":{"role":"eleve","label":"Nour Benali · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-d66dea24":{"role":"eleve","label":"Tess Bello · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-4f5adcb2":{"role":"eleve","label":"Enzo Suzuki · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-46d9c859":{"role":"eleve","label":"Lucas Ibrahim · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-3637abe8":{"role":"eleve","label":"Marin Yi · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-96ada6ad":{"role":"eleve","label":"Lila El Mansouri · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-d37f07d2":{"role":"eleve","label":"Gaël Nguyen · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-a0710e08":{"role":"eleve","label":"Mathias Ramassamy · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-d54997dc":{"role":"eleve","label":"Tilio Haïk · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-b2542f84":{"role":"eleve","label":"Jade Okafor · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-5e75c83b":{"role":"eleve","label":"Louka Boukari-Boukari · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-36261592":{"role":"eleve","label":"Priya Mahé · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-19c179b3":{"role":"eleve","label":"Esther Jaffar · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-5224d0c8":{"role":"eleve","label":"Suzie Viry · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-abc89070":{"role":"eleve","label":"Vikram Moussajee · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-18cfcadd":{"role":"eleve","label":"Héloïse Viry · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-e849e349":{"role":"eleve","label":"Étienne Bègue · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-da1ab54a":{"role":"eleve","label":"Chiara Payet · 4e","niveau":"4e","foyer":true},"enfant-foyer-effectifs-0e433f50":{"role":"eleve","label":"Sora Payet · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-6d6416d5":{"role":"eleve","label":"Awa Bègue · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-bc872871":{"role":"eleve","label":"Meryem Payet · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-ef725ead":{"role":"eleve","label":"Alya Viry · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-4ab037a3":{"role":"eleve","label":"Aïdan Bègue · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-5c32488a":{"role":"eleve","label":"Léan Hoarau · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-3c04f2ab":{"role":"eleve","label":"Asma Fontaine · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-4129fa75":{"role":"eleve","label":"Mina Hoarau · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-e917e7af":{"role":"eleve","label":"Gabin Fontaine · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-2c4280be":{"role":"eleve","label":"Adil Hoarau · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-cc6b08b6":{"role":"eleve","label":"Raphaël Fontaine · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-6f683ae5":{"role":"eleve","label":"Zineb Techer · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-7ca8c1e8":{"role":"eleve","label":"Janelle Techer · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-49ae6de5":{"role":"eleve","label":"Léandre Techer · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-971cedfd":{"role":"eleve","label":"Noham Yung · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-d6a13537":{"role":"eleve","label":"Yannis Mouniama · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-b21bf9ea":{"role":"eleve","label":"Élie Mouniama · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-9c15757b":{"role":"eleve","label":"Milo Yung · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-f9d3d9c2":{"role":"eleve","label":"Louna Guichard · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-50049ad2":{"role":"eleve","label":"Sacha Grondin · 4e","niveau":"4e","foyer":true},"enfant-foyer-effectifs-b94ea0d8":{"role":"eleve","label":"Sarah Guichard · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-ec5bf29f":{"role":"eleve","label":"Inaya Grondin · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-b5a64f49":{"role":"eleve","label":"Eva Guichard · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-4342c354":{"role":"eleve","label":"Elise Mouniama · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-02f0c56e":{"role":"eleve","label":"Amaya Yung · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-e6ef596d":{"role":"eleve","label":"Kenji Grondin · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-2554f3b8":{"role":"eleve","label":"Wassim Kichenin · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-ca5192dd":{"role":"eleve","label":"Julian Kichenin · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-d5d0548c":{"role":"eleve","label":"Kim Kichenin · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-50b9f6d2":{"role":"eleve","label":"Andréa Lebon · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-4100da1d":{"role":"eleve","label":"Wayan Lebon · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-ec8ea2ca":{"role":"eleve","label":"Zia Lebon · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-d5e7ad2b":{"role":"eleve","label":"Enora Boyer · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-122b1cc1":{"role":"eleve","label":"Ishan Boyer · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-f45ba6bb":{"role":"eleve","label":"Maloya Tang · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-4837663e":{"role":"eleve","label":"Nina Naze · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-38ac170a":{"role":"eleve","label":"Iris Tang · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-653039c9":{"role":"eleve","label":"Alia Naze · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-a84b38b0":{"role":"eleve","label":"Thiago Boyer · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-4756c9be":{"role":"eleve","label":"Tania Ah-Fat · 4e","niveau":"4e","foyer":true},"enfant-foyer-effectifs-d4901638":{"role":"eleve","label":"Jérémy Ah-Fat · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-06c36e29":{"role":"eleve","label":"Lila Ah-Fat · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-beadcf32":{"role":"eleve","label":"Gaël Tang · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-1f86df35":{"role":"eleve","label":"Mathias Naze · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-ffd6c716":{"role":"eleve","label":"Tilio Ramaye · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-59a8256c":{"role":"eleve","label":"Jade Ramaye · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-92a12fa6":{"role":"eleve","label":"Louka Técher · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-5ce94bed":{"role":"eleve","label":"Tianna Técher · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-dbe35bd3":{"role":"eleve","label":"Sofiane Ramaye · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-689ba717":{"role":"eleve","label":"Élio Técher · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-8b2c3f23":{"role":"eleve","label":"Swann Saminadin · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-b7ebf73a":{"role":"eleve","label":"Iman Saminadin · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-2cf8ffc8":{"role":"eleve","label":"Anaëlle Saminadin · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-27fdea6f":{"role":"eleve","label":"Sélima Viranin · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-b186786d":{"role":"eleve","label":"Massin Picardo · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-722a3266":{"role":"eleve","label":"Nassim Amar · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-5a0546d1":{"role":"eleve","label":"Mélina Viranin · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-3c93f17b":{"role":"eleve","label":"Emy Picardo · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-ae70b0d0":{"role":"eleve","label":"Soraya Amar · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-cf8b14f9":{"role":"eleve","label":"Séléna Rivière · 4e","niveau":"4e","foyer":true},"enfant-foyer-effectifs-e0faf7cd":{"role":"eleve","label":"Idriss Rivière · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-116e1547":{"role":"eleve","label":"Mina Viranin · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-e999acd0":{"role":"eleve","label":"Gabin Rivière · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-cf1e77bc":{"role":"eleve","label":"Adil Picardo · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-74d4efdd":{"role":"eleve","label":"Raphaël Amar · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-2314fd59":{"role":"eleve","label":"Zineb Diallo · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-055c825e":{"role":"eleve","label":"Janelle Bai · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-738ff669":{"role":"eleve","label":"Saïd Diallo · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-f4f3fccb":{"role":"eleve","label":"Elina Bai · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-e3532eba":{"role":"eleve","label":"Maeva Diallo · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-e637c6fb":{"role":"eleve","label":"Noé Bai · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-a1ce870a":{"role":"eleve","label":"Manon Sahabi · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-dc0e6170":{"role":"eleve","label":"Néo Sahabi · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-951d7226":{"role":"eleve","label":"Matéo Sahabi · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-91c44f12":{"role":"eleve","label":"Nahel Lagarde · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-a8492a17":{"role":"eleve","label":"Noor Singh · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-8f4c96ca":{"role":"eleve","label":"Céline Lagarde · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-981fdb1a":{"role":"eleve","label":"Sohan Singh · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-bc8e4986":{"role":"eleve","label":"Aya Marimoutou · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-6b1e28cb":{"role":"eleve","label":"Nino Marimoutou · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-a7404832":{"role":"eleve","label":"Rayan Lagarde · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-cf538210":{"role":"eleve","label":"Julian Marimoutou · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-91eb8430":{"role":"eleve","label":"Kim Singh · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-110064c3":{"role":"eleve","label":"Andréa Folio · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-9f51dccd":{"role":"eleve","label":"Wayan Folio · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-98ff26be":{"role":"eleve","label":"Zia Moussa · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-d6706342":{"role":"eleve","label":"Dalia Moussa · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-79b55df5":{"role":"eleve","label":"Amaury Folio · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-4166fa8a":{"role":"eleve","label":"Elian Moussa · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-7ea8ef77":{"role":"eleve","label":"Hugo Almeida · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-01858c9e":{"role":"eleve","label":"Kélya Almeida · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-3b96ccb9":{"role":"eleve","label":"Maïko Almeida · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-e1f2359f":{"role":"eleve","label":"Cléo Covin · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-08a7c118":{"role":"eleve","label":"Maryam Raman · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-f7f2214f":{"role":"eleve","label":"Leïla Bello · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-e211b019":{"role":"eleve","label":"Samuel Covin · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-b1922967":{"role":"eleve","label":"Tiana Raman · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-4a516945":{"role":"eleve","label":"Vivien Bello · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-c5ce8052":{"role":"eleve","label":"Zohra Covin · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-6ee0675f":{"role":"eleve","label":"Tiago Raman · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-2d68c353":{"role":"eleve","label":"Tao Bello · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-d4bb5e29":{"role":"eleve","label":"Tianna Nguyen · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-5c83c6a6":{"role":"eleve","label":"Sofiane Ferrere · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-93e256d7":{"role":"eleve","label":"Élio Ferrere · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-5c586617":{"role":"eleve","label":"Swann Nguyen · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-51ddb0cb":{"role":"eleve","label":"Louise Ferrere · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-103d5b91":{"role":"eleve","label":"Malo Nguyen · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-12a77516":{"role":"eleve","label":"Amir Benard · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-8c9247cb":{"role":"eleve","label":"Li Benard · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-a7e642e2":{"role":"eleve","label":"Akira Benard · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-68b61abe":{"role":"eleve","label":"Yuna Maillot · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-8ad24763":{"role":"eleve","label":"Nour Maillot · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-e1430d4e":{"role":"eleve","label":"Tess Cazanove · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-adb59312":{"role":"eleve","label":"Enzo Lai · 5e","niveau":"5e","foyer":true},"enfant-foyer-effectifs-4228d780":{"role":"eleve","label":"Lucas Cazanove · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-7cb73d6c":{"role":"eleve","label":"Marin Lai · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-cb043151":{"role":"eleve","label":"Océane Maillot · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-b02faecb":{"role":"eleve","label":"Léna Cazanove · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-8cc08284":{"role":"eleve","label":"Amandine Lai · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-3231bd93":{"role":"eleve","label":"Alban Chen · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-bcc25c5c":{"role":"eleve","label":"Naomie Chen · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-b65dd3da":{"role":"eleve","label":"Saïd Aubert · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-55f45b0f":{"role":"eleve","label":"Elina Aubert · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-3f8f361b":{"role":"eleve","label":"Maeva Chen · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-a507b7ce":{"role":"eleve","label":"Suzie Aubert · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-a3d2c14a":{"role":"eleve","label":"Vikram Paulo · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-4462d74b":{"role":"eleve","label":"Héloïse Paulo · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-30fa2f07":{"role":"eleve","label":"Étienne Paulo · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-994998d8":{"role":"eleve","label":"Chiara d’Orio · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-31bd5ade":{"role":"eleve","label":"Sora d’Orio · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-e31e1958":{"role":"eleve","label":"Awa d’Orio · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-b644a274":{"role":"eleve","label":"Meryem Oramé · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-9bb59b3f":{"role":"eleve","label":"Alya Oramé · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-5e05b94e":{"role":"eleve","label":"Aïdan Lebreton · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-2960d91f":{"role":"eleve","label":"Léan Doua · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-5de2f2c7":{"role":"eleve","label":"Asma Doua · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-56bfbcb0":{"role":"eleve","label":"Ismaël Lebreton · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-675978b5":{"role":"eleve","label":"Isao Doua · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-b0901c8c":{"role":"eleve","label":"Yasmine Lebreton · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-daf5c91b":{"role":"eleve","label":"Loïs Oramé · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-b35b0579":{"role":"eleve","label":"Dalia Sok · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-736e90de":{"role":"eleve","label":"Amaury Molin · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-b9fc96a3":{"role":"eleve","label":"Léandre Molin · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-cdf320cb":{"role":"eleve","label":"Noham Sok · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-d6a3d2b9":{"role":"eleve","label":"Yannis Molin · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-b172af83":{"role":"eleve","label":"Élie Sok · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-8f9d92eb":{"role":"eleve","label":"Milo Angama · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-4a8525f2":{"role":"eleve","label":"Louna Angama · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-5287408f":{"role":"eleve","label":"Sacha Angama · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-8be329e7":{"role":"eleve","label":"Sarah Onno · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-9eed0b99":{"role":"eleve","label":"Inaya Onno · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-d0ef7f98":{"role":"eleve","label":"Eva Alavoine · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-5cd88ad2":{"role":"eleve","label":"Elise Gado · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-5b8cd7ef":{"role":"eleve","label":"Amaya Alavoine · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-e071bab8":{"role":"eleve","label":"Kenji Gado · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-9651ab5d":{"role":"eleve","label":"Wassim Alavoine · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-e9004ee7":{"role":"eleve","label":"Ana Onno · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-edc266ae":{"role":"eleve","label":"Nawal Gado · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-9418c6c2":{"role":"eleve","label":"Zélie Sivane · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-dd4d8f7b":{"role":"eleve","label":"Louise Nativel · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-f7c79506":{"role":"eleve","label":"Zia Sivane · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-9f0cd58b":{"role":"eleve","label":"Enora Nativel · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-7911e155":{"role":"eleve","label":"Ishan Sivane · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-2c7b5ced":{"role":"eleve","label":"Maloya Nativel · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-91d53090":{"role":"eleve","label":"Nina Sade · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-1799e1a4":{"role":"eleve","label":"Iris Sade · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-d10c453f":{"role":"eleve","label":"Alia Sade · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-0eb2d086":{"role":"eleve","label":"Thiago Vedel · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-19b96047":{"role":"eleve","label":"Tania Vedel · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-11ddaad1":{"role":"eleve","label":"Jérémy Marot · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-642dc7aa":{"role":"eleve","label":"Lila Sow · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-02759e23":{"role":"eleve","label":"Gaël Sow · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-9eb620f5":{"role":"eleve","label":"Mathias Marot · Seconde B","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-6df6e7c3":{"role":"eleve","label":"Tilio Sow · Seconde","niveau":"seconde","foyer":true},"enfant-foyer-effectifs-3469ba53":{"role":"eleve","label":"Jade Marot · Première B","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-d9c4a083":{"role":"eleve","label":"Louka Vedel · Première","niveau":"premiere","foyer":true},"enfant-foyer-effectifs-741df2b9":{"role":"eleve","label":"Priya Perron · Terminale B","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-036de000":{"role":"eleve","label":"Esther Armel · Terminale","niveau":"terminale","foyer":true},"enfant-foyer-effectifs-49a52ea9":{"role":"eleve","label":"Élio Perron · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-307dc975":{"role":"eleve","label":"Swann Armel · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-405a15af":{"role":"eleve","label":"Iman Perron · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-ed7f2bcf":{"role":"eleve","label":"Anaëlle Armel · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-e2f931d3":{"role":"eleve","label":"Sélima Gomis · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-a5708aa9":{"role":"eleve","label":"Massin Gomis · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-22b0d49c":{"role":"eleve","label":"Nassim Gomis · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-95e6c833":{"role":"eleve","label":"Mélina Viry · 5e B","niveau":"5e","foyer":true},"enfant-foyer-effectifs-b4aaacb8":{"role":"eleve","label":"Emy Viry · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-a6567004":{"role":"eleve","label":"Soraya Bègue · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-cdcd391f":{"role":"eleve","label":"Séléna Payet · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-a936ad9c":{"role":"eleve","label":"Idriss Payet · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-93154269":{"role":"eleve","label":"Marin Bègue · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-6e0d2170":{"role":"eleve","label":"Océane Payet · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-826f890d":{"role":"eleve","label":"Léna Viry · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-dc267d4f":{"role":"eleve","label":"Amandine Bègue · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-378d2bfc":{"role":"eleve","label":"Alban Hoarau · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-3eb22600":{"role":"eleve","label":"Naomie Hoarau · 6e A","niveau":"6e","foyer":true},"enfant-foyer-effectifs-85d1c8b4":{"role":"eleve","label":"Saïd Hoarau · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-632dc366":{"role":"eleve","label":"Elina Fontaine · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-373f2d50":{"role":"eleve","label":"Maeva Techer · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-20e04e01":{"role":"eleve","label":"Noé Yung · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-d48f1c6d":{"role":"eleve","label":"Manon Techer · 3e","niveau":"3e","foyer":true},"enfant-foyer-effectifs-efcbe602":{"role":"eleve","label":"Héloïse Yung · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-2ad991b5":{"role":"eleve","label":"Étienne Fontaine · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-601e2447":{"role":"eleve","label":"Chiara Techer · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-54851b55":{"role":"eleve","label":"Sora Yung · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-5cef3e99":{"role":"eleve","label":"Awa Fontaine · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-02f4c345":{"role":"eleve","label":"Meryem Mouniama · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-27f37ad5":{"role":"eleve","label":"Alya Mouniama · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-894023bc":{"role":"eleve","label":"Aïdan Guichard · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-54ca883a":{"role":"eleve","label":"Léan Grondin · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-d99b5c72":{"role":"eleve","label":"Idriss Grondin · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-9cf7020c":{"role":"eleve","label":"Mina Guichard · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-35681ebb":{"role":"eleve","label":"Gabin Mouniama · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-ab7f4459":{"role":"eleve","label":"Adil Grondin · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-b3b083d2":{"role":"eleve","label":"Raphaël Guichard · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-6f0a304f":{"role":"eleve","label":"Zineb Kichenin · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-c62f8da3":{"role":"eleve","label":"Janelle Kichenin · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-0ee2c2b2":{"role":"eleve","label":"Léandre Lebon · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-3f6dd11c":{"role":"eleve","label":"Noham Boyer · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-2136acd0":{"role":"eleve","label":"Maeva Lebon · CP","niveau":"CP","foyer":true},"enfant-foyer-effectifs-bd394d42":{"role":"eleve","label":"Noé Boyer · CE1","niveau":"CE1","foyer":true},"enfant-foyer-effectifs-132ee66d":{"role":"eleve","label":"Manon Lebon · CE2","niveau":"CE2","foyer":true},"enfant-foyer-effectifs-fa0f18f1":{"role":"eleve","label":"Néo Boyer · CM1","niveau":"CM1","foyer":true},"enfant-foyer-effectifs-d14c9551":{"role":"eleve","label":"Matéo Kichenin · CM2","niveau":"CM2","foyer":true},"enfant-foyer-effectifs-3d4955fd":{"role":"eleve","label":"Nahel Tang · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-5e03cb35":{"role":"eleve","label":"Noor Tang · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-c47e2dc8":{"role":"eleve","label":"Céline Naze · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-02f071c6":{"role":"eleve","label":"Sohan Ah-Fat · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-15ef8300":{"role":"eleve","label":"Alya Ah-Fat · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-688a69f3":{"role":"eleve","label":"Aïdan Ramaye · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-5821e1ce":{"role":"eleve","label":"Léan Técher · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-4e168918":{"role":"eleve","label":"Asma Saminadin · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-c7d8c12f":{"role":"eleve","label":"Mina Técher · 5e A","niveau":"5e","foyer":true},"enfant-foyer-effectifs-f2d51a52":{"role":"eleve","label":"Gabin Viranin · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-450a552b":{"role":"eleve","label":"Sarah Picardo · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-53d38ed0":{"role":"eleve","label":"Inaya Amar · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-0c0c9692":{"role":"eleve","label":"Alban Rivière · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-1f0b4977":{"role":"eleve","label":"Naomie Diallo · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-084a0058":{"role":"eleve","label":"Saïd Bai · 4e D","niveau":"4e","foyer":true},"enfant-foyer-effectifs-c53ec6ab":{"role":"eleve","label":"Priya Sahabi · 4e B","niveau":"4e","foyer":true},"enfant-foyer-effectifs-999c1119":{"role":"eleve","label":"Esther Lagarde · 4e C","niveau":"4e","foyer":true},"enfant-foyer-effectifs-f7bd48b9":{"role":"eleve","label":"Suzie Singh · 4e D","niveau":"4e","foyer":true},"parent-demo-907da215-1":{"role":"parent","label":"Tianna Viry"},"parent-demo-cfa5528d-1":{"role":"parent","label":"Léan Bègue"},"parent-demo-3fc73957-1":{"role":"parent","label":"Thiago Payet"},"parent-demo-a08c5d08-1":{"role":"parent","label":"Manon Hoarau"},"parent-demo-ab986173-1":{"role":"parent","label":"Zélie Fontaine"},"parent-demo-8b24cbbb-1":{"role":"parent","label":"Gabin Techer"},"parent-demo-99c7359b-1":{"role":"parent","label":"Samuel Yung"},"parent-demo-3522f9f0-1":{"role":"parent","label":"Chiara Mouniama"},"parent-demo-1fa8f961-1":{"role":"parent","label":"Enora Guichard"},"parent-demo-c4465bd4-1":{"role":"parent","label":"Alban Grondin"},"parent-demo-bf2318de-1":{"role":"parent","label":"Elise Kichenin"},"parent-demo-b4b015f6-1":{"role":"parent","label":"Mélina Lebon"},"parent-demo-3d3f14db-1":{"role":"parent","label":"Hugo Boyer"},"parent-demo-4fd2c84b-1":{"role":"parent","label":"Priya Tang"},"parent-demo-f8429d35-1":{"role":"parent","label":"Rayan Naze"},"parent-demo-0883a67f-1":{"role":"parent","label":"Enzo Ah-Fat"},"parent-demo-a5c224aa-1":{"role":"parent","label":"Milo Ramaye"},"parent-demo-ae82b0e5-1":{"role":"parent","label":"Swann Técher"},"parent-demo-aba8a8c9-1":{"role":"parent","label":"Isao Saminadin"},"parent-demo-659e2449-1":{"role":"parent","label":"Lila Viranin"},"parent-demo-9f3be88d-1":{"role":"parent","label":"Nahel Picardo"},"parent-demo-e043fc2a-1":{"role":"parent","label":"Amir Amar"},"parent-demo-8e2eaa3f-1":{"role":"parent","label":"Zineb Rivière"},"parent-demo-8742376d-1":{"role":"parent","label":"Zohra Diallo"},"parent-demo-b62e06b2-1":{"role":"parent","label":"Meryem Bai"},"parent-demo-6918b960-1":{"role":"parent","label":"Nina Sahabi"},"parent-demo-0573e2ec-1":{"role":"parent","label":"Elina Lagarde"},"parent-demo-fd5d726e-1":{"role":"parent","label":"Wassim Singh"},"parent-demo-0f759029-1":{"role":"parent","label":"Séléna Marimoutou"},"parent-demo-15612fc9-1":{"role":"parent","label":"Cléo Folio"},"parent-demo-8106a7e0-1":{"role":"parent","label":"Vikram Moussa"},"parent-demo-dd4a1f35-1":{"role":"parent","label":"Andréa Almeida"},"parent-demo-5801cfbf-1":{"role":"parent","label":"Océane Covin"},"parent-demo-9b473675-1":{"role":"parent","label":"Sarah Raman"},"parent-demo-dd6a9c29-1":{"role":"parent","label":"Sélima Bello"},"parent-demo-bd3a2002-1":{"role":"parent","label":"Dalia Nguyen"},"parent-demo-97204240-1":{"role":"parent","label":"Tilio Ferrere"},"parent-demo-85a06b0b-1":{"role":"parent","label":"Sohan Benard"},"parent-demo-90d96ce6-1":{"role":"parent","label":"Yuna Maillot"},"parent-demo-853ec358-1":{"role":"parent","label":"Noham Cazanove"},"parent-demo-b206e1bd-1":{"role":"parent","label":"Tianna Lai"},"parent-demo-5b30343a-1":{"role":"parent","label":"Léan Chen"},"parent-demo-cb66d47e-1":{"role":"parent","label":"Thiago Aubert"},"parent-demo-58e99cd1-1":{"role":"parent","label":"Manon Paulo"},"parent-demo-c707fa39-1":{"role":"parent","label":"Zélie d’Orio"},"parent-demo-b30a3b53-1":{"role":"parent","label":"Gabin Oramé"},"parent-demo-695c6a22-1":{"role":"parent","label":"Samuel Lebreton"},"parent-demo-1adcf633-1":{"role":"parent","label":"Chiara Doua"},"parent-demo-8041169a-1":{"role":"parent","label":"Enora Sok"},"parent-demo-54c4fa34-1":{"role":"parent","label":"Alban Molin"},"parent-demo-b2412a3f-1":{"role":"parent","label":"Elise Angama"},"parent-demo-427c35b5-1":{"role":"parent","label":"Mélina Onno"},"parent-demo-1af67a1a-1":{"role":"parent","label":"Hugo Alavoine"},"parent-demo-719f6d1e-1":{"role":"parent","label":"Priya Gado"},"parent-demo-34214640-1":{"role":"parent","label":"Rayan Sivane"},"parent-demo-64732f05-1":{"role":"parent","label":"Enzo Nativel"},"parent-demo-445aac54-1":{"role":"parent","label":"Milo Sade"},"parent-demo-8a3416b2-1":{"role":"parent","label":"Swann Vedel"},"parent-demo-6ffcc5ef-1":{"role":"parent","label":"Isao Marot"},"parent-demo-00de8193-1":{"role":"parent","label":"Lila Sow"},"parent-demo-24b6d9e1-1":{"role":"parent","label":"Nahel Perron"},"parent-demo-d8b5eea1-1":{"role":"parent","label":"Amir Armel"},"parent-demo-f1227486-1":{"role":"parent","label":"Zineb Gomis"},"parent-demo-1f3a378a-1":{"role":"parent","label":"Zohra Viry"},"parent-demo-5752c47a-1":{"role":"parent","label":"Meryem Bègue"},"parent-demo-13457b8c-1":{"role":"parent","label":"Nina Payet"},"parent-demo-49dadd24-1":{"role":"parent","label":"Elina Hoarau"},"parent-demo-ad3452a2-1":{"role":"parent","label":"Wassim Fontaine"},"parent-demo-0d305215-1":{"role":"parent","label":"Séléna Techer"},"parent-demo-7d432f1a-1":{"role":"parent","label":"Cléo Yung"},"parent-demo-47141313-1":{"role":"parent","label":"Vikram Mouniama"},"parent-demo-b8b99ded-1":{"role":"parent","label":"Andréa Guichard"},"parent-demo-8667b4ec-1":{"role":"parent","label":"Océane Grondin"},"parent-demo-bb2737fc-1":{"role":"parent","label":"Sarah Kichenin"},"parent-demo-5f7cefaa-1":{"role":"parent","label":"Sélima Lebon"},"parent-demo-7515821c-1":{"role":"parent","label":"Dalia Boyer"},"parent-demo-595efe04-1":{"role":"parent","label":"Tilio Tang"},"parent-demo-e6464173-1":{"role":"parent","label":"Sohan Naze"},"parent-demo-a6e57d84-1":{"role":"parent","label":"Yuna Ah-Fat"},"parent-demo-beae6452-1":{"role":"parent","label":"Noham Ramaye"},"parent-demo-6288b1e2-1":{"role":"parent","label":"Tianna Técher"},"parent-demo-eda3b3d7-1":{"role":"parent","label":"Léan Saminadin"},"parent-demo-6c7512e1-1":{"role":"parent","label":"Thiago Viranin"},"parent-demo-b77fc9d9-1":{"role":"parent","label":"Manon Picardo"},"parent-demo-2c8fdb71-1":{"role":"parent","label":"Zélie Amar"},"parent-demo-df2d2ca9-1":{"role":"parent","label":"Gabin Rivière"},"parent-demo-185876dc-1":{"role":"parent","label":"Samuel Diallo"},"parent-demo-723850b7-1":{"role":"parent","label":"Chiara Bai"},"parent-demo-3cad68ee-1":{"role":"parent","label":"Enora Sahabi"},"parent-demo-4192deb7-1":{"role":"parent","label":"Alban Lagarde"},"parent-demo-fc433c7f-1":{"role":"parent","label":"Elise Singh"},"enfant-foyer-svt-3eb-1":{"role":"eleve","label":"Inès Valombre · 3e B","niveau":"3e","foyer":true},"parent-demo-svt-3eb-1":{"role":"parent","label":"Parent Valombre"},"enfant-foyer-svt-3eb-2":{"role":"eleve","label":"Sami Belazur · 3e B","niveau":"3e","foyer":true},"parent-demo-svt-3eb-2":{"role":"parent","label":"Parent Belazur"},"enfant-foyer-svt-3eb-3":{"role":"eleve","label":"Maïa Célérive · 3e B","niveau":"3e","foyer":true},"parent-demo-svt-3eb-3":{"role":"parent","label":"Parent Célérive"},"enfant-foyer-svt-3eb-4":{"role":"eleve","label":"Yanis Lysand · 3e B","niveau":"3e","foyer":true},"parent-demo-svt-3eb-4":{"role":"parent","label":"Parent Lysand"},"enfant-foyer-svt-3eb-5":{"role":"eleve","label":"Lina Portelune · 3e B","niveau":"3e","foyer":true},"parent-demo-svt-3eb-5":{"role":"parent","label":"Parent Portelune"},"enfant-foyer-svt-3eb-6":{"role":"eleve","label":"Naël Clairval · 3e B","niveau":"3e","foyer":true},"parent-demo-svt-3eb-6":{"role":"parent","label":"Parent Clairval"},"enfant-foyer-svt-3eb-7":{"role":"eleve","label":"Salomé Boisvert · 3e B","niveau":"3e","foyer":true},"parent-demo-svt-3eb-7":{"role":"parent","label":"Parent Boisvert"},"enfant-foyer-svt-3eb-8":{"role":"eleve","label":"Ilyes Raveline · 3e B","niveau":"3e","foyer":true},"parent-demo-svt-3eb-8":{"role":"parent","label":"Parent Raveline"},"enfant-foyer-lou-rivemer":{"role":"eleve","label":"Lou Rivemer · 3e B","niveau":"3e","foyer":true},"parent-demo-a2ece1d4-1":{"role":"parent","label":"Camille Rivemer"},...{"prof-6e-a-francais":{"label":"Mila Sablefeuille · Français","role":"prof","niveau":"6e"},"prof-6e-a-histoire":{"label":"Rami Ventecime · Histoire-géographie / EMC","role":"prof","niveau":"6e"},"prof-6e-a-anglais":{"label":"Léna Brumeverte · Anglais","role":"prof","niveau":"6e"},"prof-6e-a-arts-plastiques":{"label":"Nora Corailune · Arts plastiques","role":"prof","niveau":"6e"},"prof-6e-a-musique":{"label":"Idriss Melodune · Éducation musicale","role":"prof","niveau":"6e"},"prof-6e-a-eps":{"label":"Jade Rivegrès · EPS","role":"prof","niveau":"6e"},"prof-6e-a-svt":{"label":"Sami Boisroche · SVT · Sciences en 6e","role":"prof","niveau":"6e"},"prof-6e-a-physique-chimie":{"label":"Éva Claircendre · Physique-chimie · Sciences en 6e","role":"prof","niveau":"6e"}},...{"fe-maya-p":{"role":"parent","label":"Maya Rivemer · Parent","dual":true},"fe-maya-t":{"role":"prof","label":"Maya Rivemer · Enseignant","dual":true},"fe-salome-p":{"role":"parent","label":"Salomé Passebois · Parent","dual":true},"fe-salome-t":{"role":"prof","label":"Salomé Passebois · Enseignant","dual":true},"fe-yanis-p":{"role":"parent","label":"Yanis Passebois · Parent","dual":true},"fe-yanis-t":{"role":"prof","label":"Yanis Passebois · Enseignant","dual":true},"fe-zoe-p":{"role":"parent","label":"Zoé Clairorme · Parent","dual":true},"fe-zoe-t":{"role":"prof","label":"Zoé Clairorme · Enseignant","dual":true},"fe-amir":{"role":"parent","label":"Amir Clairorme"},"fe-ilona":{"role":"prof","label":"Ilona Ormebrume"},"fe-nino":{"role":"eleve","label":"Nino Rivemer · 5e","niveau":"5e"},"fe-celia":{"role":"eleve","label":"Célia Vanelune · 5e","niveau":"5e","classOnly":true},"fe-ilan":{"role":"eleve","label":"Ilan Passebois · 5e","niveau":"5e"},"fe-eliott":{"role":"eleve","label":"Eliott Sablive · 4e","niveau":"4e","classOnly":true},"fe-lina":{"role":"eleve","label":"Lina Clairorme · 4e","niveau":"4e"},"fe-ambre":{"role":"eleve","label":"Ambre Nérivage · 4e","niveau":"4e","classOnly":true}},...{"mix-camille-p":{"role":"parent","label":"Camille Rochesaule · Parent","dual":true},"mix-camille-t":{"role":"prof","label":"Camille Rochesaule · Enseignant","dual":true},"mix-morgan-p":{"role":"parent","label":"Morgan Auberive · Parent","dual":true},"mix-morgan-t":{"role":"prof","label":"Morgan Auberive · Enseignant","dual":true},"mix-sacha":{"role":"parent","label":"Sacha Boisambre"},"mix-dorian":{"role":"prof","label":"Dorian Nacreval"},"mix-ana":{"label":"Ana Rochesaule · 5e","role":"eleve","niveau":"5e"},"mix-noa":{"label":"Noa Auberive · 5e","role":"eleve","niveau":"5e"},"mix-eden":{"label":"Éden Boisambre · 5e","role":"eleve","niveau":"5e"},"mix-milo":{"label":"Milo Rochesaule · 5e","role":"eleve","niveau":"5e"}},...{"solo-gratuit":{"role":"solo","label":"Solo témoin Gratuit"}},...{"parent-foyer-a":{"role":"parent","label":"Nadia Pollenrive","foyer":true},"parent-foyer-b":{"role":"parent","label":"Thomas Pollenrive","foyer":true,"coparent":true},"enfant-foyer-elo":{"role":"eleve","label":"Éloi Pollenrive · 5e","niveau":"5e"},"enfant-foyer-claire":{"role":"eleve","label":"Claire Pollenrive · 3e B","niveau":"3e","foyer":true},"eleve-effectif-2c9060d2-3":{"role":"eleve","label":"Aliya · 3e A","niveau":"3e","classOnly":true},"eleve-effectif-2c9060d2-4":{"role":"eleve","label":"Roxane · 3e A","niveau":"3e","classOnly":true},"eleve-effectif-2c9060d2-5":{"role":"eleve","label":"Victor Nair · 3e A","niveau":"3e","foyer":true},"eleve-effectif-2c9060d2-6":{"role":"eleve","label":"Énora · 3e A","niveau":"3e","classOnly":true},"eleve-effectif-2c9060d2-7":{"role":"eleve","label":"Kayden Nadar · 3e A","niveau":"3e","foyer":true},"eleve-effectif-2c9060d2-8":{"role":"eleve","label":"Amandine Moussajee · 3e A","niveau":"3e","foyer":true},"eleve-effectif-16b8127c-2":{"role":"eleve","label":"Marius · 4e A","niveau":"4e","classOnly":true},"eleve-effectif-16b8127c-3":{"role":"eleve","label":"Liyana Liang · 4e A","niveau":"4e","foyer":true},"eleve-effectif-16b8127c-4":{"role":"eleve","label":"Tiago · 4e A","niveau":"4e","classOnly":true},"eleve-effectif-16b8127c-5":{"role":"eleve","label":"Océane · 4e A","niveau":"4e","classOnly":true},"eleve-effectif-16b8127c-6":{"role":"eleve","label":"Rayan · 4e A","niveau":"4e","classOnly":true},"eleve-effectif-16b8127c-7":{"role":"eleve","label":"Zélie Marin · 4e A","niveau":"4e","foyer":true},"eleve-effectif-16b8127c-8":{"role":"eleve","label":"Bastien · 4e A","niveau":"4e","classOnly":true},"eleve-effectif-f749a283-4":{"role":"eleve","label":"Ilona · 4e B","niveau":"4e","classOnly":true},"eleve-effectif-f749a283-5":{"role":"eleve","label":"Yara · 4e B","niveau":"4e","classOnly":true},"eleve-effectif-f749a283-6":{"role":"eleve","label":"Liam · 4e B","niveau":"4e","classOnly":true},"eleve-effectif-f749a283-7":{"role":"eleve","label":"Dahlia · 4e B","niveau":"4e","classOnly":true},"eleve-effectif-f749a283-8":{"role":"eleve","label":"Antonin · 4e B","niveau":"4e","classOnly":true},"eleve-effectif-5544553d-2":{"role":"eleve","label":"Sélène Anselme · 5e B","niveau":"5e","foyer":true},"eleve-effectif-5544553d-3":{"role":"eleve","label":"Aurore Ferreira · 5e B","niveau":"5e","foyer":true},"eleve-effectif-5544553d-4":{"role":"eleve","label":"Dorian · 5e B","niveau":"5e","classOnly":true},"eleve-effectif-5544553d-5":{"role":"eleve","label":"Léonie Ramos · 5e B","niveau":"5e","foyer":true},"eleve-effectif-5544553d-6":{"role":"eleve","label":"Milan Ibrahim · 5e B","niveau":"5e","foyer":true},"eleve-effectif-5544553d-7":{"role":"eleve","label":"Éva · 5e B","niveau":"5e","classOnly":true},"eleve-effectif-5544553d-8":{"role":"eleve","label":"Sami González · 5e B","niveau":"5e","foyer":true},"eleve-effectif-a250653e-3":{"role":"eleve","label":"Manel · 5e A","niveau":"5e","classOnly":true},"eleve-effectif-a250653e-4":{"role":"eleve","label":"Ayden · 5e A","niveau":"5e","classOnly":true},"eleve-effectif-a250653e-5":{"role":"eleve","label":"Alix · 5e A","niveau":"5e","classOnly":true},"eleve-effectif-a250653e-6":{"role":"eleve","label":"Saël · 5e A","niveau":"5e","classOnly":true},"eleve-effectif-a250653e-7":{"role":"eleve","label":"Élina · 5e A","niveau":"5e","classOnly":true},"eleve-effectif-a250653e-8":{"role":"eleve","label":"Lyana Moussa · 5e A","niveau":"5e","foyer":true},"eleve-effectif-d4bf2f33-3":{"role":"eleve","label":"Corentin · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-d4bf2f33-4":{"role":"eleve","label":"Elsa · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-d4bf2f33-5":{"role":"eleve","label":"Anis · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-d4bf2f33-6":{"role":"eleve","label":"Iris · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-d4bf2f33-7":{"role":"eleve","label":"Léo · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-d4bf2f33-8":{"role":"eleve","label":"Jeanne · 6e A","niveau":"6e","classOnly":true},"eleve-effectif-12c91f4c-3":{"role":"eleve","label":"Alana · Première B","niveau":"Première","classOnly":true},"eleve-effectif-12c91f4c-4":{"role":"eleve","label":"Younes · Première B","niveau":"Première","classOnly":true},"eleve-effectif-12c91f4c-5":{"role":"eleve","label":"Aya · Première B","niveau":"Première","classOnly":true},"eleve-effectif-12c91f4c-6":{"role":"eleve","label":"Clara · Première B","niveau":"Première","classOnly":true},"eleve-effectif-12c91f4c-7":{"role":"eleve","label":"Liv · Première B","niveau":"Première","classOnly":true},"eleve-effectif-12c91f4c-8":{"role":"eleve","label":"Naël · Première B","niveau":"Première","classOnly":true},"eleve-effectif-5af11f7a-6":{"role":"eleve","label":"Élise · Première A","niveau":"Première","classOnly":true},"eleve-effectif-5af11f7a-7":{"role":"eleve","label":"Noémie · Première A","niveau":"Première","classOnly":true},"eleve-effectif-5af11f7a-8":{"role":"eleve","label":"Paco · Première A","niveau":"Première","classOnly":true},"eleve-effectif-606045e5-3":{"role":"eleve","label":"Elisa · Seconde B","niveau":"Seconde","classOnly":true},"eleve-effectif-606045e5-4":{"role":"eleve","label":"Zayn Andriamanga · Seconde B","niveau":"Seconde","foyer":true},"eleve-effectif-606045e5-5":{"role":"eleve","label":"Maya · Seconde B","niveau":"Seconde","classOnly":true},"eleve-effectif-606045e5-6":{"role":"eleve","label":"Charlie · Seconde B","niveau":"Seconde","classOnly":true},"eleve-effectif-606045e5-7":{"role":"eleve","label":"Elsaïm · Seconde B","niveau":"Seconde","classOnly":true},"eleve-effectif-606045e5-8":{"role":"eleve","label":"Cassandre · Seconde B","niveau":"Seconde","classOnly":true},"eleve-effectif-0f59b9dd-6":{"role":"eleve","label":"Maélys · Seconde A","niveau":"Seconde","classOnly":true},"eleve-effectif-0f59b9dd-7":{"role":"eleve","label":"Chloé · Seconde A","niveau":"Seconde","classOnly":true},"eleve-effectif-0f59b9dd-8":{"role":"eleve","label":"Lino · Seconde A","niveau":"Seconde","classOnly":true},"eleve-effectif-ba67845c-3":{"role":"eleve","label":"Flora · Terminale B","niveau":"Terminale","classOnly":true},"eleve-effectif-ba67845c-4":{"role":"eleve","label":"Anaya · Terminale B","niveau":"Terminale","classOnly":true},"eleve-effectif-ba67845c-5":{"role":"eleve","label":"Séraphin Andriamanga · Terminale B","niveau":"Terminale","foyer":true},"eleve-effectif-ba67845c-6":{"role":"eleve","label":"Iona · Terminale B","niveau":"Terminale","classOnly":true},"eleve-effectif-ba67845c-7":{"role":"eleve","label":"Sevan · Terminale B","niveau":"Terminale","classOnly":true},"eleve-effectif-ba67845c-8":{"role":"eleve","label":"Elya · Terminale B","niveau":"Terminale","classOnly":true},"eleve-effectif-bbf5c178-5":{"role":"eleve","label":"Lison · Terminale A","niveau":"Terminale","classOnly":true},"eleve-effectif-bbf5c178-6":{"role":"eleve","label":"Maé · Terminale A","niveau":"Terminale","classOnly":true},"eleve-effectif-bbf5c178-7":{"role":"eleve","label":"Malo · Terminale A","niveau":"Terminale","classOnly":true},"eleve-effectif-bbf5c178-8":{"role":"eleve","label":"Lena · Terminale A","niveau":"Terminale","classOnly":true}},...{"eleve-extension-6e-a-1":{"role":"eleve","label":"Mina · 6e A","niveau":"6e","classOnly":true},"eleve-extension-6e-a-2":{"role":"eleve","label":"Jules · 6e A","niveau":"6e","classOnly":true},"eleve-extension-5e-a-1":{"role":"eleve","label":"Inès · 5e A","niveau":"5e","classOnly":true},"eleve-extension-5e-b-1":{"role":"eleve","label":"Sacha · 5e B","niveau":"5e","classOnly":true},"eleve-extension-4e-b-1":{"role":"eleve","label":"Yasmine Chan · 4e B","niveau":"4e","foyer":true},"eleve-extension-4e-b-2":{"role":"eleve","label":"Eden Robert · 4e B","niveau":"4e","foyer":true},"eleve-extension-3e-a-1":{"role":"eleve","label":"Milo Marin · 3e A","niveau":"3e","foyer":true},"eleve-extension-seconde-a-1":{"role":"eleve","label":"Nora · Seconde A","niveau":"Seconde","classOnly":true},"eleve-extension-seconde-a-2":{"role":"eleve","label":"Ilyan · Seconde A","niveau":"Seconde","classOnly":true},"eleve-extension-seconde-a-3":{"role":"eleve","label":"Salomé · Seconde A","niveau":"Seconde","classOnly":true},"eleve-extension-seconde-b-1":{"role":"eleve","label":"Isaac · Seconde B","niveau":"Seconde","classOnly":true},"eleve-extension-seconde-b-2":{"role":"eleve","label":"Zoé · Seconde B","niveau":"Seconde","classOnly":true},"eleve-extension-premiere-a-1":{"role":"eleve","label":"Livia · Première A","niveau":"Première","classOnly":true},"eleve-extension-premiere-a-2":{"role":"eleve","label":"Adem · Première A","niveau":"Première","classOnly":true},"eleve-extension-premiere-a-3":{"role":"eleve","label":"Axelle · Première A","niveau":"Première","classOnly":true},"eleve-extension-premiere-b-1":{"role":"eleve","label":"Elias · Première B","niveau":"Première","classOnly":true},"eleve-extension-premiere-b-2":{"role":"eleve","label":"Tess · Première B","niveau":"Première","classOnly":true},"eleve-extension-terminale-a-1":{"role":"eleve","label":"Maëlle · Terminale A","niveau":"Terminale","classOnly":true},"eleve-extension-terminale-a-2":{"role":"eleve","label":"Gabriel · Terminale A","niveau":"Terminale","classOnly":true},"eleve-extension-terminale-b-1":{"role":"eleve","label":"Sara · Terminale B","niveau":"Terminale","classOnly":true},"eleve-extension-terminale-b-2":{"role":"eleve","label":"Nils · Terminale B","niveau":"Terminale","classOnly":true}},...{"parent-prof-p":{"role":"parent","label":"Parent et Professeur · Famille","dual":true},"parent-prof-t":{"role":"prof","label":"Parent et Professeur · Enseigner","dual":true},"solo-base":{"role":"solo","label":"Solo sans IA · Robin"},"solo-ia":{"role":"solo","label":"Solo avec IA · Alex"},"enfant-mix-famille":{"role":"eleve","label":"Maë · Foyer Parent + Enseignant","niveau":"5e"},"eleve-mix-classe":{"role":"eleve","label":"Lou · Classe du double profil","niveau":"4e","classOnly":true}},enfant:{role:"eleve",label:"Enfant-élève"},parent:{role:"parent",label:"Parent"},professeur:{role:"prof",label:"Professeur"},solo:{role:"solo",label:"Solo"},"enfant-lina":{role:"eleve",label:"Lina · 5e",niveau:"5e"},"enfant-noe":{role:"eleve",label:"Noé · 4e",niveau:"4e"},"prof-soutien":{role:"prof",label:"Professeur de soutien"},...{"eleve-cp-1":{"role":"eleve","label":"Anouk · CP","classOnly":true,"niveau":"CP"},"eleve-cp-2":{"role":"eleve","label":"Samy · CP","classOnly":true,"niveau":"CP"},"eleve-ce1-1":{"role":"eleve","label":"Iris · CE1","classOnly":true,"niveau":"CE1"},"eleve-ce1-2":{"role":"eleve","label":"Nino · CE1","classOnly":true,"niveau":"CE1"},"eleve-ce2-1":{"role":"eleve","label":"Maya · CE2","classOnly":true,"niveau":"CE2"},"eleve-ce2-2":{"role":"eleve","label":"Elio · CE2","classOnly":true,"niveau":"CE2"},"eleve-cm1-1":{"role":"eleve","label":"Nina Aden · CM1","niveau":"CM1","foyer":true},"eleve-cm1-2":{"role":"eleve","label":"Téo Liang · CM1","niveau":"CM1","foyer":true},"eleve-cm2-1":{"role":"eleve","label":"Lola · CM2","classOnly":true,"niveau":"CM2"},"eleve-cm2-2":{"role":"eleve","label":"Yanis · CM2","classOnly":true,"niveau":"CM2"},"prof-cp":{"role":"prof","label":"Professeur de CP · Primaire"},"prof-ce1":{"role":"prof","label":"Professeur de CE1 · Primaire"},"prof-ce2":{"role":"prof","label":"Professeur de CE2 · Primaire"},"prof-cm1":{"role":"prof","label":"Professeur de CM1 · Primaire"},"prof-cm2":{"role":"prof","label":"Professeur de CM2 · Primaire"},"prof-college-francais":{"role":"prof","label":"Français · Collège"},"prof-college-histoire-geo":{"role":"prof","label":"Histoire-géo · Collège"},"prof-college-anglais":{"role":"prof","label":"Anglais · Collège"},"prof-college-svt":{"role":"prof","label":"SVT · Collège"},"prof-college-physique-chimie":{"role":"prof","label":"Physique-chimie · Collège"},"prof-college-technologie":{"role":"prof","label":"Technologie · Collège"},"prof-college-arts":{"role":"prof","label":"Arts plastiques · Collège"},"prof-college-eps":{"role":"prof","label":"EPS · Collège"},"eleve-seconde-1":{"role":"eleve","label":"Aïna · Seconde","classOnly":true,"niveau":"Seconde"},"eleve-seconde-2":{"role":"eleve","label":"Malik · Seconde","classOnly":true,"niveau":"Seconde"},"eleve-premiere-1":{"role":"eleve","label":"Sofia · Première","classOnly":true,"niveau":"Première"},"eleve-premiere-2":{"role":"eleve","label":"Noam · Première","classOnly":true,"niveau":"Première"},"eleve-terminale-1":{"role":"eleve","label":"Léa · Terminale","classOnly":true,"niveau":"Terminale"},"eleve-terminale-2":{"role":"eleve","label":"Ismaël · Terminale","classOnly":true,"niveau":"Terminale"},"prof-lycee-maths":{"role":"prof","label":"Maths · Lycée"},"prof-lycee-francais":{"role":"prof","label":"Français · Lycée"},"prof-lycee-histoire-geo":{"role":"prof","label":"Histoire-géo · Lycée"},"prof-lycee-anglais":{"role":"prof","label":"Anglais · Lycée"},"prof-lycee-svt":{"role":"prof","label":"SVT · Lycée"},"prof-lycee-physique-chimie":{"role":"prof","label":"Physique-chimie · Lycée"},"prof-lycee-ses":{"role":"prof","label":"SES · Lycée"},"prof-lycee-philosophie":{"role":"prof","label":"Philosophie · Lycée"}}};Object.assign(personas,{"parent":{"role":"parent","label":"Parent 1"},"parent-foyer-generique-2":{"role":"parent","label":"Parent 2","coparent":true},"enfant":{"role":"eleve","label":"Enfant 1 · 3e","niveau":"3e","foyer":true},"enfant-noe":{"role":"eleve","label":"Enfant 2 · 4e","niveau":"4e","foyer":true},"enfant-lina":{"role":"eleve","label":"Enfant 3 · 5e","niveau":"5e","foyer":true},"eleve-extension-6e-a-1":{"role":"eleve","label":"Enfant 4 · 6e A","niveau":"6e","foyer":true}});(()=>{const d={"students":[["fe-eliott","00a14865-f9f1-4b2f-a6ee-c8b7645e01b9","Eliott Sablive M'Baye","M'Baye","4e"],["eleve-effectif-16b8127c-2","01adbf79-ca26-4659-a5cb-dfda4716f407","Marius N'Goma","N'Goma","4e"],["eleve-extension-seconde-b-2","0504d0e7-5bbd-4209-aed5-4af965f1d2e2","Zoé Haddad","Haddad","seconde"],["eleve-effectif-16b8127c-5","0549fa55-a40e-4d6d-a51e-a0ffe2798edf","Océane Anselme","Anselme","4e"],["eleve-effectif-2c9060d2-8","06596bf0-2334-4201-a018-569424a2e649","Amandine Moussajee","Moussajee","3e"],["eleve-effectif-ba67845c-3","06b2e451-7696-4905-a7be-0f6ef6a2f65e","Flora Ah-Kiem","Ah-Kiem","terminale"],["eleve-extension-premiere-a-3","0bde1111-096c-4624-ae4c-1cabad3c4ae5","Axelle Payet","Payet","premiere"],["eleve-mix-classe","0e2abbc4-d50f-49df-ae4b-bf216bcfe837","Lou Dorval","Dorval","4e"],["eleve-seconde-1","1013ee01-a3cc-457d-ac9d-e846811ddcb8","Aïna Boyer","Boyer","seconde"],["eleve-effectif-12c91f4c-6","10977b8d-37da-4572-a8f6-a17e432601e1","Clara Martins","Martins","premiere"],["eleve-terminale-1","10b16324-cb52-45b2-a30f-f6d0efbc1bed","Léa Mariani","Mariani","terminale"],["eleve-effectif-2c9060d2-5","149b3666-60cf-4264-a179-201614cae23f","Victor Nair","Nair","3e"],["enfant-lina","186167bc-db9b-4c3c-946e-6f7b9f272b2c","Enfant 3","Parent","5e"],["eleve-effectif-606045e5-5","18beb045-1d8f-4d2e-a125-8d7101d4f3ec","Maya Valmont","Valmont","seconde"],["eleve-effectif-a250653e-5","1cdaacbc-a5d5-4807-a5d3-8ecf0b328a8c","Alix Barrett-Barrett","Barrett-Barrett","5e"],["eleve-ce1-2","1fd3e5f5-480d-4966-ac60-9552ae5b3489","Nino Haddad","Haddad","CE1"],["eleve-effectif-16b8127c-7","2014afbe-2ca1-46d8-aac2-81d9cc069484","Zélie Marin","Marin","4e"],["eleve-effectif-a250653e-8","24b073de-47bd-4cab-a2de-0a8bd17cf944","Lyana Moussa","Moussa","5e"],["eleve-effectif-a250653e-4","27b3f5ea-6545-4d63-a6c6-78eabe1e1ec0","Ayden Meriç","Meriç","5e"],["fe-ilan","289e4cd9-e986-44a6-a196-6e5ea03bef6a","Ilan Passebois","Passebois","5e"],["eleve-terminale-2","2a424891-eedb-4c76-ad84-d55ea8446d21","Ismaël Ferreira","Ferreira","terminale"],["eleve-effectif-16b8127c-8","30c2747b-9252-4225-a60d-aeb5fa3a098f","Bastien Barrett-Leong","Barrett-Leong","4e"],["eleve-effectif-ba67845c-7","33340c98-0ba7-4eb3-ab57-b845ae0089ef","Sevan Robert","Robert","terminale"],["eleve-cp-1","35371b9d-38f6-48ee-a418-865e98f04a27","Anouk Cissé","Cissé","CP"],["eleve-effectif-bbf5c178-8","35600aba-514c-4522-ac5c-627a5c73dc90","Lena Chan","Chan","terminale"],["eleve-extension-4e-b-2","36598891-a7f6-4020-a442-f971ce8361e2","Eden Robert","Robert","4e"],["eleve-effectif-5af11f7a-8","3a956659-09b7-42af-a7a8-f9ea6a0a0fe4","Paco Patel","Patel","premiere"],["eleve-effectif-5544553d-3","3e5f38f6-5f7a-4417-aed8-4c8092231179","Aurore Ferreira","Ferreira","5e"],["eleve-effectif-5af11f7a-7","41d06f51-c694-40fc-a4b9-6a5a8bf6068d","Noémie Okafor","Okafor","premiere"],["enfant","448e726d-4c48-450e-ba67-86d5422472a1","Enfant 1","Parent","3e"],["eleve-effectif-bbf5c178-6","458d2235-9231-428b-a4a2-6851acb5d545","Maé Roy","Roy","terminale"],["eleve-effectif-f749a283-4","489fbdfa-cb97-4fd6-adb3-f2ff1e824f0c","Ilona Morel","Morel","4e"],["eleve-extension-terminale-b-1","4a1c074b-ab0f-4e22-a869-83218420bed0","Sara Diallo","Diallo","terminale"],["mix-eden","4a84dca9-a6a9-4173-a032-d65802582114","Éden Boisambre","Boisambre","5e"],["eleve-effectif-12c91f4c-7","511143e8-acc1-4f6e-a636-ab67921edc61","Liv Rahmani","Rahmani","premiere"],["eleve-extension-6e-a-2","5263ef8e-3b00-46b8-a3bc-bc81ed276776","Jules Suzuki","Suzuki","6e"],["eleve-premiere-2","530f1c20-7d1f-4146-a3c9-71885c69f3a9","Noam Kouadio","Kouadio","premiere"],["eleve-effectif-bbf5c178-5","54440b16-28f0-4d31-aba2-1633b8b3f398","Lison Leong","Leong","terminale"],["eleve-effectif-606045e5-4","56b681fd-0f96-42c9-a2be-ccbfe447b4af","Zayn Andriamanga","Andriamanga","seconde"],["eleve-effectif-2c9060d2-7","58b9b475-b9e8-4a89-a333-48f84b81e047","Kayden Nadar","Nadar","3e"],["eleve-extension-seconde-a-1","5c85c7d0-c60e-4262-a702-2a45dc5a823c","Nora Velayoudom","Velayoudom","seconde"],["eleve-ce1-1","5d063f87-510b-4e0e-a978-819366ec18b4","Iris Rivière","Rivière","CE1"],["eleve-cm1-2","6084bcbf-df79-4d3b-a096-0c09ed4c956c","Téo Liang","Liang","CM1"],["eleve-ce2-2","661c5d59-5dd8-4962-a278-e75446780961","Elio Patel","Patel","CE2"],["eleve-extension-terminale-b-2","6730545e-8453-4a76-afbc-3a712c55a4eb","Nils Hafiz","Hafiz","terminale"],["mix-milo","675528ea-329a-4b38-a3bb-ee2bdd60666f","Milo Rochesaule","Rochesaule","5e"],["eleve-effectif-ba67845c-6","6781937d-b1fd-403d-a18b-4eb678428604","Iona Cissé","Cissé","terminale"],["eleve-effectif-2c9060d2-4","68ab91ec-08b6-4f55-a8fd-dea5155177e8","Roxane Salim","Salim","3e"],["eleve-effectif-d4bf2f33-6","6c1740df-b334-4c8c-a5a7-732c34f92098","Iris Bachelier","Bachelier","6e"],["eleve-premiere-1","6d3ec102-bf4e-4bde-a60e-a609673481e0","Sofia Mendez","Mendez","premiere"],["mix-noa","6e3233ab-8026-4b0d-a1f5-b298cfea9acc","Noa Auberive","Auberive","5e"],["eleve-effectif-5544553d-2","74117dd9-8a63-473a-aa89-63f7000356f6","Sélène Anselme","Anselme","5e"],["enfant-mix-famille","776f122f-0e2e-4b08-acf0-63a6dfb7b758","Maë Srinivasan","Srinivasan","5e"],["eleve-effectif-d4bf2f33-5","7776b121-1758-4b45-a3b3-321d572161d9","Anis Barrett","Barrett","6e"],["enfant-noe","78781334-4646-4494-9948-890dbff4505a","Enfant 2","Parent","4e"],["eleve-effectif-5544553d-7","79bcf7f9-8d4a-4458-a157-d5e28118fc84","Éva Daoud","Daoud","5e"],["eleve-effectif-bbf5c178-7","7a4454b6-c3b6-48b6-ac56-3e4054093f8b","Malo Tung","Tung","terminale"],["eleve-extension-premiere-a-2","8041fa9a-9cbf-4b33-ad50-83cfd1ab2c29","Adem Leong","Leong","premiere"],["eleve-cm2-2","81d09c04-4e19-4fc5-a7ae-f987f0b6ecbf","Yanis Nkomo","Nkomo","CM2"],["eleve-effectif-ba67845c-4","823cb6b2-ac3c-4e9a-a5a6-e496b4a34328","Anaya Vo","Vo","terminale"],["eleve-effectif-606045e5-6","8625c03a-55f8-41cc-a150-0f8439a08fa7","Charlie El Mansouri","El Mansouri","seconde"],["eleve-effectif-f749a283-6","8c626ad7-a2e4-482c-a2d9-92623a6fbfea","Liam Lavergne","Lavergne","4e"],["fe-nino","8c981cbf-6468-4098-a9ae-344640b32718","Nino Rivemer","Rivemer","5e"],["eleve-effectif-2c9060d2-6","8d0986f7-f8b9-4550-a2fa-89dacc752484","Énora Sow","Sow","3e"],["eleve-effectif-12c91f4c-3","8f1bfd8b-3108-4e8d-abe0-4cf845287e15","Alana Chan","Chan","premiere"],["eleve-effectif-12c91f4c-4","8f831e0e-9148-4526-afb0-4e9db6607f33","Younes Cherif","Cherif","premiere"],["eleve-effectif-0f59b9dd-6","903bacb7-1ad5-400c-a397-672a37e78b62","Maélys Laurent","Laurent","seconde"],["eleve-effectif-5544553d-6","9180413d-11d5-4f0e-a297-dcba9eb29b3f","Milan Ibrahim","Ibrahim","5e"],["fe-ambre","918f8d22-25a6-45e9-a019-fd373aeecb91","Ambre Nérivage Bachelier","Bachelier","4e"],["eleve-effectif-16b8127c-6","92c89592-6cd1-49d4-a502-6fe6a7cd330a","Rayan Boukari-Boukari","Boukari-Boukari","4e"],["eleve-effectif-a250653e-3","963fc66a-2fe6-4843-ad66-dc696f87262e","Manel Teixeira","Teixeira","5e"],["eleve-effectif-0f59b9dd-7","97a2ab8a-2bc9-45db-ac7c-bf91433be1d9","Chloé Bensaïd","Bensaïd","seconde"],["eleve-effectif-5544553d-4","98ce6e24-f4c7-404f-a618-0f734fcbc439","Dorian Konaté","Konaté","5e"],["fe-celia","9b0ab0b5-1e85-4b94-a0bd-89ce71ed2133","Célia Vanelune Tung","Tung","5e"],["eleve-effectif-d4bf2f33-7","a016f2de-986e-445d-afbb-305d4059f88b","Léo Nguyen","Nguyen","6e"],["eleve-extension-4e-b-1","a0655f76-4ef5-4314-a1e7-7d45bf0d9f11","Yasmine Chan","Chan","4e"],["eleve-effectif-0f59b9dd-8","a17225f5-88bb-4685-a25a-e3635b017ed5","Lino González","González","seconde"],["eleve-effectif-5544553d-5","a5affded-05c9-47ac-a4fe-df30ff2ce39d","Léonie Ramos","Ramos","5e"],["eleve-effectif-d4bf2f33-4","a5d54e20-5665-45bc-a022-0cefa6ae4c64","Elsa Payet","Payet","6e"],["eleve-effectif-a250653e-7","a8969167-6fca-4cda-a0c1-f7c566c5a7f8","Élina Samson","Samson","5e"],["eleve-effectif-12c91f4c-8","a90ab78c-6a1a-4b96-a1a5-979a2acd103d","Naël M'Baye","M'Baye","premiere"],["eleve-extension-premiere-a-1","aadf8ddb-7953-40a2-a4e6-e6dd473b1804","Livia Ramassamy","Ramassamy","premiere"],["eleve-effectif-ba67845c-8","abed3889-2e94-4dc0-a86f-86442648eaea","Elya Anselme","Anselme","terminale"],["eleve-extension-premiere-b-2","ad499e9e-7cad-47de-a495-46f53d61a622","Tess Ferreira","Ferreira","premiere"],["eleve-extension-premiere-b-1","b2c78bbe-6ef8-4463-a01a-b7a48fd3f886","Elias George","George","premiere"],["eleve-effectif-606045e5-7","b3df66bc-8095-498b-ab7e-651b53d7977b","Elsaïm Santos","Santos","seconde"],["eleve-effectif-606045e5-3","b88f8876-ad02-4e4b-a293-8efdfb56fbb6","Elisa Delaunay","Delaunay","seconde"],["eleve-cm2-1","b9216715-e3aa-4985-a637-c18460cbd4e0","Lola Lebreton","Lebreton","CM2"],["eleve-effectif-d4bf2f33-3","bbb74d93-9154-4e42-a786-4c10bcd3d175","Corentin Robert","Robert","6e"],["eleve-effectif-f749a283-8","bec9840a-a8da-44d7-ac32-ecb9ddca374c","Antonin Devi","Devi","4e"],["eleve-effectif-16b8127c-4","c033105f-3ebb-4905-a894-25ca64f9e5e5","Tiago Jaffar","Jaffar","4e"],["mix-ana","c2888cdf-b359-483d-ac19-8c6a1aacf3f2","Ana Rochesaule","Rochesaule","5e"],["eleve-cp-2","c569d648-2e69-4554-ae86-c1e05695a761","Samy Tung","Tung","CP"],["eleve-seconde-2","c6705bbc-8d1b-42e7-a622-91d04b58cc7c","Malik Chow","Chow","seconde"],["eleve-effectif-f749a283-7","c7729328-b9be-49e6-aacf-f10959bb787b","Dahlia Benali","Benali","4e"],["fe-lina","c8b505c4-5965-41a9-acc0-50444ac0e835","Lina Clairorme","Clairorme","4e"],["eleve-effectif-2c9060d2-3","c8c84136-a012-4334-a5d8-9f73a8e9d15d","Aliya Mahé","Mahé","3e"],["eleve-extension-terminale-a-2","cea581e3-f428-4f80-afc1-43a729333848","Gabriel Picard","Picard","terminale"],["enfant-foyer-claire","d18d8ccd-e720-47b1-a500-ddf7f240f86d","Claire Pollenrive","Pollenrive","3e"],["eleve-extension-6e-a-1","d38f606c-5796-47b4-a088-9649f6114b44","Enfant 4","Parent","6e"],["eleve-effectif-606045e5-8","d468dc55-2b87-4942-a706-48d4bc2b5448","Cassandre Yi","Yi","seconde"],["eleve-effectif-d4bf2f33-8","d60ecf67-3fdb-433c-a783-206b022ee735","Jeanne Mariani","Mariani","6e"],["eleve-extension-seconde-b-1","d8468d1b-0c50-4dd9-a5dd-6956897b19cd","Isaac Cabral","Cabral","seconde"],["eleve-extension-5e-a-1","d987e14a-cc7f-4917-a912-c1e2e9ca8bf7","Inès Perera","Perera","5e"],["enfant-foyer-elo","e378f0b4-9681-4808-aabf-bd0e9d7b73ce","Éloi Pollenrive","Pollenrive","5e"],["eleve-effectif-f749a283-5","e3807d00-148f-46d6-a972-88e0028deb78","Yara Cissé","Cissé","4e"],["eleve-extension-terminale-a-1","e3bf38d2-e923-48cd-a6af-38edae8cd2be","Maëlle Kaya","Kaya","terminale"],["eleve-ce2-1","e53b25f2-d9b9-4bd6-a432-76a83ef48c0b","Maya Hoarau","Hoarau","CE2"],["eleve-extension-seconde-a-3","e7638665-2d64-4c6f-ab21-e8d2ffe99db4","Salomé Boukari","Boukari","seconde"],["eleve-effectif-16b8127c-3","e9570a68-1bfb-4878-aa8e-1c081e10b181","Liyana Liang","Liang","4e"],["eleve-extension-seconde-a-2","ec2ee706-4811-465f-ac3d-af51b31a4c48","Ilyan Bello","Bello","seconde"],["eleve-effectif-a250653e-6","ee3d6fdf-745f-495f-ac97-4c355e21cc4d","Saël Bandara","Bandara","5e"],["eleve-effectif-5af11f7a-6","f1e53394-a59a-459b-a2ba-1cdb33aeeb10","Élise Santos-Santos","Santos-Santos","premiere"],["eleve-effectif-5544553d-8","f5b8d87a-8fcc-48d0-a0fb-736e0e6f0c71","Sami González","González","5e"],["eleve-extension-3e-a-1","f7e831cf-86b1-4682-a5fa-c32b0f01b1f2","Milo Marin","Marin","3e"],["eleve-effectif-ba67845c-5","fdad5441-1f46-4906-afaa-d61752143805","Séraphin Andriamanga","Andriamanga","terminale"],["eleve-extension-5e-b-1","fe9959fb-4ac2-4f82-ae5e-0355ed292355","Sacha Haïk","Haïk","5e"],["eleve-cm1-1","fef32779-179f-4da2-ac27-918f4e3ee0df","Nina Aden","Aden","CM1"],["eleve-effectif-12c91f4c-5","ff541c1d-4858-4a13-ab76-9b7c19f98bda","Aya Rivière","Rivière","premiere"]],"parents":[["parent-demo-8a1ca40e-1","36c1f7f7-044f-43e1-a375-184e86a4e66c","Sana Tung","Tung"],["parent-demo-8a1ca40e-2","e5f4d480-5381-4f6a-a917-c1c02d1e7e2a","Shana Tung","Tung"],["parent-demo-f8a21163-1","abbf62f2-f03f-49f5-a4a1-28fe259d5ba5","Camille Ferreira","Ferreira"],["parent-demo-f8a21163-2","6eb580a9-6372-458b-a08f-f085a309dff4","Shana Gomes","Gomes"],["parent-demo-b11261c9-1","5f232c52-7d2f-46d1-afae-6052b4833170","Sana Anselme","Anselme"],["parent-demo-b11261c9-2","c7d3c1f3-7cdf-411c-ad1f-63b37a5c4b0d","Sacha Alves","Alves"],["parent-demo-a047eb55-1","c7a2b939-4ac1-428d-a6dc-8d609f01af37","Louise Chan","Chan"],["parent-demo-a047eb55-2","38a72955-5335-4268-aa4c-067caa88c85b","Inès Chan","Chan"],["parent-demo-f6a9f3fd-1","6a48a490-77ce-49f9-af5b-c31c40c7eca5","Éva Robert","Robert"],["parent-demo-f6a9f3fd-2","304236c6-5eb3-4503-a14f-d332b81431ee","Kévin Singh","Singh"],["parent-demo-a43ba1a4-1","ad48629a-a50b-4fd5-a2cf-cd129f415afe","Adèle Cissé","Cissé"],["parent-demo-a43ba1a4-2","b70e301c-f383-4972-a6ca-e06238c55a67","Aya Ramananjato","Ramananjato"],["parent-demo-90d9e2d2-1","de991c02-415c-4e25-a367-449ebc70aa2f","Aya Andriamanga","Andriamanga"],["parent-demo-90d9e2d2-2","4c449431-61fd-4dcb-a476-19abe01cf4aa","Monia Andriamanga","Andriamanga"],["parent-demo-136434a8-1","82a88b73-274d-4b52-ad2a-cf4c487ab5ab","Sonia Mariani","Mariani"],["parent-demo-136434a8-2","c4d29a3a-a7b2-421d-ad8c-1f1d2e10553c","Yuna Chane-Teng","Chane-Teng"],["parent-demo-4c4f8cbd-1","e3fc3dd5-3f4d-447d-a6e5-697a20e78ac7","Maya González","González"],["parent-demo-4c4f8cbd-2","9810c29e-0eed-435f-ad04-dec78b816aa5","Camille Durand","Durand"],["parent-demo-16ea1364-1","b701686b-9c2f-4fd1-a023-d05b62d1e138","Kévin Rivière","Rivière"],["parent-demo-16ea1364-2","50aa680d-b601-4483-a54d-d5bc264c0bbb","Adèle Rivière","Rivière"],["parent-demo-e10eade4-1","38f957df-e11e-43c4-a69a-2c5243943983","Camille Liang","Liang"],["parent-demo-e10eade4-2","7f35d9bf-0997-4576-ab03-bff5cabfbccb","Céleste Aït-Mansour","Aït-Mansour"],["parent-demo-7af2597c-1","0a0482f2-75a9-496a-a8b2-9a8294634d0b","Inès Marin","Marin"],["parent-demo-7af2597c-2","7cefab65-bf6d-46ab-aae1-5dd39251b8ef","Louise Fernandes","Fernandes"],["parent-demo-7c771778-1","bb7603f1-f456-4178-a532-39b545beb2e7","Sana Haddad","Haddad"],["parent-demo-7c771778-2","5b961e7d-2b38-4449-a0aa-4ce28352f876","Monia Haddad","Haddad"],["parent-demo-b9a13292-1","f5dd979d-684a-4b58-ae30-7d050608f673","Naël Patel","Patel"],["parent-demo-b9a13292-2","0ba606bf-5cc8-43ac-a314-fd1ae22665c5","Louise Nour","Nour"],["parent-demo-ad8ff607-1","a9ba7f6d-b001-4aa3-ad82-505f3c700d5b","Milan M'Baye","M'Baye"],["parent-demo-ad8ff607-2","4bf60ffd-2547-429b-a5f6-ba6949030936","Adèle Zhou","Zhou"],["parent-demo-32dfa386-1","20a62f94-9b35-452f-abe5-914adb7a89e4","Aya Bachelier","Bachelier"],["parent-demo-32dfa386-2","0f9d4da7-7d4e-40aa-a146-1f6dddfcaaf5","Monia Bachelier","Bachelier"],["parent-demo-be5fe626-1","08ca7499-2fc6-4813-a686-9c3d528ff227","Rayane Payet","Payet"],["parent-demo-be5fe626-2","20feb20c-049f-419d-a1e8-0748b10480ed","Inès Louis","Louis"],["parent-demo-9012f49f-1","f9bf695b-9bc5-4e5e-aa33-8f15c303127d","Yanis Leong","Leong"],["parent-demo-9012f49f-2","08eeb8b2-8f90-42ec-a0dc-eb24f950aaeb","Éva Suleiman","Suleiman"],["parent-demo-fbb6b8c2-1","3ffd941c-64bb-4ab5-aa02-fff1b7ee5828","Monia Moussa","Moussa"],["parent-demo-fbb6b8c2-2","790db48c-de55-446e-af93-e6893c5a7c15","Adèle Moussa","Moussa"],["parent-demo-8e573da9-1","8f74cd20-2d13-4f19-a378-951bb3a31068","Naël Ramos","Ramos"],["parent-demo-ad658f32-1","07479140-da47-46da-a642-ea51389ca083","Céleste Delaunay","Delaunay"],["parent-demo-6184ace7-1","0d4e77fc-7e72-437a-ad48-8f471fc3c36f","Robin Nadar","Nadar"],["parent-demo-3b05e3d0-1","6bb490a5-6ffb-4460-af79-1e0572af8ad1","Sonia Rahmani","Rahmani"],["parent-demo-350408a7-1","b79f6f3a-a217-49af-a7be-378d13b41b1f","Yanis Vo","Vo"],["parent-demo-b09f59a4-1","1b368dc3-66fc-452e-aebf-3f5085b1377e","Camille Ah-Kiem","Ah-Kiem"],["parent-demo-69be374e-1","9c2931ca-308b-46e2-a9cb-ce493b2046e9","Sacha Velayoudom","Velayoudom"],["parent-demo-95241c3c-1","1126652f-41e9-4889-aa8a-a8e6094346ab","Naël Valmont","Valmont"],["parent-demo-f9717ec6-1","4d9a67d2-f0ac-44f5-a842-5c50f184f985","Yuna Boukari","Boukari"],["parent-demo-132729e5-1","97979cc9-6e9a-4a98-a02c-2a7afa1c07c0","Esteban Dorval","Dorval"],["parent-demo-17825b98-1","2a378d17-620d-49c7-a72f-4c2bfe6d23bf","Téo Chow","Chow"],["parent-demo-7e46e947-1","ca1b8eb7-947a-4583-a431-d52e057fa4cb","Yuna Ibrahim","Ibrahim"],["parent-demo-e894f3ad-1","6a8e9b0b-3ff4-49fd-ad2f-dcfd6759827e","Louise Laurent","Laurent"],["parent-demo-ea211c91-1","0c30dea3-1748-47be-a615-cfcfe1e63182","Rayane Samson","Samson"],["parent-demo-b625ec8b-1","5a05fb7c-c674-499d-ae07-778ee769ebef","Naël Daoud","Daoud"],["parent-demo-d5d17b77-1","66bccaaf-5a5f-46ad-a22f-2356c0b9df31","Léonie Picard","Picard"],["parent-demo-3b647cc2-1","bfb07806-34de-4d8f-aba0-5d86cda0bb6c","Éva Suzuki","Suzuki"],["parent-demo-c5f08b27-1","d58174cb-4244-4852-a314-b6b38cf0163e","Naël Ramassamy","Ramassamy"],["parent-demo-1d7aa776-1","857c89d3-3d09-4307-a5c0-4d9dc144068a","Maya Lavergne","Lavergne"],["parent-demo-de8cce0f-1","7868d981-dbc5-4cec-aab1-9b520d566c7b","Noan Kouadio","Kouadio"],["parent-demo-ba436e31-1","026881e5-d56e-48db-acd8-c28477505ba8","Anaïs Lebreton","Lebreton"],["parent-demo-e03587fc-1","912a1674-49ba-414c-a554-19c886d63ebf","Léonie Perera","Perera"],["parent-demo-b0d4ee57-1","69eff9b4-aa00-43e3-add2-feb2fe18b73f","Ibrahim Devi","Devi"],["parent-demo-c289e307-1","5ad92698-6922-4928-a0a6-c1183ddf8ccc","Camille Diallo","Diallo"],["parent-demo-32e9991a-1","b87f85e9-49bd-4f89-ac44-e7d3c87eb0a0","Léonie Bello","Bello"],["parent-demo-abde87f5-1","576a2009-a80a-4b98-a232-bec6a4cec1dc","Camille Cabral","Cabral"],["parent-demo-e82337d0-1","59a82ecc-d441-4a98-acee-4e7a7f28b858","Léonie Hafiz","Hafiz"],["parent-demo-aa98ca23-1","53f17670-c872-45d0-af65-f3133ee669b1","Sana N'Goma","N'Goma"],["parent-demo-cd974cc4-1","1532f1e3-0bb1-446b-a12e-8915b1e94817","Céleste Barrett","Barrett"],["parent-demo-f2dc8d91-1","6f1dacde-567b-4fa4-ab92-dfc74fbc6b93","Malik Aden","Aden"],["parent-demo-9546218c-1","057da5f8-a983-402d-aae1-3b9725794588","Naël Nair","Nair"],["parent-demo-97e1f4ad-1","d8ff39cd-542b-4a99-ac0c-a079e8252ad1","Sacha Haïk","Haïk"],["parent-demo-0c908e8d-1","034fc80d-f8c9-4607-a861-1eb76ea3e19a","Kévin Salim","Salim"],["parent-demo-234c71f1-1","cdc12e51-694b-4117-a90a-63e6881438df","Inès El Mansouri","El Mansouri"],["parent-demo-63c5cfa7-1","a5e51b4e-fa96-493f-a3a0-0ef46ccc4094","Anaïs Meriç","Meriç"],["parent-demo-951aa7b3-1","606472cc-6808-49ec-a1fd-b231ea49e35b","Maya Mendez","Mendez"],["parent-demo-c1c02e89-1","4e9e7191-0ba5-4152-afbd-2c321ad10d06","Éva Boyer","Boyer"],["parent-demo-485d115f-1","cc1e8224-a2cc-49fc-abb0-3172655b0f1b","Téo Yi","Yi"],["parent-demo-20ae2d18-1","5f720802-6595-435e-a279-f744df998c9e","Shana Cherif","Cherif"],["parent-demo-64d82d9e-1","fc5fec35-15dd-4547-a033-410df29b8e7a","Monia Jaffar","Jaffar"],["parent-demo-b9cfa7ca-1","0c1b088c-815b-46d8-a607-a70b727ebb66","Diego Bensaïd","Bensaïd"],["parent-demo-f1f0124d-1","49747153-a80f-4cea-ac70-aba3fc77c044","Céleste George","George"],["parent-demo-72ae75cf-1","bc5aa023-36ea-439c-aa3f-f5241b3cd361","Shana Teixeira","Teixeira"],["parent-demo-b99b197c-1","ad7e0c6d-39aa-43dd-a0ee-926078302b86","Rayane Hoarau","Hoarau"],["parent-demo-2a255030-1","8c43dd58-cb05-4d0f-acb9-aa2215b021b5","Iris Kaya","Kaya"],["parent-demo-a09c29e9-1","e85b78f2-fc4f-4498-a494-3050a0cc6a06","Camille Mahé","Mahé"],["parent-demo-739a0c1f-1","abd407f6-6e3d-486c-a5a6-ba828387009e","Camille Benali","Benali"],["parent-demo-55b60e8b-1","4266f4e5-3e25-408b-aed2-988c8849c84c","Inès Nkomo","Nkomo"],["parent-demo-1e2999c0-1","3bc24b27-5831-42b0-a8dd-89692c7bb120","Naël Santos","Santos"],["parent-demo-9f2aa226-1","0a568aad-4d5d-4bd8-ae9b-1d6eb6f8c978","Sacha Martins","Martins"],["parent-demo-fba25b11-1","52551993-cbef-492d-a3cc-931c6a7430b5","Anaïs Konaté","Konaté"],["parent-demo-6121ae9b-1","d2d61f60-10bc-4a6f-af20-b54bed4300cc","Iris Nguyen","Nguyen"],["parent-demo-bbb9ac3c-1","acccfc04-2f8d-4cf8-abc4-4d58cb8e9805","Kévin Morel","Morel"],["parent-demo-db69929d-1","de241ec1-6bc7-4a0e-aae4-90282631541e","Esteban Okafor","Okafor"],["parent-demo-597891b7-1","621dfecf-ce4d-4aee-ad39-bcb40fe3907e","Aya Bandara","Bandara"],["parent-demo-f6ced516-1","fc687231-3b66-4947-a984-c837690552c5","Ibrahim Moussajee","Moussajee"],["parent-demo-3e0b48b7-1","82972dc4-a391-4480-a36a-cfa4ec3ab6f7","Kévin Roy","Roy"],["parent-demo-3f8d0fca-1","860b00bc-fa8e-4130-a45e-58d29f2713a8","Kévin Sow","Sow"],["parent-demo-03125b91-1","42173317-44c4-43fd-aea5-2d9f4ada6024","Yanis Barrett-Barrett","Barrett-Barrett"],["parent-demo-15c4e81c-1","0a98ee95-d0bf-4160-a88d-4ec2148a6a27","Téo Barrett-Leong","Barrett-Leong"],["parent-demo-18e2769c-1","17ab0ff3-1303-4e16-a821-8474c2e1e159","Céleste Santos-Santos","Santos-Santos"],["parent-demo-f2ed5a7a-1","e198bf7b-e427-46e2-a9b6-c433e85cb763","Riwan Boukari-Boukari","Boukari-Boukari"]]};for(const [k,,label,familyName,niveau] of d.students){if(personas[k])Object.assign(personas[k],{label,familyName});} for(const [k,,label,familyName] of d.parents){personas[k]={label,familyName,role:"parent"};}})();Object.assign(personas,{"solo-grand-parent-jeanne":{"label":"Jeanne Pollenrive","role":"solo"},"solo-grand-parent-rene":{"label":"René Ferreira","role":"solo"},"solo-grand-parent-aminata":{"label":"Aminata Cissé","role":"solo"},"solo-grand-parent-lucien":{"label":"Lucien Rivemer","role":"solo"}});
 const routes=new Set(["progression","accueil","agenda","parcours","programme-3e","bureau","discuter","famille","enseigner","apprendre","suivi","espaces","atelier","metiers","nouveautes","profil","aide","compte","jouer-2048","labo-cercle","labo-atomes","labo-titrage","jouer-sudoku","jouer-belote","jouer-demineur","jouer-echecs","jouer-mots-croises","jouer-mots-fleches","jouer-pendu","jouer-poker-texas-holdem","labo-business-plan","labo-quantique","labo-marche-ses","labo-systeme-solaire","labo-remediation-tdah","feuille-de-route","confidentialite","mentions-legales","boite-a-idees"]);
 const live=new Set(["progression","programme-3e","parcours","agenda","bureau","discuter","famille","enseigner","apprendre","compte","atelier","jouer-2048","labo-cercle"]);
 const view=document.body.dataset.module||document.body.dataset.view||"accueil";
 const get=k=>{try{return sessionStorage.getItem(k);}catch{return null;}};
 const write=(k,v)=>{try{if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v);}catch{}};
 const selectedId=get(marker), dualPairs={...{"fe-maya-p":["fe-maya-p","fe-maya-t"],"fe-maya-t":["fe-maya-p","fe-maya-t"],"fe-salome-p":["fe-salome-p","fe-salome-t"],"fe-salome-t":["fe-salome-p","fe-salome-t"],"fe-yanis-p":["fe-yanis-p","fe-yanis-t"],"fe-yanis-t":["fe-yanis-p","fe-yanis-t"],"fe-zoe-p":["fe-zoe-p","fe-zoe-t"],"fe-zoe-t":["fe-zoe-p","fe-zoe-t"]},...{"mix-camille-p":["mix-camille-p","mix-camille-t"],"mix-camille-t":["mix-camille-p","mix-camille-t"],"mix-morgan-p":["mix-morgan-p","mix-morgan-t"],"mix-morgan-t":["mix-morgan-p","mix-morgan-t"]},"parent-prof-p":["parent-prof-p","parent-prof-t"],"parent-prof-t":["parent-prof-p","parent-prof-t"]}, pair=Object.hasOwn(dualPairs,selectedId)?dualPairs[selectedId]:null, dual=!!pair;
 const id=dual&&view==="famille"?pair[0]:dual&&view==="enseigner"?pair[1]:selectedId;
 const current=Object.hasOwn(personas,id)?personas[id]:null;

 let discussionQa=false;
 if(view==="discuter")try{
  const s=JSON.parse(get("kermiclab:compte-local:session"));
  discussionQa=['preprod','recette'].includes(s?.nouvelleQa)&&s.serveur?.expire>Date.now()/1000&&/^[A-Za-z0-9_-]{43}$/.test(s.serveur.jeton);
 }catch{}
 const active=!discussionQa&&!!current&&location.protocol!=="file:";
 const hasProgramme=["enfant","parent","professeur"].includes(id);
 const scoreFixture=id==="enfant";
 if(current?.role==="eleve")live.add("suivi");
 const viewPath=path+(routes.has(view)&&view!=="accueil"?"/"+view:"");
 const chooser="/maquette-parcours/comptes-recette?maquette="+(routes.has(view)?view:"accueil");
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const sessionKey=alias=>"kermiclab/personas/"+alias+"/kermiclab:compte-local:session";
 function liveSession(alias){
  try{
   const raw=get(sessionKey(alias)),s=JSON.parse(raw)?.serveur;
   return s&&/^[-_A-Za-z0-9]{43}$/.test(s.jeton)&&Number.isFinite(s.expire)&&s.expire>Date.now()/1000?{raw,value:s}:null;
  }catch{return null;}
 }
 function session(){
  if(!active)return null;
  return (liveSession(id)||(dual?liveSession(selectedId):null))?.value||null;
 }
 function keepVerifiedCompartment(){
  if(!active||!dual||id===selectedId||!["famille","enseigner"].includes(view)||get(marker)!==selectedId)return;
  // Identity has already confirmed both roles for this account. Keep the token only in this tab,
  // under the paired alias, and do not change another account selected while verification was pending.
  const currentSession=liveSession(id)||liveSession(selectedId);
  if(!currentSession)return;
  write(sessionKey(id),currentSession.raw);
  // Do not advance the alias if storage is unavailable or if the session could not be saved.
  if(get(sessionKey(id))===currentSession.raw)write(marker,id);
 }

 const allow=new Set(["GET /maquette/consentement-expose","POST /maquette/consentement-expose","GET /maquette/preferences-claire","POST /maquette/preferences-claire","POST /maquette/lia-dictee","GET /maquette/expose-svt-recu","GET /maquette/signalement-humain","POST /maquette/signalement-humain","GET /maquette/fils-humains","POST /maquette/fils-humains","POST /maquette/lia-voix","GET /maquette/abonnement-sandbox","GET /maquette/changement-essai","POST /maquette/changement-essai","GET /maquette/histoire-foyer","GET /maquette/carnet-pluie","GET /maquette/demographie-recette","GET /maquette/essai-enseignant","POST /maquette/essai-enseignant","GET /maquette/foyer-de-parent","GET /maquette/claire-parcours","GET /maquette/programme-parent","GET /maquette/agenda-temps-metier-demo","PUT /maquette/programme-parent","GET /maquette/progression-gamification","POST /maquette/progression-gamification","GET /maquette/agenda-demo-eloi","GET /maquette/planning-classes","GET /maquette/calque-ecole","GET /maquette/progression-agenda","GET /maquette/journal-reglages","GET /maquette/journal-agenda","POST /maquette/journal-agenda","GET /maquette/fils-recette","POST /maquette/fils-recette","GET /maquette/offres-mix","GET /maquette/forfait-recette","POST /maquette/forfait-recette","GET /api/compte-local/souscription","POST /api/compte-local/deconnexion","GET /api/famille/moi","GET /api/professeur/moi","GET /api/famille/tableau",
  "GET /api/famille/mes-activites","GET /api/professeur/mes-activites","GET /api/professeur/mes-professeurs","GET /api/professeur/classes",
  "GET /api/professeur/eleves","GET /api/professeur/activites","GET /api/catalogue","GET /maquette/agenda","GET /maquette/carnet-metiers","GET /maquette/positionnement-metier-demo","PUT /maquette/carnet-metiers","GET /maquette/scolarite","GET /maquette/famille-echanges","GET /maquette/professeurs-ia-enfant","PUT /maquette/professeurs-ia-enfant","POST /maquette/famille-echanges","GET /maquette/lia-mode","POST /maquette/lia-mode","PUT /maquette/agenda","POST /api/lia",
  "GET /maquette/programme-3e","POST /maquette/programme-3e","GET /maquette/catalogue","GET /maquette/progression","GET /maquette/experiences","PUT /maquette/experiences","GET /maquette/relectures","PUT /maquette/relectures","POST /api/famille/activites","POST /api/professeur/activites","PUT /api/famille/resultats","PUT /api/professeur/resultats"]);
 const err=(status,code)=>Object.assign(new Error(code||"worker-indisponible"),{status,code:code||"worker-indisponible"});
 async function request(endpoint,method="GET",body){
  const s=session();
  if(!s)throw err(401,"session-expiree");
  if(!allow.has(method+" "+endpoint)&&!(view==="enseigner"&&method==="GET"&&endpoint.startsWith("/maquette/fiche-classe/")&&ficheClasseId(endpoint.slice("/maquette/fiche-classe/".length))))throw err(403,"route-non-autorisee");
  let r;
  try{
   r=await fetch("/recette/personas-api/"+id+endpoint,{method,credentials:"same-origin",redirect:"error",cache:"no-store",...((method==="PUT"&&endpoint==="/maquette/experiences"||method==="POST"&&endpoint==="/maquette/journal-agenda")?{keepalive:true}:{}),
    headers:{authorization:"Bearer "+s.jeton,...(body===undefined?{}:{"content-type":"application/json"})},
    ...(body===undefined?{}:{body:JSON.stringify(body)})});
  }catch{throw err(0,"connexion-worker");}
  if(endpoint==="/maquette/lia-voix"&&r.ok){if(r.headers.get("content-type")!=="audio/wav")throw err(503,"voix-indisponible");return r.arrayBuffer();}
  if(endpoint==="/api/compte-local/deconnexion"&&method==="POST"){
   if(r.status===204)return null;
   throw err(r.status,"deconnexion-non-confirmee");
  }
  let data;
  try{data=await r.json();}catch{throw err(r.status,"reponse-worker-invalide");}
  if(!r.ok||data?.erreur)throw err(r.status,data?.erreur);
  return data;
 }
 let agendaTracker;
 let identityPromise;
 if(active&&session())queueMicrotask(()=>{agendaTracker=agendaPrivateTracker(request,view,{account:id});});
 function identity(){
  identityPromise??=(async()=>{
   const famille=await request("/api/famille/moi");
   const prof=current.role==="prof"||dual?await request("/api/professeur/moi"):null;
   const school=current.classOnly?await request("/api/professeur/mes-professeurs"):null;
   const student=current.classOnly?Array.isArray(school?.professeurs)&&school.professeurs.length>0&&!famille.enfant:!!famille.enfant;
   const matches=current.role==="eleve"?student&&!famille.parent:current.role==="parent"?famille.parent===true&&!famille.enfant:
    current.role==="prof"?prof?.professeur===true:!famille.enfant&&!famille.parent&&famille.enfants===0;
   if(!matches||dual&&(famille.parent!==true||prof?.professeur!==true))throw err(403,"profil-inattendu");
   keepVerifiedCompartment();
   return {famille,prof,schoolOnly:current.classOnly===true,role:current.role,label:current.label,account:id};
  })();
  return identityPromise;
 }
 const list=x=>Array.isArray(x)?x:[];
 const activation=["active","actif","assigne","en-cours","assignée"];
 const task=(a,origin,resultat=null)=>({
  id:String(a.id??""),origin,title:a.parametres?.libelle||a.libelle||a.titre||({objectif:"Objectif",evaluation:"Évaluation",defi:"Défi",cahier:"Cahier"}[a.type]||"Travail"),
  end:a.echeance||"",status:resultat?.termine||a.resultat?.termine?"done":activation.includes(a.statut)||!a.statut?"todo":"archive",
  kind:({objectif:"Objectif",evaluation:"Évaluation",defi:"Défi",cahier:"Cahier"}[a.type]||"Travail"),
  ...(Number.isInteger((resultat||a.resultat)?.meilleur)&&Number((resultat||a.resultat)?.total)>0?{score:(resultat||a.resultat).meilleur,total:(resultat||a.resultat).total}:{})
 });
 function joinTasks(payload,origin){
  const found=new Map(list(payload?.resultats).map(r=>[r.activite||r.activiteId,r]));
  return list(payload?.activites).map(a=>task(a,origin,found.get(a.id)));
 }
 let portfolioPromise;
 function portfolio(){
  portfolioPromise??=(async()=>{
   const who=await identity();
   if(who.role==="eleve"){
    const [famille,prof]=await Promise.all([who.schoolOnly?Promise.resolve({activites:[]}):request("/api/famille/mes-activites"),request("/api/professeur/mes-activites")]);
    return {...who,raw:{famille,professeur:prof},missions:[...joinTasks(famille,"famille"),...joinTasks(prof,"enseigner")]};
   }
   if(current.role==="parent"){
    const data=await request("/api/famille/tableau");
    const enfants=list(data.enfants);
    return {...who,coparent:data.coparent===true,raw:{famille:data},enfants,missions:joinTasks(data,"famille"),travauxClasses:enfants.flatMap(e=>list(e.activitesProfesseurs).map(a=>task(a,"enseigner")))};
   }
   if(who.role==="prof"){
    const [classes,eleves,activites]=await Promise.all([request("/api/professeur/classes"),request("/api/professeur/eleves"),request("/api/professeur/activites")]);
    return {...who,raw:{professeur:activites},classes:list(classes.classes),eleves:list(eleves.eleves),missions:joinTasks(activites,"enseigner")};
   }
   return {...who,missions:[]};
  })();
  return portfolioPromise;
 }
 const errors={
  "offre-ia-quota":"Le plafond mensuel d’échanges IA est atteint dans ce périmètre.",
  "offre-ia-indisponible":"Le forfait de recette n’inclut pas d’échanges IA pour ce périmètre.",
  "famille-ia-non-autorisee":"L’offre ou les autorisations parentales ne permettent pas cet échange. Les guides de notion restent disponibles.",
  "session-expiree":"Session de recette expirée. Rouvre un compte de recette.","non-connecte":"Session de recette expirée ou fermée.",
  "profil-inattendu":"Le rôle renvoyé par le Worker ne correspond pas au compte choisi.",
  "connexion-worker":"Le Worker n’a pas pu être joint. Vérifie que Cloudflare Access est encore ouvert.",
  "conflit-agenda":"L’agenda a été modifié dans un autre onglet. Recharge la page avant de réessayer.",
  "abonnement-requis":"L’offre actuelle de ce compte ne permet pas Lia en recette.",
  "lia-indisponible":"Le Worker indique que Lia n’est pas disponible.",
  "lia-quota":"Le quota de Lia pour ce compte est atteint.","quota-atteint":"Le quota de Lia pour ce compte est atteint.",
  "donnees-invalides":"Le Worker a refusé la séance : vérifie la date, le créneau ou les durées."
 };
 function explain(e){
  if(Object.hasOwn(errors,e?.code))return errors[e.code];
  if(e?.code==="lia-sonnet-indisponible")return "Sonnet n’est pas disponible en préprod. Le récapitulatif local de l’onglet Résumé reste accessible.";
  if(e?.code==="reponse-worker-invalide")return "Le Worker a répondu, mais les données reçues ne sont pas celles attendues.";
  if(Number.isInteger(e?.status)&&e.status>=400)return "La requête de recette a échoué (HTTP "+e.status+").";
  return "L’écran de recette n’a pas pu se charger. Recharge la page pour réessayer.";
 }
 const badge='<span class="demo-badge">Démo</span>';
 const button=(href,label)=>'<a class="secondary" href="'+href+'">'+esc(label)+'</a>';
 const card=(title,body)=>'<article class="card connected-card"><h2>'+esc(title)+'</h2>'+body+'</article>';
 const line=(title,note="")=>'<li><strong>'+esc(title)+'</strong>'+(note?' <span class="mini">'+esc(note)+'</span>':'')+'</li>';
 const lines=(values,build,empty)=>values.length?'<ul class="connected-rows">'+values.slice(0,100).map(build).join("")+'</ul>':"<p>"+esc(empty)+"</p>";
 const activities=items=>lines(items.filter(m=>m.status!=="archive"),m=>line(m.title,[m.origin==="famille"?"Famille":"Classe",m.kind,m.end?"échéance "+m.end:"",m.status==="done"?"Terminé":"À faire",m.total?m.score+"/"+m.total:""].filter(Boolean).join(" · ")),"Aucun travail actif dans ce compte.");
 function showFailure(out,error){
  out.innerHTML=card("Connexion à la recette",'<p role="alert">'+esc(explain(error))+'</p>'+button(chooser,"Rouvrir un compte de recette"));
  note(explain(error),true);
 }
 let klWelcomeTrustStarted=false;
 async function klWelcomeTrust(){
  if(klWelcomeTrustStarted||!active||view==='discuter'||!session()||!crypto.subtle||typeof indexedDB==='undefined')return;
  klWelcomeTrustStarted=true;
  const host=document.querySelector('main');
  if(!host)return;
  const state=await request('/maquette/fils-humains').catch(()=>null);
  if(!state?.moi||!session())return;
  const panel=document.createElement('section');panel.className='card connected-card kl-trust-panel';panel.hidden=true;
  panel.setAttribute('aria-label','Navigateur de confiance');host.prepend(panel);
  const el=(tag,txt)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;return a;};
  const btn=(name,action)=>{const b=el('button',name);b.type='button';b.addEventListener('click',action);return b;};
  const token=session()?.jeton,alive=()=>panel.isConnected&&!!session()&&session()?.jeton===token;
  const client=klTrustedClient((action,body={})=>request('/maquette/fils-humains','POST',{action,...body}),klRelayLocal(window.indexedDB),alive);
  const ui=klTrustPanel({panel,client,session,alive,after(){},el,btn});
  ui.begin(state.moi);window.addEventListener('pagehide',ui.stop,{once:true});
 }
 function mountNotice(){
  if(active&&id==='enfant-foyer-claire'&&session()){
   const specific=session().jeton;
   void request('/maquette/preferences-claire').then(p=>{if(session()?.jeton===specific)klClaireApplyPreferences(p);}).catch(()=>{});
  }
  void klWelcomeTrust();
  const target=document.getElementById("recette-connexion");if(!target)return;
  target.hidden=false;
  if(!active){
   target.innerHTML='<div>'+badge+' <strong>Mode démo</strong><span> Les exemples fictifs restent dans cet onglet. Utilise-les pour la prise en main ou la documentation.</span></div>'+button(chooser,"Connecter un compte de recette");
   return;
  }
  target.innerHTML='<div><strong>Mode connecté à la préprod · '+esc(current.label)+'</strong><span id="recette-status" role="status">'+(live.has(view)?" Vérification du compte…":" "+badge+" Les exemples de cette page restent locaux ; le compte sert uniquement aux pages connectées.")+'</span></div><div class="actions">'+button(chooser,"Changer de compte")+'<button type="button" class="secondary" id="quitter-recette">Revenir à la démo</button></div>';
  document.getElementById("quitter-recette").addEventListener("click",()=>{write(marker,null);location.assign(viewPath);});
  if(live.has(view))for(const name of ["module-role","demo-profile"]){const el=document.getElementById(name);if(el){el.disabled=true;el.value=current.role;if(view==="compte"||view==="suivi"||view==="bureau"||view==="agenda"||view==="programme-3e"||view==="famille")el.closest(".module-context")?.setAttribute("hidden","");}}
  if(!session())note("Session expirée. Rouvre un compte de recette.",true);
  const footer=document.getElementById("mode-recette-pied");
  if(footer)footer.textContent="Le Worker utilise uniquement les comptes et données de recette. La recherche Web est désactivée.";
 }
 function note(text,isError=false){
  const el=document.getElementById("recette-status");if(!el)return;
  el.textContent=" "+text;
  if(isError)el.setAttribute("data-error","true");else el.removeAttribute("data-error");
 }
async function klMountBraveReceipt(out,{id,request,session}){
 if(id!=="enfant-foyer-claire")return;
 const stamp=session()?.jeton;
 const receipt=await request("/maquette/expose-svt-recu").catch(()=>null);
 if(!out.isConnected||!stamp||session()?.jeton!==stamp||receipt?.type!=="recu-brave-expose"||receipt.appels!==1||
 !/^\d{4}-\d{2}-\d{2}$/.test(receipt.jour)||receipt.domaine!=="www.lumni.fr")return;
 const create=(tag,text)=>{const a=document.createElement(tag);if(text)a.textContent=text;return a;};
 const root=create("details");root.id="recu-expose-svt";root.className="card discussion-career";root.open=true;
 const date=new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(receipt.jour+"T12:00:00Z"));
 const title=create("summary","Exposé SVT · 1 appel Brave le "+date);
 const note=create("p",receipt.resultats+" résultats Lumni obtenus pendant la recette. Ce reçu ne relance pas la recherche.");
 root.append(title,note);
 const ul=create("ul");
 for(const [text,href] of (Array.isArray(receipt.liens)?receipt.liens:[])){
  try{
   const u=new URL(href);
   if(u.protocol!=="https:"||u.hostname!=="www.lumni.fr"||u.port||u.username||u.password||u.search||u.hash)continue;
   const li=create("li"),link=create("a",String(text).slice(0,140));link.href=u.href;link.rel="noopener noreferrer";link.target="_blank";li.append(link);ul.append(li);
  }catch{}
 }
 if(ul.childElementCount)root.append(ul,create("p","Vérifie le domaine après ouverture. Ne saisis aucune donnée personnelle et cite le titre et l’éditeur."));
 else root.append(create("p","Liens externes masqués : les autorisations Web ne sont pas actives pour ce compte."));
 document.getElementById(root.id)?.remove();out.before(root);
}

 async function showChat(out){
  void klMountBraveReceipt(out,{id,request,session});
  klMountHumanReporting(out,{id,request});
  const initialHuman=await request("/maquette/fils-humains").catch(()=>null);
  if(!initialHuman&&new URLSearchParams(location.search).get("conversation")==="professeurs"){
   if(current.role!=="parent"){out.textContent="Cette vue est réservée au profil Parent.";return;}
   if(!globalThis.familyTeacherChat){out.textContent="La messagerie n’est pas disponible.";return;}
   out.innerHTML='<header class="card fs-board"><p class="eyebrow">DISCUSSIONS · FAMILLE</p><h2>Professeurs rattachés</h2><p>Seuls les contacts autorisés pour tes enfants sont affichés. Aucun fil Lia ou journal privé de l’enfant n’est inclus.</p><div class="actions"><a class="secondary" href="/maquette-parcours/famille">Retour à Famille</a><a class="secondary" href="/maquette-parcours/discuter">Toutes mes discussions</a></div></header>';
   globalThis.familyTeacherChat.mount(out,request,{simulation:id==="parent-foyer-a"});
   return;
  }
  if(!initialHuman)void mountFEThreads(out,{id,request});
  if(current.role==="eleve")void mountTuteursRecette(out,request,{role:"eleve",beside:true});
  const cap=await request("/maquette/lia-mode").catch(()=>null);
  mountRecipeDiscussion(out,{id,role:current.role,schoolOnly:current.classOnly,request,explain,real:cap?.reel===true,authorized:cap?.autorise===true,sonnet:cap?.sonnet===true,blockedIA:cap?.accessible===false||current.role==="eleve"&&cap?.parental!==true});
  if(initialHuman)void mountKlHumanThreads(out,{id,request,initialHuman,session});
 }
 async function showRoles(out,who){
  if(view==="famille"&&(!["eleve","parent"].includes(who.role)||who.schoolOnly)||view==="enseigner"&&who.role!=="prof"){
   out.innerHTML=card("Cet espace ne correspond pas au compte actif","<p>Le Worker applique les droits du compte de recette.</p>"+button(chooser,"Ouvrir un autre compte"));
   return;
  }
  const rel=who.schoolOnly?card("Élève rattaché à une classe",'<p>'+esc(who.label)+'</p>'):who.role==="eleve"?card("Rattachement vérifié",'<p>'+esc(who.famille.enfant.prenom)+' · tranche '+esc(who.famille.enfant.trancheAge)+'</p>'):who.role==="parent"?card("Enfants rattachés",lines(who.enfants,e=>line(e.prenom,e.trancheAge),"Aucun enfant rattaché.")):who.role==="prof"?
   card("Classes et élèves",lines(who.classes,c=>line(c.nom,c.niveau+" · "+c.eleves+" élève(s)"),"Aucune classe.")+lines(who.eleves,e=>line(e.pseudo),"Aucun élève.")):card("Compte Solo","<p>Aucun rattachement famille. Aucun devoir attribué.</p>");
  const editable=view==="famille"||view==="enseigner"||view==="bureau"&&who.role==="eleve";
  if(view==="bureau"){
   const [agenda,progres]=await Promise.all([
    request("/maquette/agenda").then(x=>Array.isArray(x?.seances)?x.seances:null).catch(()=>null),
    scoreFixture?request("/maquette/progression").catch(()=>null):Promise.resolve(null)
   ]);
   const extras=rel;
   const work=who.travauxClasses?.length?'<details class="desk-agent-shared"><summary>Travaux de classe partagés</summary>'+activities(who.travauxClasses)+'</details>':"";
   const liaison=(()=>{
    try{
     const threads=JSON.parse(get("kermiclab:maquette:discussions-recette:v1:"+id));
     const last=Array.isArray(threads)?threads[0]:null;
     if(!last||typeof last.id!=="string"||!/^[-a-z0-9]{1,65}$/.test(last.id)||typeof last.title!=="string")return "";
     return '<div class="desk-agent-recap"><h4>Dernière discussion de cet onglet</h4><p>'+esc(last.title.slice(0,70))+'</p>'+button(path+"/discuter#fil="+encodeURIComponent(last.id),"Ouvrir le fil")+'</div>';
    }catch{return "";}
   })();
 out.innerHTML=bureauUi.render({role:who.role,label:who.label,connected:true,schoolOnly:who.schoolOnly,missions:who.missions,appointments:agenda||[],agendaUnavailable:agenda===null,progress:progres,workAnchor:editable,extras,supports:{lia:liaison,work}})+
    (editable?'<section class="desk-work" id="bureau-travaux" tabindex="-1" aria-labelledby="titre-bureau-travaux"><h2 id="titre-bureau-travaux">Faire mes travaux</h2><p>Retrouve les activités de la famille et des professeurs. Tu peux reprendre ton brouillon et relire tes réponses avant la remise.</p><div id="recette-travaux" class="module-grid" aria-label="Travaux de recette connectés"><p role="status">Chargement des travaux…</p></div></section>':"");
  }else if(view==="enseigner"&&(id==="prof-soutien"||dual)){
   const school=await request("/maquette/scolarite").catch(()=>null);
   const subjects=list(who.prof?.profil?.matieres);
   const disciplines=subjects.map(m=>connectedCatalogueSubject[m]||m);
   out.innerHTML='<div class="module-grid">'+
    card(dual?"Parent et Professeur · Vue Enseigner":"Soutien individuel · Toutes les matières",(dual?'<p>Les travaux de cette classe restent séparés de l’espace Famille du même compte.</p>':'<p>Compte fictif pour vérifier le suivi des élèves rattachés. Le professeur de soutien IA est un projet complémentaire à Lia, pas un interlocuteur actif.</p>')+
      (disciplines.length?'<p>'+disciplines.length+' matières : '+esc(disciplines.join(", "))+'.</p>':'<p role="status">Le profil de matières n’a pas été confirmé par le Worker.</p>')+
      '<div class="actions">'+button(path+"/parcours#notions","Choisir une notion de soutien")+button(path+"/agenda","Ouvrir Mon Agenda")+button(path+"/aide#projet-soutien","Voir le projet de soutien IA")+'</div>')+
    card("Élèves accompagnés",lines(who.eleves,e=>line(e.pseudo),"Aucun élève."))+
    '</div>'+schoolDashboard.adult(school,"soutien")+'<div id="recette-travaux" class="module-grid" aria-label="Travaux de soutien"><p role="status">Chargement des travaux…</p></div>';
  }else if(view==="famille"&&globalThis.familyDashboard){
   out.innerHTML='<div id="recette-travaux" aria-label="Tableau de bord famille connecté"><p role="status">Chargement des travaux…</p></div>';
   const [agenda,scolarite]=await Promise.all([
    who.role==="parent"?request("/maquette/agenda").then(x=>Array.isArray(x?.seances)?x.seances:null).catch(()=>null):null,
    request("/maquette/scolarite").catch(()=>null)
   ]);
   who={...who,agendaPersonnel:agenda,scolarite};
  }else out.innerHTML='<div class="module-grid">'+rel+
   (editable?"":card("Travaux du compte · Worker",activities(who.missions)))+
   (!editable&&who.travauxClasses?.length?card("Travaux de classe partagés",activities(who.travauxClasses)):"")+
   card("Outils du compte",button(path+"/agenda","Ouvrir Mon Agenda")+button(path+"/discuter","Discuter avec Lia")+(who.role==="eleve"?button(path+"/suivi","Consulter Mon suivi"):"")+
    (who.role==="parent"?button(path+"/famille","Ouvrir Famille"):who.role==="prof"?button(path+"/enseigner","Ouvrir Espace prof"):"")+
    button(path+"/compte","Gérer Mon compte"))+'</div>'+
    (editable?'<div id="recette-travaux" class="module-grid" aria-label="Travaux de recette connectés"><p role="status">Chargement des travaux…</p></div>':"");
  if(editable) await globalThis.renderConnectedWork({host:document.getElementById("recette-travaux"),who,raw:who.raw||{},request,esc,card,explain,
   async refresh(){portfolioPromise=null;try{await showRoles(out,await portfolio());}catch(error){showFailure(out,error);throw error;}}});
  if(view==="enseigner"&&who.role==="prof"){
   ficheClasseAnnuaire(out,who.classes);
   globalThis.familyTeacherChat?.mount(out,request);
  }
 }
 const offreLimits={tokensSession:"Jetons par session",tokensAppel:"Jetons par appel",defisJour:"Générations de défis par jour",cahiersJour:"Générations de cahiers par jour",equipeJour:"Échanges équipe professorale par jour"};
 async function showAccount(out,who){
  const nature=who.schoolOnly?"Compte élève rattaché à une classe":who.role==="eleve"?"Compte rattaché à une famille":who.role==="parent"?
   Number(who.famille.enfants||0)+" enfant(s) rattaché(s)":who.role==="prof"?"Accès professeur vérifié":"Aucun rattachement famille";
  const ui=globalThis.maquetteAccount, scope="recette:"+id;
  const sessionPanel=ui.panel("session-compte","Session et accès","<p><strong>"+esc(who.label)+"</strong></p><p>"+esc(nature)+"</p><p>Ce compte fictif est ouvert via le sélecteur privé. Il n’a pas de mot de passe à modifier dans la maquette.</p>"+
   '<div class="actions">'+button(chooser,"Changer de compte")+'<button type="button" class="secondary" data-account-logout>Fermer cette session</button></div><p data-account-logout-status role="status"></p>');
  const privacy=ui.panel("donnees-compte","Compte et données",
   '<dl class="account-data"><div><dt>Agenda et travaux</dt><dd>Enregistrés pour le compte de recette en préprod.</dd></div><div><dt>Discussions avec Lia et préférence d’affichage</dt><dd>Conservées dans cet onglet.</dd></div><div><dt>Messagerie pédagogique de recette</dt><dd>Enregistrée en préprod et accessible seulement aux comptes Parent et Professeur rattachés au fil.</dd></div><div><dt>Recherche Web et paiement</dt><dd>Indisponibles en recette.</dd></div></dl>'+
   '<div class="actions">'+button(path+"/agenda","Consulter les séances enregistrées")+button(path+"/discuter","Ouvrir mes discussions")+'</div>');
  let offerPanel;
  try{
   const status=await request("/api/compte-local/souscription");
   const offer=status.actuelle;
   if(!offer||typeof offer.libelle!=="string")throw err(200,"offre-non-retournee");
   const limits=Object.entries(offreLimits).filter(([id])=>Number.isInteger(offer.limites?.[id])&&offer.limites[id]>=0);
   const roles=list(status.roles).map(r=>r.libelle||r.id).filter(Boolean);
   const caps=lines(limits,([id,label])=>line(label,new Intl.NumberFormat("fr-FR").format(offer.limites[id])),"Le Worker n’a pas retourné de plafond pour cette offre.");
   offerPanel=ui.panel("offre-compte","Offre et plafonds","<p><strong>"+esc(offer.libelle)+"</strong></p>"+(offer.description?"<p>"+esc(offer.description)+"</p>":"")+
    (roles.length?"<p><strong>Rôles effectifs :</strong> "+esc(roles.join(", "))+"</p>":"")+caps+
    '<p class="mini">Plafonds de l’offre, pas solde restant. Les règles propres à chaque service continuent de s’appliquer.</p>');
  }catch(e){offerPanel=ui.panel("offre-compte","Offre et plafonds",'<p role="status">L’offre n’a pas pu être lue pour ce compte.</p>');}
  const profile=ui.pref(scope,"<p><strong>"+esc(who.label)+"</strong> · "+esc(nature)+"</p><p>Le nom, le rôle et le rattachement sont définis par le compte de recette. Tu peux choisir ici la présentation de ton agenda.</p>");
  out.innerHTML=ui.nav()+'<div class="module-grid account-grid">'+sessionPanel+profile+offerPanel+privacy+'</div>';
  ui.bind(out,scope);
  const logout=out.querySelector("[data-account-logout]");
  logout?.addEventListener("click",async()=>{
   logout.disabled=true;
   const box=out.querySelector("[data-account-logout-status]");
   box.textContent="Fermeture de la session en cours…";
   try{
    await request("/api/compte-local/deconnexion","POST");
   }catch(error){
    if(error.status!==401){logout.disabled=false;box.textContent="La session n’a pas pu être fermée. "+explain(error);return;}
   }
   write("kermiclab/personas/"+id+"/kermiclab:compte-local:session",null);
   if(dual)for(const alias of pair)write("kermiclab/personas/"+alias+"/kermiclab:compte-local:session",null);
   klHumanPurgeVault(sessionStorage);
   write(marker,null);

   location.assign(path+"/compte");
  });
 }
 function atelierMount(out,data){
  out.dispatchEvent(new CustomEvent("recette-atelier-ready",{detail:data}));
 }
 const ficheClasseParam=()=>view==="enseigner"?new URLSearchParams(location.search).get("classe"):null;
 const ficheClasseId=x=>typeof x==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
 const ficheClasseLien=k=>path+"/enseigner?classe="+encodeURIComponent(k)+"#fiche-classe";
 function ficheClasseAnnuaire(out,classes){
  const liens=list(classes).filter(c=>c&&ficheClasseId(c.id)).map(c=>'<li>'+button(ficheClasseLien(c.id),"Ouvrir la fiche de "+c.nom)+'</li>');
  out.insertAdjacentHTML("afterbegin",card("Mes fiches de classe",liens.length?'<p>Ouvre une fiche pour consulter ses élèves et ses travaux communs.</p><ul>'+liens.join("")+'</ul>':'<p>Aucune classe rattachée.</p>'));
 }
 function ficheClasseRefus(out,message="Cette fiche n’est pas accessible avec le rôle ou le compte actif."){
  out.innerHTML='<section id="fiche-classe" tabindex="-1">'+card("Fiche de classe indisponible","<p>"+esc(message)+"</p>"+button(path+"/enseigner","Retour à l’espace Enseignement"))+'</section>';
  document.getElementById("fiche-classe")?.focus();
 }
 async function ficheClasseOuvrir(out,who,requested){
  if(who.role!=="prof"||!ficheClasseId(requested)){ficheClasseRefus(out);return;}
  let x;
  try{x=await request("/maquette/fiche-classe/"+requested);}catch(e){
   ficheClasseRefus(out,e?.status===404?undefined:"La fiche n’a pas pu être chargée. Réessaie depuis l’espace Enseignement.");
   return;
  }
  const names=list(x.eleves),tasks=list(x.travaux);
  const classeAgenda=button(path+"/agenda?classe="+encodeURIComponent(requested)+"#planning-classes","Ouvrir le planning de cette classe");
  const discipline=typeof connectedCatalogueSubject==="object"&&Object.hasOwn(connectedCatalogueSubject,x.matiere)?connectedCatalogueSubject[x.matiere]:x.matiere;
  const items=xs=>'<ul>'+xs.join("")+'</ul>';
  out.innerHTML='<section id="fiche-classe" tabindex="-1">'+card("Fiche de classe : "+x.nom,'<p>'+esc(discipline)+" · "+esc(x.niveau)+" · "+esc(x.effectif)+' élève(s) avec un rattachement actif</p>'+
   '<h3>Élèves rattachés</h3>'+(names.length?items(names.map(n=>'<li>'+esc(n)+'</li>')):'<p>Aucun élève rattaché.</p>')+
   (x.effectif>names.length?'<p>Les 40 premiers élèves sont affichés.</p>':'')+'<h3>Travaux communs de la classe</h3>'+
   (tasks.length?items(tasks.map(a=>'<li><strong>'+esc(a.titre)+'</strong>'+(a.echeance?' · <time datetime="'+esc(a.echeance)+'">'+esc(a.echeance)+'</time>':'')+'</li>')):'<p>Aucun travail commun actif.</p>')+
   classeAgenda+button(path+"/enseigner","Retour à l’espace Enseignement"))+'</section>';
  document.getElementById("fiche-classe")?.focus();
 }

 async function start(out,{agenda}){
  const classRequest=ficheClasseParam();
  if(!active&&classRequest!==null){ficheClasseRefus(out,"Ouvre un compte enseignant de recette, puis reviens à la fiche.");return true;}
  if(!active||!live.has(view))return false;
  out.innerHTML='<p role="status">Connexion au Worker de préproduction…</p>';
  try{
   const who=await identity();
   note("Compte vérifié par le Worker.");
   if(classRequest!==null)await ficheClasseOuvrir(out,who,classRequest);
   else if(view==="progression")await mountProgressionProfil(out,request);
   else if(view==="compte")await showAccount(out,who);
   else if(view==="suivi"){
    if(who.role==="eleve"){
     const [school,calque,demo,agenda,tr,contacts,cap]=await Promise.all([
      request("/maquette/scolarite").catch(()=>null),request("/maquette/calque-ecole").catch(()=>null),
      id==="enfant-foyer-elo"?request("/maquette/agenda-demo-eloi").catch(()=>null):null,
      request("/maquette/agenda").catch(()=>null),portfolio().catch(()=>null),
      request("/maquette/fils-recette").catch(()=>null),request("/maquette/lia-mode").catch(()=>null)
     ]);
     out.innerHTML=afficherMonSuivi({who,school,calque,demo,agenda,missions:tr?.missions,contacts,cap});
     if(location.hash==="#aide-scolaire")document.getElementById("aide-scolaire")?.scrollIntoView();
    }else{
     out.innerHTML='<section class="card school-panel" id="programme-scolaire" tabindex="-1"><h2>Mon suivi scolaire</h2><p>Cette vue réunit les cours et travaux d’un compte élève. Pour ton propre suivi, ouvre ton espace connecté.</p><div class="actions"><a class="secondary" href="/maquette-parcours/espaces">Ouvrir Mes espaces</a><a class="secondary" href="/maquette-parcours/agenda">Ouvrir Mon Agenda</a></div></section>';
    }
    if(location.hash==="#programme-scolaire")document.getElementById("programme-scolaire")?.focus();
   }
   else if(view==="discuter")await showChat(out);
   else if(view==="apprendre")renderConnectedCatalogue({out,data:await request("/maquette/catalogue"),esc,card,button});
   else if(view==="atelier"){
    const data=await request("/maquette/catalogue");
    out.textContent="";
    atelierMount(out,data);
   }
   else if(view==="agenda"){
    const [model,agendaDoc,programmeData]=await Promise.all([portfolio(),request("/maquette/agenda"),
     hasProgramme?request("/maquette/programme-3e").catch(()=>null):Promise.resolve(null)]);
    const [planning,journalLayer,progressLayer,parentSchedule,tempsMetier]=await Promise.all([globalThis.planningCommun.lire(request,id),request("/maquette/journal-agenda").catch(()=>null),request("/maquette/progression-agenda").catch(()=>null),model?.role==="parent"?request("/maquette/programme-parent").catch(()=>null):null,["parent-foyer-a","parent-foyer-b"].includes(id)?request("/maquette/agenda-temps-metier-demo").catch(()=>null):null]);
    const applyProgramme=agenda(model,agendaDoc,programmeData,{...planning,journalLayer,progressLayer,parentSchedule,tempsMetier,
     changeJournal:async action=>{
      const s=await request("/maquette/journal-agenda","POST",action);
      agendaTracker?.update(s);
      return request("/maquette/journal-agenda");
     },
     noteDone:async duree=>{await agendaTracker?.done(duree);return request("/maquette/journal-agenda");}
    });
    if(model?.role==="parent")mountProgrammeParent(out,parentSchedule,payload=>request("/maquette/programme-parent","PUT",payload),applyProgramme);
    if(who.role==="prof")void mountPlanningClasses(out,who,request);
   }else await showRoles(out,await portfolio());
  }catch(error){showFailure(out,error);}
  return true;
 }
 async function parcoursData(){
  const who=await identity();
  note("Compte vérifié par le Worker.");
  const progress=scoreFixture?request("/maquette/progression").catch(()=>null):Promise.resolve(null);
  const [data,progres]=await Promise.all([request("/maquette/catalogue"),progress]);
  return {data,progress:progres,role:who.role};
 }
 return {active,verifierDoubleRole:active&&dual&&view==="espaces"?()=>identity().then(()=>true):null,role:current?.role,schoolOnly:current?.classOnly===true,account:id,niveau:current?.niveau,programme:hasProgramme,scoreFixture,parcoursData,liveHere:active&&live.has(view),request,explain,mountNotice,start,note};
})();

/* Explicitly separate persistent person-to-person FE messages from local Lia conversations. */
async function mountFEThreads(out,{id,request}){
 if(!["enfant-foyer-elo","professeur"].includes(id)&&!/^fe-(?:maya-[pt]|salome-[pt]|yanis-[pt]|zoe-[pt]|amir|ilona|nino|celia|ilan|eliott|lina|ambre)$/.test(id))return;
 const previous=out.parentElement?.querySelector("[data-fe-threads]");
 if(previous)previous.remove();
 const box=document.createElement("section");
 box.className="module-card fe-threads";box.dataset.feThreads="";
 box.setAttribute("aria-label","Discussions partagées");
 box.innerHTML='<h2>Discussions partagées</h2><p>Retrouve les liens internes de tes espaces autorisés. La messagerie privée n’est pas disponible dans cette vue.</p><p class="fe-threads-status" role="status">Recherche des fils autorisés…</p><div class="fe-threads-body"></div>';
 out.before(box);
 const status=box.querySelector(".fe-threads-status"),root=box.querySelector(".fe-threads-body");
 const elm=(tag,text)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;return a;};
 let locked=false, current="", revision=0, contacts=[];
 const error=()=>{status.textContent="Impossible de charger les ressources. Vérifie ton accès, puis actualise.";};
 try{const response=await request("/maquette/fils-recette"); contacts=Array.isArray(response?.fils)?response.fils:[];}catch{return error();}
 status.textContent="";
 if(!contacts.length){status.textContent="Aucun fil partagé dans l’espace actif.";return;}
 const picker=elm("select");
 picker.id="fe-thread-picker";
 picker.append(new Option("Choisir un fil…",""));
 const labels={famille:"Famille",classe:"Classe"};
 for(const [kind,title] of Object.entries(labels)){
  const group=elm("optgroup");group.label=title;
  for(const f of contacts.filter(x=>x.contexte===kind))group.append(new Option(f.titre+(f.classe?" · "+f.classe:""),f.fil));
  if(group.children.length)picker.append(group);
 }
 const lbl=elm("label","Fil partagé");lbl.htmlFor=picker.id;
 const refresh=elm("button","Actualiser le fil");refresh.type="button";refresh.disabled=true;
 const heading=elm("h3");heading.hidden=true;
 const head=elm("div");head.className="fe-threads-controls";head.append(lbl,picker,refresh);
 const resources=createFEThreadResources({elm,status,request,busy:()=>locked,visible:()=>current,deliver:result=>render(result)});
 root.append(head,heading,resources.panel);
 const requestThread=(fil,action,extra={})=>request("/maquette/fils-recette","POST",{fil,action,...extra});
 function render(result){
  status.textContent="";
  resources.display(result);
 }
 async function load(){
  const rev=++revision, fil=current;
  resources.hide();
  if(!fil){heading.hidden=true;refresh.disabled=true;return;}
  refresh.disabled=false;heading.hidden=false;
  const f=contacts.find(x=>x.fil===fil);
  heading.textContent=labels[f.contexte]+" · "+f.titre+(f.classe?" · "+f.classe:"");
  status.textContent="Lecture du fil…";
  try{const result=await requestThread(fil,"lire");if(rev!==revision)return;render(result);}
  catch{if(rev===revision)error();}
 }
 picker.addEventListener("change",()=>{current=picker.value;load();});
 const refer=new URLSearchParams(location.search);
 const target=refer.get("depuis")==="suivi"?refer.get("classeFil"):null;
 if(target&&contacts.some(f=>f.contexte==="classe"&&f.fil===target)){
  current=picker.value=target;
  await load();
 }
 refresh.addEventListener("click",load);

}


function createFEThreadResources({elm,status,request,busy,visible,deliver}){
 const panel=elm("section");panel.hidden=true;panel.setAttribute("aria-label","Ressources partagées");
 const h=elm("h4","Ressources partagées");
 const hint=elm("p","Choisis une notion du catalogue KermicLab. Aucun fichier ni lien externe.");
 const links=elm("ul");links.setAttribute("aria-label","Liens partagés");
 const empty=elm("p","Aucune ressource partagée dans ce fil.");
 const form=elm("form");
 const field=elm("input");field.id="fe-thread-resource-search";field.type="search";field.placeholder="Ex. fractions";
 const label=elm("label","Filtrer les notions");label.htmlFor=field.id;
 const select=elm("select");select.id="fe-thread-resource-select";select.required=true;
 const label2=elm("label","Notion à partager");label2.htmlFor=select.id;
 const send=elm("button","Partager la notion");send.type="submit";send.disabled=true;
 form.append(label,field,label2,select,send);panel.append(h,hint,links,empty,form);
 let notions=[],ready=false,pending=false,cataloguePromise=null;
 const norm=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
 function filter(){
  const q=norm(field.value.trim()),chosen=select.value;
  select.replaceChildren(new Option("Choisir une notion…",""));
  for(const n of notions.filter(n=>!q||norm(n.titre+" "+(n.matiere||"")).includes(q)).slice(0,75))select.append(new Option(n.titre+(n.matiere?" · "+n.matiere:""),n.id));
  if(Array.from(select.options).some(o=>o.value===chosen))select.value=chosen;
  send.disabled=!ready||!select.value||pending;
 }
 field.addEventListener("input",filter);select.addEventListener("change",()=>{send.disabled=!ready||!select.value||pending;});
 function display(result){
  links.replaceChildren();
  for(const row of result.ressources||[]){
   if(typeof row?.titre!=="string"||typeof row?.url!=="string"||!/^\/maquette-parcours\/parcours\?notion=[a-z0-9][a-z0-9-]{0,99}$/.test(row.url))continue;
   const li=elm("li"),a=elm("a",row.titre);a.href=row.url;li.append(a);links.append(li);
  }
  empty.hidden=links.children.length!==0;
  panel.hidden=false;
  if(!cataloguePromise)cataloguePromise=request("/maquette/catalogue").then(data=>{
   notions=(Array.isArray(data?.notions)?data.notions:[]).filter(n=>n?.type==="notion"&&typeof n.id==="string"&&typeof n.titre==="string").sort((a,b)=>a.titre.localeCompare(b.titre,"fr"));
   ready=true;filter();
  }).catch(()=>{cataloguePromise=null;hint.textContent="Catalogue indisponible. Actualise le fil pour réessayer."});
 }
 form.addEventListener("submit",async e=>{
  e.preventDefault();const fil=visible();if(!fil||pending||busy()||!select.value)return;
  pending=true;filter();status.textContent="Partage…";
  try{
   const result=await request("/maquette/fils-recette","POST",{fil,action:"partager",notion:select.value});
   if(visible()===fil){deliver(result);status.textContent="Notion partagée dans ce fil.";}
  }catch{if(visible()===fil)status.textContent="Partage impossible. Vérifie ton accès et le catalogue."; }
  finally{pending=false;filter();}
 });
 return {panel,display,hide:()=>{panel.hidden=true;links.replaceChildren();}};
}


async function mountPlanningClasses(out,who,request){
 if(who?.role!=="prof"||!out?.isConnected||document.getElementById("planning-classes"))return;
 const section=document.createElement("section");section.id="planning-classes";section.className="pc-panel";section.setAttribute("aria-label","Planning annuel de mes classes");section.tabIndex=-1;
 out.before(section);
 const deep=location.hash==="#planning-classes";
 const h=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function dates(s){return new Date(s+"T12:00:00Z")}
 const dateLabel=s=>{const d=dates(s);return Number.isNaN(+d)?"":new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",timeZone:"UTC"}).format(d)};
 const monthLabel=s=>{const d=dates(s+"-01");return Number.isNaN(+d)?"":new Intl.DateTimeFormat("fr-FR",{year:"numeric",month:"long",timeZone:"UTC"}).format(d)};
 const asDate=(s,v)=>/^\d{4}-\d{2}-\d{2}$/.test(s??"")?s:v;
 const subjects={histoire:"Histoire-géographie",francais:"Français",maths:"Mathématiques",technologie:"Technologie",svt:"SVT",anglais:"Anglais",espagnol:"Espagnol",physique:"Physique-chimie",physique_chimie:"Physique-chimie",philosophie:"Philosophie",ses:"Sciences économiques et sociales",emc:"EMC",eps:"EPS"};
 const types={entrainement:"Entraînement",cours:"Cours",evaluation:"Évaluation",revision:"Révision",remediation:"Remédiation",bilan:"Bilan",diagnostic:"Diagnostic",projet:"Projet"};
 const typeName=t=>types[t]||t||"Séance";
 const classLabel=k=>{
  const label=k.matiereLibelle||subjects[k.matiere]||k.matiere;
  const suffix=String(k.nom||"").split(/[·–]/).at(-1)?.trim();
  const normalized=x=>String(x||"").normalize("NFD").replace(/\p{M}/gu,"").trim().toLowerCase();
  const a=normalized(label),b=normalized(suffix);
  const same=a===b||a==="mathematiques"&&b==="maths"||a==="histoire-geographie"&&["histoire-geo","histoire-geographie"].includes(b);
  return [k.nom,same?"":label].filter(Boolean).join(" · ");
 };
 const list=x=>Array.isArray(x)?x:[];
 const focused=()=>{if(deep){section.focus({preventScroll:true});section.scrollIntoView({block:"start"});}};
 section.innerHTML='<header><span class="pc-kicker">MON AGENDA · ENSEIGNEMENT</span><h2>Planning de mes classes</h2></header><p role="status">Chargement du programme prévisionnel…</p>';
 let data;try{data=await request("/maquette/planning-classes");if(!data||typeof data!=="object"||!Array.isArray(data.classes))throw new Error("planning");}catch{section.querySelector("p").textContent="Le planning des classes est momentanément indisponible. Recharge la page pour réessayer.";focused();return;}
 if(!section.isConnected)return;
 const classes=list(data.classes),yr=String(data.annee||"2026-2027");
 const debut=asDate(data.debut,"2026-08-18"),fin=asDate(data.fin,"2027-07-02");
 const low=debut.slice(0,7),high=fin.slice(0,7);
 const parts=new Intl.DateTimeFormat("fr-FR",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:"Indian/Reunion"}).formatToParts(new Date());
 const now=parts.find(p=>p.type==="year").value+"-"+parts.find(p=>p.type==="month").value;
 const today=now+"-"+parts.find(p=>p.type==="day").value;
 let month=now<low?low:now>high?high:now;
 const periods=list(data.periodes),vac=list(data.vacances),feries=list(data.joursFeries);
 let mode="month",pid=String((periods.find(p=>p.debut<=today&&p.fin>=today)||periods.find(p=>p.debut.slice(0,7)<=month&&p.fin.slice(0,7)>=month)||(now>high?periods.at(-1):periods[0]))?.id??"");
 const preselect=new URLSearchParams(location.search).get("classe");
 let active=classes.find(c=>String(c.id)===preselect)||classes[0],kind="";
 const missing=Boolean(preselect&&!classes.some(c=>String(c.id)===preselect));
 let source="";try{const u=new URL(data.source);if(u.protocol==="https:"&&["www.ac-reunion.fr","ac-reunion.fr","www.reunion.gouv.fr","www.education.gouv.fr","www.service-public.fr"].includes(u.hostname))source=u.href;}catch{}
 const currentPeriod=()=>periods.find(p=>String(p.id)===pid);
 const lastDay=s=>new Date(+dates(s)-86400000).toISOString().slice(0,10);
 const stepMonth=n=>{const d=dates(month+"-01");d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)};
 const schoolBreaks=(from,to)=>vac.filter(v=>v.debut<=to&&(!v.reprise||v.reprise>from));
 const publicHolidays=(from,to)=>feries.filter(v=>v.date>=from&&v.date<=to);
 const breakMarkup=(from,to)=>{
  const closures=schoolBreaks(from,to),days=publicHolidays(from,to);
  if(!closures.length&&!days.length)return "";
  return '<aside class="pc-breaks" aria-label="Dates sans cours"><strong>Vacances et jours fériés</strong><ul>'+closures.map(v=>'<li>'+h(v.titre)+(v.reprise?' · du '+dateLabel(v.debut)+' à la reprise du '+dateLabel(v.reprise):' · à partir du '+dateLabel(v.debut))+'</li>').join("")+days.map(v=>'<li>'+dateLabel(v.date)+' · '+h(v.label)+'</li>').join("")+'</ul></aside>';
 };
 const notionMarkup=e=>list(e.notions).filter(n=>n&&/^[a-z0-9][a-z0-9_-]{0,150}$/i.test(n.id??"")).map(n=>'<a href="/maquette-parcours/parcours?notion='+encodeURIComponent(n.id)+'">Voir la notion <span>'+h(n.titre||n.id)+'</span></a>').join("");
 const eventMarkup=e=>'<li><time datetime="'+h(e.date)+'">'+dateLabel(e.date)+'</time><div><span class="pc-kind">'+h(typeName(e.type))+'</span><strong>'+h(e.titre)+'</strong>'+(typeof e.detail==="string"&&e.detail?'<p>'+h(e.detail)+'</p>':"")+'<div class="pc-notions">'+notionMarkup(e)+'</div></div><span class="pc-when">'+h(e.heure||"")+(e.heure&&e.duree?" · ":"")+(Number.isFinite(e.duree)?h(e.duree)+" min":"")+'</span></li>';
 const chronological=array=>array.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.heure??"").localeCompare(String(b.heure??"")));
 const refsMarkup=refs=>list(refs).flatMap(r=>{try{const u=new URL(r.url);return u.protocol==="https:"&&["eduscol.education.gouv.fr","www.education.gouv.fr"].includes(u.hostname)?['<li><a href="'+h(u.href)+'" target="_blank" rel="noopener noreferrer">'+h(r.titre)+'</a></li>']:[];}catch{return [];} }).join("");
 const intro='<header><span class="pc-kicker">MON AGENDA · ENSEIGNEMENT</span><h2>Planning de mes classes · '+h(yr)+'</h2><p>Programme et évaluations prévisionnels. Les créneaux proposés ne sont pas un emploi du temps confirmé et ne créent aucun devoir élève.</p><p class="pc-reference">La Réunion · heure locale'+(source?' · <a href="'+h(source)+'" target="_blank" rel="noopener noreferrer">Calendrier scolaire officiel</a>':"")+'</p></header>';
 const render=focus=>{
  if(!active){section.innerHTML=intro+'<p role="status">Aucune classe avec un planning prévisionnel n’est rattachée à ce compte.</p>';return;}
  const ev=chronological(list(active.events)),kinds=[...new Set(ev.map(e=>e.type).filter(Boolean))],filtered=ev.filter(e=>!kind||e.type===kind);
  const c=active.couverture??{},notions=Number(c.notions)||0,covered=Number(c.couvertes)||0;
  let from=debut,to=fin,title="Vue annuelle",content="";
  const grand=new Set(["evaluation","diagnostic","bilan"]), assessments=ev.filter(e=>e.type==="evaluation").length;
  if(mode==="month"){from=month+"-01";to=stepMonth(1)+"-01";title=monthLabel(month);}
  if(mode==="period"){const p=currentPeriod();if(p){from=p.debut;to=p.fin;title=p.libelle;}}
  if(mode==="year"){
   content='<div class="pc-year">'+periods.map((p,i)=>{
    const entries=filtered.filter(e=>e.date>=p.debut&&e.date<=p.fin);
    const marks=entries.filter(e=>grand.has(e.type));
    return '<article><h4>'+h(p.libelle)+'</h4><p>'+dateLabel(p.debut)+' au '+dateLabel(p.fin)+'</p><p><strong>'+entries.length+'</strong> séance'+(entries.length===1?"":"s")+(kind?" au filtre":"")+' · <strong>'+marks.length+'</strong> évaluation'+(marks.length===1?"":"s")+'/diagnostic/bilan</p><button type="button" data-pc="open-period" data-index="'+i+'">Voir le détail de '+h(p.libelle)+'</button></article>';
   }).join("")+'</div>';
  }else{
   const shown=filtered.filter(e=>e.date>=from&&(mode==="month"?e.date<to:e.date<=to));
   content=shown.length?'<ol class="pc-events">'+shown.map(eventMarkup).join("")+'</ol>':'<p class="pc-empty">Aucune séance prévue dans cette sélection.</p>';
  }
  const monthCtrl=mode==="month"?'<div class="pc-pagination"><button data-pc="prev" type="button" '+(month<=low?"disabled":"")+' aria-label="Mois précédent">←</button><span>'+h(title)+'</span><button data-pc="next" type="button" '+(month>=high?"disabled":"")+' aria-label="Mois suivant">→</button></div>':"";
  const periodCtrl=mode==="period"?'<label>Période<select data-pc="period-select">'+periods.map((p,i)=>'<option value="'+i+'"'+(String(p.id)===pid?" selected":"")+'>'+h(p.libelle)+'</option>').join("")+'</select></label>':"";
  section.innerHTML=intro+(missing?'<p role="status">La classe demandée ne figure pas dans ce planning. Voici tes classes disponibles.</p>':"")+
   '<div class="pc-controls"><label>Classe et matière<select data-pc="class-select">'+classes.map((k,i)=>'<option value="'+i+'"'+(active===k?" selected":"")+'>'+h(classLabel(k))+'</option>').join("")+'</select></label><div class="pc-views" aria-label="Vue du planning" role="group">'+[["month","Mois"],["period","Période"],["year","Année"]].map(([m,l])=>'<button type="button" data-pc="'+m+'" aria-pressed="'+(mode===m)+'">'+l+'</button>').join("")+'</div>'+periodCtrl+'<label>Type de séance<select data-pc="kind"><option value="">Tous les types</option>'+kinds.map(t=>'<option value="'+h(t)+'"'+(t===kind?" selected":"")+'>'+h(typeName(t))+'</option>').join("")+'</select></label></div>'+
   '<p class="pc-coverage" role="status">'+(notions>0?h(covered)+' sur '+h(notions)+' notions du catalogue KermicLab planifiées':'Couverture du catalogue non renseignée')+(Number(c.complements)>0?' · '+Number(c.complements)+' compléments à préparer':'')+(active.indicatif?' · progression indicative':'')+' · '+assessments+(assessments>1?' évaluations prévues':' évaluation prévue')+' sur l’année</p>'+
   (active.indicatif?'<p class="pc-notice">'+h(active.indicatif)+'</p>':"")+(refsMarkup(active.referencesProgramme)?'<details class="pc-notice"><summary>Repères de programme</summary><ul>'+refsMarkup(active.referencesProgramme)+'</ul></details>':"")+
   '<h3 tabindex="-1" data-pc="heading">'+h(title)+'</h3>'+monthCtrl+breakMarkup(from,mode==="month"?lastDay(to):to)+content;
  if(focus){const el=section.querySelector('[data-pc="'+focus+'"]'); if(el&&!el.disabled)el.focus({preventScroll:true});else section.querySelector('[data-pc="heading"]').focus({preventScroll:true});}
 };
 section.addEventListener("change",e=>{
  const target=e.target,key=target?.dataset?.pc;
  if(key==="class-select"&&classes[Number(target.value)]){active=classes[Number(target.value)];kind="";render(key);}
  else if(key==="kind"){kind=target.value;render(key);}
  else if(key==="period-select"&&periods[Number(target.value)]){pid=String(periods[Number(target.value)].id);render(key);}
 });
 section.addEventListener("click",e=>{
  const btn=e.target.closest?.("button[data-pc]"),key=btn?.dataset.pc;
  if(key==="open-period"&&periods[Number(btn.dataset.index)]){pid=String(periods[Number(btn.dataset.index)].id);mode="period";render("heading");}
  else if(["month","period","year"].includes(key)){mode=key;render(key);}
  else if(key==="prev"||key==="next"){const next=stepMonth(key==="next"?1:-1);if(next>=low&&next<=high){month=next;render(key);}}
 });
 render();focused();
}


// Explicitly enabled per verified account. No messages, page URLs, inputs, keystrokes or titles are sent.
function agendaPrivateTracker(request,view,who){
 const suffix=location.pathname.split("/").filter(Boolean).at(-1)||"";
 const zones=["parcours","apprendre","programme-3e","bureau","discuter","atelier","agenda","famille","enseigner"];
 const zone=suffix.startsWith("jouer-")?"jeu":suffix.startsWith("labo-")?"labo":view==="parcours"&&new URLSearchParams(location.search).has("notion")?"notion":view==="programme-3e"?"programme":view==="apprendre"?"parcours":zones.includes(view)?view:"";
 if(!zone)return;
 let state=null,started=0,stamp=0,lastSent=0,run="",busy=false,queued=null,epoch=0;
 const lastIdle=60000,period=20000;
 const active=()=>document.visibilityState==="visible"&&document.hasFocus();
 const post=payload=>request("/maquette/journal-agenda","POST",payload);
 const updates=typeof BroadcastChannel==="function"?new BroadcastChannel("kermiclab-agenda-journal-"+who.account):null;
 const load=(s)=>{epoch++;started=0;run="";queued=null;state=s?.actif&&s.generation?s:null;stamp=0;};
 const activity=()=>{if(!state||!active())return;const now=Date.now();if(started&&(now-stamp>lastIdle||now-started>7000000))close(Math.min(now,stamp+lastIdle));stamp=now;
  if(!started){started=Math.max(now,state.depuis);lastSent=started;run=crypto.randomUUID();}
 };
 const send=async p=>{
  if(!p)return;if(busy){queued=p;return;}busy=true;
  try{await post(p);}catch{/* Short losses do not change existing measurements. */}
  finally{busy=false;if(queued){const n=queued;queued=null;void send(n);}}
 };
 const flush=end=>{
  if(state&&started&&end-started>=1000&&end-lastSent>=1000){
   lastSent=end;void send({action:"temps",id:run,generation:state.generation,zone,debut:started,fin:end});
  }
 };
 const close=(at=Date.now())=>{flush(at);started=0;run="";};
 if(who?.journal)load(who.journal);
 for(const name of ["pointerdown","keydown","wheel","touchstart"])window.addEventListener(name,activity,{capture:true,passive:true});
 document.addEventListener("visibilitychange",()=>{if(!active())close(Math.min(Date.now(),stamp+lastIdle));});
 window.addEventListener("blur",()=>close(Math.min(Date.now(),stamp+lastIdle)));
 window.addEventListener("pagehide",()=>close(Math.min(Date.now(),stamp+lastIdle)));
 const refresh=async()=>{const v=epoch;try{const s=await request("/maquette/journal-reglages");if(v===epoch&&(!state||s.generation!==state.generation))load(s);}catch{}};
 updates?.addEventListener("message",()=>{load(null);void refresh();});
 if(!who?.journal)void refresh();
 setInterval(()=>{if(!started)return;const now=Date.now();if(!active()||now-stamp>=lastIdle||now-started>7000000)close(Math.min(now,stamp+lastIdle));else flush(now);},period);
 return {update(s){load(s);if(state)activity();updates?.postMessage("etat-modifie");},
  async done(duree){if(!state)return null;return post({action:"seance-faite",id:crypto.randomUUID(),generation:state.generation,zone:"agenda",duree});}};
}


/* Recette UI uniquement. Pas de transmission ni de stockage de contenu. */
const KermicSignalement=(()=>{
 const motifs=Object.freeze({
  harcelement:"Harcèlement ou insultes", menace:"Menace ou intimidation",
  discrimination:"Discrimination", donnees:"Partage de données personnelles",
  autre:"Autre comportement préoccupant"
 });
 function preparer(x){
  if(!Object.hasOwn(motifs,x?.motif??""))return {erreur:"Choisis un motif pour continuer."};
  const description=typeof x.description==="string"?x.description.trim():"";
  const extrait=x.inclure&&typeof x.extrait==="string"?x.extrait.trim():"";
  if(description.length>500||extrait.length>1500)return {erreur:"Raccourcis le texte avant de continuer."};
  if(x.inclure&&!extrait)return {erreur:"Ajoute l’extrait choisi, ou décoche son partage."};
  if((description||extrait)&&x.consentement!==true)return {erreur:"Confirme la lecture par un modérateur humain habilité pour continuer."};
  return {motif:motifs[x.motif],description,extrait};
 }
 function ui(){
  if((document.body.dataset.module??document.body.dataset.view)!=="compte")return;
  const host=document.getElementById("contenu-module")||document.querySelector("main");
  if(!host||document.getElementById("signaler"))return;
  const el=(tag,txt)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;return a;};
  const node=el("section");node.id="signaler";node.className="card fs-board k-report";node.setAttribute("aria-labelledby","k-report-title");
  const title=el("h2","Signaler un comportement");title.id="k-report-title";
  const intro=el("p","Recette locale. Aucun dossier n’est transmis : la revue humaine de préproduction n’est pas encore raccordée.");
  const pane=el("details"), sum=el("summary","Préparer un signalement");
  const form=el("form");form.noValidate=true;
  const wrap=(text,field)=>{const l=el("label",text);l.append(field);return l;};
  const select=el("select");select.append(Object.assign(el("option","Choisir un motif"),{value:""}));
  for(const [k,v] of Object.entries(motifs))select.append(Object.assign(el("option",v),{value:k}));
  const context=el("textarea");context.rows=3;context.maxLength=500;context.autocomplete="off";
  const include=el("input");include.type="checkbox";
  const excerpt=el("textarea");excerpt.rows=3;excerpt.maxLength=1500;excerpt.autocomplete="off";
  const excerptField=wrap("Extrait choisi · masque les informations non nécessaires",excerpt);excerptField.hidden=true;excerpt.disabled=true;
  const consent=el("input");consent.type="checkbox";
  const consentField=wrap(" J’accepte que le modérateur humain habilité lise en clair la description et l’extrait que j’ai choisis. Le reste de l’échange n’est pas partagé.",consent);
  consentField.className="k-report-choice";consentField.prepend(consent);
  const includeField=wrap(" Ajouter un extrait de l’échange (facultatif)",include);includeField.className="k-report-choice";includeField.prepend(include);
  const show=el("button","Vérifier ce que je partagerais");show.type="submit";show.className="primary";
  const feedback=el("p");feedback.setAttribute("role","status");
  const preview=el("section");preview.hidden=true;preview.tabIndex=-1;preview.setAttribute("aria-label","Aperçu du signalement");
  const clear=()=>{preview.replaceChildren();preview.hidden=true;feedback.textContent="";};
  const reset=()=>{form.reset();excerptField.hidden=true;excerpt.disabled=true;clear();};
  for(const field of [select,context,excerpt])field.addEventListener("input",()=>{consent.checked=false;clear();});
  include.addEventListener("change",()=>{excerptField.hidden=!include.checked;excerpt.disabled=!include.checked;if(!include.checked)excerpt.value="";consent.checked=false;clear();});
  consent.addEventListener("change",()=>{feedback.textContent="";});
  pane.addEventListener("toggle",()=>{if(!pane.open)reset();});
  form.addEventListener("submit",e=>{
   e.preventDefault();clear();consent.checked=false;
   const entry={motif:select.value,description:context.value,inclure:include.checked,extrait:excerpt.value};
   const r=preparer({...entry,consentement:true});
   if(r.erreur){feedback.textContent=r.erreur;return;}
   preview.hidden=false;
   preview.append(el("h3","Aperçu · rien n’a été envoyé"),el("p","Motif : "+r.motif));
   if(r.description)preview.append(el("h4","Description"),el("p",r.description));
   if(r.extrait)preview.append(el("h4","Seul extrait partagé"),el("p",r.extrait));
   if(!r.description&&!r.extrait)preview.append(el("p","Aucun texte de l’échange n’est joint."));
   else preview.append(consentField);
   const confirm=el("button","Simuler la confirmation");confirm.type="button";confirm.className="primary";
   const outcome=el("p");outcome.setAttribute("role","status");
   consent.onchange=()=>{outcome.textContent="";};
   confirm.addEventListener("click",()=>{
    const verified=preparer({...entry,consentement:consent.checked});
    outcome.textContent=verified.erreur||"Consentement vérifié pour la simulation. Aucun signalement transmis.";
   });
   preview.append(confirm,outcome);
   preview.append(el("p","L’envoi réel reste indisponible tant qu’un espace de revue humaine habilité n’est pas raccordé."));
   const discard=el("button","Effacer le brouillon");discard.type="button";discard.className="secondary";
   discard.addEventListener("click",()=>{reset();select.focus();});
   preview.append(discard);preview.focus();
  });
  form.append(wrap("Motif",select),wrap("Décris ce qui s’est passé (facultatif)",context),includeField,excerptField,show,feedback);
  pane.append(sum,form,preview);node.append(title,intro,pane);host.append(node);
  function open(){if(location.hash==="#signaler"){pane.open=true;node.scrollIntoView({block:"start"});}}
  addEventListener("hashchange",open);open();
 }
 return Object.freeze({ui,preparer});
})();
if(typeof window!=="undefined"){
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",KermicSignalement.ui,{once:true});else KermicSignalement.ui();
}
if(typeof module!=="undefined")module.exports=KermicSignalement;

/* Scènes IA de démo éditoriales. Ne fait appel ni au modèle ni à la messagerie utilisateur. */
(function demoOrientation(){
 if(document.body.dataset.module!=="discuter"||typeof recetteConnexion==="undefined"||!recetteConnexion.active||recetteConnexion.role!=="eleve")return;
 const main=document.getElementById("contenu-module");if(!main)return;
 const conn=recetteConnexion,account=conn.account;
 const el=(tag,txt)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;return a;};
 void (async()=>{
  let data;try{data=await conn.request("/maquette/carnet-metiers");}catch{return;}
  const p=data?.orientation;if(conn.account!==account||p?.type!=="exploration"||!Array.isArray(p.fils)||!p.fils.length)return;
  const panel=el("section");panel.id="orientation-discussions";panel.className="card orientation-discussions";
  const head=el("h2","Clara et Mehdi : échanges d’orientation");head.id="orientation-fils-titre";panel.setAttribute("aria-labelledby",head.id);
  panel.append(head,el("p","Réponses IA simulées · scénario du 3 décembre 2026. Aucun appel réel et aucun message entre utilisateurs."));
  const ret=el("a","Revoir mes trois parcours dans Mon Parcours");ret.href="/maquette-parcours/parcours#orientation-personnelle";ret.className="secondary";panel.append(ret);
  for(const x of p.fils){
   if(!["clara","mehdi"].includes(x.id)||!Array.isArray(x.tours)||!Array.isArray(x.controle))continue;
   const box=el("details");box.id="orientation-"+x.id;
   const title=el("summary",x.agent+" · "+x.role+" · "+x.titre);box.append(title);
   const hist=el("ol");hist.className="orientation-tours";hist.setAttribute("aria-label","Scène fictive avec "+x.agent);
   for(const [a,m] of x.tours){
    const li=el("li");li.className=a===x.agent?"orientation-agent":"orientation-eleve";
    li.append(el("strong",a+(a===x.agent?" · IA simulée":" · scénario")),el("p",m));hist.append(li);
   }
   const ctl=el("details");ctl.append(el("summary","Critères de contrôle pour la recette sur modèle réel"));
   const list=el("ul");for(const v of x.controle)list.append(el("li",v));ctl.append(list,el("p","Comparer les critères, pas la formulation mot à mot. Aucun verdict réel à ce stade."));
   box.append(hist,ctl);panel.append(box);
  }
  const insert=main.querySelector(".module-intro");if(insert)insert.after(panel);else main.prepend(panel);
  const reveal=()=>{
   const hash=location.hash;if(hash!=="#orientation-discussions"&&!["#orientation-clara","#orientation-mehdi"].includes(hash))return;
   const target=panel.querySelector(hash)||panel;if(target.tagName==="DETAILS")target.open=true;
   target.scrollIntoView({block:"start"});
  };
  addEventListener("hashchange",reveal);reveal();
 })();
})();

;(()=>{
 function klsReturnLink(){
  let url;try{const p=sessionStorage.getItem("kermiclab:recette:retour-profil");if(!p)return;url=new URL(p,location.origin);}catch{return;}
  if(url.origin!==location.origin||url.pathname!=="/maquette-parcours/comptes-recette"||location.pathname===url.pathname)return;
  if(typeof recetteConnexion==="undefined"||!recetteConnexion?.active)return;
  const path=url.pathname+url.search+url.hash;
  const existing=Array.from(document.querySelectorAll('header a[href*="/comptes-recette"],nav a[href*="/comptes-recette"]')).find(a=>a.origin===location.origin);
  if(existing){existing.href=path;return;}
  const nav=document.querySelector("main");if(!nav||document.getElementById("kls-return-link"))return;
  const a=document.createElement("a");a.href=path;a.textContent="← Profils de recette";a.id="kls-return-link";
  a.style.cssText="display:inline-flex;align-items:center;min-height:44px;padding:.3rem .6rem;margin:.25rem 0;color:inherit;font-weight:650";
  nav.prepend(a);
 }
 if(document.readyState==="complete")klsReturnLink();else document.addEventListener("DOMContentLoaded",klsReturnLink,{once:true});
})();

/* Garde UX, non une garantie de sécurité : aucune sortie réseau ni persistance. */
const KlHumanMessageGuard=(()=>{
 const normalized=text=>text.normalize("NFKD").replace(/\p{M}/gu,"").replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g,"").toLowerCase().replace(/\s+/g," ").trim();
 const rules=[
  {id:"menace",pattern:/\b(?:je (?:vais|veux) (?:te |t['’])(?:tuer|frapper|tabasser|crever|agresser)|je te (?:tue|tabasse)|tu vas (?:crever|mourir)|on va (?:te |t['’])(?:tuer|frapper|tabasser|agresser))\b/u,level:"bloque",note:"Cette formulation ressemble à une menace. Ne l’envoie pas. Si tu te sens en danger, parle à un adulte de confiance."},
  {id:"coordonnees",pattern:/(?:\b[\w.%+-]+@[\w.-]+\.[a-z]{2,}\b|\b(?:\+262[ .-]*|0)(?:[0-9][ .-]*){9,10}\b)/u,level:"bloque",note:"Ce brouillon semble contenir une adresse e-mail ou un numéro. Retire les coordonnées personnelles avant de continuer."},
  {id:"attaque",pattern:/\b(?:(?:t['’]es|tu es|vous etes) (?:vraiment |trop |qu['’])?(?:un |une )?(?:idiot[e]?|debile|imbecile|abruti[e]?|nul(?:le)?)|va te faire foutre|ferme ta gueule)\b/u,level:"a-revoir",note:"Cette phrase peut être reçue comme une attaque personnelle. Décris plutôt ce qui s’est passé et ce dont tu as besoin."}
 ];
 function examine(draft){
  if(typeof draft!=="string"||!draft.trim())return {niveau:"vide",conseil:"Écris un brouillon avant de le vérifier."};
  if(draft.length>500)return {niveau:"bloque",code:"longueur",conseil:"Raccourcis ton brouillon à 500 caractères maximum."};
  const text=normalized(draft),found=rules.find(rule=>rule.pattern.test(text));
  return found?{niveau:found.level,code:found.id,conseil:found.note}:{niveau:"ok",conseil:"Aucune alerte repérée par ce contrôle. Relis quand même ton message avant de l’envoyer."};
 }
 return Object.freeze({examine});
})();

/* Human chats are not Lia history. Secret codes and clear text stay in this document's memory. */
function klHumanBinary(bytes){return btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');}
function klHumanBytes(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),x=>x.charCodeAt(0));}
function klHumanStageNewSecret(fil,epoch){
 return 'K1.'+fil+'.'+epoch+'.'+klHumanBinary(crypto.getRandomValues(new Uint8Array(32)));
}
async function klHumanStageSecret(code,fil,epoch){
 const components=/^K1\.([a-f0-9]{32})\.([1-9][0-9]{0,9})\.([a-zA-Z0-9_-]{43})$/.exec(code.trim());
 if(!components||components[1]!==fil||Number(components[2])!==epoch)throw Error('Le code ne correspond pas à ce fil ou à sa clé actuelle.');
 return crypto.subtle.importKey('raw',klHumanBytes(components[3]),{name:'AES-GCM'},false,['encrypt','decrypt']);
}
const klHumanAad=(fil,epoch,actor,id)=>new TextEncoder().encode(JSON.stringify(['kermiclab-human-v1',fil,epoch,actor,id]));
async function klHumanEncrypt(k,fil,epoch,actor,id,txt){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const out=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:klHumanAad(fil,epoch,actor,id)},k,new TextEncoder().encode(txt));
 return {iv:klHumanBinary(iv),chiffre:klHumanBinary(new Uint8Array(out))};
}
async function klHumanDecrypt(k,fil,r){
 const v=await crypto.subtle.decrypt({name:'AES-GCM',iv:klHumanBytes(r.iv),additionalData:klHumanAad(fil,r.epoch,r.acteur,r.id)},k,klHumanBytes(r.chiffre));
 return new TextDecoder('utf-8',{fatal:true}).decode(v);
}
/* Only the encrypted copy is kept in this tab, for this authenticated session. */
const klHumanVaultPrefix='kermiclab:recette:fils-cle:v1:';
function klHumanPurgeVault(storage,keepPrefix='',scope=klHumanVaultPrefix){
 try{for(let i=storage.length-1;i>=0;i--){const k=storage.key(i);if(k?.startsWith(scope)&&(!keepPrefix||!k.startsWith(keepPrefix)))storage.removeItem(k);}}catch{}
}
function klHumanVault({storage,session,id,now=()=>Date.now()/1000}){
 const prefix=klHumanVaultPrefix+id+':';
 const tag=(f)=>prefix+f;
 const snapshot=()=>{const v=session?.();return v?.expire>now()&&/^[A-Za-z0-9_-]{43}$/.test(v.jeton)?v:null;};
 const erase=f=>{try{storage.removeItem(tag(f));}catch{}};
 const box=async s=>crypto.subtle.importKey('raw',new TextEncoder().encode(s.jeton),'HKDF',false,['deriveKey']).then(k=>crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new TextEncoder().encode('KermicLab-Recette-Fils-v1'),info:new TextEncoder().encode(id)},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']));
 const aad=(s,f,e)=>new TextEncoder().encode(JSON.stringify([id,f,e,s.expire]));
 return {erase,valid:()=>!!snapshot(),async read(f,e){
  try{const s=snapshot(),r=JSON.parse(storage.getItem(tag(f)));if(!s||!r||r.epoch!==e||r.expire!==s.expire){erase(f);return null;}
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:klHumanBytes(r.iv),additionalData:aad(s,f,e)},await box(s),klHumanBytes(r.data));
  if(snapshot()?.jeton!==s.jeton)return null;
  return klHumanStageSecret(new TextDecoder().decode(bytes),f,e);
  }catch{erase(f);return null;}
 },async write(f,e,code){
  try{const s=snapshot();if(!s)return;const iv=crypto.getRandomValues(new Uint8Array(12));
   const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(s,f,e)},await box(s),new TextEncoder().encode(code));
   if(snapshot()?.jeton===s.jeton)storage.setItem(tag(f),JSON.stringify({epoch:e,expire:s.expire,iv:klHumanBinary(iv),data:klHumanBinary(new Uint8Array(bytes))}));
  }catch{/* Memory-only fallback when storage is disabled. */}
 }};
}

/* IndexedDB keeps a non-exportable key only on this browser profile. A read
   happens after the server authorizes this account for the current thread/epoch. */
function klHumanDevice(indexedDB=window.indexedDB){
 let opening=null;
 function database(){
  if(!opening)opening=new Promise((resolve,reject)=>{
   const open=indexedDB.open('kermiclab-recette-private-device-v1',1);
   open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains('keys'))open.result.createObjectStore('keys');};
   open.onsuccess=()=>{const db=open.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
   open.onerror=()=>reject(open.error);open.onblocked=()=>reject(Error('Coffre local indisponible.'));
  }).catch(error=>{opening=null;throw error;});
  return opening;
 }
 const tag=(actor,fil)=>/^[a-f0-9-]{36}$/.test(actor)&&/^[a-f0-9]{32}$/.test(fil)?actor+':'+fil:null;
 const run=async(actor,fil,action,epoch,key=null)=>{
  const id=tag(actor,fil);
  if(!id||(action!=='forget'&&(!Number.isSafeInteger(epoch)||epoch<1)))return null;
  try{
   const db=await database();
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction('keys','readwrite'), store=tx.objectStore('keys');let result=null;
    tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    if(action==='forget'){store.delete(id);return;}
    const get=store.get(id);
    get.onsuccess=()=>{
     const r=get.result;
     if(action==='write'){
      if(!r||r.epoch<=epoch)store.put({epoch,key},id);
     }else if(r?.epoch===epoch&&r.key?.extractable===false&&r.key?.algorithm?.name==='AES-GCM'){
      result=r.key;
     }else if(r?.epoch<epoch)store.delete(id);
    };
   });
  }catch{return null;}
 };
 return {read:(a,f,e)=>run(a,f,'read',e),forget:(a,f)=>run(a,f,'forget'),write:(a,f,e,k)=>k?.extractable===false&&k.algorithm?.name==='AES-GCM'?run(a,f,'write',e,k):null};
}

/* Preproduction, one browser identity per fictional account. No private key,
   room key, or decrypted message is sent to the relay. */
function klRelayLocal(dbApi){
 let promise;
 const database=()=>promise??=(new Promise((resolve,reject)=>{
  const req=dbApi.open('kermiclab-relay-e2ee-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('v1');
  req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();promise=null;};resolve(req.result);};
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Appareil indisponible.'));
 })).catch(e=>{promise=null;throw e;});
 return async (id,initial)=>{
  const db=await database();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('v1',initial===undefined?'readonly':'readwrite'), store=tx.objectStore('v1'), q=store.get(id);let value;
   q.onsuccess=()=>{value=q.result;if(value===undefined&&initial!==undefined){value=initial;store.add(value,id);}};
   tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
 };
}
const klRelayCurve={name:'ECDH',namedCurve:'P-256'};
async function klRelayDevice(){
 const pair=await crypto.subtle.generateKey(klRelayCurve,false,['deriveBits']);
 return {privateKey:pair.privateKey,pub:klHumanBinary(new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey)))};
}
const klRelayContext=(fil,epoch,from,to,fromKey,toKey)=>new TextEncoder().encode(JSON.stringify(['kermiclab-cles-fil-v1',fil,epoch,from,to,fromKey,toKey]));
async function klRelayWrapKey(privateKey,peer,context){
 const pk=await crypto.subtle.importKey('raw',klHumanBytes(peer),klRelayCurve,false,[]);
 const secret=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:pk},privateKey,256));
 try{
  const k=await crypto.subtle.importKey('raw',secret,'HKDF',false,['deriveKey']);
  return await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new TextEncoder().encode('kermiclab-private-relay-v1'),info:context},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }finally{secret.fill(0);}
}
async function klRelayWrap(d,from,to,v,fil,epoch,raw){
 const ctx=klRelayContext(fil,epoch,from,to,d.pub,v), iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await klRelayWrapKey(d.privateKey,v,ctx);
 const wrapped=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:ctx},key,raw);
 return {destinataire:to,iv:klHumanBinary(iv),chiffre:klHumanBinary(new Uint8Array(wrapped))};
}
async function klRelayOpen(d,to,from,v,fil,epoch,pack){
 const ctx=klRelayContext(fil,epoch,from,to,v,d.pub), key=await klRelayWrapKey(d.privateKey,v,ctx);
 const raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:klHumanBytes(pack.iv),additionalData:ctx},key,klHumanBytes(pack.chiffre)));
 if(raw.length!==32){raw.fill(0);throw Error('Enveloppe non valide.');}
 return raw;
}
function klRelayClient(api,storage,valid){
 let devicePromise, actorScope;
 const identity=actor=>{
  if(actorScope!==actor){devicePromise=null;actorScope=actor;}
  return devicePromise??=(async()=>{
   let item=await storage('identite:'+actor);
   if(!item)item=await storage('identite:'+actor,await klRelayDevice());
   if(!item?.privateKey||item.privateKey.extractable!==false)throw Error('Clé de cet appareil indisponible.');
   if(!valid())throw Error('Session fermée.');
   await api('cles-inscrire',{pub:item.pub});return item;
  })().catch(e=>{devicePromise=null;throw e;});
 };
 const sync=async(actor,fil,epoch)=>{
  if(!valid())throw Error('Session fermée.');
  const fields={fil,epoch},state=await api('cles-etat',fields);
  if(state.legacy)return {legacy:true};
  const d=await identity(actor);
  const updated=state.appareils?.some(x=>x.acteur===actor)?state:await api('cles-etat',fields);
  if(updated.legacy)return {legacy:true};
  if(!Array.isArray(updated.appareils)||!updated.appareils.some(x=>x.acteur===actor&&x.pub===d.pub))throw Error('Clé de cet appareil non confirmée.');
  const peers=new Map();
  for(const a of updated.appareils){
   if(!/^[a-f0-9-]{36}$/.test(a.acteur)||!/^[A-Za-z0-9_-]{87}$/.test(a.pub))throw Error('Annuaire de clés invalide.');
   const seen=await storage('contact:'+actor+':'+a.acteur,a.pub);if(seen!==a.pub)throw Error('Une clé de contact a changé : échange suspendu.');
   peers.set(a.acteur,a);
  }
  let raw;
  if(updated.initialise){
   const pack=updated.enveloppe,from=pack&&peers.get(pack.emetteur);
   if(!pack||!from)return {attente:true};
   raw=await klRelayOpen(d,actor,from.acteur,from.pub,fil,epoch,pack);
  }else raw=crypto.getRandomValues(new Uint8Array(32));
  try{
   if(!valid())throw Error('Session fermée.');
   const recipients=[...peers.values()].filter(x=>!x.distribue).sort((a,b)=>Number(b.acteur===actor)-Number(a.acteur===actor)).slice(0,18);
   if(recipients.length){
    const envelopes=await Promise.all(recipients.map(a=>klRelayWrap(d,actor,a.acteur,a.pub,fil,epoch,raw)));
    if(!valid())throw Error('Session fermée.');
    try{await api(updated.initialise?'cles-distribuer':'cles-initialiser',{...fields,enveloppes:envelopes});}
    catch(e){if(!updated.initialise||e?.status!==409)throw e;}
   }
   const key=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);
   return {key};
  }finally{raw.fill(0);}
 };
 return {identity,sync};
}

/* Explicit trust and device-scoped envelopes. The device token authorizes
   actions at the relay. It is not a private encryption key or a room secret. */
function klTrustedClient(api,storage,valid){
 let actorId=null, deviceP=null;
 function device(actor){
  if(actorId!==actor){actorId=actor;deviceP=null;}
  return deviceP??=(async()=>{
   let item=await storage('appareil-v2:'+actor);
   if(!item){
    const original=await storage('identite:'+actor);
    const pair=original??await klRelayDevice();
    item=await storage('appareil-v2:'+actor,{...pair,device:crypto.randomUUID(),token:klHumanBinary(crypto.getRandomValues(new Uint8Array(32))),original:!!original});
   }
   if(!item.privateKey||item.privateKey.extractable!==false)throw Error('Clé locale indisponible.');
   return item;
  })().catch(e=>{deviceP=null;throw e;});
 }
 const auth=d=>({device:d.device,token:d.token});
 const fresh=()=>{if(!valid())throw Error('Session fermée.');};
 const state=async actor=>{const d=await device(actor);fresh();return api('appareils-etat',auth(d));};
 async function request(actor){
  const d=await device(actor);fresh();
  let preuve;
  if(d.original){
   let challenge=null;
   try{challenge=await api('appareils-defi',{device:d.device,pub:d.pub});}
   catch(e){if(![403,404,409].includes(e?.status))throw e;}
   if(challenge?.id&&challenge?.pub){
    const ephemeral=await crypto.subtle.importKey('raw',klHumanBytes(challenge.pub),klRelayCurve,false,[]);
    const z=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:ephemeral},d.privateKey,256));
    const context=new TextEncoder().encode(JSON.stringify(['kermiclab-appareil-v2',challenge.id,d.device,d.pub])), joined=new Uint8Array(z.length+context.length);
    try{joined.set(z);joined.set(context,z.length);preuve={id:challenge.id,valeur:klHumanBinary(new Uint8Array(await crypto.subtle.digest('SHA-256',joined)))};}
    finally{z.fill(0);joined.fill(0);}
   }
  }
  fresh();
  return api('appareils-demander',{...auth(d),pub:d.pub,label:'Navigateur',confirme:true,...(preuve?{preuve}:{})});
 }
 async function decide(actor,cible,decision){
  const d=await device(actor);fresh();return api('appareils-decider',{...auth(d),cible,decision});
 }
 const fingerprint=async pub=>{const h=new Uint8Array(await crypto.subtle.digest('SHA-256',klHumanBytes(pub)));return Array.from(h.slice(0,5),x=>x.toString(16).padStart(2,'0')).join(' ').toUpperCase();};
 const label=async actor=>fingerprint((await device(actor)).pub);
 const sync=async(actor,fil,epoch,{existingOnly=false}={})=>{
  const d=await device(actor),fields={...auth(d),fil,epoch};fresh();
  const current=await state(actor);
  if(current.etat!=='fiable')return {trust:current.etat};
  const data=await api('cles2-etat',fields);
  if(data.legacy)return {legacy:true};
  if(existingOnly&&!data.initialise&&!data.autoV1&&!data.legacyV1)return {attente:true};
  if(!Array.isArray(data.appareils)||!data.appareils.some(x=>x.device===d.device&&x.acteur===actor&&x.pub===d.pub))throw Error('Clé d’appareil non confirmée.');
  const peers=new Map();
  for(const a of data.appareils){
   if(!/^[a-f0-9-]{36}$/.test(a.acteur)||!/^[a-f0-9-]{36}$/.test(a.device)||!/^[A-Za-z0-9_-]{87}$/.test(a.pub))throw Error('Annuaire de clés invalide.');
   const seen=await storage('contact-v2:'+actor+':'+a.acteur+':'+a.device,a.pub);
   if(seen!==a.pub)throw Error('Une clé de contact a changé : échange suspendu.');
   peers.set(a.device,a);
  }
  let raw;
  if(data.enveloppe){
   const pa=data.enveloppe,from=peers.get(pa.emetteur);
   // Removed device keys can only be used to open packets issued while that device was trusted.
   if(!from)return {attente:true};
   raw=await klRelayOpen(d,d.device,from.device,from.pub,fil,epoch,pa);
  }else if(data.autoV1||data.legacyV1){
   const pa=data.legacyV1?.enveloppe, candidates=data.legacyV1?.appareils;
   const from=pa&&Array.isArray(candidates)&&candidates.find(a=>a.acteur===pa.emetteur);
   if(!d.original||!from)return {attente:true};
   const seen=await storage('contact:'+actor+':'+from.acteur,from.pub);if(seen!==from.pub)throw Error('Clé historique non confirmée.');
   raw=await klRelayOpen(d,actor,from.acteur,from.pub,fil,epoch,pa);
  }else if(data.initialise)return {attente:true};
  else raw=crypto.getRandomValues(new Uint8Array(32));
  try{
   fresh();
   const recipients=[...peers.values()].filter(x=>!x.distribue).sort((a,b)=>Number(b.device===d.device)-Number(a.device===d.device)).slice(0,18);
   if(recipients.length){
    const envelopes=await Promise.all(recipients.map(a=>klRelayWrap(d,d.device,a.device,a.pub,fil,epoch,raw)));
    fresh();
    try{await api(data.initialise?'cles2-distribuer':'cles2-initialiser',{...fields,enveloppes:envelopes});}
    catch(e){if(!data.initialise||e?.status!==409)throw e;}
   }
   return {key:await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt'])};
  }finally{raw.fill(0);}
 };
 const send=async(actor,payload)=>{const d=await device(actor);fresh();return api('envoyer',{...payload,...auth(d)});};
 const command=async(actor,action,payload)=>{const d=await device(actor);fresh();return api(action,{...payload,...auth(d)});};
 return {state,request,decide,fingerprint,label,sync,send,command};
}

function klTrustPanel({panel,client,session,alive,after,el,btn}){
 let last='',busy=false,timer,actor=null;
 const hiddenKey=()=> 'kermiclab:recette:ignorer-appareil-v2:'+actor;
 const rememberNo=()=>{try{sessionStorage.setItem(hiddenKey(),'1');}catch{}};
 const saidNo=()=>{try{return sessionStorage.getItem(hiddenKey())==='1';}catch{return false;}};
 const put=(element,cls)=>{element.className=cls;panel.append(element);return element;};
 const refresh=async(force=false)=>{
  if(!alive()||!session()||!actor||busy)return;
  let state;
  try{state=await client.state(actor);}catch{if(force){panel.hidden=false;panel.replaceChildren(el('p','Impossible de vérifier la confiance de ce navigateur.'));}return;}
  if(!alive())return;
  const show=state.etat!=='fiable'||state.demandes?.length>0;
  const fingerprint=show?await client.label(actor):'';
  const next=JSON.stringify([state.etat,state.demandes??[],saidNo()]);
  if(!force&&next===last)return;
  last=next;panel.hidden=!show;panel.replaceChildren();
  if(!show){after(state.etat);return;}
  const go=fn=>async()=>{
   if(busy)return;busy=true;
   try{await fn();}catch{panel.append(el('p','Décision non confirmée. Réessaie.'));}
   finally{busy=false;}
   await refresh(true);
  };
  put(el('h3','Navigateur de confiance'),'');
  if(state.etat==='absent'){
   put(el('p',saidNo()?'Ce navigateur n’est pas approuvé. Les fils privés restent indisponibles ici.':'Veux-tu faire confiance à ce navigateur pour tes discussions privées ? Ne le fais pas sur un appareil partagé.'),'');
   put(btn(saidNo()?'Demander la confiance':'Faire confiance à ce navigateur',go(()=>client.request(actor))),'primary');
   if(!saidNo())put(btn('Ne pas faire confiance',async()=>{rememberNo();await refresh(true);}), 'secondary');
  }else if(state.etat==='attente'){
   put(el('p','Demande en attente. Ouvre Discuter sur un navigateur déjà approuvé, puis compare cette empreinte avant de confirmer.'),'');
   put(el('p','Empreinte de ce navigateur : '+fingerprint),'mini');
   put(btn('Vérifier la demande',()=>refresh(true)),'secondary');
  }else if(state.etat==='refuse'){
   put(el('p','Ce navigateur n’a pas été approuvé. Aucune clé ne lui est distribuée.'),'');
  }else if(state.etat==='fiable'){
   put(el('p','N’approuve une demande que si tu l’as lancée et que les deux empreintes correspondent.'),'');
   for(const issue of state.demandes??[]){
    const p=el('div'),fp=await client.fingerprint(issue.pub);
    p.append(el('p',issue.label+' · '+fp),btn('Approuver '+fp,go(()=>client.decide(actor,issue.device,'accepter'))),btn('Refuser '+fp,go(()=>client.decide(actor,issue.device,'refuser'))));panel.append(p);
   }
  }
  after(state.etat);
 };
 const begin=id=>{if(id===actor)return;actor=id;void refresh(true);timer??=window.setInterval(()=>{if(document.visibilityState==='visible')void refresh();},10000);};
 const stop=()=>window.clearInterval(timer);
 return {begin,stop,refresh};
}

const klGroupPageLabels = [
 ['titre','Titre de la page'],['plan','Plan et répartition'],['sources','Sources et notes'],
 ['illustrations','Schémas et illustrations'],['oral','Préparation de l’oral'],['suivi','Décisions et prochaines étapes']
];
const klGroupPageAAD=(fil,epoch,page,bloc,revision,auteur)=>new TextEncoder().encode(JSON.stringify(['kermiclab-groupe-page-v1',fil,epoch,page,bloc,revision,auteur]));
async function klGroupPageSeal(key,r,page,bloc,revision,value){
 const iv=crypto.getRandomValues(new Uint8Array(12)), p=new TextEncoder().encode(value);
 if(p.length>1900)throw Error('Raccourcis cette section avant de l’enregistrer.');
 try{
  const c=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:klGroupPageAAD(r.fil,r.epoch,page,bloc,revision,r.moi)},key,p);
  return {iv:klHumanBinary(iv),chiffre:klHumanBinary(new Uint8Array(c))};
 }finally{p.fill(0);}
}
async function klGroupPageOpen(key,r,row){
 const out=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:klHumanBytes(row.iv),
  additionalData:klGroupPageAAD(r.fil,r.epoch,row.page,row.bloc,row.revision,row.auteur)},key,klHumanBytes(row.chiffre)));
 try{return new TextDecoder('utf-8',{fatal:true}).decode(out);}finally{out.fill(0);}
}
async function klMountGroupPages(space,{r,call,sync,valid}){
 if(r.type!=='groupe'||r.restreint)return;
 const e=(name,t)=>{const a=document.createElement(name);if(t)a.textContent=t;return a;};
 const block=e('section'), info=e('p'), list=e('div'), detail=e('div');
 block.className='kl-pages-privees';
 block.append(e('h4','Pages en coédition'),e('p','Une page partagée par les membres du groupe. Les sections sont chiffrées et modifiables séparément.'),info,list,detail);
 space.append(block);info.setAttribute('role','status');
 const usable=()=>block.isConnected&&valid();
 let key,opened='',loadRevision=0;
 const ask=(action,body={})=>{if(!usable())throw Error('Session fermée.');return call(action,{fil:r.fil,epoch:r.epoch,...body});};
 const button=(t,fn)=>{
  const ab=e('button',t);ab.type='button';
  ab.addEventListener('click',async()=>{if(!usable()||ab.disabled)return;ab.disabled=true;
   try{await fn();}catch(ex){if(usable())info.textContent=ex?.status===404?'Page indisponible sur ce navigateur ou accès modifié.':'Action non confirmée. Tes changements restent dans le champ.';}
   finally{ab.disabled=false;}});
  return ab;
 };
 const clear=()=>{detail.replaceChildren();opened='';loadRevision++;};
 function dirty(){return [...detail.querySelectorAll('textarea,input')].some(a=>a.value!==a.dataset.saved);}
 async function loadPages(){
  const data=await ask('page-liste'), frag=document.createDocumentFragment();
  for(const row of data.pages||[]){
   let title;try{title=await klGroupPageOpen(key,r,row);}catch{title='Titre chiffré indisponible';}
   const node=e('li');node.append(button(title||'Page sans titre',async()=>{
    if(opened===row.page)return;
    if(dirty()){info.textContent='Enregistre tes modifications avant de changer de page.';return;}
    await read(row.page);
   }));frag.append(node);
  }
  if(!usable())return;
  const ul=e('ul');ul.setAttribute('aria-label','Pages partagées du groupe');ul.replaceChildren(frag);
  list.replaceChildren(ul);
  if(!ul.children.length)list.prepend(e('p','Aucune page pour le moment.'));
 }
 async function read(page){
  const n=++loadRevision, data=await ask('page-lire',{page});
  if(!usable()||n!==loadRevision)return;
  const fields=e('div'), rows=new Map((data.blocs||[]).map(b=>[b.bloc,b]));
  for(const [bloc,label] of klGroupPageLabels){
   const wrap=e('div'), lab=e('label',label+' '), t=e(bloc==='titre'?'input':'textarea');
   t.maxLength=bloc==='titre'?90:900;
   if(bloc!=='titre')t.rows=4;
   else t.type='text';
   let row=rows.get(bloc), revision=row?.revision||0;
   try{t.value=row?await klGroupPageOpen(key,r,row):'';}
   catch{wrap.append(e('p',label+' : impossible de déchiffrer cette section.'));fields.append(wrap);continue;}
   if(!usable()||n!==loadRevision)return;
   t.dataset.saved=t.value;lab.append(t);wrap.append(lab);
   const state=e('p'), conflict=e('div');state.setAttribute('role','status');
   const save=button('Enregistrer : '+label,async()=>{
    const draft=t.value.trim();
    if(bloc==='titre'&&!draft){state.textContent='Donne un titre à la page.';return;}
    if(draft===t.dataset.saved){state.textContent='Aucun changement.';return;}
    if(new TextEncoder().encode(draft).length>1900){state.textContent='Cette section est trop longue.';return;}
    const v=revision;
    const payload=await klGroupPageSeal(key,r,page,bloc,v+1,draft);
    if(!usable()||opened!==page||!wrap.isConnected)return;
    try{
     const result=await ask('page-modifier',{page,bloc,base:v,...payload});
     if(!usable()||opened!==page||!wrap.isConnected)return;
     if(result.revision!==v+1)throw Error('Révision non confirmée.');
     revision=result.revision;t.dataset.saved=draft;
     if(t.value.trim()===draft)t.value=draft;
     state.textContent='Enregistré · version '+revision;
     conflict.replaceChildren();
     if(bloc==='titre')await loadPages();
    }catch(ex){
     if(ex?.status!==409)throw ex;
     const remote=(await ask('page-lire',{page})).blocs?.find(b=>b.bloc===bloc);
     if(!usable()||opened!==page||!wrap.isConnected)return;
     if(!remote||remote.revision===v){
      state.textContent='Enregistrement non confirmé. Ton brouillon est conservé.';return;
     }
     const theirText=await klGroupPageOpen(key,r,remote);
     if(!usable()||opened!==page||!wrap.isConnected)return;
     state.textContent='Cette section a changé. Ton brouillon est conservé : compare les deux versions.';
     const preview=e('p',theirText||'Section vide.');
     preview.style.whiteSpace='pre-wrap';
     const review=button('Repartir de la dernière version en gardant mon brouillon',()=>{
      revision=remote.revision;t.dataset.saved=theirText;
      conflict.replaceChildren();
      state.textContent='Adapte ton brouillon si besoin, puis enregistre-le à nouveau.';
     });
     conflict.replaceChildren(e('strong','Dernière version partagée'),preview,review);
    }
   });
   wrap.append(save,state,conflict);fields.append(wrap);
  }
  if(!usable()||n!==loadRevision)return;
  opened=page;
  detail.replaceChildren(fields,button('Actualiser cette page',async()=>{
   if(dirty()){info.textContent='Enregistre tes modifications avant d’actualiser.';return;}
   await read(page);info.textContent='Page actualisée.';
  }),button('Fermer la page',()=>{
   if(dirty()){info.textContent='Enregistre tes modifications avant de fermer.';return;}clear();
  }));
 }
 try{
  const transported=await sync();
  if(!usable())return;
  if(!transported?.key){info.textContent='Ouvre ce fil sur un navigateur de confiance pour accéder à ses pages.';return;}
  key=transported.key;
  await loadPages();
  if(!usable())return;
  const lab=e('label','Titre de la nouvelle page '), t=e('input');
  t.maxLength=90;t.type='text';lab.append(t);
  block.insertBefore(lab,detail);
  block.insertBefore(button('Créer une page partagée',async()=>{
   if(dirty()){info.textContent='Enregistre la page ouverte avant d’en créer une autre.';return;}
   const name=t.value.trim();
   if(!name){info.textContent='Saisis le titre de la nouvelle page.';return;}
   const page=crypto.randomUUID();
   const payload=await klGroupPageSeal(key,r,page,'titre',1,name);
   const response=await ask('page-creer',{page,...payload});
   if(!usable()||response.page!==page)return;
   t.value='';await loadPages();await read(page);
   if(usable())info.textContent='Page créée et partagée avec les membres du groupe.';
  }),detail);
 }catch{if(usable())info.textContent='Les pages ne sont pas disponibles sur ce navigateur.';}
}

function klMountGroupLiaReplay(host,{api,fil,epoch,valid,canSearch,voiceRequest}){
 const el=(tag,txt)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;return a;};
 const root=el('section');root.className='kl-collab-advisors';
 const live=el('p');live.setAttribute('role','status');
 const btn=(name,action)=>{const b=el('button',name);b.type='button';b.className='secondary';b.addEventListener('click',action);return b;};
 const letters=el('dl');
 const quest='On doit expliquer pourquoi la diversité des pollinisateurs compte à La Réunion. Comment faire un exposé de 5 minutes à cinq, sans mélanger pollinisation et fécondation ?';
 const answer='Gardez une question commune et cinq prises de parole de 56 secondes ; réservez 20 secondes aux transitions. Commencez par une observation, puis tracez le trajet du pollen jusqu’au stigmate. La fécondation est une étape distincte : elle survient ensuite, dans l’ovule. Présentez deux exemples de La Réunion uniquement si une source les confirme. Finissez en expliquant pourquoi des pollinisateurs différents ne remplissent pas tous le même rôle et posez votre question au public. Avant l’oral, chacun vérifie une affirmation dans le livrable.';
 const ctrl=typeof klLiaVoiceControls==='function'&&voiceRequest?klLiaVoiceControls(voiceRequest):null;
 const audioWrap=el('div'),audStatus=el('small');audStatus.dataset.klLiaVoiceStatus='';audStatus.setAttribute('role','status');
 let ticket=null;
 const listen=btn('Écouter Lia',async ev=>{
  if(!ev.isTrusted||!ctrl||!alive())return;
  if(listen.getAttribute('aria-pressed')==='true'){ctrl.stop();return;}
  ctrl.arm();
  if(!ticket){
   listen.disabled=true;
   try{ticket=(await api('expose-groupe-voix',{fil,epoch})).preuve;}
   catch{audStatus.textContent='Écoute indisponible pour ce compte.';return;}
   finally{listen.disabled=false;}
  }
  if(alive())void ctrl.click(ev,listen,{liaVoix:ticket,text:answer});
 });
 listen.setAttribute('aria-pressed','false');audioWrap.hidden=true;audioWrap.append(listen,audStatus);window.addEventListener('pagehide',()=>ctrl?.stop(),{once:true});
 const receipt=t=>{live.textContent=t?.appels===1?'Reçu de groupe · '+t.jour+' · 1 appel Brave · '+t.resultats+' résultat(s) sur www.lumni.fr.':'Aucun nouvel appel Brave confirmé.';};
 const alive=()=>root.isConnected&&valid();
 let busy=false;
 const links=el('ol');
 const search=btn('Lancer 1 recherche Brave sur Lumni',async()=>{
  if(busy||!alive())return;busy=true;search.disabled=true;
  try{
   const r=await api('expose-groupe-brave',{fil,epoch});
   if(!alive())return;
   if(r.recu){receipt(r.recu);return;}
   if(r.statut==='sources'){
    receipt({appels:1,jour:new Date().toISOString().slice(0,10),resultats:r.liens.length});
    links.replaceChildren();
    for(const result of r.liens){const u=new URL(result.url);if(u.origin!=='https://www.lumni.fr')continue;
     const li=el('li'),a=el('a',u.pathname.split('/').at(-1).replace(/-/g,' '));a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';li.append(a);links.append(li);
    }
    const note=el('li','Vérifie l’adresse finale et l’éditeur. Résume avec tes mots et distingue le mécanisme général d’un exemple propre à La Réunion. Aucun texte du groupe n’est envoyé à Brave.');
    links.append(note);
   }else{
    live.textContent=r.liaison===1?'Un appel a été enregistré sans liens affichables ('+r.statut+').':'Aucun appel confirmé ('+r.statut+').';
   }
  }catch{if(alive())live.textContent='Recherche non confirmée. Aucun nouvel essai automatique.';}
  finally{busy=false;}
 });
 const replay=btn('Rejouer l’échange de Claire avec Lia',()=>{
  letters.replaceChildren(el('dt','Claire'),el('dd',quest),el('dt','Lia · réponse de démonstration'),el('dd',answer));
  search.hidden=!canSearch;audioWrap.hidden=!canSearch||!ctrl;
 });
 search.hidden=true;
 root.append(el('h3','Lia · répétition de l’exposé SVT'),el('p','Exemple pédagogique de recette sans appel de modèle. Aucun message privé ni contenu de la page collaborative ne lui est transmis.'),replay,letters,audioWrap,search,live,links);host.append(root);
 if(canSearch)void api('expose-groupe-recu',{fil,epoch}).then(x=>{if(alive()&&x.recu){receipt(x.recu);search.disabled=true;}}).catch(()=>{});
}

function klMountGroupAdvisors(container,{call,fil,epoch,alive,onChange,canSearch,voiceRequest}){
 const el=(tag,copy)=>{const e=document.createElement(tag);if(copy!==undefined)e.textContent=copy;return e;};
 const root=el('section');root.className='kl-group-advisors';
 const title=el('h3','Conseillers du groupe');
 const instructions=el('p','Un conseiller est proposé à tout le groupe. Il ne devient disponible qu’après un accord explicite de chaque membre. Ni vos messages ni les ressources privées ne lui sont transmis.');
 const state=el('div');state.setAttribute('role','status');
 const feedback=el('p');feedback.setAttribute('role','status');
 const list=el('ul');const actions=el('div');
 const refresh=el('button','Actualiser les votes');refresh.type='button';refresh.className='secondary';
 actions.append(refresh);root.append(title,instructions,actions,state,list,feedback);container.append(root);
 let current=null,busy=false;
 const schoolLink=el('p','');
 if(fil==='8024ed960efd4c48b73330be294f1141'){
  const link=el('a','Gérer l’accord à l’exposé dans Mon compte');link.href='/maquette-parcours/compte';schoolLink.append(link);schoolLink.hidden=true;
  root.append(schoolLink);
 }
 const active=()=>root.isConnected&&alive();
 const btn=(label,action)=>{
  const e=el('button',label);e.type='button';e.className='secondary';
  e.addEventListener('click',action);return e;
 };
 function render(){
  if(!current)return;
  list.replaceChildren();
  container.querySelector('[data-kl-groupe-lia]')?.remove();
  if(fil==='8024ed960efd4c48b73330be294f1141'&&current.some(a=>a.id==='lia'&&a.etat==='actif')){
   const extra=el('div');extra.dataset.klGroupeLia='';container.append(extra);
   klMountGroupLiaReplay(extra,{api:call,fil,epoch,valid:active,canSearch,voiceRequest});
  }
  for(const a of current){
   const item=el('li');const label=el('strong',a.nom+' · '+a.role);item.append(label);
   const desc=el('p',a.etat==='disponible'?'Pas encore proposé.':a.etat==='refuse'?'Proposition arrêtée après un refus.':a.etat==='actif'?'Disponible avec accord de tout le groupe.':'Proposition à examiner. En attente de l’accord de tout le groupe.');item.append(desc);
   if(a.id==='lia'&&a.etat==='accords-famille'){schoolLink.hidden=false;desc.textContent='Lia reste en attente : les accords familiaux de l’exposé ne sont pas tous valides.';}
   if(a.etat==='disponible')item.append(btn('Proposer '+a.nom,()=>run('conseillers-proposer',a.id)));
   if(a.etat==='en-attente'&&a.maDecision===null){
    item.append(btn('Accepter '+a.nom,()=>run('conseillers-decision',a.id,true)));
    item.append(btn('Refuser '+a.nom,()=>run('conseillers-decision',a.id,false)));
   }
   if((a.etat==='en-attente'||a.etat==='actif')&&a.maDecision===true)item.append(btn('Retirer mon accord pour '+a.nom,()=>run('conseillers-decision',a.id,false)));
   if(a.etat==='actif')item.append(btn('Voir le conseil de '+a.nom,()=>run('conseillers-aide',a.id)));
   list.append(item);
  }
  state.textContent=current.filter(a=>a.etat==='en-attente'&&a.maDecision===null).map(a=>'Vote demandé : '+a.nom+'.').join(' ');
 }
 async function run(action,conseiller,accord){
  if(busy||!active())return;
  busy=true;
  const before=document.activeElement, wasInList=list.contains(before), focusText=before?.textContent;
  for(const b of root.querySelectorAll('button'))b.disabled=true;
  feedback.textContent='';
  try{
   const values={fil,epoch,...(conseiller?{conseiller}:{}),...(accord!==undefined?{accord}:{})};
   const result=await call(action,values);
   if(!active())return;
   if(action==='conseillers-aide'){
    feedback.textContent='Conseil de démonstration, sans appel IA ni accès au fil : '+result.conseil;
   }else{
    current=result.conseillers;render();
    if(action==='conseillers-proposer')feedback.textContent='Proposition envoyée au groupe. Tu peux maintenant voter.';
    if(action==='conseillers-decision')feedback.textContent=accord?'Ton accord est enregistré.':'Ton refus est enregistré. Tu restes membre du groupe.';
    if(action!=='conseillers-etat')onChange?.();
   }
  }catch(e){
   if(!active())return;
   feedback.textContent=e?.status===409?'Le conseil ou le vote n’est plus disponible. Actualise les votes.':'Les conseillers sont indisponibles pour le moment. Actualise le fil.';
  }finally{
   busy=false;
   for(const b of root.querySelectorAll('button'))b.disabled=false;
   if(wasInList&&active()&&(!document.activeElement||document.activeElement===document.body)){
    ([...list.querySelectorAll('button')].find(e=>e.textContent===focusText)||refresh).focus();
   }
  }
 }
 refresh.addEventListener('click',()=>run('conseillers-etat'));
 return run('conseillers-etat');
}

async function mountKlHumanThreads(out,{id,request,initialHuman,session,humanOnly=false}){
 if(!out?.isConnected||!crypto.subtle)return;
 const root=document.createElement('section');
 root.setAttribute('aria-label','Conversation chiffrée');root.className='kl-inbox-human';root.dataset.klHuman='';
 out.klHumanDispose?.();
 const el=(tag,txt)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;return a;};
 const stash=el('div');stash.hidden=true;out.before(stash);
 const status=el('p','');status.setAttribute('role','status');
 const views=el('div'),space=el('section');space.dataset.humanSpace='';views.append(space);root.append(status,views);stash.append(root);
 const compose=el('details');compose.className='kl-inbox-compose';compose.append(el('summary','Nouveau fil ou invitation'));
 const btn=(name,action)=>{const b=el('button',name);b.type='button';b.addEventListener('click',action);return b;};
 const field=(tag,label,id)=>{const e=el(tag);e.id=id;const l=el('label',label);l.htmlFor=id;return [l,e];};
 const opt=(s,label,v)=>s.append(new Option(label,v));
 const api=(action,body={})=>request('/maquette/fils-humains','POST',{action,...body});
 const message=e=>({"403":"Accès refusé.","404":"Ce fil ou ce contact n’est plus disponible.","409":"Actualise le fil avant de poursuivre : état modifié, clé renouvelée ou limite atteinte."}[e?.status]||'Action non confirmée. Réessaie après actualisation.');
 const keys=new Map();let pick='',rev=0,mode='messages',busy=false,data=null,current=null;
 const scope=humanOnly?klHumanVaultPrefix+'qa-':klHumanVaultPrefix;
 klHumanPurgeVault(sessionStorage,klHumanVaultPrefix+id+':',scope);
 const vault=klHumanVault({storage:sessionStorage,session,id}),device=klHumanDevice();
 let sessionStamp=session()?.jeton, relayTick=0;
 const relay=klTrustedClient(api,klRelayLocal(window.indexedDB),()=>alive()&&vault.valid()&&sessionStamp===session()?.jeton);
 const trustPanel=el('section');trustPanel.className='module-card kl-trust-panel';trustPanel.hidden=true;out.before(trustPanel);
 let previousTrust=null,relayBacklogTimer=0, relayBacklogRunning=false;
 function relayBacklog(){
  if(relayBacklogTimer||relayBacklogRunning||!alive()||previousTrust!=='fiable')return;
  relayBacklogTimer=window.setTimeout(async()=>{
   relayBacklogTimer=0;
   if(!alive()||!vault.valid()||sessionStamp!==session()?.jeton)return;
   relayBacklogRunning=true;
   try{for(const r of (data?.fils||[]).slice(0,40)){
    if(!alive()||!vault.valid())break;
    try{await relay.sync(data.moi,r.fil,r.epoch,{existingOnly:true});}catch{}
   }}finally{relayBacklogRunning=false;}
  },1200);
 }
 const trustUI=klTrustPanel({panel:trustPanel,client:relay,session,alive:()=>alive(),el,btn,after(next){
  const before=previousTrust;previousTrust=next;
  if(next==='fiable')relayBacklog();
  if(before!==next&&next==='fiable'&&pick&&!busy)void open(pick);
 }});
 function relayRetry(fil,n,quiet){
  window.clearTimeout(relayTick);
  relayTick=window.setTimeout(async()=>{
   if(n!==rev||!alive()||!vault.valid()||sessionStamp!==session()?.jeton)return;
   if(document.visibilityState!=='visible'||busy){relayRetry(fil,n,quiet);return;}
   if(quiet){try{await relay.sync(current.moi,fil,current.epoch);}catch{}if(n===rev)relayRetry(fil,n,true);}
   else await open(fil);
  },quiet?22000:10000);
 }
 const signature=(f,e)=>f+':'+e;
 const alive=()=>stash.isConnected&&out.isConnected;
 const reportClear=()=>window.dispatchEvent(new CustomEvent('kl-human-report-selection',{detail:null}));
 function guard(t){
  if(typeof KlHumanMessageGuard==='undefined')return {niveau:'bloque',conseil:'La modération locale n’est pas disponible.'};
  return KlHumanMessageGuard.examine(t);
 }
 async function home(next=pick){
  const n=++rev;
  try{const r=initialHuman??await request('/maquette/fils-humains');initialHuman=null;if(!alive()||n!==rev)return;data=r;}
  catch(e){if(!alive()||n!==rev)return;if(e?.status===404){out.klHumanDispose?.();return;}status.textContent=message(e);return;}
  if(!Array.isArray(data?.contacts)||!Array.isArray(data?.fils)||!Array.isArray(data?.invitations)){status.textContent='Annuaire indisponible.';return;}
  renderHome();
  if(typeof data.moi==='string')trustUI.begin(data.moi);
  const recent=new URLSearchParams(location.hash.slice(1)).get('contact');
  if(!next&&typeof recent==='string'&&recent.includes('.')){
   const person=recent.split('.').at(-1);
   const p=data.contacts.find(x=>x.id===person);
   if(p&&compose.querySelector('#kl-human-contact')){compose.open=true;compose.querySelector('#kl-human-contact').value=p.id;}
  }
  if(next)await open(next);
 }
 function bindInbox(){
  const shell=out.querySelector('.discussion-workspace'), sidebar=shell?.querySelector(humanOnly?'#discussion-fils-qa':'#discussion-fils'), list=sidebar?.querySelector('.discussion-fils-list');
  const article=shell?.querySelector('article.discussion-main');
  if(!article||!list||!sidebar)return;
  // Do not read or copy AI drafts or private messages. Only render room metadata in the common list.
  if(pick){article.dataset.klShowHuman='';if(root.parentNode!==article)article.append(root);if(status.parentNode!==root)root.prepend(status);}
  else {delete article.dataset.klShowHuman;if(root.parentNode!==stash)stash.append(root);if(status.parentNode!==compose)compose.append(status);}
  const create=sidebar.querySelector('[data-action="new"]');
  if(create)create.setAttribute('aria-expanded',String(compose.open));
  if(compose.parentNode!==sidebar){
   const heading=sidebar.querySelector('.discussion-section-title');
   if(heading)heading.after(compose);
  }
  const f=sidebar.querySelector('#chat-filter'), input=sidebar.querySelector('#chat-search');
  if(f&&!f.querySelector('option[value="humains"]'))opt(f,'Humains','humains');
  if(f&&!f.querySelector('option[value="favoris"]'))opt(f,'Favoris','favoris');
  if(f&&humanFilter)f.value=humanFilter;
  const filter=f?.value||'all';
  const normal=x=>String(x||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  const q=normal(input?.value), native=[...list.children].filter(x=>!x.hasAttribute('data-kl-human-row'));
  if(filter==='humains'||filter==='favoris')for(const li of native)li.hidden=true;
  else for(const li of native)li.hidden=false;
  for(const li of native){const ai=li.querySelector('[data-action=thread]');if(!ai)continue;
   if(pick&&ai.hasAttribute('aria-current')){ai.dataset.klWasCurrent='';ai.removeAttribute('aria-current');}
   if(!pick&&Object.hasOwn(ai.dataset,'klWasCurrent')){ai.setAttribute('aria-current','true');delete ai.dataset.klWasCurrent;}
  }
  list.querySelectorAll('[data-kl-human-row]').forEach(x=>x.remove());
  let num=0;
  for(const entry of (filter==='favoris'?data?.favoris:data?.fils)||[]){
   const group=entry.type==='groupe', badge=group?'Groupe privé':'Humain · chiffré';
   if(!(filter==='all'||filter==='humains'||filter==='favoris'||(filter==='Groupes'&&group))||!normal(entry.titre+' '+badge).includes(q))continue;
   const li=el('li');li.dataset.klHumanRow='';
   const line=btn('',()=>{compose.open=false;if(matchMedia('(max-width:700px)').matches&&shell.dataset.filsOuverts==='true')shell.querySelector('[data-action=show-list]')?.click();void open(entry.fil,true);});
   line.className='discussion-fil';if(pick===entry.fil)line.setAttribute('aria-current','true');
   const icon=el('span',group?'G':'H');icon.className='discussion-thread-icon';icon.setAttribute('aria-hidden','true');
   const copy=el('span');copy.className='discussion-thread-copy';copy.append(el('strong',(entry.favori?'★ ':'')+entry.titre),el('span',badge+(entry.conseillersEnAttente?' · Sondage conseiller à examiner':'')));
   line.append(icon,copy);li.append(line);list.append(li);num++;
  }
  const n=native.filter(x=>!x.hidden).length;
  const empty=sidebar.querySelector('.discussion-empty');
  if(empty)empty.hidden=!!(n+num);
  let none=sidebar.querySelector('[data-kl-empty]');
  if(!none){none=el('p','Aucun fil pour ce filtre.');none.dataset.klEmpty='';none.className='discussion-empty';list.after(none);}
  none.hidden=!!(n+num)||!!empty;
  const count=sidebar.querySelector('#discussion-fil-count');
  if(count)count.textContent=(num+n)+' fil(s) affiché(s)';
  if(data?.invitations?.length){
   if(!inboxInvite.isConnected)list.after(inboxInvite);
   inboxInvite.textContent='Invitations en attente ('+data.invitations.length+')';
  } else inboxInvite.remove();
 }
 function leaveRoom(clear=true){
  if(clear){pick='';current=null;++rev;space.replaceChildren();reportClear();}
  bindInbox();
 }
 const controller=new AbortController(),{signal}=controller;
 const expiry=window.setTimeout(()=>{if(!vault.valid()){keys.clear();klHumanPurgeVault(sessionStorage,'',scope);leaveRoom();}},Math.max(0,Math.min(2147483000,((session()?.expire??0)-Date.now()/1000)*1000+1000)));
 signal.addEventListener('abort',()=>window.clearTimeout(expiry),{once:true});
 function reconcile(){if(!alive()){observer.disconnect();controller.abort();return;}bindInbox();}
 const observer=new MutationObserver(reconcile);
 observer.observe(out,{childList:true});
 let originalNew=false,humanFilter=false;
 const inboxInvite=btn('',()=>{compose.open=true;compose.querySelector('summary')?.focus();});
 inboxInvite.className='secondary kl-inbox-invite';
 out.addEventListener('change',ev=>{
  if(ev.target.id!=='chat-filter')return;
  humanFilter=['humains','favoris'].includes(ev.target.value)?ev.target.value:false;
  queueMicrotask(bindInbox);
 },{capture:true,signal});
 out.addEventListener('click',ev=>{
  const action=ev.target.closest('button')?.dataset.action;
  if(action==='thread'){
   // An AI thread click restores the native pane, never feeds it human content.
   if(pick)leaveRoom();compose.open=false;return;
  }
  if(action!=='new'||originalNew)return;
  ev.stopImmediatePropagation();
  compose.open=!compose.open;bindInbox();
  if(compose.open)compose.querySelector('summary')?.focus();
 },{capture:true,signal});
 function startAI(){
  leaveRoom();compose.open=false;humanFilter=false;
  const b=out.querySelector('#discussion-fils [data-action="new"]');
  if(!b)return;
  originalNew=true;try{b.click();}finally{originalNew=false;}
 }
 compose.addEventListener('toggle',()=>{out.querySelector('#discussion-fils [data-action="new"]')?.setAttribute('aria-expanded',String(compose.open));},{signal});
 window.addEventListener('pagehide',()=>{controller.abort();observer.disconnect();},{once:true,signal});

 function renderHome(){
  if(!data)return;
  compose.querySelector('[data-kl-compose-controls]')?.remove();
  const panel=el('div');panel.dataset.klComposeControls='';
  const [directLabel,contacts]=field('select','Contacter un participant autorisé','kl-human-contact');
  opt(contacts,'Choisir un contact…','');
  for(const person of data.contacts)opt(contacts,person.nom,person.id);
  if(!humanOnly)panel.append(btn('Lia ou un agent',startAI));
  panel.append(directLabel,contacts,btn('Ouvrir la discussion privée',()=>run(async()=>{
   if(!contacts.value){contacts.focus();return;}
   const r=await api('direct',{contact:contacts.value});compose.open=false;await home(r.fil);
  })),btn('Créer un groupe privé',()=>run(async()=>{const r=await api('groupe');compose.open=false;await home(r.fil);})),
   btn('Actualiser les fils',()=>run(async()=>{await home();})));
  if(data.suite)panel.append(btn('Charger plus de fils',()=>run(async()=>{
   const page=await api('liste',data.suite);
   if(!Array.isArray(page.fils))return;
   const byId=new Map([...data.fils,...page.fils].map(f=>[f.fil,f]));
   data={...data,fils:[...byId.values()],suite:page.suite};renderHome();
  })));
  for(const invitation of data.invitations){
   const row=el('p','Invitation de '+invitation.owner+' · Groupe '+invitation.fil.slice(0,6)+' ');
   row.append(btn('Accepter',()=>run(async()=>{await api('accepter',{fil:invitation.fil});compose.open=false;await home(invitation.fil);})));panel.append(row);
  }
  compose.append(panel);bindInbox();
 }
 async function run(fn){
  if(busy||!alive())return;
  busy=true;
  try{await fn();}catch(e){if(alive())status.textContent=message(e);}
  finally{busy=false;}
 }
 async function open(fil,focusRoom=false){
  const n=++rev;pick=fil;current=null;mode='messages';
  reportClear();
  const space=views.querySelector('[data-human-space]');
  if(!space)return;space.replaceChildren();bindInbox();
  if(!fil)return;
  status.textContent='Chargement du fil privé…';
  try{
   const r=await api('lire',{fil});
   if(!alive()||n!==rev)return;
   current=r;status.textContent='';
   for(const k of keys.keys())if(k.startsWith(fil+':')&&k!==signature(fil,r.epoch))keys.delete(k);
   await renderRoom(space,r,n);
   if(focusRoom&&n===rev)space.querySelector('h2')?.focus();
  }catch(e){if(n===rev&&alive())status.textContent=message(e);}
 }
 async function renderRoom(space,r,n){
  if(!space||!r||!alive()||n!==rev)return;
  space.replaceChildren();const myId=r.moi,paint=Symbol();space.klRelayPaint=paint;
  const heading=el('h2',[...data.fils,...(data.favoris||[])].find(f=>f.fil===r.fil)?.titre||'Fil privé');heading.tabIndex=-1;
  space.append(heading,el('p','Chiffré · Lia et les agents n’ont pas accès à ce fil.'));
  let favorite=!![...data.fils,...(data.favoris||[])].find(f=>f.fil===r.fil)?.favori;
  const star=btn('',()=>run(async()=>{
   const state=await api('favori',{fil:r.fil,favori:!favorite});
   if(!alive()||n!==rev||space.klRelayPaint!==paint)return;
   favorite=state.favori;const entry=[...data.fils,...(data.favoris||[])].find(f=>f.fil===r.fil);if(entry)entry.favori=favorite;
   if(favorite&&entry){data.favoris=[entry,...(data.favoris||[]).filter(f=>f.fil!==r.fil)];}
   else data.favoris=(data.favoris||[]).filter(f=>f.fil!==r.fil);
   displayFavorite();bindInbox();status.textContent=favorite?'Fil ajouté à tes favoris.':'Fil retiré de tes favoris.';
  }));
  function displayFavorite(){star.textContent=favorite?'★ Retirer des favoris':'☆ Ajouter aux favoris';star.setAttribute('aria-pressed',String(favorite));}
  star.className='kl-human-subtle kl-collab-star';displayFavorite();space.append(star);
  const [secretLabel,secret]=field('input','Code de lecture de cette version du fil','kl-human-secret');
  secret.type='password';secret.autocomplete='off';secret.spellcheck=false;secret.inputMode='text';
  const members=()=>{
   const panel=el('div'),ul=el('ul');ul.setAttribute('aria-label','Membres du fil');
   for(const m of r.membres||[]){
    const li=el('li',m.nom+(m.etat==='invite'?' · Invitation non acceptée':''));
    if(r.owner&&m.id!==myId&&(r.type==='groupe'||r.restreint)){
     li.append(btn('Retirer '+m.nom,()=>run(async()=>{
      await api('retirer',{fil:r.fil,contact:m.id});await home(r.fil);status.textContent='Participant retiré. Crée et partage un nouveau code de lecture.';
     })));
    }
    ul.append(li);
   }
   panel.append(ul);
   if(r.owner&&r.type==='groupe'&&!r.restreint){
    const [l,s]=field('select','Inviter un contact autorisé','kl-human-inviter');
    opt(s,'Choisir…','');for(const p of data.contacts)if(!(r.membres||[]).some(m=>m.id===p.id))opt(s,p.nom,p.id);
    panel.append(l,s,btn('Envoyer l’invitation',()=>run(async()=>{
     if(!s.value){status.textContent='Choisis un contact.';return;}
     await api('inviter',{fil:r.fil,contact:s.value});await open(r.fil);if(current){mode='membres';await renderRoom(space,current,rev);}status.textContent='Invitation envoyée. L’accès change seulement après acceptation.';
    })));
   }
   return panel;
  };
  if(r.restreint){space.append(el('p','Accès suspendu : au moins un lien n’est plus autorisé. Le responsable doit retirer le membre concerné.'),members());return;}
  const nav=el('div');nav.setAttribute('aria-label','Onglets du fil');
  for(const [key,name] of [['messages','Messages'],['ressources','Ressources'],['membres','Membres']]){
   const b=btn(name,()=>{mode=key;void renderRoom(space,r,n);});b.setAttribute('aria-pressed',String(mode===key));nav.append(b);
  }
  const actions=el('div');actions.className='kl-human-actions';actions.append(nav);
  const menu=el('details');menu.className='kl-human-menu';menu.append(el('summary','Actions du fil'));
  const refresh=btn('Actualiser le fil',()=>run(async()=>{const keep=mode;await home(r.fil);if(current&&keep!=='messages'){mode=keep;await renderRoom(space,current,rev);}status.textContent='Fil actualisé.';}));refresh.className='kl-human-subtle';menu.append(refresh);
  if(r.type==='groupe'){
   const [label,title]=field('input','Nom du groupe','kl-human-title-edit');title.maxLength=64;
   title.value=data.fils.find(f=>f.fil===r.fil)?.titre||'';
   const form=el('form');const ok=el('button','Renommer le groupe');ok.type='submit';ok.className='kl-human-primary';
   form.append(label,title,el('small','Le titre est visible par les membres. N’y ajoute pas de données sensibles.'),ok);
   form.addEventListener('submit',e=>{e.preventDefault();void run(async()=>{
    const titre=title.value.trim();if(!titre){status.textContent='Saisis un nom de groupe.';title.focus();return;}
    const keep=mode;await api('renommer',{fil:r.fil,titre});await home(r.fil);
    if(current&&keep!=='messages'){mode=keep;await renderRoom(space,current,rev);}
    status.textContent='Nom du groupe mis à jour.';space.querySelector('h2')?.focus();
   });});
   menu.append(form);
  }
  actions.append(menu);space.append(actions);
  if(!humanOnly&&r.type==='groupe'&&mode==='messages'){
   const advisorHost=el('section');advisorHost.className='kl-collab-advisors';space.append(advisorHost);
   void klMountGroupAdvisors(advisorHost,{call:api,fil:r.fil,epoch:r.epoch,voiceRequest:request,canSearch:r.moi==='d18d8ccd-e720-47b1-a500-ddf7f240f86d',alive:()=>alive()&&n===rev&&advisorHost.isConnected&&space.klRelayPaint===paint});
  }
  if(mode==='membres'){space.append(members());return;}
  if(mode==='ressources'){
   const ul=el('ul');ul.setAttribute('aria-label','Liens du catalogue partagés');
   for(const v of r.ressources||[]){
    if(typeof v.url!=='string'||!/^\/maquette-parcours\/parcours\?notion=[a-z0-9-]+$/.test(v.url))continue;
    const li=el('li'),a=el('a',v.titre);a.href=v.url;li.append(a);ul.append(li);
   }
   const [label,choices]=field('select','Notion du catalogue','kl-human-notion');opt(choices,'Choisir une notion…','');
   for(const v of r.catalogue||[])opt(choices,v.titre,v.id);
   space.append(el('h4','Ressources pédagogiques'),el('p','Partage des liens KermicLab et crée une page chiffrée pour travailler à plusieurs.'),ul,label,choices,
    btn('Partager ce lien KermicLab',()=>run(async()=>{
     if(!choices.value){status.textContent='Choisis une notion.';return;}
     await api('partager',{fil:r.fil,epoch:r.epoch,notion:choices.value});
     await open(r.fil);if(current){mode='ressources';await renderRoom(views.querySelector('[data-human-space]'),current,rev);}
     status.textContent='Lien partagé.';
    })));
   if(r.type==='groupe')void klMountGroupPages(space,{r,call:(action,body)=>relay.command(r.moi,action,body),
     sync:()=>relay.sync(r.moi,r.fil,r.epoch),valid:()=>alive()&&n===rev&&space.klRelayPaint===paint&&vault.valid()&&sessionStamp===session()?.jeton});
   return;
  }
  if(sessionStamp!==session()?.jeton){keys.clear();sessionStamp=session()?.jeton;}
  if(!vault.valid()){keys.clear();vault.erase(r.fil);status.textContent='Reconnecte-toi pour ouvrir ce fil privé.';return;}
  const slot=signature(r.fil,r.epoch);
  let transported;
  try{transported=await relay.sync(r.moi,r.fil,r.epoch);}
  catch(error){
   if(n!==rev||space.klRelayPaint!==paint)return;
   const msg=error?.code==='appareil-deja-associe'?'Ce compte a déjà un autre navigateur de confiance.':error?.status===409?'Synchronisation des clés en cours…':'L’échange de clés n’a pas pu être vérifié.';
   status.textContent=msg;
   if(error?.status===409&&error?.code!=='appareil-deja-associe')relayRetry(r.fil,n,false);
   return;
  }
  if(n!==rev||!alive()||space.klRelayPaint!==paint)return;
  if(transported.trust){status.textContent=transported.trust==='attente'?'Ce navigateur attend ton approbation.':'Confirme la confiance de ce navigateur pour ouvrir les messages privés.';void trustUI.refresh();return;}
  if(transported.attente){status.textContent='En attente de la clé chiffrée. Un membre déjà connecté à ce fil doit l’ouvrir.';relayRetry(r.fil,n,false);return;}
  if(transported.key){status.textContent='';relayRetry(r.fil,n,true);}
  const saved=transported.key??keys.get(slot)??await device.read(r.moi,r.fil,r.epoch)??await vault.read(r.fil,r.epoch);
  if(n!==rev||!alive()||!space.isConnected)return;
  if(saved)keys.set(slot,saved);
  const key=saved;
  const signal=el('p','Ce fil a été créé avant l’échange automatique. Le code historique reste nécessaire uniquement si ce navigateur ne possède pas déjà sa clé.');
  const create=btn('Générer un nouveau code local',()=>{secret.value=klHumanStageNewSecret(r.fil,r.epoch);secret.type='text';secret.select();status.textContent='Code généré localement. Copie-le avant de l’utiliser.';});
  const unlock=btn('Utiliser ce code',async()=>{
   try{const code=secret.value.trim(),key=await klHumanStageSecret(code,r.fil,r.epoch);
    if(r.messages?.length)await klHumanDecrypt(key,r.fil,r.messages[0]).catch(()=>{throw Error('Ce code n’ouvre pas les messages de cette version du fil.');});
    if(n!==rev||!vault.valid()||sessionStamp!==session()?.jeton)return;
    await device.write(r.moi,r.fil,r.epoch,key);await vault.write(r.fil,r.epoch,code);if(n!==rev||!vault.valid()||sessionStamp!==session()?.jeton)return;keys.set(slot,key);secret.value='';secret.type='password';await renderRoom(space,r,n);}
   catch(e){status.textContent=e.message||'Code de lecture non valide.';}
  });
  const choice=el('details');choice.open=!key;choice.append(el('summary',key?'Changer de code de lecture':'Déverrouiller ce fil'),signal,secretLabel,secret,create,unlock);
  if(key){const lock=btn('Oublier la clé sur cet appareil',()=>run(async()=>{keys.delete(slot);vault.erase(r.fil);reportClear();await device.forget(r.moi,r.fil);await renderRoom(space,r,n);status.textContent='Clé oubliée sur cet appareil.';}));lock.className='kl-human-subtle';choice.append(lock);}
  if(transported.legacy){create.remove();space.append(choice);}
  const msgs=el('ol');msgs.setAttribute('aria-label','Messages chiffrés du fil');
  let cannot=0;
  if(key){
   const lines=[];
   for(const row of r.messages||[]){
    try{const texte=await klHumanDecrypt(key,r.fil,row);if(n!==rev||!alive()||space.klRelayPaint!==paint||(!transported.key&&!space.contains(choice)))return;
     const li=el('li');li.append(el('strong',row.acteur===myId?'Moi':row.nom),el('p',texte));
     if(row.acteur!==myId&&humanOnly&&data?.dossiersTest){
      const report=el('details');report.className='kl-human-report';
      const recu=el('p');recu.setAttribute('role','status');
      const confirmer=btn('Confirmer le signalement Test',ev=>{
       if(!ev.isTrusted||n!==rev)return;
       void run(async()=>{
        const result=await api('signalement-test',{fil:r.fil,message:row.id});
        if(n===rev&&result?.etat==='recu-test'){
         recu.textContent='Signalement de test reçu · '+result.id;
         confirmer.disabled=true;
        }
       });
      });
      report.append(el('summary','Signalement Test'),el('p','Seules les références du message sont enregistrées. Aucun texte et aucune notification.'),confirmer,recu);
      li.append(report);
     }else if(row.acteur!==myId&&!humanOnly){
      const report=btn('Sélectionner pour signalement',ev=>{
       if(!ev.isTrusted||n!==rev)return;
       window.dispatchEvent(new CustomEvent('kl-human-report-selection',{detail:{fil:r.fil,message:row.id,texte}}));
       status.textContent='Message sélectionné. Vérifie le dossier et confirme dans le formulaire si tu décides de le transmettre.';
      });report.className='kl-human-report';li.append(report);
     }
     lines.push(li);
    }catch{cannot++;}
   }
   for(const li of lines)msgs.append(li);
   if(cannot)space.append(el('p',cannot+' message(s) ne peuvent pas être ouverts avec ce code.'));
  }else if(r.messages?.length)space.append(el('p','Messages disponibles : '+r.messages.length+' · code requis.'));
  space.append(msgs);
  if(!key||transported.legacy)return;
  const [lab,text]=field('textarea','Écrire un message privé fictif','kl-human-message');
  text.rows=3;text.maxLength=500;text.autocomplete='off';
  const send=btn('Envoyer le message chiffré',()=>run(async()=>{
   const txt=text.value.trim(),v=guard(txt);
   if(v.niveau!=='ok'){status.textContent=v.conseil;return;}
   if(/https?:|www\./i.test(txt)){status.textContent='Les liens passent par l’onglet Ressources.';return;}
   const messageId=crypto.randomUUID();
   const payload=await klHumanEncrypt(key,r.fil,r.epoch,myId,messageId,txt);
   if(n!==rev||!alive())return;
   await relay.send(myId,{fil:r.fil,epoch:r.epoch,id:messageId,...payload});
   text.value='';await open(r.fil);status.textContent='Message chiffré envoyé.';
  }));
  const dock=el('div'),tools=el('div');dock.className='kl-human-dock';tools.className='kl-human-dock-actions';send.className='kl-human-primary';tools.append(send);dock.append(lab,text,tools);space.append(dock);
 }
 out.klHumanDispose=()=>{controller.abort();observer.disconnect();window.clearTimeout(relayTick);window.clearTimeout(relayBacklogTimer);trustUI.stop();trustPanel.remove();keys.clear();reportClear();root.remove();compose.remove();inboxInvite.remove();stash.remove();const pane=out.querySelector('[data-kl-show-human]');if(pane)delete pane.dataset.klShowHuman;};
 window.addEventListener('pagehide',out.klHumanDispose,{once:true,signal});
 try{await home('');}catch{if(alive())status.textContent='Messagerie de recette indisponible.';}
}

/* Le déchiffrement des fils appartient au client; ce module n'accède qu'à la sélection explicite. */
function klMountHumanReporting(out,{id,request}){
 if(!out?.isConnected||!id||typeof request!=="function")return;
 const host=document.getElementById("contenu-module")||document.querySelector("main");
 if(!host||document.body.dataset.module!=="discuter"&&document.body.dataset.view!=="discuter")return;
 const prior=host.querySelector("[data-kl-human-report]");
 if(prior?.dataset.klHumanReport===id)return;
 prior?.dispatchEvent(new Event("kl-report-dispose"));prior?.remove();
 const control=new AbortController(), {signal}=control;
 const el=(tag,txt)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;return a;};
 const root=el("section");root.id="signaler";root.dataset.klHumanReport=id;root.className="card fs-board k-report";root.setAttribute("aria-label","Signalement au modérateur");
 root.addEventListener("kl-report-dispose",()=>control.abort(),{once:true});
 const title=el("h2","Signaler un comportement");
 const intro=el("p","Choisis « Sélectionner pour signalement » sur un message humain reçu. Le fil reste privé : seul l’extrait prévisualisé, si tu l’autorises, devient lisible par le modérateur habilité à cette recette.");
 const info=el("p","Vérification de la file de revue…");info.setAttribute("role","status");
 const status=el("p");status.setAttribute("role","status");
 const editor=el("div");editor.hidden=true;
 const select=el("select");select.id="kl-report-raison";select.append(new Option("Choisir un motif…",""));
 const labels={harcelement:"Harcèlement ou insultes",menace:"Menace ou intimidation",discrimination:"Discrimination",donnees:"Partage de données personnelles",autre:"Autre comportement préoccupant"};
 for(const [key,label] of Object.entries(labels))select.append(new Option(label,key));
 const label=el("label","Motif du signalement");label.htmlFor=select.id;
 const join=el("input");join.type="checkbox";
 const joinLabel=el("label");joinLabel.className="k-report-choice";joinLabel.append(join,document.createTextNode(" Joindre le texte de ce message (facultatif)"));
 const clear=el("button","Annuler");clear.type="button";clear.className="secondary";
 const previewButton=el("button","Voir ce qui sera envoyé");previewButton.type="button";previewButton.className="primary";
 const preview=el("section");preview.hidden=true;preview.tabIndex=-1;preview.setAttribute("aria-label","Aperçu du signalement");
 const reports=el("ul");reports.setAttribute("aria-label","Mes signalements");
 let selected=null,available=false,busy=false,generation=0;
 function renderReports(r){
  const names={"a-lire":"À lire","en-revue":"En revue","traite":"Traité","classe":"Classé"};
  reports.replaceChildren();
  for(const x of (Array.isArray(r?.dossiers)?r.dossiers:[]).slice(0,15)){
   reports.append(el("li",(labels[x.motif]||"Signalement")+" · "+(names[x.etat]||"Enregistré")+" · réf. "+String(x.id||"").slice(0,8)));
  }
 }
 async function refresh(){
  try{
   const r=await request("/maquette/signalement-humain","GET");
   if(signal.aborted)return;
   available=r?.disponible===true;
   info.textContent=available?"File privée disponible. La liste de revue n’affiche pas le texte ; l’ouverture d’un dossier est journalisée.":"Transmission indisponible : aucun modérateur n’est actuellement désigné en préprod.";
   renderReports(r);
  }catch{if(!signal.aborted){available=false;info.textContent="Le signalement connecté n’est pas disponible pour ce profil.";} }
  previewButton.disabled=!available||busy;
 }
 function resetPreview(){generation++;preview.replaceChildren();preview.hidden=true;}
 function cancel(){
  selected=null;select.value="";join.checked=false;editor.hidden=true;resetPreview();status.textContent="";
 }
 function receive(ev){
  if(!ev.detail){if(!busy)cancel();return;}
  const {fil,message,texte}=ev.detail||{};
  if(typeof fil!=="string"||!/^[a-f0-9]{32}$/.test(fil)||typeof message!=="string"||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(message)||typeof texte!=="string"||!texte.trim()||texte.length>500||busy)return;
  cancel();selected={fil,message,texte:texte.normalize("NFC").trim()};editor.hidden=false;
  status.textContent="Un message est sélectionné. Rien n’a été transmis.";
  previewButton.disabled=!available;root.scrollIntoView({block:"start"});select.focus();
 }
 select.addEventListener("change",resetPreview,{signal});
 join.addEventListener("change",resetPreview,{signal});
 clear.addEventListener("click",cancel,{signal});
 previewButton.addEventListener("click",()=>{
  resetPreview();
  if(!available||!selected||!Object.hasOwn(labels,select.value)){status.textContent="Choisis un motif et vérifie que la file de revue est disponible.";return;}
  const revision=generation,snapshot={fil:selected.fil,message:selected.message,motif:select.value,extrait:join.checked?selected.texte:null};
  preview.append(el("h3","Aperçu · rien n’a été transmis"),el("p","Motif : "+labels[snapshot.motif]));
  const accept=el("input");accept.type="checkbox";
  if(snapshot.extrait){
   const consent=el("label");
   consent.className="k-report-choice";consent.append(accept,document.createTextNode(" J’accepte que le modérateur désigné lise en clair uniquement cet extrait. Les autres messages ne sont pas joints."));
   const proof=el("blockquote",snapshot.extrait);
   preview.append(el("h4","Extrait unique sélectionné"),proof,consent);
  }else preview.append(el("p","Aucun texte n’est joint. Le dossier contient le motif et la référence du message."));
  const send=el("button","Transmettre au modérateur");send.type="button";send.className="primary";
  send.disabled=Boolean(snapshot.extrait);
  accept.addEventListener("change",()=>{send.disabled=!accept.checked||busy;},{signal});
  send.addEventListener("click",async()=>{
   if(!available||busy||generation!==revision||(snapshot.extrait&&!accept.checked))return;
   busy=true;select.disabled=join.disabled=clear.disabled=previewButton.disabled=send.disabled=true;
   status.textContent="Transmission du dossier…";
   try{
    const success=await request("/maquette/signalement-humain","POST",{...snapshot,accord:snapshot.extrait?"partage-explicite-v1":null});
    if(!success?.id)throw Error("recu-invalide");
    cancel();status.textContent="Signalement transmis à la file privée. Réf. "+String(success.id).slice(0,8)+".";
    void refresh();
   }catch(e){if(!signal.aborted)status.textContent=e?.status===409?"Ce message est déjà signalé. Aucun doublon n’a été ajouté.":"Le signalement n’a pas pu être transmis. Aucun reçu n’a été confirmé.";}
   finally{busy=false;select.disabled=join.disabled=clear.disabled=false;previewButton.disabled=!available;send.disabled=Boolean(snapshot.extrait&&!accept.checked);}
  },{signal});
  preview.append(send);preview.hidden=false;preview.focus();
 },{signal});
 editor.append(label,select,joinLabel,previewButton,clear,preview);
 root.append(title,intro,info,status,editor,reports);
 host.append(root);
 window.addEventListener("kl-human-report-selection",receive,{signal});
 void refresh();
}


// The QA account session is separate from the legacy persona aliases. Mount an
// independent, human-only surface so no guest or agent code receives its token.
async function mountKlQaDiscussion(){
 if(document.body.dataset.module!=='discuter'||recetteConnexion.active)return;
 const existing=document.getElementById('module-body');
 if(!existing||!crypto.subtle)return;
 const session=()=>{
  try{
   const s=JSON.parse(sessionStorage.getItem('kermiclab:compte-local:session'));
   return ['preprod','recette'].includes(s?.nouvelleQa)&&s.serveur?.expire>Date.now()/1000&&
    /^[A-Za-z0-9_-]{43}$/.test(s.serveur.jeton)?s.serveur:null;
  }catch{return null;}
 };
 const token=session()?.jeton;
 if(!token)return;
 const request=async(endpoint,method='GET',body)=>{
  if(endpoint!=='/maquette/fils-humains'||session()?.jeton!==token)throw Object.assign(new Error('session-expiree'),{status:401});
  const headers={authorization:'Bearer '+token};
  if(body)headers['content-type']='application/json';
  const r=await fetch('/recette/discussions-compte',{method,headers,body:body?JSON.stringify(body):undefined,credentials:'same-origin',redirect:'error',cache:'no-store'});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(data.erreur||'discussion-qa-indisponible'),{status:r.status,code:data.erreur});
  return data;
 };
 const statut=document.createElement('p');
 statut.id='qa-discussion-etat';statut.setAttribute('role','status');
 statut.textContent='Vérification de la discussion entre comptes de test…';
 existing.before(statut);
 let initialHuman;
 try{initialHuman=await request('/maquette/fils-humains');}
 catch(e){
  if(session()?.jeton===token)statut.textContent='Discussion de test indisponible'+(Number.isInteger(e.status)?' (HTTP '+e.status+')':'')+'. Aucun message envoyé.';
  return;
 }
 if(!initialHuman||session()?.jeton!==token){statut.remove();return;}
 statut.remove();
 existing.hidden=true;
 const out=document.createElement('section');
 out.className='card';out.setAttribute('aria-label','Discussions entre utilisateurs de test');
 out.innerHTML='<h2>Discussions entre utilisateurs de test</h2><p>Discussions privées chiffrées, sans assistant IA.</p><div class="discussion-workspace"><aside id="discussion-fils-qa"><h3 class="discussion-section-title">Fils et invitations</h3><button type="button" class="discussion-btn" data-action="new" aria-expanded="false">Nouveau fil ou invitation</button><ul class="discussion-fils-list"></ul></aside><article class="discussion-main"></article></div>';
 existing.before(out);
 if(initialHuman.dossiersTest)void mountKlQaEffacement(out,request);
 await mountKlHumanThreads(out,{id:'qa-'+initialHuman.moi,request,initialHuman,session,humanOnly:true});
}

async function mountKlQaEffacement(out,request){
 const dossier=(action)=>request('/maquette/fils-humains','POST',{action});
 const state=await dossier('effacement-test-etat').catch(()=>null);
 if(!out.isConnected||!state?.eligible)return;
 const el=(tag,texte)=>{const a=document.createElement(tag);if(texte)a.textContent=texte;return a;};
 const root=el('details');root.className='card qa-effacement';
 root.append(el('summary','Demande d’effacement de test'),
  el('p','Compte jetable de recette uniquement. Ce formulaire enregistre une demande ; il ne supprime ni les données ni le compte.'));
 const result=el('p');result.setAttribute('role','status');
 const btn=el('button','Confirmer la demande de test');btn.type='button';
 const show=(r)=>{
  if(r?.etat!=='recu-test'||typeof r.id!=='string')throw new Error('recu-test-manquant');
  result.textContent='Demande de test reçue · '+r.id+' · Aucun effacement exécuté.';
  btn.disabled=true;
 };
 if(state.id)show(state);
 btn.addEventListener('click',async ev=>{
  if(!ev.isTrusted||btn.disabled)return;
  btn.disabled=true;
  try{show(await dossier('effacement-test-demander'));}
  catch{btn.disabled=false;result.textContent='Aucun reçu confirmé. Réessaie après actualisation.';}
 });
 root.append(btn,result);out.append(root);
}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{void mountKlQaDiscussion();},{once:true});
 else void mountKlQaDiscussion();
}
