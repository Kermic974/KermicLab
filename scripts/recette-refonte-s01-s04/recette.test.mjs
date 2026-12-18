import test from 'node:test';
import assert from 'node:assert/strict';
import {migrate,can} from './s01.mjs';
import {quotaLedger} from './s02.mjs';
import {panel,preferences} from './s03.mjs';
import {sandboxAdmin} from './s04.mjs';

const parent={id:'u1',explicit:['parent'],parents:[{id:'pupil',active:true}],legacy:['prof'],offer:'test'};
const multi={...parent,classes:[{id:'class1',active:true}]};
const child={id:'pupil',enrolments:[{id:'class1',active:true,teachers:['t1']}],guardians:[{id:'u1',active:true,teacherConsent:['t1']},{id:'u2',active:true,teacherConsent:['t1']}]};
const solo={id:'u3',explicit:['solo']};
test('S01 · Test et changement de forfait ne donnent ni rôle prof ni privilège admin',()=>{
 for(const offer of ['test','enseignant','gratuit']) {const c={...parent,offer};assert.deepEqual(migrate(c).effective,['parent']);assert.equal(can(c,'admin','admin',null,{operator:true}),false);}
});
test('S01 · migration rejouable, rôle historique ambigu mis en attente',()=>{
 const first=migrate(parent);assert.deepEqual(first.pending,['prof']);assert.deepEqual(migrate(first),first);
});
test('S01 · un lien dérivé révoqué ne devient pas un rôle explicite',()=>{
 const c=migrate(multi);assert.deepEqual(c.effective,['parent','prof']);assert.deepEqual(migrate({...c,classes:[]}).effective,['parent']);
});
test('S01 · parent-prof : périmètres séparés et cible étrangère refusée',()=>{
 assert.ok(can(multi,'family','famille','pupil'));assert.ok(can(multi,'class','classe','class1'));
 assert.equal(can(multi,'family','classe','pupil'),false);assert.equal(can(multi,'family','famille','outside'),false);assert.equal(can(multi,'class','famille','class1'),false);
});
test('S01 · Solo sans foyer et admin explicitement habilité',()=>{
 assert.equal(can(solo,'family','famille','pupil'),false);
 const a={id:'a',explicit:['admin']};assert.ok(can(a,'admin','admin',null,{operator:true}));assert.equal(can(a,'admin','admin',null,{}),false);
});
test('S01 · PC05 : deux choix sur devoir sans parent, aucun ne débloque la messagerie',()=>{
 const c={...child,guardians:[]};assert.equal(can(c,'schoolwork','personnel','class1'),false);
 assert.ok(can(c,'schoolwork','personnel','class1',{policy:'enrolment-suffices'}));
 assert.equal(can(c,'teacher-contact','personnel','class1',{teacher:'t1',policy:'enrolment-suffices'}),false);
});
test('S01 · accord de tous les responsables actifs pour le contact',()=>{
 assert.ok(can(child,'teacher-contact','personnel','class1',{teacher:'t1'}));
 assert.equal(can({...child,guardians:[child.guardians[0],{...child.guardians[1],teacherConsent:[]}]},'teacher-contact','personnel','class1',{teacher:'t1'}),false);
});
const q=(o={})=>({account:'u',channel:'lia',at:'2026-12-07T23:59:59Z',request:'r1',limit:1,allowed:()=>true,...o});
const ledger=fn=>async()=>{const l=quotaLedger();try{await fn(l);}finally{l.close();}};
test('S02 · une réservation concurrente gagne la dernière unité et un seul scénario facturable est simulé',ledger(async l=>{
 let ready,release;const started=new Promise(r=>ready=r);const blocker=new Promise(r=>release=r);let calls=0;
 const a=l.run(q(),async()=>{calls++;ready();await blocker;return 'ok';});await started;
 assert.deepEqual(await l.run(q({request:'r2'}),async()=>{calls++;}),{ok:false,reason:'quota'});
 release();assert.equal((await a).ok,true);assert.equal(calls,1);
}));
test('S02 · rejeu de la même requête sans nouvel appel',ledger(async l=>{
 assert.equal((await l.run(q(),async()=>true)).ok,true);
 assert.deepEqual(await l.run(q(),()=>assert.fail()),{ok:false,reason:'deja-recu'});
}));
test('S02 · IA non incluse, zéro numérique et illimité restent distincts',ledger(async l=>{
 assert.equal((await l.run(q({limit:'excluded'}),()=>assert.fail())).reason,'non-inclus');
 assert.equal((await l.run(q({limit:0}),()=>assert.fail())).reason,'quota');
 assert.equal((await l.run(q({limit:'unlimited'}),async()=>true)).ok,true);
}));
test('S02 · les canaux et comptes ne partagent pas leur compteur',ledger(async l=>{
 for(const x of [q(),q({channel:'prof-ia'}),q({account:'v'}),q({channel:'fournisseur'}),q({channel:'jetons',limit:100,amount:42}),q({channel:'productions'})]) assert.ok((await l.run(x,async()=>true)).ok);
 assert.equal(l.view('u','jetons',q().at,100).usage,42);assert.equal(l.view('u','lia',q().at,1).usage,1);
}));
test('S02 · renouvellement à minuit UTC, 04h00 à La Réunion',ledger(async l=>{
 await l.run(q(),async()=>true);const before=l.view('u','lia',q().at,1);
 assert.equal(before.reset,'2026-12-08T00:00:00.000Z');assert.equal(new Intl.DateTimeFormat('fr-FR',{timeZone:'Indian/Reunion',hour:'numeric',minute:'numeric'}).format(new Date(before.reset)),'04:00');
 assert.equal(l.view('u','lia',before.reset,1).remaining,1);
}));
test('S02 · consentement retiré pendant le traitement : aucune sortie',ledger(async l=>{
 let ok=true;const r=await l.run(q({allowed:()=>ok}),async()=>{ok=false;return 'non publié';}); assert.deepEqual(r,{ok:false,reason:'autorisation-retiree'});assert.equal(l.view('u','lia',q().at,1).remaining,0);
}));
test('S02 · refus avant appel et panne simulée sans retrait définitif sur le quota utilisateur',ledger(async l=>{
 assert.deepEqual(await l.run(q({allowed:()=>false}),()=>assert.fail()),{ok:false,reason:'autorisation'});
 assert.deepEqual(await l.run(q(),()=>{throw Error('panne');}),{ok:false,reason:'fournisseur-indisponible'});
 assert.equal(l.view('u','lia',q().at,1).remaining,1);
}));
test('S03 · préférence limitée au titulaire, thème invalide ramené au défaut',()=>{
 assert.deepEqual(preferences('u','u',{theme:'inconnu',contraste:true}),{theme:'systeme',contraste:true,animations:true});
 assert.throws(()=>preferences('u','v',{}));
});
test('S03 · bascule Parent/Prof uniquement dans les espaces liés',()=>{
 assert.match(panel(multi,'u1','famille','pupil'),/<h1>Espace famille/);
 assert.match(panel(multi,'u1','classe','class1'),/<h1>Espace professeur/);
 assert.match(panel(multi,'u1','classe','other'),/<h1>Espace réservé/);
});
test('S03 · changement de session n’hérite ni du contenu ni du thème',()=>{
 assert.match(panel(multi,'u2','famille','pupil',{theme:'sombre'}),/<h1>Session non vérifiée/);
 assert.ok(!panel(multi,'u2','famille','pupil',{theme:'sombre'}).includes('data-theme'));
});
test('S03 · entrée enfant accessible et marquée comme démonstration',()=>{
 assert.match(panel(child,'pupil','personnel','pupil'),/<summary>Comprendre et demander une autorisation/);
 assert.match(panel(child,'pupil','personnel','pupil'),/aucun message ne sera envoyé/);
 assert.ok(!panel(solo,'u3','personnel','u3').includes('<summary>'));
});
const operator={id:'operateur-fixture',verified:true,permission:'harness.manage'};
test('S04 · aperçu sans écriture ; opérateur identifiable dans le journal',()=>{
 const a=sandboxAdmin();assert.equal(a.preview(operator,{avis:900}).after.avis,900);
 assert.equal(a.preview(operator).after.avis,2500);assert.deepEqual(a.audit(operator),[]);
 assert.equal(a.apply(operator,0,{avis:900}),1);assert.equal(a.audit(operator)[0].actor,operator.id);
});
test('S04 · concurrence et restauration en nouvelle révision',()=>{
 const a=sandboxAdmin();a.apply(operator,0,{avis:900});assert.throws(()=>a.apply(operator,0,{avis:800}),/obsolète/);
 assert.equal(a.restore(operator,1,1),2);assert.equal(a.preview(operator).after.avis,2500);
 assert.deepEqual(a.audit(operator).map(e=>e.op),['appliquer','restaurer']);
});
test('S04 · accès, limites et champs contrôlés',()=>{
 const a=sandboxAdmin();assert.throws(()=>a.preview({verified:true}));assert.throws(()=>a.apply(operator,0,{avis:2600}));
 assert.throws(()=>a.preview(operator,{modele:'direct'}));assert.deepEqual(a.audit(operator),[]);
});
