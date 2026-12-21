/* Persistencia (IndexedDB con respaldo en localStorage), respaldo .json y exportación .csv. */
import {SK} from './modelo.js';
import {DEF_SET,S} from './estado.js';
import {applyRaw} from './parsers.js';
import {SEED_RAW,seedAnalysis,seedPlayers} from './datos.js';

let DB=null,STORE='idb';
function idbOpen(){return new Promise(res=>{try{const r=indexedDB.open('sotosolis-mando',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null);setTimeout(()=>res(null),4000)}catch(e){res(null)}})}
function idbGet(k){return new Promise(res=>{try{const q=DB.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(undefined)}catch(e){res(undefined)}})}
function idbSet(k,v){return new Promise(res=>{try{const t=DB.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>res(false)}catch(e){res(false)}})}
const timers={};
function save(k){
 clearTimeout(timers[k]);
 timers[k]=setTimeout(async()=>{
  if(DB){const ok=await idbSet(k,S[k]);if(ok)return}
  try{localStorage.setItem('sotosolis-'+k,JSON.stringify(S[k]))}catch(e){STORE='mem'}
 },200);
}
const saveAll=()=>['players','matches','analyses','set'].forEach(save);
function backup(){return JSON.stringify({app:'sotosolis-mando',v:1,exported:new Date().toISOString(),players:S.players,matches:S.matches,analyses:S.analyses,set:S.set})}
function csv(){
 const h=['N°','Nombre','Valor','Sueldo','Edad','Temp','Ve','Res','In','Pa','Rem','Ca','At','Ctrl','En','PL','BP','Exp','EF','T'];
 const q=v=>/[;"\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':v;
 return '\ufeff'+[h.join(';'),...S.players.slice().sort((a,b)=>a.num-b.num).map(p=>[p.num,p.name,p.value,p.salary,p.age,p.temp,...SK.map(k=>p.s[k]),p.exp,p.ef,p.t].map(q).join(';'))].join('\r\n');
}

/* Carga los datos guardados (IndexedDB y, si falla, localStorage). La primera vez carga los datos de ejemplo. */
async function cargar(){
 DB=await idbOpen();
 let loaded=false;
 for(const k of ['players','matches','analyses','set']){
  let v;
  if(DB)v=await idbGet(k);
  if(v===undefined){try{const raw=localStorage.getItem('sotosolis-'+k);if(raw)v=JSON.parse(raw)}catch(e){}}
  if(v!==undefined&&v!==null){S[k]=k==='set'?{...DEF_SET,...v}:v;loaded=true}
 }
 if(!DB)STORE='ls';
 if(!loaded){S.players=seedPlayers();S.analyses=[seedAnalysis()];saveAll()}
 if(Array.isArray(S.analyses)){const sa=S.analyses.find(a=>a&&a.id==='seed-yerber');if(sa&&!sa.raw){applyRaw(sa,SEED_RAW);save('analyses')}}
}

export {DB,STORE,idbOpen,idbGet,idbSet,timers,save,saveAll,backup,csv,cargar};
