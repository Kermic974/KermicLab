const fields=['dialogue','resume','avis'];
export function sandboxAdmin(){
 let revision=0, settings={dialogue:2500,resume:2500,avis:2500};
 const audit=[];
 const check=a=>{if(a?.verified!==true||a?.permission!=='harness.manage'||typeof a?.id!=='string'||!a.id)throw Error('opérateur non habilité');};
 const normalize=p=>{if(!p||Object.getPrototypeOf(p)!==Object.prototype||Object.keys(p).some(k=>!fields.includes(k)))throw Error('réglage inconnu');for(const v of Object.values(p)){if(!Number.isInteger(v)||v<100||v>2500)throw Error('plafond hors limites');}return p;};
 const commit=(a,expected,next,op)=>{check(a);if(expected!==revision)throw Error('révision obsolète');const before={...settings};settings={...next};audit.push({actor:a.id,revision:++revision,op,before,after:{...settings}});return revision;};
 return {
  preview(a,p={}){check(a);return {revision,before:{...settings},after:{...settings,...normalize(p)},origine:'réglage du bac à sable'};},
  apply(a,expected,p){check(a);return commit(a,expected,{...settings,...normalize(p)},'appliquer');},
  restore(a,expected,from){check(a);const old=audit.find(x=>x.revision===from);if(!old)throw Error('révision inconnue');return commit(a,expected,old.before,'restaurer');},
  audit(a){check(a);return structuredClone(audit);}
 };
}
