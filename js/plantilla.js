/* Plantilla recomendada: cada jugador en un solo rol, con la cantidad pedida por el usuario.
   Asignación óptima (método húngaro) que maximiza la suma de afinidades. Sin DOM. */
import {aff,setOf} from './modelo.js';

const GRUPOS=[
 {k:'ARQ',n:'Arqueros',cupo:4,roles:{sen:['ARQ'],u21:['ARQ']}},
 {k:'DEF',n:'Defensores',cupo:6,roles:{sen:['DEF'],u21:['DEF']}},
 {k:'MED',n:'Mediocampistas',cupo:5,roles:{sen:['MPC','MEX'],u21:['MED']}},
 {k:'EXT',n:'Extremos',cupo:4,roles:{sen:['EXT'],u21:['EXT']}},
 {k:'DPC',n:'Delanteros (pases cortos)',cupo:4,roles:{sen:['DPC'],u21:['DPC']}},
 {k:'DCA',n:'Delanteros cabeceadores',cupo:3,roles:{sen:['DCA'],u21:['DCA']}}
];

/* Mejor rol del grupo para el jugador (modo 'auto' usa su edad). */
function afGrupo(p,g,modo){
 const set=setOf(p,modo);
 return g.roles[set].map(k=>aff(p,set,k)).sort((a,b)=>b.pct-a.pct)[0];
}

/* Húngaro: a[i][j] = puntaje (filas ≤ columnas); devuelve la columna de cada fila, con suma máxima. */
function hungaro(a){
 const n=a.length,m=n?a[0].length:0;if(!n)return [];
 const INF=1e18,u=new Array(n+1).fill(0),v=new Array(m+1).fill(0),p=new Array(m+1).fill(0),way=new Array(m+1).fill(0);
 for(let i=1;i<=n;i++){
  p[0]=i;let j0=0;const minv=new Array(m+1).fill(INF),used=new Array(m+1).fill(false);
  do{
   used[j0]=true;const i0=p[j0];let d=INF,j1=0;
   for(let j=1;j<=m;j++)if(!used[j]){const cur=-a[i0-1][j-1]-u[i0]-v[j];if(cur<minv[j]){minv[j]=cur;way[j]=j0}if(minv[j]<d){d=minv[j];j1=j}}
   for(let j=0;j<=m;j++){if(used[j]){u[p[j]]+=d;v[j]-=d}else minv[j]-=d}
   j0=j1;
  }while(p[j0]!==0);
  do{const j1=way[j0];p[j0]=p[j1];j0=j1}while(j0);
 }
 const r=new Array(n).fill(-1);for(let j=1;j<=m;j++)if(p[j])r[p[j]-1]=j-1;
 return r;
}

function plantilla(players,modo='auto'){
 const cupos=GRUPOS.flatMap(g=>Array.from({length:g.cupo},()=>g));
 const af=players.map(p=>GRUPOS.map(g=>afGrupo(p,g,modo)));
 const gi=new Map(GRUPOS.map((g,i)=>[g,i]));
 const res=GRUPOS.map(g=>({g,items:[],faltan:0}));
 if(players.length){
  let par;// [cupo, jugador]
  if(cupos.length<=players.length){
   const a=cupos.map(g=>players.map((_,j)=>af[j][gi.get(g)].pct));
   par=hungaro(a).map((j,i)=>[i,j]);
  }else{
   const a=players.map((_,j)=>cupos.map(g=>af[j][gi.get(g)].pct));
   par=hungaro(a).map((i,j)=>[i,j]);
  }
  for(const [i,j] of par){if(i<0||j<0)continue;const g=cupos[i],k=gi.get(g);res[k].items.push({p:players[j],a:af[j][k]})}
 }
 for(const r of res){r.items.sort((x,y)=>y.a.pct-x.a.pct||x.p.name.localeCompare(y.p.name));r.faltan=r.g.cupo-r.items.length}
 return res;
}

export {GRUPOS,afGrupo,hungaro,plantilla};
