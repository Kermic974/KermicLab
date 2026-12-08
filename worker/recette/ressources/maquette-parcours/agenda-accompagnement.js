/* Tags de planning : un repère de travail, jamais une invitation ou un envoi. */
const agendaAccompagnement=(()=>{
 const root="/maquette-parcours", esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const agents={lia:"Lia",metiers:"Mehdi · Métiers",orientation:"Conseiller d’orientation","tuteur-labs":"Tuteur des Labs","conseiller-dys":"Conseiller DYS",coach:"Coach de suivi"};
 const sujets={maths:"maths",francais:"français","histoire-geo":"histoire-géographie",svt:"SVT","physique-chimie":"physique-chimie",technologie:"technologie",anglais:"anglais",arts:"arts plastiques",eps:"EPS",philosophie:"philosophie",ses:"SES"};
 const make=(cycle,subjects)=>Object.fromEntries(subjects.map(s=>["prof-"+cycle+"-"+s,"Prof IA de "+sujets[s]+" · "+(cycle==="lycee"?"lycée":"collège")]));
 const profs={...Object.fromEntries(["CP","CE1","CE2","CM1","CM2"].map(n=>["prof-"+n.toLowerCase(),"Prof IA de "+n])),
  ...make("college",["maths","francais","histoire-geo","svt","physique-chimie","technologie","anglais","arts","eps"]),
  ...make("lycee",["maths","francais","histoire-geo","svt","physique-chimie","anglais","philosophie","ses"])};
 const labels={...agents,...profs};
 const groups={famille:"Famille",professeur:"Professeur non précisé",aucun:"Sans accompagnant indiqué"};
 const known=id=>Object.hasOwn(labels,id);
 const choice=(v,n,selected)=>'<option value="'+esc(v)+'"'+(selected===v?' selected':'')+'>'+esc(n)+'</option>';
 function select(selected,includeGroups=false){
  return '<optgroup label="Agents">'+Object.entries(agents).map(([v,n])=>choice(v,n,selected)).join("")+'</optgroup>'+
   '<optgroup label="Professeurs IA">'+Object.entries(profs).map(([v,n])=>choice(v,n,selected)).join("")+'</optgroup>'+
   (includeGroups?'<optgroup label="Autres créneaux">'+Object.entries(groups).map(([v,n])=>choice(v,n,selected)).join("")+'</optgroup>':"");
 }
 const fold=x=>String(x||"").toLocaleLowerCase("fr").normalize("NFD").replace(/\p{Diacritic}/gu,"").trim();
 const jobLabel=id=>known(id)?labels[id]:null;
 function explicit(job){
  if(typeof job!=="string")return "";
  return Object.keys(labels).find(id=>fold(labels[id])===fold(job))||"";
 }
 function classify(e){
  const found=explicit(e.job);if(found)return {id:found,tag:labels[found],suggested:false};
  const text=fold(e.job);
  if(text==="famille"||text==="parent")return {id:"famille",tag:groups.famille,suggested:false};
  if(text==="professeur"||text==="classe")return {id:"professeur",tag:groups.professeur,suggested:false};
  const t=typeof careerTeaching!=="undefined"&&e.notion?careerTeaching.teacher(e.notion):null;
  if(t?.agent?.startsWith("prof-")&&known(t.agent))return {id:t.agent,tag:labels[t.agent],suggested:true};
  return {id:"aucun",tag:groups.aucun,suggested:false};
 }
 const clock=/^([0-9]{4}-[0-9]{2}-[0-9]{2}) · ((?:[01][0-9]|2[0-3]):[0-5][0-9])$/;
 const valid=d=>agendaCalendar.day(d);
 const now=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion"}).format(new Date());
 const dateLong=d=>new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"}).format(valid(d));
 const monthLong=d=>new Intl.DateTimeFormat("fr-FR",{month:"long",year:"numeric",timeZone:"UTC"}).format(valid(d));
 const kinds={all:"Tout",cours:"Cours",seances:"Séances",travaux:"Travaux",termines:"Terminés"};
 function data(xs,missions,planningRows){
  const sessions=(Array.isArray(xs)?xs:[]).slice(0,30).flatMap(e=>{
   const m=clock.exec(e?.slot||"");if(!m||!valid(m[1])||typeof e.title!=="string")return [];
   return [{kind:"seance",title:e.title.slice(0,90),day:m[1],hour:m[2],job:String(e.job||"").slice(0,60),notion:typeof e.notion==="string"?e.notion.slice(0,101):"",
    category:e.category==="atelier"?"atelier":"seance",calque:"personnel",duration:Number.isInteger(e.duration)&&e.duration>0&&e.duration<=720?e.duration:0,actual:Number.isInteger(e.actual)&&e.actual>0&&e.actual<=720?e.actual:0,done:e.done===true}];
  });
  const homework=(Array.isArray(missions)?missions:[]).filter(m=>m&&m.status!=="archive"&&valid(m.end)&&["famille","enseigner"].includes(m.origin)&&typeof m.title==="string").map(m=>({
   kind:"travail",category:"travail",title:m.title.slice(0,110),day:m.end,hour:"",origin:m.origin==="famille"?"famille":"professeur",job:m.origin==="famille"?"Famille":"Professeur",
   id:typeof m.id==="string"&&/^[a-z0-9-]{1,70}$/i.test(m.id)?m.id:"",duration:0,done:m.status==="done"
  }));
  const nativeSlots=new Set(sessions.map(e=>e.day+"T"+e.hour));
  const overlays=(Array.isArray(planningRows)?planningRows:[]).filter(e=>valid(e.day)&&typeof e.title==="string"&&!(e.calque==="personnel"&&nativeSlots.has(e.day+"T"+e.hour))).map(e=>({...e,
   kind:"seance",duration:Number.isInteger(e.duration)&&e.duration>0?e.duration:0,actual:e.done&&Number.isInteger(e.actual)&&e.actual>0?e.actual:0}));
  return [...sessions,...homework,...overlays].sort((a,b)=>(a.day+(a.hour||"99:99")).localeCompare(b.day+(b.hour||"99:99"))||a.title.localeCompare(b.title,"fr"));
 }
 const eventType=e=>e.done?"done":e.kind==="travail"?"work":e.category==="atelier"?"lab":"session";
 const eventLabel=e=>e.kind==="travail"?(e.done?"Travail remis":"À rendre"):e.calque==="ecole"?"Cours":e.calque==="famille"?"Suivi parental":e.done?"Séance terminée":e.category==="atelier"?"Atelier":"Séance";
 function itemHref(e,role,connected){
  if(e.kind!=="travail")return book("jour",e.day,"");
  if(role==="prof")return root+"/enseigner";
  if(role==="parent"||!connected&&e.origin==="famille")return root+"/famille";
  if(role==="eleve"&&connected&&e.id)return root+"/bureau?"+new URLSearchParams({travail:e.id,origine:e.origin,bureauJour:e.day})+"#bureau-travaux";
  return root+"/bureau"+(connected?"#bureau-travaux":"#fil-camille");
 }
 const book=(v,day,id,form=false)=>root+"/agenda?"+new URLSearchParams({vue:v,date:day,...(known(id)&&form?{accompagnement:id}:{})})+(form?"#ag-form":"#ag-calendar");
 const current=new WeakMap();
 const cues={equipe:"Équipe professorale",enseignant:"Copilote enseignant",famille:"Famille",coach:"Coach de suivi",mehdi:"Mehdi · Métiers",labo:"Tuteur des Labs"};
 function linkedCue(e,c){
  const t=classify(e).id;
  if(c==="equipe"||c==="enseignant")return t==="professeur"||t.startsWith("prof-");
  if(c==="famille")return t==="famille";
  if(c==="coach")return t==="coach"||e.kind==="seance"&&fold(e.job)==="travail personnel";
  if(c==="labo")return t==="tuteur-labs"||e.kind==="seance"&&e.category==="atelier";
  if(c==="mehdi")return ["metiers","orientation"].includes(t)||(e.kind==="seance"&&typeof jobs!=="undefined"&&
   Object.values(jobs).some(x=>x.title!=="Parcours libre"&&fold(x.title)===fold(e.job)));
  return false;
 }
 const mark=(e,c)=>!c?"":linkedCue(e,c)?" is-highlighted":" is-muted";
 function monthBody({m,filter,d,all,kind="all",role,connected,unavailable=false,cue=""}){
  const last=agendaCalendar.move(agendaCalendar.month(m,1),-1), firstDay=agendaCalendar.monday(m);
  const shown=all.filter(x=>x.day>=m&&x.day<=last&&(filter==="all"||classify(x).id===filter)&&
   (kind==="all"||kind==="cours"&&x.calque==="ecole"||kind==="seances"&&x.kind==="seance"&&x.calque!=="ecole"||kind==="travaux"&&x.kind==="travail"||kind==="termines"&&x.done));
  const personal=x=>x.kind==="seance"&&x.calque==="personnel";
  const nCours=shown.filter(x=>x.calque==="ecole").length, nSeances=shown.filter(personal).length, nTravaux=shown.filter(x=>x.kind==="travail").length;
  const personalTime=rows=>({prevu:rows.filter(x=>personal(x)&&!(x.demo&&x.done)).reduce((a,x)=>a+x.duration,0),fait:rows.filter(x=>personal(x)&&x.done).reduce((a,x)=>a+x.actual,0)});
  const monthly=personalTime(shown), today=now(), byDay=new Map();
  for(const x of shown){if(!byDay.has(x.day))byDay.set(x.day,[]);byDay.get(x.day).push(x);}
  const rank=list=>cue?[...list].sort((a,b)=>Number(linkedCue(b,cue))-Number(linkedCue(a,cue))):list;
  const details=rank(byDay.get(d)||[]), jour=personalTime(details);
  const hiddenWork=all.filter(x=>x.day===d&&x.kind==="travail"&&!details.some(e=>e.id===x.id&&e.origin===x.origin));
  const hiddenHelp=!hiddenWork.length?"":'<div class="desk-month-hidden" role="group" aria-label="Travaux masqués par les filtres"><p>'+hiddenWork.length+' '+(hiddenWork.length===1?"travail masqué par les filtres":"travaux masqués par les filtres")+'</p>'+hiddenWork.map(x=>'<a class="secondary" href="'+esc(itemHref(x,role,connected))+'">'+esc("Ouvrir "+x.title)+'</a>').join(" ")+'</div>';
  const count=agendaCalendar.day(last).getUTCDate()+(valid(m).getUTCDay()+6)%7, cells=Math.ceil(count/7)*7;
  const buttons=Array.from({length:cells},(_,i)=>{
   const k=agendaCalendar.move(firstDay,i),num=valid(k).getUTCDate();
   if(k<m||k>last)return '<span class="desk-month-blank" aria-hidden="true">'+num+'</span>';
   const events=rank(byDay.get(k)||[]),n=events.length, fresh=k===today, hit=!!cue&&events.some(e=>linkedCue(e,cue));
   const tiles=events.slice(0,2).map(x=>'<span class="desk-month-event desk-event--'+eventType(x)+mark(x,cue)+'" aria-hidden="true"><span>'+esc(x.kind==="travail"?eventLabel(x):x.hour+' · '+eventLabel(x))+'</span><strong>'+esc(x.title)+'</strong></span>').join("");
   const more=n>2?'<span class="desk-month-more" aria-hidden="true">+'+(n-2)+'</span>':"";
   const titles=events.slice(0,3).map(e=>e.title).join(", ");
   return '<button type="button" class="desk-month-day'+(n?" has-event":"")+(hit?" has-cue-match":cue&&n?" has-cue-muted":"")+'" data-month-day="'+k+'" '+(fresh?'aria-current="date" ':'')+'aria-pressed="'+(k===d)+'" aria-label="'+esc(dateLong(k)+(n?", "+n+" élément"+(n===1?"":"s")+", "+titles:", aucun élément")+(hit?", lié à la carte sélectionnée":""))+'"><span class="desk-month-dayhead"><strong>'+num+'</strong>'+(n?'<small aria-hidden="true">'+n+'</small>':"")+'</span>'+tiles+more+'</button>';
  }).join("");
  const list=details.length?'<ul class="desk-month-list">'+details.map(x=>{const c=classify(x);return '<li class="desk-event--'+eventType(x)+mark(x,cue)+'"><div><span class="desk-detail-marker">'+esc(x.hour||eventLabel(x))+'</span><strong>'+esc(x.title)+'</strong><span>'+esc((x.calque==="ecole"?"École":x.calque==="famille"?"Suivi parental":c.tag)+(c.suggested?" · suggéré par la notion":"")+(x.duration?" · "+x.duration+" min":"")+(x.done?" · terminé":"")+(x.demo?" · Démo":""))+'</span></div><a class="secondary" href="'+esc(itemHref(x,role,connected))+'">'+(x.kind==="travail"?esc("Ouvrir "+x.title):"Voir dans Mon Agenda")+'</a></li>';}).join("")+'</ul>':
   '<p class="desk-month-empty">'+(shown.length?"Aucun élément ce jour pour ces filtres.":"Aucun élément dans ce mois pour ces filtres.")+'</p>';
  const nav='<div class="desk-month-toolbar"><button type="button" class="secondary" data-month-shift="-1" aria-label="Mois précédent">‹</button><strong id="desk-month-label">'+esc(monthLong(m))+'</strong><button type="button" class="secondary" data-month-shift="1" aria-label="Mois suivant">›</button></div>';
  const filters='<div class="desk-month-types" role="group" aria-label="Afficher dans le calendrier">'+Object.entries(kinds).map(([v,n])=>'<button type="button" class="secondary" data-month-kind="'+v+'" aria-pressed="'+(v===kind)+'">'+n+'</button>').join("")+'</div>';
  const legend='<div class="desk-month-legend" aria-label="Légende"><span class="desk-event--session">Séance</span><span class="desk-event--lab">Atelier</span><span class="desk-event--work">Travail à rendre</span><span class="desk-event--done">Terminé</span></div>';
  const relevant=cue?shown.filter(e=>linkedCue(e,cue)).length:0;
  const emphasis=cue?'<div class="desk-month-emphasis"><span role="status"><strong>'+esc(cues[cue])+'</strong> · '+(relevant?relevant+' élément'+(relevant===1?' associé':'s associés'):'aucun élément associé dans cette vue')+'</span><button type="button" class="secondary" data-month-clear-cue>Retirer la surbrillance</button></div>':"";
  return nav+'<div class="desk-month-controls">'+filters+'<label class="desk-month-filter">Accompagnant <select data-month-filter aria-label="Accompagnant">'+choice("all","Tous les accompagnants",filter)+select(filter,true)+'</select></label></div>'+emphasis+legend+
   (unavailable?'<p class="desk-month-empty" role="status">Une partie du planning n’a pas pu être lue. Les éléments connus restent visibles.</p>':"")+
   '<p class="desk-month-summary" role="status">'+nCours+' cours · '+nSeances+' séance'+(nSeances===1?"":"s")+' personnelle'+(nSeances===1?"":"s")+' · '+monthly.prevu+' min prévues et '+monthly.fait+' min réalisées (personnel) · '+nTravaux+' '+(nTravaux===1?"travail":"travaux")+'</p><div class="desk-month-grid" aria-label="'+esc(monthLong(m))+'">'+["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"].map(x=>'<span class="desk-month-week" aria-hidden="true">'+x+'</span>').join("")+buttons+'</div>'+
   '<div class="desk-month-detail" id="bureau-planning-jour"><h4>'+esc(dateLong(d))+'</h4>'+(jour.prevu||jour.fait?'<p class="mini desk-jour-effort">Effort personnel affiché : '+jour.prevu+' min prévues · '+jour.fait+' min réalisées.</p>':'')+list+hiddenHelp+'</div><div class="desk-month-actions"><a class="primary" href="'+esc(book("jour",d,filter,true))+'">'+esc(known(filter)?"Planifier avec "+labels[filter]:"Planifier ce jour")+'</a><a class="secondary" href="'+esc(book("mois",d,filter))+'">Ouvrir Mon Agenda</a></div>';
 }
 function html(xs,unavailable=false,{missions=[],role="",connected=false,planningRows=[]}={}){
  const a=data(xs,missions,planningRows), requested=new URLSearchParams(location.search).get("bureauJour"), d=valid(requested)?requested:now(), m=agendaCalendar.month(d);
  return '<section class="desk-month" id="bureau-planning" aria-labelledby="desk-month-title" data-month-sessions="'+esc(JSON.stringify(a))+'" data-month-start="'+m+'" data-month-selected="'+d+'" data-month-role="'+esc(role)+'" data-month-connected="'+connected+'" data-month-unavailable="'+unavailable+'"><p class="desk-month-kicker">MON TEMPS D’APPRENTISSAGE</p><h3 id="desk-month-title">Planning mensuel</h3><p class="desk-month-sub">Cours, séances et échéances issus de Mon Agenda. Sélectionne une date pour afficher le détail. Les liens directs restent disponibles si un filtre masque la date.</p><div data-month-content>'+monthBody({m,filter:"all",d,all:a,role,connected,unavailable})+'</div></section>';
 }
 function get(node){
  if(current.has(node))return current.get(node);
  const a={m:node.dataset.monthStart,d:node.dataset.monthSelected,filter:"all",kind:"all",cue:"",all:JSON.parse(node.dataset.monthSessions),role:node.dataset.monthRole,
   connected:node.dataset.monthConnected==="true",unavailable:node.dataset.monthUnavailable==="true"};
  current.set(node,a);return a;
 }
 function redraw(node,a,sel){
  node.querySelector("[data-month-content]").innerHTML=monthBody(a);
  node.querySelector(sel)?.focus({preventScroll:true});
 }
 function setCue(team,node,value){
  const a=get(node);a.cue=value;
  for(const card of team.querySelectorAll("[data-desk-cue]")){
   const on=card.dataset.deskCue===value;
   card.classList.toggle("desk-agent-is-targeted",on);
   card.querySelector(".desk-agent-target")?.setAttribute("aria-pressed",String(on));
  }
  redraw(node,a,"[data-no-automatic-focus]");
 }
 document.addEventListener("click",ev=>{
  const area=ev.target.closest(".desk-team-and-month");
  const card=ev.target.closest("[data-desk-cue]");
  if(area&&card&&!ev.target.closest("a")){
   const node=area.querySelector("#bureau-planning"), key=card.dataset.deskCue;
   if(node&&Object.hasOwn(cues,key))setCue(area,node,get(node).cue===key?"":key);
   return;
  }
  if(area&&ev.target.closest("[data-month-clear-cue]")){
   const node=area.querySelector("#bureau-planning"), previous=area.querySelector(".desk-agent-is-targeted .desk-agent-target");
   if(node){setCue(area,node,"");previous?.focus({preventScroll:true});}return;
  }
  const b=ev.target.closest("[data-month-shift],[data-month-day],[data-month-kind]"), node=b?.closest("#bureau-planning");if(!node)return;
  const a=get(node);
  if(b.dataset.monthKind&&Object.hasOwn(kinds,b.dataset.monthKind)){
   a.kind=b.dataset.monthKind;redraw(node,a,'[data-month-kind="'+a.kind+'"]');
  }else if(b.dataset.monthShift){const n=Number(b.dataset.monthShift);if(n!==-1&&n!==1)return;
   const candidate=agendaCalendar.month(a.m,n);
   if(!valid(candidate)||candidate<"2000-01-01"||candidate>"2099-12-01")return;
   a.m=candidate;a.d=now().startsWith(a.m.slice(0,7))?now():a.m;redraw(node,a,'[data-month-shift="'+n+'"]');
  }else if(valid(b.dataset.monthDay)){a.d=b.dataset.monthDay;redraw(node,a,'[data-month-day="'+a.d+'"]');}
 });
 document.addEventListener("keydown",ev=>{
  const b=ev.target.closest("[data-month-day]"), node=b?.closest("#bureau-planning");
  const shifts={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
  if(!node||!Object.hasOwn(shifts,ev.key))return;
  const next=agendaCalendar.move(b.dataset.monthDay,shifts[ev.key]), target=node.querySelector('[data-month-day="'+next+'"]');
  if(target){ev.preventDefault();target.focus();}
 });
 document.addEventListener("change",ev=>{
  const el=ev.target,node=el.closest("#bureau-planning");
  if(!node||!el.matches("[data-month-filter]"))return;
  const a=get(node),v=el.value;
  if(v!=="all"&&!known(v)&&!Object.hasOwn(groups,v))return;
  a.filter=v;redraw(node,a,"[data-month-filter]");
 });
 return {known,jobLabel,explicit,select,html};
})();
