globalThis.familyControls=(()=>{
 "use strict";
 const path="/maquette/famille-controles", base={revision:0,texte:"standard",contraste:false,animations:false,ia:false,offreIA:false};
 const texts=[["standard","Standard"],["agrandi","Plus grand"],["tres-grand","Très grand"]];
 const names={texte:"Taille du texte",contraste:"Renforcer le contraste",animations:"Réduire les animations"};
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function markup(x,ready){
  if(!ready)return '<details class="family-control" id="famille-controles"><summary>Accessibilité et autorisation IA</summary><p role="status">Réglages momentanément indisponibles. Recharge cette page pour réessayer.</p></details>';
  const badge=!x.offreIA?"Non incluse dans l’offre":x.iaAutorisee?"Autorisée":x.ia?"Autre accord parental requis":"Non autorisée";
  const check=(name,title,copy)=>'<label class="family-option"><input name="'+name+'" type="checkbox"'+(x[name]?" checked":"")+'><span><strong>'+esc(title)+'</strong><small>'+esc(copy)+'</small></span></label>';
  return '<details class="family-control" id="famille-controles"><summary><span>Accessibilité et autorisation IA</span><small>'+badge+'</small></summary>'+
    '<form data-family-controls><div class="family-control-grid"><fieldset><legend>Confort de lecture</legend><p>Ces réglages s’appliquent dans la maquette quand l’enfant ouvre son compte.</p>'+
    '<label>'+names.texte+'<select name="texte">'+texts.map(([id,label])=>'<option value="'+id+'"'+(id===x.texte?" selected":"")+'>'+label+'</option>').join("")+'</select></label>'+
    check("contraste",names.contraste,"Des contours et un texte plus marqués.")+check("animations",names.animations,"Moins de mouvements et de transitions.")+
    '<div class="family-reading-sample" data-reading-sample data-child-text="'+x.texte+'" data-child-contrast="'+x.contraste+'"><small>Aperçu</small><p>Étape 1 : ouvre la fiche et lis la consigne à ton rythme.</p></div></fieldset>'+
    '<fieldset><legend>Fonctionnalités IA</legend><p><strong>'+badge+'</strong></p><p>L’offre active du compte enfant doit inclure l’IA. Les accords par activité restent nécessaires lorsqu’ils sont prévus.</p>'+
    ((x.offreIA||x.ia)?check("ia","Autoriser les fonctionnalités IA","Tu peux retirer cet accord à tout moment. Il n’autorise pas la recherche Web."):'<p>Tu peux modifier le confort de lecture sans changer d’offre. Les parcours sans IA restent accessibles.</p>')+
    '</fieldset></div><button type="submit" class="primary">Enregistrer ces réglages</button><p role="status" data-controls-status></p></form></details>';
 }
 function formData(form,x){
  const f=new FormData(form);
  return {id:x.id,revision:x.revision,texte:f.get("texte"),contraste:f.has("contraste"),animations:f.has("animations"),ia:f.has("ia")};
 }
 return Object.freeze({path,base,markup,formData});
})();
