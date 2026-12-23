/* Persistencia (IndexedDB con respaldo en localStorage), respaldo .json y exportación .csv. */
import {uid} from './util.js';
import {SK} from './modelo.js';
import {DEF_SET,S} from './estado.js';
import {applyRaw} from './parsers.js';
import {SEED_RAW,TACTICAS_INICIALES,seedAnalysis,seedPlayers} from './datos.js';
import {crearTactica} from './tacticas-lib.js';
import {pendientes,registrarAnalisis,reidentificarPartidos,reorientarAnalisis} from './auto-historial.js';

let DB=null,STORE='idb';
function idbOpen(){return new Promise(res=>{try{const r=indexedDB.open('sotosolis-mando',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null);setTimeout(()=>res(null),4000)}catch(e){res(null)}})}
function idbGet(k){return new Promise(res=>{try{const q=DB.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(undefined)}catch(e){res(undefined)}})}
function idbSet(k,v){return new Promise(res=>{try{const t=DB.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>res(false)}catch(e){res(false)}})}
const timers={};
/* Avisos de cambio (los usa la sincronización). Un guardado «silencioso» no avisa: se usa al cargar o al aplicar datos que vienen de la nube. */
const oyentes=[];
function alCambiar(fn){oyentes.push(fn)}
function save(k,silencioso){
 if(!silencioso)oyentes.forEach(fn=>{try{fn(k)}catch(e){}});
 clearTimeout(timers[k]);
 timers[k]=setTimeout(async()=>{
  if(DB){const ok=await idbSet(k,S[k]);if(ok)return}
  try{localStorage.setItem('sotosolis-'+k,JSON.stringify(S[k]))}catch(e){STORE='mem'}
 },200);
}
const saveAll=silencioso=>['players','matches','analyses','set'].forEach(k=>save(k,silencioso));
function backup(){return JSON.stringify({app:'sotosolis-mando',v:1,exported:new Date().toISOString(),players:S.players,matches:S.matches,analyses:S.analyses,set:S.set})}
/* Reemplaza los datos con los de un respaldo .json (formato v1). Lanza un error si no es un respaldo válido. */
function aplicarRespaldo(d,{silencioso=false}={}){
 if(!d||typeof d!=='object'||!Array.isArray(d.players))throw new Error('respaldo inválido');
 const okP=d.players.filter(p=>p&&p.name&&p.s);
 okP.forEach(p=>{p.id=p.id||uid();SK.forEach(k=>p.s[k]=+p.s[k]||0);if(p.photo&&!/^data:image\//.test(p.photo))p.photo=null});
 S.players=okP;S.matches=Array.isArray(d.matches)?d.matches:[];S.analyses=Array.isArray(d.analyses)?d.analyses:[];S.set={...DEF_SET,...(d.set||{})};
 saveAll(silencioso);
 return {players:S.players.length,matches:S.matches.length,analyses:S.analyses.length};
}
function csv(){
 const h=['N°','Nombre','Valor','Sueldo','Edad','Temp','Ve','Res','In','Pa','Rem','Ca','At','Ctrl','En','PL','BP','Exp','EF','T'];
 const q=v=>/[;"\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':v;
 return '\ufeff'+[h.join(';'),...S.players.slice().sort((a,b)=>a.num-b.num).map(p=>[p.num,p.name,p.value,p.salary,p.age,p.temp,...SK.map(k=>p.s[k]),p.exp,p.ef,p.t].map(q).join(';'))].join('\r\n');
}

/* Carga los datos guardados (IndexedDB y, si falla, localStorage). La primera vez carga los datos de ejemplo. */
const TAC_PRE=2;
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
 if(!loaded){S.players=seedPlayers();S.analyses=[seedAnalysis()];saveAll(true)}
 if(Array.isArray(S.analyses)){const sa=S.analyses.find(a=>a&&a.id==='seed-yerber');if(sa&&!sa.raw){applyRaw(sa,SEED_RAW);save('analyses',true)}}
 // Precarga de las tácticas que entregó el usuario. Versión 1: PANAL y 5-3-2; versión 2: + CABILDO, SUECA, ANTI SUECA, MATANZA y LADEADA.
 // Solo agrega las que falten por nombre y solo una vez por versión, así una táctica borrada no vuelve.
 const ver=Array.isArray(S.set.tacticas)&&!S.set.tacPre?1:+S.set.tacPre||0;
 if(ver<TAC_PRE){
  const hay=new Set((S.set.tacticas||[]).map(t=>String(t.name).toLowerCase()));
  const nuevas=TACTICAS_INICIALES.slice(ver?2:0).filter(t=>!hay.has(t.name.toLowerCase())).map(t=>crearTactica(t.name,t.xml));
  S.set.tacticas=[...(S.set.tacticas||[]),...nuevas];S.set.tacPre=TAC_PRE;save('set',true);
 }
 // Las reglas de las tácticas ya no se guardan (decisión del usuario).
 if(Array.isArray(S.set.tacticas)&&S.set.tacticas.some(t=>t&&t.reglas)){S.set.tacticas.forEach(t=>{if(t)delete t.reglas});save('set',true)}
 // Partidos analizados antes del registro automático: se pasan una vez al historial (y sus tácticas nuevas, con nombre genérico).
 // XML guardados antes de detectar la orientación invertida (dic. 2026): se vuelven a leer una vez.
 if(Array.isArray(S.analyses)&&Array.isArray(S.matches)&&!S.set.orientacion){reorientarAnalisis();S.set.orientacion=1;save('analyses',true);save('matches',true);save('set',true)}
 // Regla «gana la formación inicial reconocida» (dic. 2026): corrige una vez los partidos afectados.
 if(Array.isArray(S.analyses)&&Array.isArray(S.matches)&&S.set.orientacion<2){reidentificarPartidos();S.set.orientacion=2;save('matches',true);save('set',true)}
 if(Array.isArray(S.analyses)&&Array.isArray(S.matches)){const p=pendientes();if(p.length){p.forEach(registrarAnalisis);save('analyses',true);save('matches',true);save('set',true)}}
}

export {DB,STORE,idbOpen,idbGet,idbSet,timers,alCambiar,save,saveAll,backup,aplicarRespaldo,csv,cargar};
