/* Management preferences are only for the parent view, not student access or provider settings. */
globalThis.familyManagement=(()=>{
 "use strict";
 const root="/maquette-parcours", path="/maquette/famille-gestion";
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const rhythms=[10,15,20,25,30], modes={ensemble:"À reprendre ensemble",autonome:"Autonomie avec un point à la fin",alternance:"Alterner autonomie et accompagnement"};
 const tips={ensemble:"Commencez par reformuler une consigne ensemble.",autonome:"Laisse l’enfant essayer, puis demande-lui ce qu’il a compris.",alternance:"Une courte étape ensemble, puis un essai à faire seul."};
 const defaults={alias:"",rythme:15,mode:"ensemble",revision:0};
 const visage=i=>'<span class="family-member-avatar family-member-tone-'+(i%4)+'" aria-hidden="true"><svg viewBox="0 0 32 32" width="27" height="27" fill="none" focusable="false"><path d="M7 25c1-5 4-7 9-7s8 2 9 7" fill="currentColor" opacity=".34"/><circle cx="16" cy="12" r="5" fill="currentColor"/><path d="M6 22c3-10 14-17 20-12" stroke="currentColor" opacity=".27" stroke-linecap="round" stroke-dasharray="2 3"/></svg></span>';
 const demoStorage="kermiclab:maquette:demo:parent:gestion-famille:v1";
 const demoChildren=[{...defaults,id:"camille",prenom:"Camille",trancheAge:"Élève de 4e"}];
 const ico='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0112 0v1m0-14a3 3 0 010 6m2 2c2 1 4 2 4 5v1"/></svg>';
 function shell(connected){
  return '<section class="family-manage" id="famille-gestion" tabindex="-1" aria-labelledby="titre-gestion-famille"><header class="family-manage-head"><span class="family-manage-icon">'+ico+'</span><div><p class="family-kicker">ESPACE PARENT · '+(connected?"COMPTE DE RECETTE":"DÉMONSTRATION")+'</p><h2 id="titre-gestion-famille">Gérer ma famille</h2><p>Retrouve les enfants rattachés et règle tes préférences d’accompagnement pour chacun.</p></div></header><div data-family-management-body><p role="status">'+(connected?"Chargement des profils du foyer…":"Chargement du foyer de démonstration…")+'</p></div><div class="family-manage-scope"><strong>Rattachements et autorisations</strong><p>Les rattachements de recette sont préconfigurés. Le nom d’affichage, la durée et la méthode restent propres au foyer. L’accessibilité et l’accord IA se règlent séparément pour chaque enfant.</p>'+
   '<p><a href="'+root+'/programme-3e">Voir les accords par activité dans le Parcours 3e</a> · <a href="'+root+'/compte">Ouvrir Mon compte</a></p></div></section>';
 }
 function initialDemo(){
  try{
   const saved=JSON.parse(sessionStorage.getItem(demoStorage));if(!saved)return demoChildren;
   return demoChildren.map(x=>({...x,alias:typeof saved.alias==="string"?saved.alias:"",rythme:rhythms.includes(saved.rythme)?saved.rythme:15,mode:Object.hasOwn(modes,saved.mode)?saved.mode:"ensemble"}));
  }catch{return demoChildren;}
 }
 function date(s){
  const n=typeof s==="number"?(s<10000000000?s*1000:s):typeof s==="string"?Date.parse(s):NaN;
  return Number.isFinite(n)&&Math.abs(n)<8640000000000000?new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Indian/Reunion"}).format(new Date(n)):"";
 }
 function mount(node,{connected=false,request}={}){
  if(!node||node.dataset.familyBound)return;
  node.dataset.familyBound="true";
  const canvas=node.querySelector("[data-family-management-body]"), statusMsg=document.createElement("p");
  statusMsg.className="family-manage-status";statusMsg.setAttribute("role","status");node.insertBefore(statusMsg,node.querySelector(".family-manage-scope"));
  let roster=[], selected="", busy=false, controls=null;
  const ctrl=globalThis.familyControls;
  const matches=()=>roster.find(x=>x.id===selected);
  const title=x=>x.alias||x.prenom||"Enfant rattaché";
  const opt=(n,l,w)=>'<option value="'+esc(n)+'"'+(n===w?' selected':'')+'>'+esc(l)+'</option>';
  const plan=x=>root+"/agenda?"+new URLSearchParams({duree:String(x.rythme),accompagnement:"coach"})+"#ag-form";
  function paint(){
   const x=matches();if(!x){
    canvas.innerHTML='<p class="family-manage-empty">Aucun enfant rattaché à ce compte.</p>';return;
   }
   const switcher='<div class="family-member-list" role="group" aria-label="Choisir un enfant">'+roster.map((y,i)=>'<button type="button" class="secondary" data-family-member="'+esc(y.id)+'" aria-pressed="'+(x.id===y.id)+'">'+visage(i)+'<span>'+esc(title(y))+'</span></button>').join("")+'</div>';
   const info=[x.trancheAge?esc(x.trancheAge):"",date(x.lieLe)?"Rattaché depuis le "+esc(date(x.lieLe)):"Rattachement confirmé"].filter(Boolean).join(" · ");
   canvas.innerHTML='<p class="family-manage-count">'+roster.length+' enfant'+(roster.length===1?" rattaché":"s rattachés")+'</p>'+switcher+
    '<div class="family-member-detail"><div><div class="family-member-identity">'+visage(roster.indexOf(x))+'<div><p class="family-link-chip">Rattaché</p><h3>'+esc(title(x))+'</h3></div></div><p class="family-member-meta">'+info+'</p>'+
    (x.alias?'<p class="family-member-meta">Nom du profil : '+esc(x.prenom)+'</p>':"")+
    '<div class="family-manage-tip"><strong>'+x.rythme+' min · '+esc(modes[x.mode])+'</strong><p>'+esc(tips[x.mode])+'</p></div>'+
    '<div class="family-actions"><a class="primary" href="'+esc(plan(x))+'">Préparer une séance de '+x.rythme+' min</a><a class="secondary" href="'+(connected?'#scolarite':'#fil-camille')+'">Voir le suivi</a></div>'+
    (connected?'<p class="family-member-meta">Réglage Web du lien familial : '+(x.reglageWeb===true?"autorisé dans le lien":"non autorisé dans le lien")+'. Le Web reste désactivé dans cette préprod.</p>':"")+'</div>'+
    '<form class="family-manage-form" data-family-preferences><h4>Mes préférences pour ce profil</h4><label>Nom d’affichage dans ce foyer<input name="alias" maxlength="24" placeholder="'+esc(x.prenom)+'" value="'+esc(x.alias)+'"></label>'+
    '<label>Durée habituelle<select name="rythme">'+rhythms.map(n=>opt(n,n+" min",x.rythme)).join("")+'</select></label>'+
    '<label>Façon de travailler<select name="mode">'+Object.entries(modes).map(([k,v])=>opt(k,v,x.mode)).join("")+'</select></label>'+
    '<button type="submit" class="primary">Enregistrer les préférences</button><p class="family-member-meta">Laisse le nom vide pour garder le nom du profil. Utilise uniquement des données fictives en recette.</p></form></div>'+(ctrl?ctrl.markup(controls?.get(x.id)||ctrl.base,controls?.has(x.id)):"");
  }
  async function load(){
   try{
    if(connected){const [out,rules]=await Promise.all([request(path),ctrl?request(ctrl.path).catch(()=>null):null]);controls=rules?.enfants?new Map(rules.enfants.map(x=>[x.id,x])):null;if(!Array.isArray(out?.enfants))throw Error();roster=out.enfants.filter(x=>typeof x.id==="string"&&x.id&&rhythms.includes(x.rythme)&&Object.hasOwn(modes,x.mode));}
    else{
     roster=initialDemo();
     if(ctrl){
      let saved;try{saved=JSON.parse(sessionStorage.getItem(demoStorage+":confort"));}catch{}
      controls=new Map([["camille",{...ctrl.base,...saved,id:"camille"}]]);
     }
    }
    selected=roster.some(x=>x.id===selected)?selected:roster[0]?.id||"";
    paint();if(location.hash==="#famille-controles"){const d=node.querySelector("#famille-controles");if(d){d.open=true;d.scrollIntoView({block:"start"});}}return true;
   }catch{canvas.innerHTML='<p class="family-manage-empty">La gestion du foyer n’a pas pu être chargée.</p><button class="secondary" type="button" data-family-retry>Réessayer</button>';return false;}
  }
  node.addEventListener("click",ev=>{
   const b=ev.target.closest("[data-family-member],[data-family-retry]");if(!b||busy)return;
   if(b.hasAttribute("data-family-retry")){void load();return;}
   if(!roster.some(x=>x.id===b.dataset.familyMember))return;
   selected=b.dataset.familyMember;statusMsg.textContent="";paint();
   [...node.querySelectorAll("[data-family-member]")].find(x=>x.dataset.familyMember===selected)?.focus({preventScroll:true});
  });
  node.addEventListener("change",ev=>{
   const form=ev.target.closest("[data-family-controls]"), sample=form?.querySelector("[data-reading-sample]");
   if(sample){sample.dataset.childText=form.elements.texte.value;sample.dataset.childContrast=String(form.elements.contraste.checked);}
  });
  node.addEventListener("submit",async ev=>{
   const form=ev.target;
   if(!form.matches("[data-family-controls]"))return;
   ev.preventDefault();const x=controls?.get(selected);if(!x||busy)return;
   const b=form.querySelector("button"), status=form.querySelector("[data-controls-status]");
   busy=true;b.disabled=true;status.textContent="Enregistrement…";
   try{
    const body=ctrl.formData(form,x);
    const result=connected?await request(ctrl.path,"PUT",body):{...ctrl.base,...body,revision:body.revision+1};
    if(result?.id!==x.id||result.revision!==x.revision+1)throw Error();
    if(!connected)sessionStorage.setItem(demoStorage+":confort",JSON.stringify(result));
    controls.set(x.id,result);paint();
    const d=node.querySelector("#famille-controles");d.open=true;
    d.querySelector("button")?.focus({preventScroll:true});
    d.querySelector("[data-controls-status]").textContent=connected?"Réglages enregistrés. L’enfant les retrouve à sa prochaine ouverture de page.":"Aperçu de démonstration enregistré dans cet onglet seulement.";
   }catch(err){
    if(err?.status===409){await load();node.querySelector("#famille-controles").open=true;const m=node.querySelector("[data-controls-status]");if(m)m.textContent="Les réglages ont changé ailleurs. Vérifie la dernière version.";}
    else status.textContent=err?.code==="famille-ia-hors-offre"?"L’offre de cet enfant n’inclut plus l’IA. Recharge pour vérifier l’offre.":"Enregistrement non confirmé. Tes choix sont conservés à l’écran.";
   }finally{busy=false;b.disabled=false;}
  });
  node.addEventListener("submit",async ev=>{
   if(!ev.target.matches("[data-family-preferences]"))return;
   ev.preventDefault();const x=matches();if(!x||busy)return;
   const body=new FormData(ev.target), alias=String(body.get("alias")||"").trim().normalize("NFC").replace(/\s+/g," "), rythme=Number(body.get("rythme")), mode=body.get("mode");
   if(alias.length>24||alias&&!/^[\p{L}][\p{L}\p{M} .’'-]*$/u.test(alias)||!rhythms.includes(rythme)||!Object.hasOwn(modes,mode)){statusMsg.textContent="Choisis un surnom court, avec des lettres, puis vérifie la durée et le mode.";return;}
   const b=ev.target.querySelector("button");
   busy=true;b.disabled=true;statusMsg.textContent="Enregistrement…";
   try{
    const edited={alias,rythme,mode};
    if(connected){
     const result=await request(path,"PUT",{...edited,id:x.id,revision:x.revision});
     if(result?.id!==x.id||result.revision!==x.revision+1)throw Error("confirmation");
     Object.assign(x,edited,{revision:result.revision});
    }else{
     sessionStorage.setItem(demoStorage,JSON.stringify(edited));Object.assign(x,edited);
    }
    paint();node.querySelector("[data-family-preferences] button")?.focus({preventScroll:true});
    statusMsg.textContent=connected?"Préférences enregistrées pour "+title(x)+".":"Préférences de démonstration gardées dans cet onglet.";
   }catch(err){
    if(err?.status===409){await load();statusMsg.textContent="Ces préférences ont changé ailleurs. Vérifie la dernière version avant de modifier à nouveau.";}
    else statusMsg.textContent="L’enregistrement n’a pas été confirmé. Tes champs restent disponibles.";
   }finally{busy=false;b.disabled=false;}
  });
  void load();
 }
 return Object.freeze({shell,mount});
})();
