/* Calibración de la nota contra el rating R oficial de ManagerZone (Cálculo estimado).
   Con los partidos analizados que tienen ratings R se ajusta, por línea (Ar, De, Me, At), una regresión lineal
   regularizada (ridge) que estima R a partir de las estadísticas del jugador. El error se mide «dejando fuera un
   partido»: cada partido se predice con un modelo entrenado solo con los demás, y se compara con la Nota SS actual
   llevada a la escala de R. El modelo solo se usa si el usuario lo aprueba (queda en S.set.calib). */
import {nota,anaCtx} from './analisis.js';
import {ratingOf} from './parsers.js';
import {S} from './estado.js';

const LINEA={Ar:'Ar',GK:'Ar',De:'De',DF:'De',Me:'Me',MF:'Me',At:'At',FW:'At'};
const LINEAN={Ar:'Arqueros',De:'Defensores',Me:'Medios',At:'Delanteros'};
const LINEAS=['Ar','De','Me','At'];
const FEATS={
 min90:['Minutos jugados (por 90)',(st,c)=>st.min/90],
 gs:['Goles',st=>st.gs],
 a:['Asistencias',st=>st.a],
 dg:['Disparos a puerta',st=>st.dg],
 miss:['Disparos desviados',st=>Math.max(0,st.dis-st.dg)],
 pase:['Pases buenos',st=>st.pase],
 pasf:['Pases fallados',st=>st.pasf],
 ente:['Entradas ganadas',st=>st.ente],
 entf:['Entradas perdidas',st=>st.entf],
 int:['Intercepciones',st=>st.int],
 tarj:['Tarjetas (roja = 2)',st=>st.ta+2*st.tr],
 par:['Atajadas',st=>st.par],
 gc:['Goles recibidos con él en cancha (aprox.)',(st,c)=>c.gc*Math.min(1,st.min/c.dur)],
 gf:['Goles del equipo con él en cancha (aprox.)',(st,c)=>c.gf*Math.min(1,st.min/c.dur)]
};
const FEATS_LINEA={
 Ar:['min90','par','gc','gf','pase','pasf','tarj'],
 De:['min90','gs','a','dg','miss','pase','pasf','ente','entf','int','tarj','gc','gf'],
 Me:['min90','gs','a','dg','miss','pase','pasf','ente','entf','int','tarj','gc','gf'],
 At:['min90','gs','a','dg','miss','pase','pasf','ente','entf','int','tarj','gc','gf']
};
const MIN_MUESTRAS=20, MIN_PARTIDOS=5, LAMBDAS=[0.1,0.3,1,3,10,30,100];
const r2=v=>Math.round(v*100)/100;


/* Jugadores con minutos y rating R, de ambos equipos de cada análisis. */
function muestras(analyses){
 const out=[];
 for(const an of analyses||[]){
  if(!an||!an.ratings||!Object.keys(an.ratings).length||!Array.isArray(an.teams))continue;
  an.teams.forEach((tm,ti)=>{
   if(!tm||!Array.isArray(tm.players))return;
   const c=anaCtx(an,ti);
   for(const st of tm.players){
    const ln=LINEA[st.po];if(!ln||!(st.min>0))continue;
    const y=ratingOf(an,st);if(y==null||!isFinite(y))continue;
    const x={};for(const k of FEATS_LINEA[ln])x[k]=+FEATS[k][1](st,c)||0;
    out.push({an:an.id,ln,x,y,n:nota(st,c),name:st.name});
   }
  });
 }
 return out;
}

/* ---------- Álgebra mínima ---------- */
function resolver(A,b){
 const n=b.length,M=A.map((r,i)=>[...r,b[i]]);
 for(let c=0;c<n;c++){
  let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
  [M[c],M[p]]=[M[p],M[c]];
  const d=M[c][c];if(Math.abs(d)<1e-12)return null;
  for(let r=0;r<n;r++){if(r===c)continue;const f=M[r][c]/d;for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]}
 }
 return M.map((r,i)=>r[n]/r[i]);
}
/* Ridge con variables estandarizadas. Devuelve coeficientes en unidades originales. */
function ridge(rows,feats,lambda){
 const n=rows.length,mu={},sd={};
 const use=feats.filter(k=>{const v=rows.map(r=>r.x[k]);const m=v.reduce((s,a)=>s+a,0)/n;const s=Math.sqrt(v.reduce((t,a)=>t+(a-m)**2,0)/n);mu[k]=m;sd[k]=s;return s>1e-9});
 const ym=rows.reduce((s,r)=>s+r.y,0)/n;
 const Z=rows.map(r=>use.map(k=>(r.x[k]-mu[k])/sd[k]));
 const p=use.length,A=Array.from({length:p},()=>Array(p).fill(0)),b=Array(p).fill(0);
 Z.forEach((z,i)=>{for(let a=0;a<p;a++){b[a]+=z[a]*(rows[i].y-ym);for(let c=0;c<p;c++)A[a][c]+=z[a]*z[c]}});
 for(let a=0;a<p;a++)A[a][a]+=lambda;
 const w=p?resolver(A,b):[];if(!w)return null;
 const coef={};let b0=ym;
 use.forEach((k,i)=>{coef[k]=w[i]/sd[k];b0-=coef[k]*mu[k]});
 return {coef,b:b0,lambda};
}
const predecirFila=(m,x)=>Object.keys(m.coef).reduce((s,k)=>s+m.coef[k]*(x[k]||0),m.b);
/* Recta simple Nota SS → R (para comparar en la misma escala). */
function recta(rows){
 const n=rows.length,mx=rows.reduce((s,r)=>s+r.n,0)/n,my=rows.reduce((s,r)=>s+r.y,0)/n;
 let sxy=0,sxx=0;rows.forEach(r=>{sxy+=(r.n-mx)*(r.y-my);sxx+=(r.n-mx)**2});
 const a=sxx?sxy/sxx:0;const f=x=>my+a*(x-mx);f.p={a,mx,my};return f;
}
/* Error medio absoluto dejando fuera un partido a la vez. */
function errorCV(rows,feats,lambda){
 const ids=[...new Set(rows.map(r=>r.an))];let e=0,eN=0,c=0;
 for(const id of ids){
  const tr=rows.filter(r=>r.an!==id),te=rows.filter(r=>r.an===id);
  if(tr.length<feats.length+2)continue;
  const m=ridge(tr,feats,lambda);if(!m)continue;
  const fN=recta(tr.filter(r=>r.n!=null));
  for(const r of te){e+=Math.abs(predecirFila(m,r.x)-r.y);eN+=Math.abs(fN(r.n??0)-r.y);c++}
 }
 return c?{mae:e/c,maeNota:eN/c,n:c}:null;
}

function pearson(a,b){
 const n=a.length;if(n<3)return null;
 const ma=a.reduce((s,x)=>s+x,0)/n,mb=b.reduce((s,x)=>s+x,0)/n;let s=0,da=0,db=0;
 a.forEach((x,i)=>{s+=(x-ma)*(b[i]-mb);da+=(x-ma)**2;db+=(b[i]-mb)**2});
 return da&&db?s/Math.sqrt(da*db):null;
}

/* Coincidencia actual entre la Nota SS y R. */
function medir(analyses){
 const rows=muestras(analyses).filter(r=>r.n!=null);
 const partidos=new Set(rows.map(r=>r.an)).size;
 const porLinea={};
 for(const ln of LINEAS){const g=rows.filter(r=>r.ln===ln);porLinea[ln]={n:g.length,r:pearson(g.map(x=>x.n),g.map(x=>x.y))}}
 return {partidos,n:rows.length,r:pearson(rows.map(x=>x.n),rows.map(x=>x.y)),porLinea};
}

/* Propone una calibración. Si faltan datos devuelve {ok:false, faltan:[…]}. */
function calibrar(analyses){
 const rows=muestras(analyses).filter(r=>r.n!=null);
 const partidos=new Set(rows.map(r=>r.an)).size;
 const faltan=[];
 if(partidos<MIN_PARTIDOS)faltan.push(`partidos con ratings: ${partidos} de ${MIN_PARTIDOS} como mínimo (se recomiendan 10)`);
 for(const ln of LINEAS){const k=rows.filter(r=>r.ln===ln).length;if(k<MIN_MUESTRAS)faltan.push(`${LINEAN[ln].toLowerCase()}: ${k} de ${MIN_MUESTRAS} jugadores con rating`)}
 if(faltan.length)return {ok:false,partidos,faltan};
 const lineas={};
 for(const ln of LINEAS){
  const g=rows.filter(r=>r.ln===ln),feats=FEATS_LINEA[ln];
  let mejor=null;
  for(const l of LAMBDAS){const cv=errorCV(g,feats,l);if(cv&&(!mejor||cv.mae<mejor.cv.mae))mejor={l,cv}}
  const m=mejor&&ridge(g,feats,mejor.l);
  if(!m)return {ok:false,partidos,faltan:[`${LINEAN[ln].toLowerCase()}: no se pudo ajustar el modelo`]};
  const base={n:g.length,maeModelo:r2(mejor.cv.mae),maeNota:r2(mejor.cv.maeNota)};
  /* Si el modelo no erra menos que la Nota SS, esa línea usa la Nota SS llevada a la escala de R. */
  if(mejor.cv.mae<mejor.cv.maeNota)lineas[ln]={tipo:'modelo',coef:Object.fromEntries(Object.entries(m.coef).map(([k,v])=>[k,+v.toFixed(5)])),b:+m.b.toFixed(5),lambda:m.lambda,mae:base.maeModelo,...base};
  else{const p=recta(g).p;lineas[ln]={tipo:'nota',recta:{a:+p.a.toFixed(5),mx:+p.mx.toFixed(5),my:+p.my.toFixed(5)},mae:base.maeNota,...base}}
 }
 const ys=rows.map(r=>r.y).sort((a,b)=>a-b),q=p=>ys[Math.min(ys.length-1,Math.floor(p*(ys.length-1)+0.5))];
 const mae=r2(rows.length&&LINEAS.reduce((s,ln)=>s+lineas[ln].mae*lineas[ln].n,0)/rows.length);
 const maeNota=r2(rows.length&&LINEAS.reduce((s,ln)=>s+lineas[ln].maeNota*lineas[ln].n,0)/rows.length);
 const mejora=LINEAS.some(ln=>lineas[ln].tipo==='modelo');
 return {ok:true,v:1,fecha:new Date().toISOString(),partidos,n:rows.length,mae,maeNota,mejora,umbrales:{hi:r2(q(0.75)),lo:r2(q(0.25))},lineas};
}

/* R estimado para un jugador con un modelo aprobado; null si no aplica. */
function rEstimado(calib,st,ctx){
 if(!calib||!calib.lineas||!(st.min>0))return null;
 const ln=LINEA[st.po],m=ln&&calib.lineas[ln];if(!m)return null;
 let v;
 if(m.tipo==='nota'){const n=nota(st,ctx);if(n==null)return null;v=m.recta.my+m.recta.a*(n-m.recta.mx)}
 else{const c={...ctx,gf:ctx.gf??0};const x={};for(const k of Object.keys(m.coef))x[k]=+FEATS[k][1](st,c)||0;v=predecirFila(m,x)}
 return Math.round(Math.max(0,v)*10)/10;
}

/* Calibración aprobada por el usuario (o null). */
function calibActiva(){const c=S.set&&S.set.calib;return c&&c.ok&&c.lineas?c:null}
/* Puntaje que muestra la app: R estimado si hay calibración aprobada; si no, la Nota SS. */
function puntaje(st,ctx){const c=calibActiva();return c?rEstimado(c,st,ctx):nota(st,ctx)}
/* Nombre y colores de la escala en uso. */
function escala(){
 const c=calibActiva();
 const hi=c?c.umbrales.hi:7.5,lo=c?c.umbrales.lo:6;
 return {calibrada:!!c,nombre:c?'R estimado':'Nota SS',corto:c?'R est.':'Nota SS',hi,lo,cls:v=>v==null?'':v>=hi?'n-hi':v>=lo?'n-md':'n-lo'};
}

/* Factores con más peso en una línea, para explicar el modelo al usuario. */
function factores(m,top=5){
 if(m.tipo!=='modelo')return [];
 return Object.entries(m.coef).map(([k,v])=>({k,txt:FEATS[k][0],v})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,top);
}

export {calibActiva,puntaje,escala,LINEA,LINEAN,LINEAS,FEATS,FEATS_LINEA,MIN_MUESTRAS,MIN_PARTIDOS,muestras,ridge,errorCV,pearson,medir,calibrar,rEstimado,factores};
