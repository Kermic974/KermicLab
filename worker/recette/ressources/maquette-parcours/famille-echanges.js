globalThis.familyTeacherChat=(()=>{
 "use strict";
 const api="/maquette/famille-echanges";
 function mount(host,request,{simulation=false}={}){
  if(!host||host.querySelector("#famille-professeurs"))return;
  const node=document.createElement("section");node.id="famille-professeurs";node.className="card fs-board fs-chat";node.tabIndex=-1;
  node.innerHTML='<h2>Échanger avec un professeur rattaché</h2><p>Messagerie de recette entre comptes Parent et Professeur. Ce fil n’est pas lu par Lia et ne déclenche aucun appel IA. N’y saisis que des informations fictives.</p><div data-chat-content><p role="status">Chargement des interlocuteurs…</p></div>';
  if(document.body.dataset.module==="enseigner")host.prepend(node);else {
   const school=host.querySelector("#scolarite");if(school)school.after(node);else host.append(node);
  }
  const main=node.querySelector("[data-chat-content]");
  let contacts=[],index=0,role,busy=false,pending,epoch=0;
  const make=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
  const contactSelect=()=>main.querySelector("select");
  const selection=()=>contacts[index]||null;
  const setup=async()=>{
   try{
    const r=await request(api);
    contacts=Array.isArray(r?.contacts)?r.contacts:[];role=r.role;
    if(!contacts.length){main.replaceChildren(make("p","Aucun interlocuteur rattaché et autorisé."));return;}
    const field=make("label",role==="parent"?"Enfant et professeur":"Élève rattaché"), select=document.createElement("select");
    contacts.forEach((c,i)=>select.append(Object.assign(make("option",role==="parent"?c.prenom+" · "+c.nomProf:c.prenom+" · Parent"),{value:i})));
    field.append(select);
    main.innerHTML='<div class="fs-chat-read"><button type="button" class="secondary" data-chat-refresh>Actualiser la discussion</button></div><p role="status" data-chat-status></p><ol class="fs-items" aria-label="Messages"></ol><form><label>Ton message<textarea maxlength="500" required rows="3" placeholder="Ex. Quel premier exercice conseillez-vous pour reprendre la notion ?"></textarea></label><button class="primary" type="submit">Envoyer le message</button></form>';
    main.querySelector(".fs-chat-read").prepend(field);
    void load();
   }catch{main.replaceChildren(make("p","La messagerie n’est pas disponible pour ce compte."));}
  };
  async function load(message=null){
   main.querySelector('[data-fd-simulation]')?.remove();
   const c=selection(), n=++epoch;if(!c)return;
   const status=main.querySelector("[data-chat-status]"), form=main.querySelector("form"), send=form.querySelector("button");
   status.textContent=message!==null?"Envoi…":"Lecture du fil…";
   const old=main.querySelector("ol");if(message===null)old.replaceChildren();
   busy=true;contactSelect().disabled=send.disabled=true;
   try{
    if(message!==null&&(!pending||pending.contact!==index||pending.message!==message))pending={contact:index,message,requete:crypto.randomUUID()};
    const out=await request(api,"POST",{enfant:c.enfant,prof:c.prof,...(message!==null?{message,requete:pending.requete}:{})});
    if(n!==epoch)return;
    if(!Array.isArray(out?.messages))throw Error();
    if(simulation&&role==='parent'&&c.prenom==='Éloi'&&c.nomProf==='Julien Virelande'){
     const scene=make('details','');scene.dataset.fdSimulation='';scene.className='ft-story';scene.open=out.messages.length===0;
     const summary=make('summary','Conversation simulée · Nadia et Julien'),info=make('p','Scène fictive, distincte du fil enregistré ci-dessous. Aucun message envoyé.'),list=make('ol','');
     for(const [qui,texte] of [["Nadia · 6 décembre","Bonjour Julien. Éloi a terminé ses deux exercices sur les fractions et je les ai relus. Il trouve le bon résultat, mais il récite surtout les étapes. Que puis-je lui demander pour vérifier qu’il a compris ?"],["Julien · 6 décembre","Demandez-lui de représenter trois quarts, puis de montrer pourquoi c’est aussi six huitièmes. Le dessin compte plus que la rapidité."],["Nadia · 6 décembre","On essaiera avec des bandes de papier pour le travail du 15. Pour le défi de cuisine du 29, on gardera le même dessin si ça l’aide."],["Julien · 6 décembre","Bonne idée. Avant le défi, demandez-lui de comparer des parts de même taille. S’il bloque, laissez-lui un temps de recherche. Pour le 16, on fera la même chose avec les diviseurs : expliquer un exemple plutôt que réciter une règle."]]){const li=make('li','');li.append(make('strong',qui),make('p',texte));list.append(li);}
     scene.append(summary,info,list);old.before(scene);
    }
    old.replaceChildren(...out.messages.map(row=>{
     const li=document.createElement("li"), item=document.createElement("div");
     item.append(make("strong",row.auteur===role?"Moi":row.auteur==="parent"?"Parent":"Professeur"),make("p",row.contenu));
     li.append(item);return li;
    }));
    status.textContent=message!==null?"Message envoyé.":out.messages.length?"Discussion à jour.":"Aucun message dans ce fil.";
    if(message!==null){form.querySelector("textarea").value="";pending=null;}
   }catch(err){
    status.textContent=err?.code==="echanges-message-invalide"?"Enlève les liens ou coordonnées et vérifie que le message ne dépasse pas 500 caractères.":err?.status===429?"Ce fil ou le quota de messages a atteint sa limite.":"Le fil n’a pas pu être confirmé. Le brouillon n’a pas été effacé.";
   }finally{if(n===epoch){busy=false;contactSelect().disabled=send.disabled=false;}}
  }
  main.addEventListener("change",e=>{if(e.target.tagName!=="SELECT"||busy)return;index=Number(e.target.value);main.querySelector("textarea").value="";pending=null;void load();});
  main.addEventListener("submit",e=>{e.preventDefault();const text=e.target.querySelector("textarea")?.value.trim();if(!busy&&text)void load(text);});
  main.addEventListener("click",e=>{if(e.target.matches("[data-chat-refresh]")&&!busy)void load();});
  host.addEventListener("click",e=>{
   const a=e.target.closest("[data-family-prof-contact]"), select=contactSelect();if(!a||!select||busy)return;
   const j=contacts.findIndex(c=>c.enfant===a.dataset.familyProfContact);
   if(j<0)return;
   select.value=String(j);select.dispatchEvent(new Event("change",{bubbles:true}));node.focus({preventScroll:true});
  });
  void setup();
 }
 return Object.freeze({mount});
})();
