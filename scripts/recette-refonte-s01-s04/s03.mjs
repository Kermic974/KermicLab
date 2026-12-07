import {can} from './s01.mjs';
export const DEFAULTS=Object.freeze({theme:'systeme',contraste:false,animations:true});
export function preferences(active,owner,input) {
 if(active!==owner||!active) throw new Error('profil non autorisé');
 return {theme:['systeme','clair','sombre'].includes(input.theme)?input.theme:'systeme',contraste:input.contraste===true,animations:input.animations!==false};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export function panel(c,active,scope,target,prefs=DEFAULTS){
 if(active!==c.id) return '<main><h1>Session non vérifiée</h1></main>';
 if(!['famille','classe','personnel'].includes(scope))return '<main><h1>Espace inconnu</h1></main>';
 const action={famille:'family',classe:'class',personnel:'personal'}[scope];
 if(!can(c,action,scope,target))return '<main><h1>Espace réservé</h1><p>Ce profil ne dispose pas du rattachement requis.</p></main>';
 const titre={famille:'Espace famille',classe:'Espace professeur',personnel:'Mon profil'}[scope];
 return '<main id="contenu" tabindex="-1" data-theme="'+esc(preferences(active,c.id,prefs).theme)+'"><h1>'+titre+'</h1><nav aria-label="Vos espaces"><a href="#contenu">Revenir au début</a></nav>'+ (scope==='personnel'&&(c.guardians??[]).some(g=>g.active)?'<details><summary>Comprendre et demander une autorisation</summary><p>Un responsable rattaché décide. L’accord ne modifie pas ton offre. Démonstration : aucun message ne sera envoyé.</p></details>':'')+'</main>';
}
