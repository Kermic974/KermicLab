import {DatabaseSync} from 'node:sqlite';
export function quotaLedger() {
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE entries (account TEXT NOT NULL, channel TEXT NOT NULL, period TEXT NOT NULL, request TEXT NOT NULL, amount INTEGER NOT NULL, state TEXT NOT NULL CHECK(state IN ('held','used')), PRIMARY KEY(account,channel,period,request));`);
 const counted=db.prepare("SELECT coalesce(sum(amount),0) n FROM entries WHERE account=? AND channel=? AND period=?");
 const claimed=db.prepare("SELECT state FROM entries WHERE account=? AND channel=? AND period=? AND request=?");
 const hold=db.prepare("INSERT INTO entries VALUES (?,?,?,?,?,'held')");
 const close=db.prepare("UPDATE entries SET state='used' WHERE account=? AND channel=? AND period=? AND request=? AND state='held'");
 const release=db.prepare("DELETE FROM entries WHERE account=? AND channel=? AND period=? AND request=? AND state='held'");
 return {
  view(account,channel,at,limit) {
   const d=new Date(at);const period=d.toISOString().slice(0,10);
   const usage=counted.get(account,channel,period).n;
   const reset=new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()+1)).toISOString();
   return {period,channel,usage,limit,reset,remaining:typeof limit==='number'?Math.max(0,limit-usage):null};
  },
  reserve({account,channel,at,request,limit,amount=1,allowed}){
   if(!allowed())return {ok:false,reason:'autorisation'};
   if(limit==='excluded')return {ok:false,reason:'non-inclus'};
   if(!(limit==='unlimited'||Number.isSafeInteger(limit)&&limit>=0)||!Number.isSafeInteger(amount)||amount<1||!request)throw new TypeError('quota invalide');
   db.exec('BEGIN IMMEDIATE');
   try{
    const v=this.view(account,channel,at,limit);const k=[account,channel,v.period,request];
    if(claimed.get(...k)){db.exec('COMMIT');return {ok:false,reason:'deja-recu'};}
    if(v.remaining!==null&&amount>v.remaining){db.exec('COMMIT');return {ok:false,reason:'quota'};}
    hold.run(...k,amount);db.exec('COMMIT');return {ok:true,k};
   }catch(e){db.exec('ROLLBACK');throw e;}
  },
  async run(o,provider){
   const reservation=this.reserve(o);
   if(!reservation.ok)return reservation;
   const {k}=reservation;
   try { const content=await provider(); if(!o.allowed()){close.run(...k);return {ok:false,reason:'autorisation-retiree'};}
    close.run(...k);return {ok:true,content};
   } catch {release.run(...k);return {ok:false,reason:'fournisseur-indisponible'};}
  },
  close:()=>db.close()
 };
}
