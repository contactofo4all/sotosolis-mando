/* «Mis tácticas»: biblioteca de tácticas con nombre e identificación de la táctica de un XML. Sin DOM.
   Compara las posiciones de los 10 jugadores de campo (x, y del XML) con cada táctica guardada:
   asigna cada jugador al puesto más cercano de la otra táctica (asignación óptima) y mide la distancia media. */
import {S} from './estado.js';
import {uid} from './util.js';
import {formationOf,parseTacXML} from './parsers.js';

const UMBRAL=4; // distancia media máxima (unidades del XML, cancha de unos 210 × 330) para dar la táctica por reconocida.
// El XML del partido trae las coordenadas exactas de la táctica (distancia 0); entre tácticas distintas del usuario la menor distancia es 7,7.
const ANCHO=210;

const campo=(pos,k='')=>(pos||[]).filter(p=>p.pos!=='goalie').map(p=>({x:+p['x'+k]||0,y:+p['y'+k]||0}));

/* Formación por zonas de la cancha (defensa y ≥ 200, ataque y < 110, el resto mediocampo), como la nombra ManagerZone.
   Límites aproximados, comprobados con PANAL (3-4-3) y 5-3-2 del usuario. Solo se usa en «Mis tácticas». */
function formacionZonas(pts){const c=[0,0,0];for(const p of pts)c[p.y>=200?0:p.y<110?2:1]++;return c.join('-')}
const VARIANTES=['','1','2'],VARN=['inicial','alternativa 1','alternativa 2'];
/* Formación inicial y alternativas 1 y 2 (x1/y1, x2/y2) de una táctica guardada; omite las iguales a la inicial.
   Además, las formaciones de otras tácticas unidas a esta («Es la misma que…», en `extra`): se comparan sin nombre propio. */
function variantes(t){
 const out=[];const base=JSON.stringify(campo(t.pos));
 VARIANTES.forEach((k,i)=>{const pts=campo(t.pos,k);if(i&&(!t.pos.some(p=>p['x'+k]!=null)||JSON.stringify(pts)===base))return;out.push({i,nombre:VARN[i],pts,formation:formacionZonas(pts)})});
 (Array.isArray(t.extra)?t.extra:[]).forEach((pos,n)=>{const pts=campo(pos);if(pts.length)out.push({i:3+n,nombre:'',extra:true,pts,formation:formacionZonas(pts)})});
 return out;
}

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

/* Orientación del XML del partido (observado por el usuario, dic. 2026): en algunos partidos MZ entrega los jugadores de campo
   invertidos de arriba abajo (los delanteros cerca del propio arco); el arquero sigue en y = 315.
   Centro del volteo: y' = c − y, con c entre 318 y 334 (el ajuste exacto con la táctica MATANZA del usuario fue 326). */
const ESPEJO=326,ESPEJOS=[318,320,322,324,326,328,330,332,334];
function voltear(tac,c=ESPEJO){
 const f=y=>c-y,pos=tac.pos.map(p=>p.pos==='goalie'?{...p}:{...p,y:f(p.y),y1:f(p.y1),y2:f(p.y2)});
 return {...tac,pos,formation:formationOf(pos),invertida:true,centro:c};
}
/* Devuelve la táctica orientada con el propio arco abajo (y alta = defensa).
   1) Si alguna táctica guardada por el usuario (no las genéricas automáticas) coincide mejor volteada que sin voltear, se voltea.
   2) Si no coincide con ninguna, se voltea cuando hay más jugadores en zona de ataque (y < 110) que en defensa (y ≥ 200). */
function orientar(tac,lib=lista()){
 if(!tac||!tac.ok||tac.invertida!=null)return tac;
 lib=lib.filter(t=>!t.auto);// las guardadas solas pudieron quedar con la orientación invertida
 const normal=identificar(tac,lib);
 let mejor=null;
 for(const c of ESPEJOS){const f=voltear(tac,c),m=identificar(f,lib);if(m&&(!mejor||m.d<mejor.m.d))mejor={f,m}}
 // Se decide con el mejor centro, pero siempre se voltea con ESPEJO para que las posiciones guardadas sean comparables entre sí.
 if(mejor&&mejor.m.ok&&(!normal||!normal.ok||mejor.m.d<normal.d))return voltear(tac);
 if(normal&&normal.ok)return {...tac,invertida:false};
 const pts=campo(tac.pos),def=pts.filter(p=>p.y>=200).length,ata=pts.filter(p=>p.y<110).length;
 return ata>def?voltear(tac):{...tac,invertida:false};
}

function lista(){return Array.isArray(S.set.tacticas)?S.set.tacticas:[]}

/* Devuelve {t, d, reflejada, variante, ok} con la táctica guardada (y la formación: inicial o alternativa) más parecida. */
function identificar(tac,lib=lista()){
 if(!tac||!tac.ok)return null;
 const a=campo(tac.pos);let best=null;
 for(const t of lib)for(const v of variantes(t)){
  const d1=distanciaMedia(a,v.pts),d2=distanciaMedia(a,espejo(v.pts)),d=Math.min(d1,d2);
  const c={t,d:Math.round(d*10)/10,reflejada:d2<d1,variante:v.i,varNombre:v.nombre,formation:v.formation,ok:d<=UMBRAL};
  // Ante la misma distancia gana la formación inicial: varias alternativas son copia de otra táctica (p. ej., la alternativa 1 de PANAL es SUECA).
  // Además, una formación inicial reconocida (≤ UMBRAL) gana a la alternativa de otra táctica aunque esta quede un poco más cerca
  // (partido vs Hungarian Olympic: SUECA inicial a 2,2 y la alternativa 1 de MATANZA, copia de SUECA, a 1,0; el usuario jugó SUECA).
  // Una coincidencia exacta (< 0,5, p. ej. un partido que el usuario corrigió a mano) gana siempre.
  const rango=x=>x.d<0.5?2:x.ok&&x.variante===0?1:0;
  if(!best||rango(c)>rango(best)||(rango(c)===rango(best)&&(c.d<best.d-0.05||(Math.abs(c.d-best.d)<=0.05&&c.variante<best.variante))))best=c;
 }
 return best&&best.d<Infinity?best:null;
}

/* Tácticas guardadas ordenadas de la más parecida a la menos (mejor distancia de cada una). */
function parecidas(tac,lib=lista()){
 if(!tac||!tac.ok)return [];
 const a=campo(tac.pos);
 return lib.map(t=>({t,d:Math.min(...variantes(t).map(v=>Math.min(distanciaMedia(a,v.pts),distanciaMedia(a,espejo(v.pts)))))}))
  .filter(x=>x.d<Infinity).sort((x,y)=>x.d-y.d).map(x=>({t:x.t,d:Math.round(x.d*10)/10}));
}

/* Nombre para mostrar: «PANAL (3-4-3)», «PANAL · alternativa 2 (…)», o solo la formación si no se reconoce. */
function nombreTactica(tac,lib){
 if(!tac||!tac.ok)return '';
 const m=identificar(tac,lib);
 return m&&m.ok?`${m.t.name}${m.variante&&m.varNombre?' · '+m.varNombre:''} (${m.formation})`:tac.formation||'';
}

/* Crea una táctica desde un XML. Lanza un error con un mensaje claro si no sirve. */
function crearTactica(nombre,xml,tipo='mia',centro=null){
 const name=String(nombre||'').trim();
 if(!name)throw new Error('Escribe un nombre para la táctica.');
 const t0=parseTacXML(xml);
 if(!t0)throw new Error('Pega el XML de la táctica.');
 if(!t0.ok)throw new Error(t0.msg);
 const t=centro?voltear(t0,centro):t0;
 if(campo(t.pos).length!==10)throw new Error(`El XML trae ${campo(t.pos).length} jugadores de campo; se esperan 10.`);
 const pos=t.pos.map(p=>({pos:p.pos,pid:p.pid,x:p.x,y:p.y,x1:p.x1,y1:p.y1,x2:p.x2,y2:p.y2}));
 return {id:uid(),name,tipo:tipo==='rival'?'rival':'mia',formation:formacionZonas(campo(pos)),estilo:{tactics:t.tactics,playstyle:t.playstyle,aggression:t.aggression},pos};
}

/* Estilo de la táctica en los términos del historial (ataque, estilo y agresión). Valores desconocidos se omiten. */
const ATK={shortpass:'Pases cortos',wings:'Extremos'},STYK={offensive:'O',normal:'N',defensive:'D'},AGGK={aggressive:'A',normal:'N'};
function estiloHistorial(t){const e=(t&&t.estilo)||{};return {atk:ATK[e.tactics],sty:STYK[e.playstyle],agg:AGGK[e.aggression]}}
const TXT={shortpass:'pases cortos',wings:'extremos',offensive:'ofensivo',normal:'normal',defensive:'defensivo',aggressive:'agresivo'};
const tx=v=>TXT[v]||v;
/* Tipo de una táctica guardada: 'mia' (por defecto) o 'rival'. */
const tipoDe=t=>t&&t.tipo==='rival'?'rival':'mia';
const porId=id=>lista().find(t=>t.id===id)||null;

export {ESPEJO,voltear,orientar,UMBRAL,distanciaMedia,identificar,parecidas,nombreTactica,crearTactica,lista,formacionZonas,variantes,tx,estiloHistorial,tipoDe,porId};
