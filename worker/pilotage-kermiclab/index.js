import { page, interfaceJs } from './interface.js';

const acteurs = {dot:'PILOTAGE_DOT',codex:'PILOTAGE_CODEX',arbitrage:'PILOTAGE_ARBITRAGE'};
const transitions = {a_faire:['en_cours','bloque'],en_cours:['termine','bloque'],bloque:['en_cours'],termine:[]};
const domaines = new Set(['web','life','com','back-office']);
const idValide = v => typeof v === 'string' && /^[a-z0-9][a-z0-9:_-]{7,79}$/.test(v);
const encoder = new TextEncoder();
const entetes = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json = (v,status=200) => Response.json(v,{status,headers:entetes});
const erreur = (code,status) => json({erreur:code},status);

async function authentifier(req,env){
 const jeton=req.headers.get('Authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43,128})$/)?.[1];
 if(!jeton)return null;
 const empreinte=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(jeton)));
 const correspondances=[];
 for(const [acteur,variable] of Object.entries(acteurs)){
  if(typeof env[variable]!=='string'||!/^[A-Za-z0-9_-]{43,128}$/.test(env[variable]))continue;
  const attendu=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(env[variable])));
  let diff=0;
  for(let i=0;i<empreinte.length;i++)diff|=empreinte[i]^attendu[i];
  if(diff===0)correspondances.push(acteur);
 }
 return correspondances.length===1?correspondances[0]:null;
}
async function corps(req){
 if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json'||!req.body)throw Error();
 const lecteur=req.body.getReader(), decodeur=new TextDecoder('utf-8',{fatal:true});
 let taille=0,txt='';
 try{
  while(true){
   const {done,value}=await lecteur.read();
   if(done)break;
   taille+=value.byteLength;
   if(taille>4096){await lecteur.cancel();throw Error();}
   txt+=decodeur.decode(value,{stream:true});
  }
  const v=JSON.parse(txt+decodeur.decode());
  if(!v||typeof v!=='object'||Array.isArray(v))throw Error();
  return v;
 }finally{lecteur.releaseLock();}
}
function preuveValide(v){
 if(typeof v!=='string'||v.length>300)return false;
 try{
  const u=new URL(v);
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&
   ((u.host==='github.com'&&/^\/Kermic974\/KermicLab\/(?:pull|issues|actions\/runs)\/\d+\/?$/.test(u.pathname))||
   (u.host==='kermiclab-life-beta.dualchestnut2.chatgpt.site'&&u.pathname==='/'));
 }catch{return false;}
}
const cles = (obj,champs) => Object.keys(obj).every(k=>champs.includes(k));

async function creer(db,v,a){
 if(a!=='arbitrage')return erreur('non_autorise',403);
 if(!cles(v,['id','titre','domaine','acteur'])||!idValide(v.id)||typeof v.titre!=='string'||
    v.titre.trim().length<3||v.titre.trim().length>150||/[\u0000-\u001f\u007f]/.test(v.titre)||
    !domaines.has(v.domaine)||!Object.hasOwn(acteurs,v.acteur))return erreur('etape_invalide',400);
 const nouveau=await db.prepare(`INSERT INTO etapes(id,titre,domaine,acteur) VALUES(?,?,?,?)
 ON CONFLICT(id) DO NOTHING RETURNING *`).bind(v.id,v.titre.trim(),v.domaine,v.acteur).first();
 if(nouveau)return json(nouveau,201);
 const existant=await db.prepare('SELECT * FROM etapes WHERE id=?').bind(v.id).first();
 return existant?.titre===v.titre.trim()&&existant.domaine===v.domaine&&existant.acteur===v.acteur
  ?json(existant):erreur('identifiant_utilise',409);
}
async function avancer(db,v,a){
 if(!cles(v,['id','evenement','revision','statut','preuve'])||!idValide(v.id)||!idValide(v.evenement)||
    !Number.isSafeInteger(v.revision)||v.revision<0||v.revision>1000000||!Object.hasOwn(transitions,v.statut)||
    (v.statut==='termine'?!preuveValide(v.preuve):v.preuve!=null))return erreur('progression_invalide',400);
 const etape=await db.prepare('SELECT * FROM etapes WHERE id=?').bind(v.id).first();
 if(!etape)return erreur('etape_introuvable',404);
 if(etape.acteur!==a)return erreur('non_autorise',403);
 const r=v.revision+1,preuve=v.preuve??null;
 // Insertion et mise à jour par trigger : une seule écriture atomique, conditionnée par la révision.
 if(transitions[etape.statut]?.includes(v.statut)){
  const ajoute=await db.prepare(`INSERT INTO evenements(id,etape,acteur,statut,revision,preuve)
   SELECT ?,id,?,?,?,? FROM etapes WHERE id=? AND acteur=? AND revision=? AND statut=?
   ON CONFLICT(id) DO NOTHING RETURNING revision`)
   .bind(v.evenement,a,v.statut,r,preuve,v.id,a,v.revision,etape.statut).first();
  if(ajoute)return json({revision:r,applique:true});
 }
 const ancien=await db.prepare('SELECT * FROM evenements WHERE id=?').bind(v.evenement).first();
 if(ancien?.etape===v.id&&ancien.acteur===a&&ancien.statut===v.statut&&ancien.revision===r&&ancien.preuve===preuve){
  return json({revision:r,applique:false});
 }
 return erreur('conflit_actualiser',409);
}
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/interface.js')){
  const js=url.pathname==='/interface.js';
  return new Response(js?interfaceJs:page,{headers:{...entetes,'Content-Type':js?'text/javascript; charset=utf-8':'text/html; charset=utf-8',
   'X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"}});
 }
 if(!['/api/etapes','/api/progression'].includes(url.pathname))return erreur('introuvable',404);
 if(!env.PILOTAGE)return erreur('indisponible',503);
 const a=await authentifier(req,env);
 if(!a)return erreur('connexion_requise',401);
 if(req.method==='GET'&&url.pathname==='/api/etapes'){
  const {results}=await env.PILOTAGE.prepare('SELECT * FROM etapes WHERE ? = \'arbitrage\' OR acteur=? ORDER BY domaine,id LIMIT 200').bind(a,a).all();
  return json({acteur:a,etapes:results});
 }
 if(req.method!=='POST')return erreur('methode_interdite',405);
 if(req.headers.has('Origin')&&req.headers.get('Origin')!==url.origin)return erreur('non_autorise',403);
 let v;try{v=await corps(req);}catch{return erreur('demande_invalide',400);}
 return url.pathname==='/api/etapes'?creer(env.PILOTAGE,v,a):avancer(env.PILOTAGE,v,a);
}};
