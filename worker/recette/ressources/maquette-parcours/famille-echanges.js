/* Garde UX, non une garantie de sécurité : aucune sortie réseau ni persistance. */
const KermicMessageGuard=(()=>{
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
if(typeof module!=="undefined")module.exports=KermicMessageGuard;

function kermicModerationPreview(make){
 const box=make("details","");box.className="fa-moderation";
 const label=make("label","Brouillon de test");
 const field=make("textarea","");field.rows=3;field.maxLength=500;field.autocomplete="off";
 label.append(field);
 const button=make("button","Vérifier mon brouillon");button.type="button";button.className="secondary";
 const result=make("p","");result.setAttribute("role","status");
 const clear=()=>{result.textContent="";delete result.dataset.niveau;};
 field.addEventListener("input",clear);
 box.addEventListener("toggle",()=>{if(!box.open){field.value="";clear();}});
 button.addEventListener("click",()=>{
  const verdict=KermicMessageGuard.examine(field.value);
  result.dataset.niveau=verdict.niveau;result.textContent=verdict.conseil;
 });
 box.append(make("summary","Essayer la modération locale · Démo"),
  make("p","Rien n’est envoyé ni enregistré. Cet aperçu ne détecte pas toutes les situations. En cas de problème, parle à un adulte de confiance."),label,button,result);
 return box;
}

globalThis.familyTeacherChat=(()=>{
 const api="/maquette/famille-echanges",route="/maquette-parcours/discuter?depuis=famille&conversation=professeurs";
 const make=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
 const ref=c=>[c.enfant,c.prof].map(encodeURIComponent).join(".");
 function mount(host,request){
  if(!host||host.querySelector("#famille-professeurs"))return;
  const detail=new URLSearchParams(location.search).get("conversation")==="professeurs";
  const selected=new URLSearchParams(location.hash.slice(1)).get("contact");
  const box=make("section","");box.id="famille-professeurs";box.className="card fs-board fs-chat";box.tabIndex=-1;
  const status=make("p","Chargement des rattachements…");status.setAttribute("role","status");
  box.append(make("h2","Professeurs rattachés"),make("p","Retrouve les professeurs humains autorisés. La messagerie privée n’est pas disponible dans cette vue."),status);
  if(document.body.dataset.module==="enseigner")host.prepend(box);else {
   const school=host.querySelector("#scolarite");if(school)school.after(box);else host.append(box);
  }
  void (async()=>{
   try{
    const response=await request(api);
    const contacts=Array.isArray(response?.contacts)?response.contacts:[];
    if(!contacts.length){status.textContent="Aucun rattachement autorisé pour ce compte.";return;}
    const buckets=new Map();
    for(const c of contacts){
     const rows=buckets.get(c.enfant)||[];
     if(!rows.some(x=>x.prof===c.prof))rows.push(c);
     buckets.set(c.enfant,rows);
    }
    const grid=make("div","");grid.className="fa-directory";
    for(const rows of buckets.values()){
     const section=make("section",""),list=make("ul","");
     section.append(make("h3",rows[0].prenom),list);
     for(const c of rows){
      const li=make("li",""),name=response.role==="parent"?c.nomProf:"Lien scolaire";
      const current=detail&&ref(c)===selected;
      if(!detail&&response.role==="parent"){
       const link=make("a",name);link.href=route+"#contact="+ref(c);li.append(link);
      }else li.append(make("strong",name));
      if(c.classe)li.append(make("span",c.classe));
      if(current){li.dataset.selected="true";li.tabIndex=-1;queueMicrotask(()=>li.focus());}
      list.append(li);
     }
     grid.append(section);
    }
    status.textContent=contacts.length===1?"1 rattachement autorisé.":contacts.length+" rattachements autorisés.";
    box.append(grid);
    if(detail&&selected&&contacts.some(c=>ref(c)===selected)){box.append(kermicModerationPreview(make)); const signaler=make("a","Signaler un comportement");signaler.className="secondary";signaler.href="#signaler";box.append(signaler);}
   }catch{status.textContent="Impossible de charger les rattachements pour le moment.";}
  })();
 }
 return Object.freeze({mount});
})();
