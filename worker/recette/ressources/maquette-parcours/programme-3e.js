(()=>{
"use strict";
const out=document.getElementById("module-body"),status=document.getElementById("module-status"),conn=recetteConnexion;
const root="/maquette-parcours",api="/maquette/programme-3e",picker="/maquette-parcours/comptes-recette?maquette=programme-3e";
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=x=>new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",timeZone:"UTC"}).format(new Date(x+"T12:00Z"));
const mins=n=>n<60?n+" min":Math.floor(n/60)+" h"+(n%60?" "+String(n%60).padStart(2,"0"):"");
const phaseCopy={preparer:"Préparation",valider:"Validation",renforcer:"Renforcement"};
const sign={parent:"Parent",professeur:"Professeur"};
const stateCopy={coupe:"IA désactivée pour cette activité",offre:"Mode déterministe · offre payante active requise","accord-global":"Mode déterministe · autorisation IA du foyer requise",accords:"Mode déterministe · accords Parent et Professeur requis",service:"Mode déterministe · service IA non connecté",actif:"Enrichissement IA disponible sur demande"};
const issue={
 "programme-non-autorise":"Ce programme est réservé à la famille et à la classe de 3e liées au compte de recette.",
 "programme-date-fermee":"L’étape n’est pas ouverte à cette date. La leçon reste consultable.",
 "programme-creneau-occupe":"Ce créneau chevauche déjà une séance ou une activité du parcours.",
 "programme-activite-invalide":"Vérifie la notion, la date, l’heure et la durée.",
 "programme-limite-activites":"La limite de vingt activités supplémentaires est atteinte.",
 "programme-limite-essais":"La limite de vingt essais pour cette notion est atteinte.",
 "programme-ia-indisponible":"L’enrichissement IA n’est pas disponible. Continue avec le cours du site.",
 "programme-ia-quota":"Le plafond des enrichissements de la journée est atteint.",
 "programme-reponses-invalides":"Vérifie que tu as répondu aux trois questions."
};
const link=(href,label,kind="secondary")=>'<a class="'+kind+'" href="'+esc(href)+'">'+esc(label)+'</a>';
const button=(action,label,val="",cls="secondary")=>'<button type="button" class="'+cls+'" data-programme-action="'+action+'" data-val="'+esc(val)+'">'+esc(label)+'</button>';
const note=t=>{if(status)status.textContent=t;};
const chart='<svg viewBox="0 0 270 120" aria-hidden="true" focusable="false"><path d="M11 92c65 12 86-47 145-47s43 32 103-15" fill="none" stroke="#77d7d1" stroke-width="4" stroke-dasharray="6 8"/><g fill="#e1f4ff"><rect x="34" y="46" width="57" height="62" rx="14"/><rect x="117" y="24" width="57" height="62" rx="14"/><rect x="199" y="7" width="57" height="62" rx="14"/></g><g stroke="#3b6897" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M50 66h24m-24 10h24m-24 10h14m80-47v29m-12-11 12 11 12-11m57-15 10 10 17-22"/></g></svg>';
const entry=()=>new URLSearchParams(location.search).get("bloc");
let data,phase="preparer",opened="",focusNotion="",message="",failure="",busy=false,last=null;
const adult=()=>data.role==="parent"||data.role==="professeur";
const target=()=>data.blocs.find(b=>b.id===opened);
const info=(id)=>data.resultats.find(r=>r.notion===id);
const showState=(b)=>stateCopy[b.etat]||"Mode déterministe";
const dateOpen=b=>data.aujourdhui>=b.date&&data.aujourdhui<=(b.phase==="preparer"?data.limitePreparation:data.fin);
const record=b=>b?.notions.length?b.notions:Object.keys(data.notions);
const focus=s=>out.querySelector(s)?.focus();
function showProgramme(){
 const known=Object.keys(data.notions),valid=data.resultats.filter(x=>x.meilleur>=data.seuil).length;
 const prepared=data.resultats.filter(x=>x.prepare===1).length;
 const counts={preparer:data.blocs.filter(b=>b.phase==="preparer").reduce((n,b)=>n+b.minutes,0),
  valider:data.blocs.filter(b=>b.phase==="valider").reduce((n,b)=>n+b.minutes,0)};
 const matieres=new Set(Object.values(data.notions).map(n=>n.matiere));
 const prepTitle="Jusqu’au "+date(data.limitePreparation);
 const validationTitle="Du "+date(data.debut)+" au "+date(data.fin);
 out.innerHTML='<section class="pg-summary"><div><p class="pg-kicker">3e · ANNÉE DE RECETTE</p><h2>Préparer, réviser, valider</h2><p>'+known.length+' notions sur '+data.total+' du catalogue de 3e, soit '+new Intl.NumberFormat("fr-FR",{maximumFractionDigits:1}).format(100*known.length/data.total)+' % des notions de l’année. Les '+matieres.size+' matières déjà abordées sont couvertes.</p><p>Les travaux Fractions et Pythagore restent dans Mon Agenda. Ces notions de niveau antérieur ne sont pas incluses dans le calcul des 30 % de 3e.</p><div class="pg-actions">'+link(root+"/agenda","Mon Agenda")+link(root+"/parcours","Bibliothèque des notions")+'</div></div>'+chart+'</section>'+
 '<div class="pg-counters"><article><h2>Préparation</h2><p>'+esc(prepTitle)+'</p><strong>'+esc(mins(counts.preparer))+'</strong><p>'+prepared+' / '+known.length+' notions préparées</p></article><article><h2>Validation des acquis</h2><p>'+esc(validationTitle)+'</p><strong>'+esc(mins(counts.valider))+'</strong><p>'+valid+' / '+known.length+' notions validées</p></article><article><h2>Règle de validation</h2><p>Cours et activités gratuits.</p><strong>'+data.seuil+' / '+data.questionTotal+'</strong><p>Bonnes réponses par notion. Les scores simulés de Mon suivi ne sont pas repris ici.</p></article></div>'+
 '<section class="pg-section" aria-labelledby="pg-planning"><h2 id="pg-planning">Les étapes du programme</h2><p>En janvier, les séances sont courtes et à faire en autonomie pendant les vacances. Reprise des cours le '+esc(date(data.reprise))+'.</p>'+
 '<div class="pg-actions pg-switch" role="group" aria-label="Phase du programme">'+Object.entries(phaseCopy).map(([v,t])=>'<button type="button" class="secondary" data-programme-action="phase" data-val="'+v+'" aria-pressed="'+(phase===v)+'">'+t+'</button>').join("")+'</div>'+
 (message?'<p role="status" class="pg-msg">'+esc(message)+'</p>':"")+(failure?'<p role="alert" class="pg-msg pg-error">'+esc(failure)+'</p>':"")+
 '<div class="pg-steps">'+data.blocs.filter(b=>b.phase===phase).map(b=>'<article class="pg-step"><div><p class="pg-meta">'+esc(date(b.date))+' · '+esc(b.heure)+' · '+esc(mins(b.minutes))+(b.origine?' · '+esc(sign[b.origine]):'')+'</p>'+
 '<h3>'+esc(b.titre)+'</h3><p>'+esc(b.notions.length?b.notions.map(id=>data.notions[id].titre).join(" · "):"Voir les résultats et reprendre les notions non validées.")+'</p></div>'+
 button("bloc",b.id===opened?"Étape affichée":"Ouvrir cette étape",b.id)+(b.id===opened?'<span class="pg-selected">Sélectionnée</span>':"")+'</article>').join("")+
 (phase==="renforcer"&&!data.blocs.some(b=>b.phase===phase)?'<p>Pas encore de renforcement ajouté.</p>':"")+'</div></section>'+
 (target()?showBlock(target()):"")+(adult()?createActivity(known):"")+
 '<p class="mini pg-foot">Données de préproduction. Aucun résultat n’est envoyé dans un dossier scolaire. Le mode gratuit ne déclenche aucun modèle et reste disponible sans accord IA.</p>';
}
function showBlock(b){
 const choices=record(b);
 const current=choices.includes(focusNotion)?focusNotion:choices[0];
 focusNotion=current;
 const blockHeading='<h2 id="pg-bloc-head" tabindex="-1">'+esc(b.titre)+'</h2><p class="pg-meta">'+esc(date(b.date))+' · '+esc(b.heure)+' · '+esc(mins(b.minutes))+'</p>';
 const grants=adult()&&b.ia?'<div class="pg-grants"><h3>Enrichissement IA pour cette activité</h3><p>Parent : '+grant(b.parent)+' · Professeur : '+grant(b.professeur)+'. L’accord est distinct pour chaque activité et peut être retiré à tout moment. Il ne rend pas une offre payante.</p>'+
  '<div class="pg-actions">'+button("accord","Donner mon accord", "oui")+button("accord","Désactiver pour cette activité","non")+'</div></div>':"";
 const notice='<p class="pg-marker">'+esc(showState(b))+'</p>'+grants;
 const select='<label class="module-control">Notion <select id="pg-notion">'+choices.map(id=>{
  const n=data.notions[id],r=info(id), label=n.matiere+" · "+n.titre+(r?.meilleur>=data.seuil?" · Validée":"");
  return '<option value="'+esc(id)+'"'+(id===current?" selected":"")+'>'+esc(label)+'</option>';
 }).join("")+'</select></label>';
 const lesson=renderNotion(b,current);
 const recap=!b.notions.length?'<p>Reprends une notion fragile à partir de la liste. Une tentative ne fait jamais baisser le meilleur résultat.</p>'+
 '<ul class="pg-recap">'+choices.map(id=>'<li>'+esc(data.notions[id].titre)+' <strong>'+esc(info(id)?.meilleur==null?"Pas encore évaluée":info(id).meilleur+"/"+data.questionTotal)+'</strong></li>').join("")+'</ul>':"";
 return '<section class="pg-section pg-reader" aria-labelledby="pg-bloc-head">'+blockHeading+notice+recap+select+lesson+'</section>';
}
const grant=n=>n===1?"accord donné":n===0?"désactivée":"en attente";
function answerForm(n){
 return '<form data-programme-form="valider" class="pg-question-form"><p>Réponds aux trois questions, puis vérifie tes réponses. Le meilleur score est conservé.</p>'+
 n.questions.map((q,i)=>'<fieldset><legend>'+esc((i+1)+". "+q.enonce)+'</legend>'+
  (q.type==="qcm"?q.choix.map((v,k)=>'<label class="pg-choice"><input type="radio" name="q'+i+'" value="'+k+'" required> '+esc(v)+'</label>').join(""):
   '<label class="module-control">Nombre'+(q.unite?" ("+esc(q.unite)+")":"")+'<input name="q'+i+'" type="text" inputmode="decimal" maxlength="40" required placeholder="Ex. 0,25 ou 1/4"></label>')+'</fieldset>').join("")+
 '<button type="submit" class="primary">Vérifier mes réponses</button></form>';
}
function renderNotion(b,id){
 const n=data.notions[id],r=info(id);
 const intro='<p class="pg-kicker">'+esc(n.tuteur)+'</p><h3>'+esc(n.titre)+'</h3><p>'+esc(n.intro)+'</p><p><strong>Le conseil de ton professeur numérique :</strong> '+esc(n.guide)+'</p><p>Lis la leçon du site, refais un exemple, puis vérifie les acquis.</p>'+
 '<div class="pg-actions">'+link(root+"/parcours?notion="+encodeURIComponent(id),"Lire la leçon et s’entraîner")+
 (!adult()&&b.peutEnrichir&&dateOpen(b)?button("enrichir","Demander un exemple avec l’IA"):"")+'</div>';
 const result=last?.bloc===b.id&&last?.id===id?'<div class="pg-result" tabindex="-1" id="pg-result"><strong>'+last.points+' / '+last.totalQuestions+' · '+(last.valide?"Notion validée":"À consolider")+'</strong><ol>'+
 last.corrections.map((t,i)=>'<li><strong>'+ (last.verdict[i]?"Bonne réponse":"À revoir")+'</strong> : '+esc(t)+'</li>').join("")+'</ol></div>':"";
 const saved=r?.meilleur!=null?'<p class="pg-marker">Meilleur résultat : '+r.meilleur+'/'+data.questionTotal+' · '+r.essais+' essai'+(r.essais===1?"":"s")+'</p>':"";
 const active=!dateOpen(b)?'<p class="pg-marker">'+esc(data.aujourdhui<b.date?"L’étape s’ouvre le "+date(b.date)+".":"Cette fenêtre de travail est terminée.")+'</p>':adult()?'<p class="pg-marker">Le compte élève seul peut remettre son essai.</p>':b.phase==="valider"?answerForm(n):
 r?.prepare?'<p class="pg-marker">Notion préparée.</p>':button("preparer","Marquer la notion préparée",id,"primary");
 return '<article class="pg-lesson">'+intro+saved+result+active+'<p id="pg-enrich" role="status"></p></article>';
}
function createActivity(ids){
 const min=data.aujourdhui>"2026-12-07"?data.aujourdhui:"2026-12-07";
 if(min>data.fin)return "";
 return '<section class="pg-section" aria-labelledby="pg-add"><h2 id="pg-add">Ajouter une activité de renforcement</h2><p>Crée un créneau pour une notion déjà étudiée. L’enrichissement IA est désactivé par défaut. S’il est proposé, les deux accords restent nécessaires.</p>'+
 '<form class="pg-create" data-programme-form="activite"><label class="module-control">Notion <select name="notion" required>'+ids.map(id=>'<option value="'+esc(id)+'">'+esc(data.notions[id].titre)+'</option>').join("")+'</select></label>'+
 '<label class="module-control">Date <input name="date" type="date" required min="'+esc(min)+'" max="'+esc(data.fin)+'"></label><label class="module-control">Heure <input name="heure" type="time" required></label>'+
 '<label class="module-control">Durée (min) <input name="minutes" type="number" value="15" min="5" max="45" required></label>'+
 '<label class="pg-check"><input name="ia" type="checkbox"> Proposer un enrichissement avec l’IA pour cette activité</label>'+
 '<div><button class="primary">Créer l’activité</button></div></form></section>';
}
async function send(body){
 if(busy)return;
 busy=true;message="";failure="";
 const disabled=[...out.querySelectorAll("button,input,select")].filter(x=>!x.disabled);for(const n of disabled)n.disabled=true;
 try{
  const fresh=await conn.request(api,"POST",body);
  if(body.action==="enrichir"){out.querySelector("#pg-enrich").textContent=fresh.texte;return;}
  if(body.action==="valider"){last={...fresh,id:body.notion,bloc:body.bloc};message="Résultat enregistré.";}
  if(body.action==="preparer")message="Notion marquée comme préparée.";
  if(body.action==="accord")message=body.accord?"Ton accord a été enregistré.":"L’enrichissement IA est maintenant désactivé par ton refus.";
  if(body.action==="activite"){phase="renforcer";message="Activité ajoutée à l’agenda de recette.";}
  data=fresh;showProgramme();note(message);
  if(body.action==="valider")focus("#pg-result");
  else if(body.action==="activite")focus('[data-programme-action="phase"][data-val="renforcer"]');
  else focus("#pg-bloc-head");
 }catch(e){
  failure=issue[e.code]||conn.explain(e);
  const old=out.querySelector("#pg-inline-error");if(old)old.remove();
  const node=document.createElement("p");node.id="pg-inline-error";node.setAttribute("role","alert");node.className="pg-msg pg-error";node.textContent=failure;
  const target=out.querySelector(".pg-reader")||out.querySelector("#pg-add")?.parentElement||out;
  target.prepend(node);
 }finally{busy=false;for(const n of disabled)n.disabled=false;}
}
out.addEventListener("click",e=>{
 const hit=e.target.closest("[data-programme-action]");if(!hit||!data||busy)return;
 const a=hit.dataset.programmeAction,v=hit.dataset.val;
 if(a==="phase"&&Object.hasOwn(phaseCopy,v)){phase=v;opened="";message=failure="";showProgramme();focus('[data-programme-action="phase"][data-val="'+v+'"]');}
 if(a==="bloc"&&data.blocs.some(b=>b.id===v)){opened=v;focusNotion="";message=failure="";showProgramme();focus("#pg-bloc-head");}
 if(a==="accord"&&adult()&&target())void send({action:"accord",bloc:opened,accord:v==="oui"});
 if(a==="preparer"&&target())void send({action:"preparer",bloc:opened,notion:v});
 if(a==="enrichir"&&target()?.peutEnrichir)void send({action:"enrichir",bloc:opened,notion:focusNotion});
});
out.addEventListener("change",e=>{if(e.target.id!=="pg-notion"||!Object.hasOwn(data?.notions||{},e.target.value))return;focusNotion=e.target.value;message=failure="";showProgramme();focus("#pg-notion");});
out.addEventListener("submit",e=>{
 const f=e.target.dataset.programmeForm;if(!f)return;e.preventDefault();
 const form=new FormData(e.target);
 if(f==="activite"&&adult())void send({action:f,notion:form.get("notion"),date:form.get("date"),heure:form.get("heure"),minutes:Number(form.get("minutes")),ia:form.has("ia")});
 if(f==="valider"&&target())void send({action:f,bloc:opened,notion:focusNotion,reponses:[0,1,2].map(i=>String(form.get("q"+i)??""))});
});
async function start(){
 conn.mountNotice();const el=document.querySelector(".module-context");if(el)el.hidden=true;
 if(!conn.active){out.innerHTML='<section class="pg-section"><h2>Ouvrir le programme de recette</h2><p>Ce programme est rattaché à l’élève fictif de 3e, à sa famille et à son professeur.</p>'+link(picker,"Choisir un profil de recette","primary")+'</section>';return;}
 out.innerHTML='<p role="status">Chargement du programme…</p>';
 try{
  data=await conn.request(api);conn.note("Programme du compte de recette chargé.");
  const found=target()||data.blocs.find(b=>b.id===entry()), requested=new URLSearchParams(location.search).get("phase");
  if(found){opened=found.id;phase=found.phase;}
  else if(Object.hasOwn(phaseCopy,requested))phase=requested;
  else if(data.aujourdhui>=data.debut)phase="valider";
  showProgramme();if(found)focus("#pg-bloc-head");
 }catch(e){
  out.innerHTML='<section class="pg-section"><h2>Programme indisponible</h2><p role="alert">'+esc(issue[e.code]||conn.explain(e))+'</p>'+link(picker,"Ouvrir un compte de recette")+'</section>';
  conn.note(issue[e.code]||conn.explain(e),true);
 }
}
void start();
})();
