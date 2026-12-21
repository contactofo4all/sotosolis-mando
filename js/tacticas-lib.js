/* «Mis tácticas»: biblioteca de tácticas con nombre e identificación de la táctica de un XML. Sin DOM.
   Compara las posiciones de los 10 jugadores de campo (x, y del XML) con cada táctica guardada:
   asigna cada jugador al puesto más cercano de la otra táctica (asignación óptima) y mide la distancia media. */
import {S} from './estado.js';
import {uid} from './util.js';
import {parseTacXML} from './parsers.js';

const UMBRAL=15; // distancia media máxima (unidades del XML, cancha de unos 210 × 330) para dar la táctica por reconocida
const ANCHO=210;

const campo=pos=>(pos||[]).filter(p=>p.pos!=='goalie').map(p=>({x:+p.x||0,y:+p.y||0}));

/* Asignación óptima exacta (programación dinámica sobre subconjuntos; 10 jugadores = 1 024 estados). */
function distanciaMedia(a,b){
 const n=a.length;if(!n||n!==b.length||n>12)return Infinity;
 const N=1<<n,dp=new Float64Array(N).fill(Infinity);dp[0]=0;
 for(let m=0;m<N;m++){
  if(dp[m]===Infinity)continue;
  let i=0;for(let k=m;k;k&=k-1)i++;
  if(i>=n)continue;
  for(let j=0;j<n;j++)if(!(m&(1<<j))){const d=Math.hypot(a[i].x-b[j].x,a[i].y-b[j].y),v=dp[m]+d;if(v<dp[m|(1<<j)])dp[m|(1<<j)]=v}
 }
 return dp[N-1]/n;
}
const espejo=pts=>pts.map(p=>({x:ANCHO-p.x,y:p.y}));

function lista(){return Array.isArray(S.set.tacticas)?S.set.tacticas:[]}

/* Devuelve {t, d, reflejada, ok} con la táctica guardada más parecida, o null si no hay biblioteca. */
function identificar(tac,lib=lista()){
 if(!tac||!tac.ok)return null;
 const a=campo(tac.pos);let best=null;
 for(const t of lib){
  const b=campo(t.pos),d1=distanciaMedia(a,b),d2=distanciaMedia(a,espejo(b));
  const d=Math.min(d1,d2);
  if(!best||d<best.d)best={t,d:Math.round(d*10)/10,reflejada:d2<d1,ok:d<=UMBRAL};
 }
 return best&&best.d<Infinity?best:null;
}

/* Nombre para mostrar: «PANAL (3-4-3)», o solo la formación si no se reconoce. */
function nombreTactica(tac,lib){
 if(!tac||!tac.ok)return '';
 const m=identificar(tac,lib);
 return m&&m.ok?`${m.t.name} (${tac.formation})`:tac.formation||'';
}

/* Crea una táctica desde un XML. Lanza un error con un mensaje claro si no sirve. */
function crearTactica(nombre,xml){
 const name=String(nombre||'').trim();
 if(!name)throw new Error('Escribe un nombre para la táctica.');
 const t=parseTacXML(xml);
 if(!t)throw new Error('Pega el XML de la táctica.');
 if(!t.ok)throw new Error(t.msg);
 if(campo(t.pos).length!==10)throw new Error(`El XML trae ${campo(t.pos).length} jugadores de campo; se esperan 10.`);
 return {id:uid(),name,formation:t.formation,pos:t.pos.map(p=>({pos:p.pos,x:p.x,y:p.y}))};
}

export {UMBRAL,distanciaMedia,identificar,nombreTactica,crearTactica,lista};
