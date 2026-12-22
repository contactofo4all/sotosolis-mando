/* Historial: qué táctica rinde mejor, contra qué táctica rival y según el valor de los equipos. Sin DOM.
   Datos registrados por el usuario; los únicos criterios propios son los límites de «más caro / similar / más barato». */
import {sum} from './util.js';
import {porId} from './tacticas-lib.js';

function stats(a){
 const pj=a.length,pg=a.filter(m=>+m.gf>+m.gc).length,pe=a.filter(m=>+m.gf===+m.gc).length,pp=pj-pg-pe,pts=pg*3+pe;
 return {pj,pg,pe,pp,pts,eff:pj?Math.round(pts/(pj*3)*100):0,win:pj?Math.round(pg/pj*100):0,gf:pj?Math.round(sum(a.map(m=>+m.gf||0))/pj*10)/10:0,gc:pj?Math.round(sum(a.map(m=>+m.gc||0))/pj*10)/10:0};
}
const MARGEN=0.10; // ±10 % del valor de mi equipo = «similar»
/* Nivel del rival por valor: 'caro' (vale más de 10 % sobre el mío), 'barato' (más de 10 % menos) o 'similar'. null sin datos. */
function nivelValor(m){
 const a=+m.mval,b=+m.rval;if(!(a>0&&b>0))return null;
 const r=b/a;return r>1+MARGEN?'caro':r<1-MARGEN?'barato':'similar';
}
/* Nombre de la táctica: el vigente de la táctica guardada (si se renombró o se unió) o el registrado en el partido. */
const miTac=m=>{const t=m.tid&&porId(m.tid);return (t?t.name:m.tname||m.form||'Sin táctica').trim()};
const suTac=m=>{const t=m.rtid&&porId(m.rtid);return (t?t.name:m.rtac||'Sin dato').trim()};
const agrupar=(ms,f)=>{const g=new Map();for(const m of ms){const k=f(m);if(!g.has(k))g.set(k,[]);g.get(k).push(m)}return g};
const porNivel=a=>({caro:stats(a.filter(m=>nivelValor(m)==='caro')),similar:stats(a.filter(m=>nivelValor(m)==='similar')),barato:stats(a.filter(m=>nivelValor(m)==='barato')),sinValor:a.filter(m=>!nivelValor(m)).length});

/* Una fila por táctica mía: resultados totales y según el valor del rival. */
function misTacticas(ms){
 return [...agrupar(ms,miTac)].map(([k,a])=>({k,...stats(a),...porNivel(a)})).sort((x,y)=>y.eff-x.eff||y.pj-x.pj||x.k.localeCompare(y.k));
}
/* Una fila por táctica rival: cómo nos fue (puntos nuestros), qué táctica mía le rindió mejor y cuántas veces nos ganó siendo más barato. */
function tacticasRivales(ms){
 return [...agrupar(ms,suTac)].map(([k,a])=>{
  const mias=[...agrupar(a,miTac)].map(([t,b])=>({k:t,...stats(b)})).sort((x,y)=>y.eff-x.eff||y.pj-x.pj||x.k.localeCompare(y.k));
  return {k,...stats(a),mejor:mias[0]||null,mias,
   nosGanoMasBarato:a.filter(m=>nivelValor(m)==='barato'&&+m.gf<+m.gc).length,
   leGanamosMasCaro:a.filter(m=>nivelValor(m)==='caro'&&+m.gf>+m.gc).length};
 }).sort((x,y)=>x.eff-y.eff||y.pj-x.pj||x.k.localeCompare(y.k));
}

export {stats,MARGEN,nivelValor,miTac,suTac,misTacticas,tacticasRivales};
