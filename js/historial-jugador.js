/* Historial por jugador: totales, promedios y tendencia de sus partidos analizados (cálculo estimado). Sin DOM. */
import {S} from './estado.js';
import {pctOf,sum} from './util.js';
import {perfOf} from './analisis.js';

const r1=x=>Math.round(x*10)/10;
const prom=a=>a.length?r1(sum(a)/a.length):null;
const MIN_TENDENCIA=4,UMBRAL_TENDENCIA=0.3;

/* Tendencia: promedio de los 3 partidos más recientes contra el de los anteriores (mínimo 4 partidos con puntaje). */
function tendencia(entradas){
 const n=[...entradas].sort((a,b)=>String(b.an.date).localeCompare(String(a.an.date))).map(x=>x.n).filter(x=>x!=null);
 if(n.length<MIN_TENDENCIA)return null;
 const rec=prom(n.slice(0,3)),ant=prom(n.slice(3)),dif=r1(rec-ant);
 return {rec,ant,dif,dir:dif>=UMBRAL_TENDENCIA?'sube':dif<=-UMBRAL_TENDENCIA?'baja':'estable'};
}

/* Posición más frecuente (Ar/De/Me/At); en empate, la del partido más reciente. */
function posHabitual(entradas){
 const c={};let best=null;
 for(const x of entradas){const k=x.st.po||'';c[k]=(c[k]||0)+1;if(best==null||c[k]>c[best])best=k}
 return best||'';
}

function resumen(entradas){
 const E=entradas,t=k=>sum(E.map(x=>+x.st[k]||0));
 const min=t('min'),gs=t('gs'),a=t('a'),pas=t('pas'),pase=t('pase'),ent=t('ent'),ente=t('ente');
 const p90=v=>min>=90?Math.round(v/min*90*100)/100:null;
 const nn=E.map(x=>x.n).filter(x=>x!=null);
 return {
  pj:E.length,min,gs,a,dis:t('dis'),dg:t('dg'),pas,pase,pasp:pas?pctOf(pase,pas):null,ent,ente,entp:ent?pctOf(ente,ent):null,
  int:t('int'),par:t('par'),ta:t('ta'),tr:t('tr'),
  v:E.filter(x=>x.res==='V').length,e:E.filter(x=>x.res==='E').length,d:E.filter(x=>x.res==='D').length,
  g90:p90(gs),a90:p90(a),ga90:p90(gs+a),int90:p90(t('int')),ente90:p90(ente),
  prom:prom(nn),conPuntaje:nn.length,mejor:nn.length?Math.max(...nn):null,
  po:posHabitual(E),tend:tendencia(E)
 };
}

/* Una fila por jugador del plantel con al menos un partido analizado. */
function tablaPlantel(players=S.players,ans=S.analyses){
 const out=[];
 for(const p of players){const e=perfOf(p,ans);if(e.length)out.push({p,...resumen(e)})}
 return out;
}

/* Nota del jugador según la táctica que usó el equipo (identificada desde el XML del partido). */
function porTactica(entradas){
 const g=new Map();
 for(const x of entradas){const k=x.tac||'Sin XML';if(!g.has(k))g.set(k,[]);g.get(k).push(x)}
 return [...g].map(([k,a])=>{const nn=a.map(x=>x.n).filter(x=>x!=null);return {k,pj:a.length,min:sum(a.map(x=>+x.st.min||0)),prom:prom(nn),v:a.filter(x=>x.res==='V').length,e:a.filter(x=>x.res==='E').length,d:a.filter(x=>x.res==='D').length}})
  .sort((x,y)=>(y.prom??-1)-(x.prom??-1)||y.pj-x.pj||x.k.localeCompare(y.k));
}

/* Evolución en el tiempo: los últimos `max` partidos elegidos (del más antiguo al más reciente) y,
   por jugador, su Nota SS en cada uno (null si no jugó), su promedio y su tendencia.
   Filas: de mejor a peor promedio de sus últimos 3 partidos. */
const MAX_EVOLUCION=8;
function evolucion(players=S.players,ans=S.analyses,max=MAX_EVOLUCION){
 const orden=[...ans].filter(a=>a&&a.teams&&a.mine!=null&&a.teams[a.mine]).sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.id).localeCompare(String(b.id)));
 const cols=orden.slice(-max);
 const filas=[];
 for(const p of players){
  const e=perfOf(p,orden);if(!e.length)continue;
  const porAn=new Map(e.map(x=>[x.an,x]));
  const notas=cols.map(a=>{const x=porAn.get(a);return x?{n:x.n,min:+x.st.min||0}:null});
  const nn=e.map(x=>x.n).filter(x=>x!=null);// e viene del más reciente al más antiguo
  filas.push({p,po:posHabitual(e),pj:e.length,notas,prom:prom(nn),ult3:prom(nn.slice(0,3)),tend:tendencia(e)});
 }
 filas.sort((x,y)=>(y.ult3??-1)-(x.ult3??-1)||y.pj-x.pj||x.p.name.localeCompare(y.p.name));
 const lista=d=>filas.filter(f=>f.tend&&f.tend.dir===d).sort((x,y)=>Math.abs(y.tend.dif)-Math.abs(x.tend.dif));
 return {cols,filas,sube:lista('sube'),baja:lista('baja'),total:orden.length};
}

const ORDEN={prom:'Nota SS',pj:'Partidos',min:'Minutos',gs:'Goles',a:'Asistencias',pasp:'Pases %',entp:'Entradas %',int:'Intercepciones'};
function ordenar(filas,clave){
 const k=ORDEN[clave]?clave:'prom';
 return [...filas].sort((x,y)=>(y[k]??-Infinity)-(x[k]??-Infinity)||y.min-x.min||x.p.name.localeCompare(y.p.name));
}

export {resumen,porTactica,tendencia,posHabitual,tablaPlantel,evolucion,MAX_EVOLUCION,ordenar,ORDEN,MIN_TENDENCIA,UMBRAL_TENDENCIA};
