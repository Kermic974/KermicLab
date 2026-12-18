import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../../worker/pilotage-kermiclab/index.js';
import {lierPilotageKermicLab} from '../../scripts/lib/petits-pas-pilotage.mjs';

const schema = readFileSync(new URL('../../worker/pilotage-kermiclab/migrations/0001_pilotage.sql',import.meta.url),'utf8');
test('le lien est optionnel, sans transmission ni changement du stockage du carnet',()=>{
 const html='<p>Mon carnet reste local</p><!-- petits-pas:pilotage-kermiclab -->';
 assert.equal(lierPilotageKermicLab(html),html);
 const lien=lierPilotageKermicLab(html,'https://pilotage-recette.kermiclab.online/');
 assert.match(lien,/Mon carnet reste local/);assert.match(lien,/href="https:\/\/pilotage-recette\.kermiclab\.online\/" rel="noreferrer"/);
 for(const u of ['https://exemple.net/','https://pilotage.kermiclab.online/?perso=oui','https://pilotage.kermiclab.online/mon-compte'])assert.throws(()=>lierPilotageKermicLab(html,u));
});

test('la création, les droits séparés, le rejeu et les conflits utilisent la vraie transaction SQL',async()=>{
 const sql=new DatabaseSync(':memory:');sql.exec(schema);
 const secrets={PILOTAGE_DOT:'a'.repeat(43),PILOTAGE_CODEX:'b'.repeat(43),PILOTAGE_ARBITRAGE:'c'.repeat(43)};
 const db={prepare(s){const p=sql.prepare(s);return{bind(...params){return{
  first:async()=>p.get(...params)??null,all:async()=>({results:p.all(...params)})
 };}};}};
 const env={PILOTAGE:db,...secrets};
 const url='https://pilotage-recette.kermiclab.online';
 const appel=(p,cle,v,h={})=>worker.fetch(new Request(url+p,{method:v?'POST':'GET',headers:{...h,...(cle?{Authorization:'Bearer '+cle}:{}),...(v?{'Content-Type':'application/json'}:{})},body:v?JSON.stringify(v):undefined}),env);
 const dot=env.PILOTAGE_DOT,codex=env.PILOTAGE_CODEX,user=env.PILOTAGE_ARBITRAGE;
 const etape={id:'test-life-00',titre:'Vérifier sur mobile',domaine:'life',acteur:'dot'};
 assert.equal((await appel('/api/etapes')).status,401);
 assert.equal((await appel('/api/etapes',dot,etape)).status,403);
 assert.equal((await appel('/api/etapes',user,{...etape,projet:'perso'})).status,400);
 assert.equal((await appel('/api/etapes',user,etape,{Origin:'https://test.invalid'})).status,403);
 assert.equal((await appel('/api/etapes',user,etape)).status,201);
 assert.equal((await appel('/api/etapes',user,etape)).status,200);
 assert.equal((await appel('/api/etapes',user,{...etape,titre:'Autre'})).status,409);
 assert.equal((await (await appel('/api/etapes',codex)).json()).etapes.length,0);
 const v={id:etape.id,evenement:'event-00000',revision:0,statut:'en_cours'};
 assert.equal((await appel('/api/progression',codex,v)).status,403);
 assert.equal((await (await appel('/api/progression',dot,v)).json()).applique,true);
 assert.equal((await (await appel('/api/progression',dot,v)).json()).applique,false);
 assert.equal((await appel('/api/progression',dot,{...v,evenement:'event-22222'})).status,409);
 const fin={...v,evenement:'event-00002',revision:1,statut:'termine'};
 assert.equal((await appel('/api/progression',dot,fin)).status,400);
 assert.equal((await appel('/api/progression',dot,{...fin,preuve:'https://test.invalid/'})).status,400);
 assert.equal((await appel('/api/progression',dot,{...fin,preuve:'https://github.com/Kermic974/KermicLab/pull/1'})).status,200);
 const snapshot=await (await appel('/api/etapes',user)).json();
 assert.equal(snapshot.etapes[0].statut,'termine');
 assert.equal(snapshot.etapes[0].revision,2);
 assert.equal(sql.prepare('SELECT count(*) n FROM evenements').get().n,2);
 assert.match((await worker.fetch(new Request(url),env)).headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
 sql.close();
});
