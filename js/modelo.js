/* Modelo de juego: habilidades, roles y benchmarks, afinidad, resistencia y Teoría de Combos. */
import {sum} from './util.js';
import {S} from './estado.js';

/* ========== Modelo de habilidades y roles ========== */
const SK=['ve','res','int','pa','rem','ca','at','ctrl','en','pl','bp'];

const SKN={ve:'Velocidad',res:'Resistencia',int:'Inteligencia',pa:'Pases cortos',rem:'Remates',ca:'Cabezazos',at:'Atajando',ctrl:'Control de balón',en:'Entradas',pl:'Pases largos',bp:'Balón parado'};
/* Antes eran abreviaturas (Ve, Res…); por pedido del usuario la interfaz usa siempre el nombre completo. */
const SKL=SKN;
const R={
 sen:{
  ARQ:{n:'Arquero',s:'Arquero',b:{at:10,int:10,res:8,pl:7},xy:[50,93]},
  DEF:{n:'Defensor',s:'Defensor',b:{en:10,res:9,int:9,pl:8,ve:7},xy:[36,78]},
  MPC:{n:'Medio (pases cortos)',s:'Medio (pases cortos)',b:{en:9,res:9,int:9,ve:8,ctrl:8,pa:8},xy:[40,55]},
  MEX:{n:'Medio (extremos)',s:'Medio (extremos)',b:{pl:9,en:9,int:9,res:9,ctrl:8,pa:7,ve:7},xy:[64,52]},
  EXT:{n:'Extremo',s:'Extremo',b:{pl:10,ve:9,int:9,ctrl:9,res:6},xy:[88,24]},
  DPC:{n:'Delantero (pases cortos)',s:'Delantero (pases cortos)',b:{rem:10,int:9,ctrl:9,pa:8,ve:8,res:7},xy:[40,20]},
  DCA:{n:'Delantero cabeceador',s:'Delantero cabeceador',b:{ca:10,rem:10,ctrl:9,int:9,res:7,ve:6},xy:[58,13]}},
 u21:{
  ARQ:{n:'Arquero',s:'Arquero',b:{at:10,res:7,pl:6,int:5},xy:[50,93]},
  DEF:{n:'Defensor',s:'Defensor',b:{en:9,res:9,ve:7,pl:7,int:5},xy:[36,78]},
  MED:{n:'Medio',s:'Medio',b:{en:8,res:8,pl:7,ve:5,ctrl:5,int:4,pa:4},xy:[46,54]},
  EXT:{n:'Extremo',s:'Extremo',b:{pl:10,ve:7,res:7,ctrl:7,int:4},xy:[88,24]},
  DPC:{n:'Delantero (pases cortos)',s:'Delantero (pases cortos)',b:{rem:9,ve:8,ctrl:8,res:6,pa:6,int:4},xy:[40,20]},
  DCA:{n:'Delantero cabeceador',s:'Delantero cabeceador',b:{ca:9,rem:9,ctrl:7,res:6,ve:5,int:5},xy:[58,13]}}
};
const FAM={ARQ:'ARQ',DEF:'DEF',MPC:'MED',MEX:'MED',MED:'MED',EXT:'EXT',DPC:'DEL',DCA:'DEL'};
const FAMN={ARQ:'Arquero',DEF:'Defensor',MED:'Medio',EXT:'Extremo',DEL:'Delantero'};
const SETN={sen:'Senior',u21:'Sub-21'};
const isSen=p=>p.age>21, isU21=p=>p.age>=19&&p.age<=21, isJuv=p=>p.age<=18;
const CATF={all:()=>true,sen:isSen,u21:isU21,juv:isJuv};
const total=p=>sum(SK.map(k=>p.s[k]));

/* Estándar automático por edad (pedido del usuario, dic. 2026): Senior desde los 18 años (EDAD_SENIOR); Sub-21 solo para menores de 18.
   Las categorías de edad del plantel (isSen, isU21, isJuv) no cambian. */
const EDAD_SENIOR=18;
function setOf(p,m){m=m||S.set.mode;return m==='auto'?(p.age>=EDAD_SENIOR?'sen':'u21'):m}
/* Afinidad (cálculo estimado; fórmula aprobada por el usuario en diciembre de 2026):
   cada habilidad aporta (cumplimiento)² × su ideal, así el déficit pesa más que antes;
   y si a una habilidad imprescindible (ideal 9 o 10) le faltan 2 pelotitas o más, toda la afinidad
   se multiplica por lo que cumple de ella. */
const IMPRESCINDIBLE=9, FALTA_IMPRESCINDIBLE=2;
function aff(p,set,k){
 const b=R[set][k].b;let w=0,a=0,gap=0,factor=1;const miss=[],criticas=[];
 for(const s in b){
  const v=p.s[s]||0,r=Math.min(v/b[s],1);
  w+=b[s];a+=r*r*b[s];
  const g=b[s]-v;if(g>0){miss.push([s,g]);gap+=g}
  if(b[s]>=IMPRESCINDIBLE&&g>=FALTA_IMPRESCINDIBLE){factor=Math.min(factor,r);criticas.push(s)}
 }
 const pct=Math.round(a/w*factor*100),val=valoracion(p,set,k,pct);
 return {k,set,n:R[set][k].n,sh:R[set][k].s,pct,v:val.v,comp:val,miss,gap,criticas};
}
/* Valoración (aprobada por el usuario, dic. 2026): afinidad × (0,8 + 0,2 × complementos).
   Complementos de 0 a 1: 40 % habilidades secundarias (fuera del ideal del rol; sin Atajando en jugadores de campo),
   40 % total de las 11 habilidades sobre 110 y 20 % experiencia sobre 10. Arquero: 70 % total y 30 % experiencia. */
const VAL_BASE=0.8;
function valoracion(p,set,k,pct){
 const ideal=R[set][k].b,arq=k==='ARQ';
 const tot=SK.reduce((t,s)=>t+(p.s[s]||0),0),exp=Math.max(0,Math.min(10,+p.exp||0));
 const sec=SK.filter(s=>!(s in ideal)&&(arq||s!=='at'));
 const secP=sec.length?sec.reduce((t,s)=>t+(p.s[s]||0),0)/(sec.length*10):0;
 const c=arq?0.7*tot/110+0.3*exp/10:0.4*secP+0.4*tot/110+0.2*exp/10;
 return {v:Math.round(pct*(VAL_BASE+(1-VAL_BASE)*c)),c:Math.round(c*100),sec:Math.round(secP*100),secHab:sec,tot,exp};
}
function rank(p,set){return Object.keys(R[set]).map(k=>aff(p,set,k)).sort((a,b)=>b.pct-a.pct||a.gap-b.gap)}
function best(p,m){return rank(p,setOf(p,m))[0]}
const wear=(res,min)=>min<=res*9?0:Math.floor((min-res*9)/9);
function devPlan(p){
 const r=rank(p,'sen')[0];const b=R.sen[r.k].b;
 const list=Object.keys(b).map(k=>({k,gap:b[k]-(p.s[k]||0),pr:(b[k]-(p.s[k]||0))*b[k]})).filter(x=>x.gap>0).sort((a,b)=>b.pr-a.pr);
 return {r,list};
}
/* ========== Render: Tácticas ========== */
const TIERS={mf:{n:'Muy Fuerte',pts:3,c:['N-P','D-N']},f:{n:'Fuerte',pts:4,c:['O-P','N-N','D-A']},m:{n:'Medio',pts:5,c:['O-N','N-A']},d:{n:'Débil',pts:6,c:['O-A']}};
const STY={O:'Ofensivo',N:'Normal',D:'Defensivo'},AGG={A:'Agresivo',N:'Normal',P:'Pasivo'};
const comboName=c=>{const [a,b]=String(c).split('-');return (STY[a]||'?')+' – '+(AGG[b]||'?')};
const tierFromPos=(pos,n)=>{const q=pos/n;return q<=.25?'mf':q<=.5?'f':q<=.75?'m':'d'};

export {EDAD_SENIOR,VAL_BASE,valoracion,IMPRESCINDIBLE,FALTA_IMPRESCINDIBLE,SK,SKL,SKN,R,FAM,FAMN,SETN,isSen,isU21,isJuv,CATF,total,setOf,aff,rank,best,wear,devPlan,TIERS,STY,AGG,comboName,tierFromPos};
