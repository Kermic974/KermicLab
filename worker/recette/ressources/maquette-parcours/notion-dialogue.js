/* One notion thread, shown inline and in Discussions. Tab storage is separated by account. */
const notionDialogue=(()=>{
 "use strict";
 const ROOT="/maquette-parcours", conn=()=>typeof recetteConnexion==="undefined"?null:recetteConnexion;
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const list=x=>Array.isArray(x)?x:[];
 const clip=(x,n)=>typeof x==="string"?x.slice(0,n):"";
 const grade=()=>conn()?.active?conn().niveau:null;
 const describe=slug=>typeof careerTeaching==="undefined"?null:careerTeaching.teacher(slug,grade());
 const safe=(s,n=100)=>typeof s==="string"&&s.length>0&&s.length<=n&&/^[a-z0-9][a-z0-9-]*$/.test(s);
 function threadId(slug){
  if(!safe(slug)||!describe(slug))return "";
  let h=2166136261;for(const c of slug)h=Math.imul(h^c.charCodeAt(0),16777619);
  return "notion-"+slug.slice(0,44)+"-"+(h>>>0).toString(16);
 }
 function url(slug,metier="",withAnchor=true){
  return ROOT+"/parcours?"+new URLSearchParams({notion:slug,...(safe(metier)?{metier}:{})})+(withAnchor?"#discussion-notion":"");
 }
 const talkURL=slug=>ROOT+"/discuter#fil="+threadId(slug);
 function who(){
  const c=conn();
  if(c?.active){
   if(!safe(c.account,65))return null;
   try{
    if(sessionStorage.getItem("kermiclab:maquette:recette")!==c.account)return null;
    const live=JSON.parse(sessionStorage.getItem("kermiclab/personas/"+c.account+"/kermiclab:compte-local:session"));
    if(!Number.isFinite(live?.serveur?.expire)||live.serveur.expire<=Date.now()/1000)return null;
    return {account:c.account,prefix:"recette:"+c.account,connected:true};
   }catch{return null;}
  }
  const role=demoPersonas.load().role;
  return ["eleve","parent","prof","solo"].includes(role)?{role,prefix:"demo:"+role,connected:false}:null;
 }
 const threadStore=a=>"kermiclab:maquette:discussions-recette:v1:"+a.account;
 function read(a){
  if(!a)return [];
  if(!a.connected)return list(demoPersonas.load(a.role).threads);
  try{return list(JSON.parse(sessionStorage.getItem(threadStore(a)))).filter(f=>safe(f?.id,65)&&Array.isArray(f.turns)).slice(0,30);}catch{return [];}
 }
 function keep(a,f){
  const before=read(a), previous=before.find(t=>t.id===f.id);
  if(!previous&&before.length>=30)return false;
  const threads=[f,...before.filter(t=>t.id!==f.id)];
  try{
   if(a.connected)sessionStorage.setItem(threadStore(a),JSON.stringify(threads));
   else{
    const model=demoPersonas.load(a.role);
    demoPersonas.save({...model,threads});
    // This overview uses the same in-page demo model for its other sections.
    if(document.body.dataset.view==="parcours"&&typeof state!=="undefined"&&state.role===a.role)state.threads=threads;
   }
   return read(a).some(x=>x.id===f.id&&x.turns.length===f.turns.length);
  }catch{return false;}
 }
 const savedDraft=(a,id)=>"kermiclab:maquette:brouillon-notion:v1:"+a.prefix+":"+id;
 function draft(a,id){try{return clip(sessionStorage.getItem(savedDraft(a,id)),500);}catch{return "";}}
 function setDraft(a,id,text){try{if(text)sessionStorage.setItem(savedDraft(a,id),clip(text,500));else sessionStorage.removeItem(savedDraft(a,id));}catch{}}
 function demoReply(t,text,lesson=""){
  const excerpt=clip(lesson,290).trim();
  return (excerpt?"Repère de la fiche : "+excerpt+"\n\n":"Pour explorer « "+t.title+" », commence par un exemple de la fiche. ")+
   (/(erreur|bloqu|vérifi)/i.test(text)?"Repère le premier passage que tu ne peux pas expliquer, puis demande-toi ce qui change si tu prends un cas plus simple.":"Essaie de redire l’idée avec tes mots. Quel petit exemple choisirais-tu pour vérifier que tu l’as comprise ?");
 }
 const assets=agent=>safe(agent,60)&&(agent==="lia"||agent.startsWith("prof-"))?ROOT+"/identite-"+agent+".svg":ROOT+"/identite-lia.svg";
 // The inline tutor only reads published curriculum already in the page. It has no transport.
 const norm=s=>String(s??"").toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/[’']/g," ");
 const bridges={
  fractions:["proportionnalite","pourcentages-et-evolutions-c4","mouvement-et-vitesse-6e"],
  pythagore:["triangles-et-constructions-c4","trigonometrie-triangle-rectangle-c4","mouvement-et-vitesse-6e"],
  proportionnalite:["fractions","pourcentages-et-evolutions-c4","mouvement-et-vitesse-6e"],
  vitesse:["mouvement-et-vitesse-6e","proportionnalite"],
  "nutrition-et-digestion":["respiration-et-circulation","pourcentages-et-evolutions-c4"],
  statistiques:["pourcentages-et-evolutions-c4","mouvement-et-vitesse-6e"]
 };
 const connections={
  "fractions:proportionnalite":"Une fraction exprime une part ou un rapport. Pour comparer deux partages, garde le même tout ou utilise des fractions équivalentes.",
  "fractions:mouvement-et-vitesse-6e":"La barre de fraction représente une division. En physique, distance ÷ durée donne une vitesse moyenne : il faut garder les unités.",
  "proportionnalite:mouvement-et-vitesse-6e":"À vitesse constante, doubler la durée double la distance. Distingue cette situation de la vitesse moyenne.",
  "pythagore:triangles-et-constructions-c4":"Repère l’angle droit avant de choisir l’hypoténuse et d’utiliser Pythagore.",
  "nutrition-et-digestion:pourcentages-et-evolutions-c4":"Un pourcentage peut aider à comparer la part d’un nutriment dans deux portions de masse différente."
 };
 const stateClean=s=>({
  suggested:safe(s?.suggested)?s.suggested:"",
  q:Number.isInteger(s?.q)?s.q:-1, hint:Number.isInteger(s?.hint)?Math.min(12,Math.max(0,s.hint)):0,
  state:["question","indice","réussi","correction","à reprendre"].includes(s?.state)?s.state:"",
  lastLesson:["exemple","méthode","exercice","indice","reformulation"].includes(s?.lastLesson)?s.lastLesson:"",
  path:["exemple","méthode","exercice","indice","reformulation","autre notion","interdisciplinaire"].includes(s?.path)?s.path:""
 });
 const cap=x=>clip(x,380).trim();
 function curriculum(row,entry,resolve){
  const cur=describe(row.id);
  const rec=[...new Set([...list(row.prerequis),...list(bridges[row.id])])].flatMap(id=>{
   const n=resolve(id), t=n&&describe(id);return t?[{id,title:t.title,agent:t.agent,subject:n.matiere}]:[];
  });
  const practice=list(entry?.[2]).filter(x=>Array.isArray(x)&&cap(x[1])&&(
   x[6]==="qcm"&&Number.isInteger(x[3])&&!!x[2]?.[x[3]]||x[6]==="nombre"&&Number.isFinite(x[3])));
  const sect=list(entry?.[1]), points=sect.flatMap(s=>[s[3],...list(s[2])]).map(cap).filter(Boolean);
  return {cur,practice,points,steps:sect.flatMap(s=>list(s[5])).map(cap).filter(Boolean),
   intra:rec.filter(n=>cur.agent!=="lia"&&n.agent===cur.agent&&n.subject===row.matiere).slice(0,3),
   inter:rec.filter(n=>n.subject!==row.matiere).slice(0,2),
   published:points[0]||cap(entry?.[0])||""};
 }
 const phrases={example:"Un exemple concret",method:"La méthode",check:"Vérifier ma compréhension",hint:"Un indice",other:"Relier à une notion du même prof",lia:"Croiser avec une autre matière",solution:"Voir la correction",again:"Un autre exercice"};
 function evaluate(q,text,index){
  if(q[6]==="qcm"){
   if(Number.isInteger(index))return index===q[3];
   const clean=norm(text).trim().replace(/[.?!]$/,"");
   const match=q[2].findIndex(x=>norm(x).trim()===clean);
   if(match>=0)return match===q[3];
   if(/^[a-z]$/.test(clean)&&clean.charCodeAt(0)-97<q[2].length)return clean.charCodeAt(0)-97===q[3];
   return null;
  }
  let raw=text.trim();
  if(q[7]&&raw.endsWith(q[7]))raw=raw.slice(0,-q[7].length).trim();
  const num=s=>Number(s.replace(",","."));
  const part=/^([-+]?\d+(?:[,.]\d+)?)\s*\/\s*([-+]?\d+(?:[,.]\d+)?)$/.exec(raw);
  if(!part&&/ecris une fraction/.test(norm(q[1])))return null;
  if(!part&&!/^[-+]?\d+(?:[,.]\d+)?$/.test(raw))return null;
  if(part&&num(part[2])===0)return false;
  const val=part?num(part[1])/num(part[2]):num(raw);
  if(Math.abs(val-q[3])>Math.max(1e-8,q[8]||0))return false;
  if(/simplifi.*(?:au maximum|irreductible)/.test(norm(q[1]))&&part){
   const gcd=(a,b)=>b?gcd(b,a%b):a;
   if(!part.slice(1).every(x=>/^[-+]?\d+$/.test(x))||gcd(Math.abs(num(part[1])),Math.abs(num(part[2])))!==1)return "reduce";
  }
  return true;
 }
 function answer(c,s,text,key,index){
  const w=norm(text), q=c.practice[s.q], pending=q&&["question","indice","à reprendre"].includes(s.state);
  const target= n=>n.id.split("-").filter(k=>k.length>4&&!(["college","terminale","premiere","seconde"].includes(k))).some(k=>new RegExp("\\b"+k+"\\b").test(w));
  const namedInter=c.inter.find(target),namedIntra=c.intra.find(target);
  const intent=key||(/interdisciplin|autre(s)? matiere|croiser|\blia\b|\b(?:en|avec (?:la|les|le)) (?:physique|chimie|svt|maths|technologie|histoire|geographie|francais)\b/.test(w)||namedInter?"lia":
    /autre(?:s)? notion|prerequis|aller plus loin/.test(w)||namedIntra?"other":/indice|bloqu|je ne sais pas/.test(w)?"hint":
    /exemple/.test(w)?"example":/corrig|solution/.test(w)?"solution":/verifi|test|quiz|exercice|entraine/.test(w)?"check":/methode|regle|comment faire|etape/.test(w)?"method":"");
  if(intent==="lia"||intent==="other")s.suggested=(intent==="lia"?namedInter:namedIntra)?.id||"";
  const point=c.points.find(p=>p!==c.published)||c.published;
  const summary=()=>c.published||"Cette fiche n’a pas encore de repère de cours exploitable ici. Tu peux lire la fiche ou demander un éclairage dans Discuter.";
  const item=k=>c.practice[k];
  switch(intent){
   case "lia":s.path="interdisciplinaire";return c.inter.length?"On peut changer de point de vue : « "+(namedInter||c.inter[0]).title+" » est une piste issue du catalogue. Je peux donner à Lia le repère travaillé et la prochaine question.":"Pour croiser les matières, je peux passer la main à Lia avec le repère étudié. Aucune autre fiche n’est proposée ici sans lien identifié.";
   case "other":s.path="autre notion";return c.intra.length?"Pour aller plus loin avec moi, regarde « "+(namedIntra||c.intra[0]).title+" ». On peut reprendre dans Discuter avec le repère de départ et la notion à approfondir.":"Je n’ai pas identifié de fiche liée suivie par le même professeur. On peut continuer sur cette notion ou demander un autre regard à Lia.";
   case "example":s.path="exemple";return c.steps.length?"Exemple de la fiche :\n"+c.steps.slice(0,3).join("\n")+"\n\nÀ ton tour : quel est le premier geste à refaire ?":point?"Repère de la fiche : "+point+"\n\nPeux-tu l’appliquer à un cas plus simple ?":summary();
   case "method":s.path="méthode";return (point?"Point de départ : "+point+"\n\n":"")+"1. Repère ce qu’on te demande.\n2. Choisis la règle de la fiche qui s’applique.\n3. Vérifie ton résultat avec un cas simple.";
   case "check":
   case "again":{
    s.path="exercice";
    if(!c.practice.length)return summary()+"\n\nAvec tes mots, donne une idée clé et un exemple. Il n’y a pas de correction automatique pour une réponse libre.";
    s.q=intent==="again"?(s.q+1)%c.practice.length:Math.max(s.q,0);s.hint=0;s.state="question";
    const next=item(s.q);return next[1]+(next[7]?" ("+next[7]+")":"");
   }
   case "hint":{
    s.path="indice";
    if(!q||!pending)return (point?"Relis ce repère : "+point+"\n\n":"")+"Isole le mot ou l’étape qui te bloque. Tu peux aussi lancer une question guidée pour avancer par petits pas.";
    const hints=list(q[5]).map(cap).filter(Boolean);
    s.state="indice";
    if(!hints.length)return "Relis précisément la question. Identifie ce qu’il faut trouver, puis élimine une piste qui ne peut pas convenir.";
    const i=Math.min(s.hint,hints.length-1);s.hint=i+1;return "Indice "+(i+1)+"/"+hints.length+" : "+hints[i]+(i===hints.length-1?"\nEssaie une réponse avant d’ouvrir la correction.":"");
   }
   case "solution":
    if(!q)return "Choisis d’abord une question guidée. Tu pourras ensuite regarder sa correction.";
    s.state="correction";return "Correction de la fiche : "+(cap(q[4])||(q[6]==="qcm"?q[2][q[3]]:q[3]+(q[7]?" "+q[7]:"")));
   default:
    if(pending){
     const result=evaluate(q,text,index);
     if(result===true){s.state="réussi";return "Exact ! "+(cap(q[4])||"Peux-tu expliquer comment tu as trouvé ?");}
     if(result==="reduce"){s.state="à reprendre";return "Ta fraction a la bonne valeur, mais elle n’est pas encore irréductible. Cherche un diviseur commun au numérateur et au dénominateur.";}
     if(result===false){s.state="à reprendre";return "Pas encore. Reviens à la question : "+q[1]+"\nEssaie un indice, puis propose une autre réponse.";}
     return q[6]==="qcm"?"Je ne reconnais pas ce choix. Sélectionne une proposition ci-dessous ou demande un indice.":"Je ne peux pas vérifier cette formulation. Écris ton résultat sous forme de nombre ou de fraction, ou demande un indice.";
    }
    s.path="reformulation";return summary()+"\n\nPour aller plus loin ici, choisis une méthode, un exemple ou une question guidée. Je ne peux pas vérifier une explication libre.";
  }
 }
 function handoff(f){
  const h=f?.notionHandoff, src=h&&describe(h.source), dst=h&&describe(h.target);
  if(!src||!dst||!["lia","prof"].includes(h.mode)||h.mode==="prof"&&(src.agent==="lia"||src.agent!==dst.agent||h.source===h.target))return null;
  return {mode:h.mode,src,dst,source:h.source,target:h.target,agent:h.mode==="lia"?"lia":dst.agent,
   recap:clip(h.recap,450),question:clip(h.question,280),draft:clip(h.draft,280)};
 }
 function handoffPanel(f){
  const h=handoff(f);if(!h)return "";
  return '<aside class="discussion-career" aria-label="Contexte du relais"><strong>'+esc(h.mode==="lia"?"Relais interdisciplinaire vers Lia":"Poursuite avec "+h.dst.label)+'</strong><p>'+esc(h.recap)+'</p><p class="mini">Le contexte pédagogique est repris seulement à l’envoi : aucun message libre de la fiche ni donnée de compte importés.</p><a href="'+esc(url(h.source,f.notionMetier))+'">Revenir à la fiche de départ</a>'+(h.target!==h.source?' · <a href="'+esc(url(h.target,f.notionMetier,false))+'">Ouvrir la notion liée</a>':'')+'</aside>';
 }
 function mount(host,row,entry,{metier="",focus=false,resolve=()=>null,onPractice=()=>{}}={}){
  const t=describe(row.id),id=threadId(row.id),a=who();
  if(!host||!id||!t)return;
  host.innerHTML='<header class="notion-dialogue-head"><img src="'+assets(t.agent)+'" alt="" width="68" height="68"><div><p class="notion-kicker">AU FIL DE LA NOTION</p><h2 id="notion-dialogue-title" tabindex="-1">'+esc(t.agent==="lia"?"Guide de la fiche":t.label)+'</h2><p>'+esc(row.titre)+'</p></div></header>'+
   (a?'<div class="notion-dialogue-body"><p id="notion-dialogue-mode" class="notion-dialogue-mode"><strong>Professeur guidé par la fiche</strong> · Sans IA ni Brave. Entraînement sans note.</p><ul class="notion-dialogue-feed" aria-label="Messages de cette notion" tabindex="0"></ul><div class="notion-starters" aria-label="Prochaines étapes"></div><form class="notion-composer"><label class="sr" for="notion-question">Ta question ou ta réponse sur cette notion</label><textarea id="notion-question" aria-describedby="notion-dialogue-mode" rows="2" maxlength="500" placeholder="Où bloques-tu ?" required></textarea><button type="submit" class="primary">Envoyer</button></form><p id="notion-dialogue-status" class="mini" aria-live="polite"></p><div class="notion-dialogue-links"></div></div>':
    '<p class="notion-dialogue-body">Rouvre ton compte de recette pour retrouver le fil. <a href="'+ROOT+'/comptes-recette?maquette=parcours">Choisir mon compte</a>.</p>');
  if(focus){host.querySelector("h2")?.focus({preventScroll:true});host.scrollIntoView({block:"start"});}
  if(!a)return;
  const c=curriculum(row,entry,resolve);
  const $=s=>host.querySelector(s), form=$("form"),box=$("textarea"),send=form.querySelector("button"), log=$(".notion-dialogue-feed"), feedback=$("#notion-dialogue-status"), links=$(".notion-dialogue-links"), prompts=$(".notion-starters");
  const get=()=>read(a).find(f=>f.id===id);
  const fm=()=>safe(metier)?metier:"";
  const author=t.agent==="lia"?"Guide de la fiche":t.label;
  const control=(key,label)=>'<button type="button" class="secondary" data-guide="'+key+'">'+esc(label)+'</button>';
  function paint(){
   const f=get(), entries=list(f?.turns), s=stateClean(f?.guide), q=c.practice[s.q], pending=q&&["question","indice","à reprendre"].includes(s.state);
   log.innerHTML=(entries.length?entries.map(x=>{
    const author=clip(x.author,85), cls=x.type==="user"?"you":x.type==="err"?"error":"answer";
    const logo=x.type==="agent"&&x.agent?'<img src="'+assets(x.agent)+'" width="30" height="30" alt="">':"";
    return '<li class="'+cls+'">'+logo+'<div><strong>'+esc(author)+'</strong><p>'+esc(x.text)+'</p></div></li>';
   }).join(""):'<li class="notion-empty"><div><strong>On le travaille ensemble ?</strong><p>Choisis un exemple, une méthode ou une question guidée. Tu peux aussi dire où tu bloques.</p></div></li>');
   const actions=pending?["hint","solution"]:s.state==="réussi"||s.state==="correction"?["again","example","method"]:["example","method","check","hint"];
   prompts.innerHTML=(pending&&q[6]==="qcm"?'<div class="notion-choices" role="group" aria-label="Réponses proposées">'+q[2].map((x,i)=>control("pick-"+i,x)).join("")+'</div>':"")+actions.map(k=>control(k,phrases[k])).join("")+
    (entries.length?(c.intra.length?control("other",phrases.other):"")+control("lia",phrases.lia):"");
   links.innerHTML=entries.length?'<p class="mini">Poursuivre dans Discuter reprend le repère et l’étape atteinte, sans envoyer de message au clic.</p>'+(
    s.path==="interdisciplinaire"?'<button type="button" class="primary" data-transfer="lia">Ouvrir une nouvelle discussion avec Lia</button>':
    s.path==="autre notion"?[...c.intra].sort((a,b)=>Number(b.id===s.suggested)-Number(a.id===s.suggested)).map(n=>'<button type="button" class="primary" data-transfer="'+esc(n.id)+'">Poursuivre avec le professeur : '+esc(n.title)+'</button>').join(""):"")+
    '<a class="secondary" data-open-notion-thread href="'+esc(talkURL(row.id))+'">Retrouver ce fil dans Discuter</a>':"";
   send.disabled=!box.value.trim();log.scrollTop=log.scrollHeight;
  }
  function step(text,key,index){
   if(!text||who()?.prefix!==a.prefix)return;
   const f=get()||{id,title:t.title,kind:t.agent==="lia"?"Lia":"Profs",notion:row.id,notionAnchor:row.id,notionMetier:fm(),turns:[],pairs:[],sources:[],related:[row.id],participants:[]};
   const guide=stateClean(f.guide), result=answer(c,guide,text,key,index), at=Date.now();
   if(guide.path!=="interdisciplinaire"&&guide.path!=="autre notion")guide.lastLesson=guide.path;
   f.guide=guide;
   f.turns=[...f.turns,{type:"user",author:"Toi",text,at},{type:"agent",author,agent:t.agent,text:result,at}].slice(-36);
   // New local free text is not part of the context automatically forwarded to any model.
   f.participants=[...new Set([...list(f.participants),author])].slice(0,10);
   if(!keep(a,f)){feedback.classList.add("notion-feedback-error");feedback.textContent="Le fil n’a pas pu être enregistré dans cet onglet (stockage ou limite de 30 fils).";return;}
   if(guide.state==="réussi"&&(index!==undefined||!key))onPractice();
   if(!key){box.value="";setDraft(a,id,"");}
   feedback.classList.remove("notion-feedback-error");feedback.textContent=result;paint();
  }
  function transfer(key){
   const f=get();if(!f||who()?.prefix!==a.prefix)return;
   const s=stateClean(f.guide), target=key==="lia"?(c.inter.find(n=>n.id===s.suggested)?.id||c.inter[0]?.id||row.id):c.intra.find(n=>n.id===key)?.id;
   if(!target||key==="lia"&&s.path!=="interdisciplinaire"||key!=="lia"&&s.path!=="autre notion")return;
   const h={mode:key==="lia"?"lia":"prof",source:row.id,target};
   const guideNote=[s.lastLesson&&"Démarche travaillée : "+s.lastLesson,s.state&&"Exercice guidé : "+s.state].filter(Boolean).join(" · ");
   const other=(key==="lia"?(target!==row.id?describe(target)?.title:null):describe(target)?.title);
   const bridge=connections[row.id+":"+target];
   h.recap=clip("Notion de départ : "+t.title+". "+(guideNote?guideNote+". ":"")+(other?"Piste : "+other+". ":"")+(bridge?bridge+" ":"")+(c.published?"Repère de la fiche : "+c.published:""),450);
   h.question=clip("Sur quelle notion et à quelle étape reprend-on ?",280);
   h.draft=key==="lia"?"Aide-moi à relier « "+t.title+" » à "+(other?"« "+other+" »":"une autre matière")+". Propose un exemple commun et une première question.":
    "Aide-moi à relier « "+t.title+" » à « "+other+" ». Reprends le repère avant de proposer un exemple progressif.";
   h.draft=clip(h.draft,280);
   const child={id:crypto.randomUUID(),title:clip((key==="lia"?"Lia · ":"Avec mon professeur · ")+(other||t.title),65),
    kind:key==="lia"?"Lia":"Profs",notion:key==="lia"?"":target,notionAnchor:target,notionMetier:fm(),notionHandoff:h,turns:[],pairs:[],sources:[],related:[...new Set([row.id,target])],participants:[]};
   if(!keep(a,child)){feedback.classList.add("notion-feedback-error");feedback.textContent="Impossible de créer un fil dans cet onglet. Libère une place ou vérifie le stockage local.";return;}
   location.assign(ROOT+"/discuter#fil="+child.id);
  }
  box.value=draft(a,id);
  box.addEventListener("input",()=>{setDraft(a,id,box.value);send.disabled=!box.value.trim();});
  form.addEventListener("submit",ev=>{ev.preventDefault();step(box.value.trim());});
  host.addEventListener("click",ev=>{
   const btn=ev.target.closest("[data-guide],[data-transfer]");if(!btn)return;
   if(btn.dataset.transfer){transfer(btn.dataset.transfer);return;}
   const k=btn.dataset.guide;
   if(k.startsWith("pick-")){const index=Number(k.slice(5)),q=c.practice[stateClean(get()?.guide).q];if(q?.[2]?.[index])step(q[2][index],"pick",index);}
   else if(Object.hasOwn(phrases,k))step(phrases[k],k);
   if(["lia","other"].includes(k)&&links.querySelector("button"))links.querySelector("button").focus();
   else if(k!=="hint")box.focus({preventScroll:true});
   else prompts.querySelector('[data-guide="hint"]')?.focus({preventScroll:true});
  });
  box.addEventListener("keydown",ev=>{
   if(ev.key!=="Enter"||ev.isComposing||ev.keyCode===229||ev.shiftKey||ev.altKey||!(ev.ctrlKey||ev.metaKey||matchMedia("(pointer:fine) and (hover:hover)").matches))return;
   ev.preventDefault();if(!send.disabled)form.requestSubmit();
  });
  paint();
 }
 window.addEventListener("pageshow",event=>{
  if(!event.persisted||!conn()?.active||!["parcours","discuter"].includes(document.body.dataset.view||document.body.dataset.module))return;
  try{if(sessionStorage.getItem("kermiclab:maquette:recette")!==conn().account)location.reload();}catch{}
 });
 return {describe,threadId,url,talkURL,mount,demoReply,assets,handoff,handoffPanel};
})();
