/* Catalogue cards keep the lesson reader and the contextual chat as separate links. */
const notionCards=(()=>{
 "use strict";
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const root="/maquette-parcours", lesson=root+"/parcours";
 const safeId=x=>typeof x==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(x);
 const path=(value,allowed)=>{
  if(typeof value!=="string"||!value||/[\\\u0000-\u0020]/.test(value)||!(value.startsWith(root+"/")||value.startsWith("?")||value.startsWith("#")))return "";
  try{
   const u=new URL(value,"https://recette.invalid"+lesson);
   return u.origin==="https://recette.invalid"&&allowed.includes(u.pathname)?u.pathname+u.search+u.hash:"";
  }catch{return "";}
 };
 const art=(kind)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+({
  book:'<path d="M12 5c-2.7-1.6-6-2-9-1v14c3-1 6.3-.6 9 1 2.7-1.6 6-2 9-1V4c-3-1-6.3-.6-9 1Zm0 0v14M6 8h3m-3 4h3m6-4h3m-3 4h3"/>',

  arrow:'<path d="M5 12h13m-5-5 5 5-5 5"/>'
 })[kind]+'</svg>';
 function render({id,title,subject,level,classes,notionHref,chatHref,teacherLabel,portrait,score,priority,tone}){
  if(!safeId(id))return "";
  const doc=path(notionHref,[lesson])||lesson+"?notion="+encodeURIComponent(id);
  const chat=path(chatHref,[lesson,root+"/discuter"]);
  const group=Array.isArray(classes)?[...new Set(classes.filter(v=>typeof v==="string"&&v.trim()))].join(" · "):typeof classes==="string"?classes:"";
  const tint=Number.isInteger(tone)&&tone>=0&&tone<=3?tone:0;
  const teacher=typeof teacherLabel==="string"&&teacherLabel.trim()?teacherLabel.trim():"Lia";
  const withLia=teacher.toLocaleLowerCase("fr")==="lia";
  const img=typeof portrait==="string"&&/^\/maquette-parcours\/identite-(?:lia|prof-[a-z0-9-]+)\.svg$/.test(portrait)?portrait:root+"/identite-lia.svg";
  const chatLabel=withLia?"Discuter avec Lia":"Discuter avec le prof IA";
  const scoreLabel=Number.isFinite(score)&&score>=0&&score<=100?'<span class="notion-card-score">Suivi simulé : '+esc(score)+'/100</span>':"";
  return '<li class="notion-card notion-card--'+tint+'"><header class="notion-card-top"><span class="notion-card-mark">'+art("book")+'</span><div class="notion-card-tags">'+
   (subject?'<p>'+esc(subject)+'</p>':"")+(priority?'<span class="notion-card-priority">Liée au métier</span>':"")+'</div></header>'+
   '<h3>'+esc(title)+'</h3><div class="notion-card-meta">'+(level?'<span>'+esc(level)+'</span>':"")+(group?'<span>'+esc(group)+'</span>':"")+scoreLabel+'</div>'+
   '<a class="notion-card-read" href="'+esc(doc)+'" data-r-open="'+esc(id)+'" aria-label="Ouvrir la fiche : '+esc(title)+'">Ouvrir la fiche '+art("arrow")+'</a>'+
   (chat?'<a class="notion-card-tutor" href="'+esc(chat)+'" aria-label="'+esc(chatLabel+" : "+title)+'"><img class="notion-card-tutor-avatar" src="'+esc(img)+'" alt="" width="56" height="56" loading="lazy" decoding="async"><span class="notion-card-tutor-copy"><small>APPUI POUR CETTE NOTION</small><strong>'+esc(teacher)+'</strong></span>'+art("arrow")+'</a>':"")+'</li>';
 }
 return {render};
})();
