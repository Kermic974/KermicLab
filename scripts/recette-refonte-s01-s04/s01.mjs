const scopes={parent:'famille',prof:'classe',enfant:'personnel',eleve:'personnel',solo:'personnel',admin:'admin'};
const known=new Set(Object.keys(scopes));
export const migrate=c=>{
 const confirmed=[...new Set((c.explicit??[]).filter(r=>known.has(r)))].sort();
 const rows=new Set(confirmed);
 if((c.parents??[]).some(a=>a.active===true)) rows.add('parent');
 if((c.classes??[]).some(a=>a.active===true)) rows.add('prof');
 if((c.guardians??[]).some(a=>a.active===true)) rows.add('enfant');
 if((c.enrolments??[]).some(a=>a.active===true)) rows.add('eleve');
 const pending=[...new Set([...(c.pending??[]),...(c.legacy??[]).filter(r=>!rows.has(r))])].sort();
 return {...c,explicit:confirmed,effective:[...rows].sort(),pending,legacy:[]};
};
export function can(c, action, scope, target, flags={}){
 const roles=new Set(migrate(c).effective);
 const link=(xs)=>Array.isArray(xs)&&xs.some(x=>x.active===true&&typeof target==='string'&&target.length>0&&x.id===target);
 const has=(r)=>roles.has(r)&&scopes[r]===scope;
 if(action==='admin') return has('admin')&&flags.operator===true;
 if(action==='family') return has('parent')&&link(c.parents);
 if(action==='class') return has('prof')&&link(c.classes);
 if(action==='schoolwork') return has('eleve')&&link(c.enrolments)&&((c.guardians??[]).some(a=>a.active===true)||flags.policy==='enrolment-suffices');
 if(action==='teacher-contact'){
  if(!has('eleve')||!link(c.enrolments)||!c.enrolments.some(x=>x.active===true&&x.id===target&&Array.isArray(x.teachers)&&x.teachers.includes(flags.teacher))) return false;
  const g=(c.guardians??[]).filter(g=>g.active);
  return g.length>0&&g.every(g=>Array.isArray(g.teacherConsent)&&g.teacherConsent.includes(flags.teacher));
 }
 if(action==='personal') return scope==='personnel'&&target===c.id;
 return false;
}
