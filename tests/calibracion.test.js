// Calibración de la nota contra el rating R (Cálculo estimado).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedPlayers,seedAnalysis} from '../js/datos.js';
import {S} from '../js/estado.js';
import {anaCtx,nota,perfOf} from '../js/analisis.js';
import {parseRatings} from '../js/parsers.js';
import {ridge,medir,calibrar,rEstimado,puntaje,escala,muestras,FEATS,FEATS_LINEA,LINEA} from '../js/calibracion.js';

S.players=seedPlayers();
const seed=seedAnalysis();

// Generador determinista de partidos sintéticos a partir del partido real
let semilla=7;const rnd=()=>(semilla=(semilla*16807)%2147483647)/2147483647;
const VERDAD={Ar:{par:0.45,gc:-0.9,min90:3},De:{ente:0.3,int:0.15,gc:-0.7,min90:3},Me:{pase:0.12,int:0.1,a:1,gs:1.5,min90:2},At:{gs:2.2,dg:0.4,a:1,min90:2}};
function sintetico(i,ruido){
 const an=JSON.parse(JSON.stringify(seed));an.id='sint-'+i;
 for(const tm of an.teams)for(const st of tm.players){
  for(const k of ['gs','a','dg','pase','ente','int','par'])st[k]=Math.max(0,Math.round(st[k]*(0.4+rnd()*1.2)+(rnd()<0.2?1:0)));
  st.dis=st.dg+Math.round(rnd()*3);
 }
 const lineas=[];
 an.teams.forEach((tm,ti)=>{const c=anaCtx(an,ti);for(const st of tm.players){const ln=LINEA[st.po];if(!ln||!st.min)continue;
  const v=Object.entries(VERDAD[ln]).reduce((s,[k,w])=>s+w*FEATS[k][1](st,c),1)+(rnd()-0.5)*ruido;
  lineas.push(st.name+'|'+v.toFixed(2))}});
 an.ratings=parseRatings(lineas.join('\n'));
 return an;
}

test('ridge: recupera coeficientes conocidos', ()=>{
 const rows=[];for(let i=0;i<40;i++){const x={a:rnd()*10,b:rnd()*5,c:rnd()};rows.push({x,y:2+1.5*x.a-0.8*x.b})}
 const m=ridge(rows,['a','b','c'],1e-6);
 assert.ok(Math.abs(m.coef.a-1.5)<1e-3);assert.ok(Math.abs(m.coef.b+0.8)<1e-3);assert.ok(Math.abs(m.coef.c)<1e-3);assert.ok(Math.abs(m.b-2)<1e-3);
});

test('medir: coincidencia actual con el partido real (23 jugadores con R)', ()=>{
 const m=medir([seed]);
 assert.equal(m.partidos,1);assert.equal(m.n,23);
 assert.equal(Math.round(m.r*100)/100,0.72);
 assert.equal(m.porLinea.De.n,8);
});

test('calibrar: con un solo partido no propone nada y dice qué falta', ()=>{
 const c=calibrar([seed]);
 assert.equal(c.ok,false);
 assert.match(c.faltan[0],/partidos con ratings: 1 de 5/);
 assert.ok(c.faltan.some(f=>/arqueros: 2 de 20/.test(f)));
});

test('calibrar: análisis sin ratings no cuentan', ()=>{
 const sin={...JSON.parse(JSON.stringify(seed)),id:'x',ratings:{}};
 assert.equal(muestras([sin]).length,0);
});

test('calibrar: con 12 partidos encuentra la fórmula y erra menos que la Nota SS', ()=>{
 const ans=Array.from({length:12},(_,i)=>sintetico(i,0.6));
 const c=calibrar(ans);
 assert.equal(c.ok,true);assert.equal(c.partidos,12);
 assert.ok(c.mejora);
 assert.ok(c.mae<c.maeNota,`${c.mae} < ${c.maeNota}`);
 assert.ok(c.mae<0.6,'error medio '+c.mae);
 assert.ok(c.lineas.At.coef.gs>1.2,'peso de los goles de delanteros '+c.lineas.At.coef.gs);
 assert.ok(c.lineas.Ar.coef.par>0.2,'peso de las atajadas '+c.lineas.Ar.coef.par);
 assert.ok(c.umbrales.hi>c.umbrales.lo);
 for(const ln of ['Ar','De','Me','At']){
  const l=c.lineas[ln];
  assert.ok(l.mae<=l.maeNota,ln+': nunca peor que la Nota SS');
  if(l.tipo==='modelo')assert.ok(Object.keys(l.coef).every(k=>FEATS_LINEA[ln].includes(k)));
 }
 // Se guarda como JSON (va en el respaldo y se sincroniza)
 assert.deepEqual(JSON.parse(JSON.stringify(c)),c);
});

test('puntaje: Nota SS sin calibración aprobada y R estimado con ella', ()=>{
 const ans=Array.from({length:12},(_,i)=>sintetico(100+i,0.6));
 const c=calibrar(ans);
 const st=seed.teams[1].players.find(p=>p.name==='C. Alberto Fierro'),ctx=anaCtx(seed,1);
 delete S.set.calib;
 assert.equal(puntaje(st,ctx),nota(st,ctx));
 assert.equal(escala().nombre,'Nota SS');
 S.set.calib=c;
 const v=puntaje(st,ctx);
 assert.equal(v,rEstimado(c,st,ctx));
 assert.notEqual(v,nota(st,ctx));
 assert.equal(escala().nombre,'R estimado');
 assert.equal(escala().cls(c.umbrales.hi),'n-hi');
 assert.equal(escala().cls(c.umbrales.lo-0.01),'n-lo');
 assert.equal(puntaje({...st,min:0},ctx),null);
 // El historial del jugador usa el mismo puntaje
 S.analyses=[seed];
 const fierro=S.players.find(p=>p.name==='Carlos Alberto Fierro');
 assert.equal(perfOf(fierro)[0].n,v);
 delete S.set.calib;S.analyses=[];
 assert.equal(perfOf(fierro).length,0);
});

test('calibrar: una línea donde el modelo no mejora usa la Nota SS en escala R', ()=>{
 const ans=Array.from({length:12},(_,i)=>sintetico(200+i,0.6));
 // R de los arqueros = transformación exacta de la Nota SS: el modelo no puede mejorarla
 for(const an of ans)an.teams.forEach((tm,ti)=>{const c=anaCtx(an,ti);for(const st of tm.players)if(st.po==='Ar'){const k=Object.keys(an.ratings).find(k=>k.endsWith(st.name.split(' ').pop().toLowerCase()));an.ratings[k]=+(2+0.8*nota(st,c)).toFixed(2)}});
 const c=calibrar(ans);
 assert.equal(c.lineas.Ar.tipo,'nota');
 assert.ok(Math.abs(c.lineas.Ar.recta.a-0.8)<0.01);
 const an=ans[0],st=an.teams[0].players.find(p=>p.po==='Ar'),ctx=anaCtx(an,0);
 assert.equal(rEstimado(c,st,ctx),Math.round((2+0.8*nota(st,ctx))*10)/10);
});
