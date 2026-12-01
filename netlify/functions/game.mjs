import {getStore} from '@netlify/blobs';
import {create,move,view,names,config} from '../lib/rules.mjs';
const out=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}});
export default async req=>{try{
 const store=getStore({name:'chaos-table-v1',consistency:'strong'}), u=new URL(req.url), d=Number(u.searchParams.get('d')), n=u.searchParams.get('n');
 const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 if(!names.includes(n)||!Number.isInteger(d)||d<1||d>24||now<`2026-12-${String(d).padStart(2,'0')}`)return out({error:'Noch geschlossen oder ungültig'},400);
 const key=`day-${d}`;
 if(req.method==='GET'){const s=await store.get(key,{type:'json'});return out(s?view(s,n):{waiting:true,...config(d)});}
 if(req.method!=='POST')return out({error:'Methode'},405);
 const a=await req.json();let r=await store.getWithMetadata(key,{type:'json'});
 if(!r){if(a.type!=='join')return out({error:'Zuerst beitreten'},409);const s=create(d,n);await store.setJSON(key,s,{onlyIfNew:true});return out(view(await store.get(key,{type:'json'}),n));}
 const s=r.data;move(s,n,a);const result=await store.setJSON(key,s,{onlyIfMatch:r.etag});if(result.modified===false)return out({error:'Ein anderer Zug war schneller. Bitte erneut versuchen.'},409);return out(view(s,n));
 }catch(e){return out({error:e.message||'Serverfehler'},400)}};
