/* Enlace Historial ↔ Partidos, filtros compartidos y selección de partidos para el rendimiento
   de los jugadores (últimos 15 por fecha o elegidos a mano). Sin DOM. */
import {norm} from './util.js';
import {S,U} from './estado.js';
import {tacDe} from './analisis.js';
import {miTac} from './historial-tacticas.js';

const N_ULTIMOS=15;
const FIL0={comp:'',tier:'',rival:'',tac:'',desde:'',hasta:''};
const compacto=t=>norm(t).replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g,'');
const valido=a=>a&&a.teams&&a.mine!=null&&a.teams[a.mine];
const rivalDe=an=>(an.teams[1-an.mine]||{}).name||'';
const porFecha=(a,b)=>String(b.date).localeCompare(String(a.date));

/* Análisis de un partido del historial: el guardado (anaId) o, en partidos antiguos, el de la misma fecha y rival. */
function analisisDe(m,ans){
 if(m.anaId){const a=ans.find(x=>x.id===m.anaId);if(a)return a}
 const r=compacto(m.rival);if(!r)return null;
 return ans.find(a=>{if(!valido(a)||a.date!==m.date)return false;const o=compacto(rivalDe(a));return !!o&&(o===r||o.includes(r)||r.includes(o))})||null;
}
/* Partido del historial de un análisis. */
function partidoDe(an,ms){
 return ms.find(m=>m.anaId===an.id)||ms.find(m=>(!m.anaId||!S.analyses.some(a=>a.id===m.anaId))&&analisisDe({...m,anaId:''},[an])===an)||null;
}

const enRango=(d,f)=>(!f.desde||String(d)>=f.desde)&&(!f.hasta||String(d)<=f.hasta);
const contiene=(a,b)=>!b||norm(a).includes(norm(b));
const activos=f=>Object.keys(FIL0).filter(k=>f&&f[k]).length;

function filtrarPartidos(ms,f){
 f={...FIL0,...f};
 return ms.filter(m=>(!f.comp||m.tourn===f.comp)&&(!f.tier||m.tier===f.tier)&&contiene(m.rival,f.rival)&&(!f.tac||miTac(m)===f.tac)&&enRango(m.date,f));
}
function filtrarAnalisis(ans,ms,f){
 f={...FIL0,...f};
 return ans.filter(valido).filter(a=>{
  if(f.tier){const m=partidoDe(a,ms);if(!m||m.tier!==f.tier)return false}
  return (!f.comp||a.comp===f.comp)&&contiene(rivalDe(a),f.rival)&&(!f.tac||tacDe(a)===f.tac)&&enRango(a.date,f);
 });
}

/* Partidos que se usan para el rendimiento: los elegidos a mano (dentro de los filtros) o los últimos N por fecha. */
function seleccion(ans,ms,f,manual,n=N_ULTIMOS){
 const disponibles=filtrarAnalisis(ans,ms,f).sort(porFecha);
 const ids=new Set(manual||[]);
 const elegidos=disponibles.filter(a=>ids.has(a.id));
 if(elegidos.length)return {ans:elegidos,modo:'manual',disponibles,n};
 return {ans:disponibles.slice(0,n),modo:'auto',disponibles,n};
}
/* Marcar o desmarcar un partido: la elección a mano parte de lo que se usa en ese momento. */
function alternar(sel,id){
 const ids=sel.ans.map(a=>a.id);
 return ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];
}

const seleccionActual=()=>seleccion(S.analyses,S.matches,U.fil,U.sel);
const textoSeleccion=s=>s.modo==='manual'?`${s.ans.length} partido${s.ans.length===1?'':'s'} elegido${s.ans.length===1?'':'s'} a mano`:`${s.ans.length===1?'el único':'los últimos '+s.ans.length} partido${s.ans.length===1?'':'s'} analizado${s.ans.length===1?'':'s'}${s.disponibles.length>s.n?` (de ${s.disponibles.length})`:''}`;

/* Filtros y partidos elegidos se guardan en este equipo (localStorage), no en el respaldo ni en la nube. */
const CLAVE_VISTA='sotosolis-vista';
const almac=()=>{try{return typeof localStorage!=='undefined'?localStorage:null}catch(e){return null}};
function limpiarVista(o){
 o=o&&typeof o==='object'?o:{};
 const f={...FIL0};
 if(o.fil&&typeof o.fil==='object')for(const k of Object.keys(FIL0))if(typeof o.fil[k]==='string')f[k]=o.fil[k].slice(0,80);
 const sel=Array.isArray(o.sel)?o.sel.filter(x=>typeof x==='string').slice(0,500):[];
 return {fil:f,sel};
}
function guardarVista(ls=almac()){
 if(!ls)return;try{ls.setItem(CLAVE_VISTA,JSON.stringify({fil:U.fil,sel:U.sel}))}catch(e){/* sin espacio o modo privado */}
}
function cargarVista(ls=almac()){
 let o=null;try{o=ls?JSON.parse(ls.getItem(CLAVE_VISTA)||'null'):null}catch(e){o=null}
 const v=limpiarVista(o);U.fil=v.fil;U.sel=v.sel;
}

export {CLAVE_VISTA,limpiarVista,guardarVista,cargarVista,N_ULTIMOS,FIL0,analisisDe,partidoDe,filtrarPartidos,filtrarAnalisis,seleccion,alternar,activos,seleccionActual,textoSeleccion,rivalDe};
