/* Plantilla recomendada (pedido del usuario, diciembre de 2026):
   - cupos 4-6-5-4-4-3;
   - cada jugador puede aparecer hasta en 2 roles (nunca dos veces en el mismo);
   - solo entran jugadores aptos: afinidad de 65 % o más; arqueros 60 % o más (criterios propios, ajustables);
   - si un rol no se completa, se informa cuántos faltan en vez de rellenarlo por descarte.
   Reparto: de mayor a menor afinidad, cada par jugador-rol entra si hay cupo y el jugador
   no superó sus roles. Sin DOM. */
import {aff,setOf} from './modelo.js';

const UMBRAL=65, UMBRAL_ARQUERO=60, MAX_ROLES=2;

const GRUPOS=[
 {k:'ARQ',n:'Arqueros',cupo:4,umbral:UMBRAL_ARQUERO,roles:{sen:['ARQ'],u21:['ARQ']}},
 {k:'DEF',n:'Defensores',cupo:6,roles:{sen:['DEF'],u21:['DEF']}},
 {k:'MED',n:'Mediocampistas',cupo:5,roles:{sen:['MPC','MEX'],u21:['MED']}},
 {k:'EXT',n:'Extremos',cupo:4,roles:{sen:['EXT'],u21:['EXT']}},
 {k:'DPC',n:'Delanteros (pases cortos)',cupo:4,roles:{sen:['DPC'],u21:['DPC']}},
 {k:'DCA',n:'Delanteros cabeceadores',cupo:3,roles:{sen:['DCA'],u21:['DCA']}}
];

/* Mejor rol del grupo para el jugador (modo 'auto' usa su edad). */
function afGrupo(p,g,modo){
 const set=setOf(p,modo);
 return g.roles[set].map(k=>aff(p,set,k)).sort((a,b)=>b.v-a.v||b.pct-a.pct)[0];
}

/* Afinidad mínima del grupo (umbral propio o el general). */
const umbralDe=(g,umbral=UMBRAL)=>g.umbral??umbral;

function plantilla(players,modo='auto',umbral=UMBRAL,maxRoles=MAX_ROLES){
 const res=GRUPOS.map(g=>({g,items:[],faltan:0}));
 const pares=[];
 players.forEach((p,j)=>GRUPOS.forEach((g,k)=>{const a=afGrupo(p,g,modo);if(a.pct>=umbralDe(g,umbral))pares.push({p,j,k,a})}));
 pares.sort((x,y)=>y.a.v-x.a.v||y.a.pct-x.a.pct||x.p.name.localeCompare(y.p.name)||x.k-y.k);
 const usados=new Map();
 for(const x of pares){
  const r=res[x.k],n=usados.get(x.j)||0;
  if(r.items.length>=r.g.cupo||n>=maxRoles)continue;
  r.items.push({p:x.p,a:x.a});usados.set(x.j,n+1);
 }
 // otros roles de cada jugador, para mostrarlo en la interfaz
 const roles=new Map();
 res.forEach(r=>r.items.forEach(i=>{const l=roles.get(i.p.id)||[];l.push(r.g);roles.set(i.p.id,l)}));
 for(const r of res){
  r.items.forEach(i=>{i.otros=roles.get(i.p.id).filter(g=>g!==r.g)});
  r.faltan=r.g.cupo-r.items.length;
 }
 return res;
}

export {UMBRAL,UMBRAL_ARQUERO,MAX_ROLES,GRUPOS,umbralDe,afGrupo,plantilla};
