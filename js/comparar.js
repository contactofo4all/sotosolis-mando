/* Comparación de jugadores con sus partidos analizados (cálculo estimado). Sin DOM.
   Recibe filas de tablaPlantel() (jugador + resumen) y marca el mejor valor de cada métrica. */

/* clave, etiqueta, mejor ('alto' | 'bajo' | null = solo informativa), valor y formato */
const METRICAS=[
 {k:'prom',l:'Nota SS promedio',m:'alto'},
 {k:'pj',l:'Partidos',m:null},
 {k:'min',l:'Minutos',m:null},
 {k:'res',l:'Resultados',m:null,v:f=>`${f.v} ganados · ${f.e} empatados · ${f.d} perdidos`},
 {k:'gs',l:'Goles',m:'alto'},
 {k:'a',l:'Asistencias',m:'alto'},
 {k:'ga90',l:"Goles + asistencias por 90'",m:'alto'},
 {k:'dg',l:'Remates a puerta',m:'alto'},
 {k:'pasp',l:'Pases buenos %',m:'alto',f:v=>v+'%'},
 {k:'entp',l:'Entradas ganadas %',m:'alto',f:v=>v+'%'},
 {k:'ente90',l:"Entradas ganadas por 90'",m:'alto'},
 {k:'int90',l:"Intercepciones por 90'",m:'alto'},
 {k:'par',l:'Atajadas',m:'alto',solo:'Ar'},
 {k:'tarj',l:'Tarjetas',m:'bajo',v:f=>(f.ta||0)+(f.tr||0)},
 {k:'tend',l:'Tendencia',m:null,v:f=>f.tend?{sube:'En alza',baja:'En baja',estable:'Estable'}[f.tend.dir]:null},
];

const valor=(met,f)=>met.v?met.v(f):f[met.k]??null;

/* Devuelve [{k,l,vals:[texto|null], mejor:Set(índices)}]. Solo marca mejor con 2 o más valores y si no son todos iguales. */
function comparar(filas){
 const hayAr=filas.some(f=>f.po==='Ar');
 return METRICAS.filter(m=>!m.solo||hayAr).map(m=>{
  const raw=filas.map(f=>valor(m,f));
  const mejor=new Set();
  if(m.m){
   const nums=raw.map(v=>typeof v==='number'?v:null),ok=nums.filter(v=>v!=null);
   if(ok.length>=2&&new Set(ok).size>1){const b=m.m==='alto'?Math.max(...ok):Math.min(...ok);nums.forEach((v,i)=>{if(v===b)mejor.add(i)})}
  }
  return {k:m.k,l:m.l,vals:raw.map(v=>v==null?null:m.f?m.f(v):String(v)),mejor};
 });
}

/* Jugadores sugeridos para empezar: los de esa posición con más minutos. */
function sugeridos(filas,po,n=2){
 return filas.filter(f=>!po||f.po===po).sort((a,b)=>b.min-a.min||a.p.name.localeCompare(b.p.name)).slice(0,n).map(f=>f.p.id);
}

/* Rol del benchmark que corresponde a la posición jugada (para afinidad y habilidades). */
const ROL={Ar:'ARQ',De:'DEF',Me:'MPC',At:'DPC'};
const rolDe=(po,set)=>{const k=ROL[po];return set==='u21'&&k==='MPC'?'MED':k||null};

export {METRICAS,comparar,sugeridos,rolDe};
