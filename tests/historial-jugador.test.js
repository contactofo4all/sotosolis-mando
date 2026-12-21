// Historial por jugador: totales, resultados, promedios por 90' y tendencia (cálculo estimado).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedPlayers,seedAnalysis} from '../js/datos.js';
import {S} from '../js/estado.js';
import {perfOf} from '../js/analisis.js';
import {resumen,porTactica,tendencia,posHabitual,tablaPlantel,ordenar} from '../js/historial-jugador.js';

S.players=seedPlayers();
S.set.calib=null;
S.analyses=[seedAnalysis()];
const jug=n=>S.players.find(p=>p.name===n);

test('partido de ejemplo: 13 jugadores de SOTOSOLIS con minutos', ()=>{
 const t=tablaPlantel();
 assert.equal(t.length,13);
 assert.ok(t.every(f=>f.pj===1&&f.v===1&&f.e===0&&f.d===0));
});

test('Fierro: 2 goles en 92 minutos, victoria 2-1', ()=>{
 const e=perfOf(jug('Carlos Alberto Fierro'));
 assert.equal(e.length,1);
 assert.deepEqual([e[0].gf,e[0].gc,e[0].res],[2,1,'V']);
 const r=resumen(e);
 assert.equal(r.min,92);assert.equal(r.gs,2);assert.equal(r.po,'At');
 assert.equal(r.g90,1.96);
 assert.equal(r.tend,null);
});

test('por 90 minutos solo desde 90 minutos jugados', ()=>{
 const r=resumen(perfOf(jug('Edmund Lewicki')));
 assert.equal(r.min,9);assert.equal(r.g90,null);
});

test('porcentajes sin intentos quedan vacíos, no en 0', ()=>{
 const r=resumen(perfOf(jug('Silviu Lung')));
 assert.equal(r.entp,null);assert.equal(r.par,13);
});

const fake=(date,n,po='Me',res='V')=>({an:{date},st:{po,min:90},n,res});

test('tendencia: requiere 4 partidos con puntaje', ()=>{
 assert.equal(tendencia([fake('2026-01-01',6),fake('2026-01-02',7),fake('2026-01-03',8)]),null);
});

test('tendencia: compara los 3 más recientes con los anteriores', ()=>{
 const e=[fake('2026-01-01',5),fake('2026-01-02',5),fake('2026-01-03',7),fake('2026-01-04',7),fake('2026-01-05',7)];
 assert.deepEqual(tendencia(e),{rec:7,ant:5,dif:2,dir:'sube'});
 const b=e.map((x,i)=>({...x,n:[8,8,6,6,6][i]}));
 assert.equal(tendencia(b).dir,'baja');
 const s=e.map((x,i)=>({...x,n:[6,6.2,6.1,6,6.2][i]}));
 assert.equal(tendencia(s).dir,'estable');
});

test('posición habitual y resultados', ()=>{
 const e=[fake('2026-01-01',6,'De','D'),fake('2026-01-02',6,'Me','E'),fake('2026-01-03',6,'Me','V')];
 assert.equal(posHabitual(e),'Me');
 const r=resumen(e.map(x=>({...x,st:{...x.st,gs:0,a:0}})));
 assert.deepEqual([r.v,r.e,r.d],[1,1,1]);
});

test('ordenar: por puntaje y luego por minutos; vacíos al final', ()=>{
 const f=[{p:{name:'B'},prom:7,min:90},{p:{name:'A'},prom:null,min:90},{p:{name:'C'},prom:7,min:180}];
 assert.deepEqual(ordenar(f,'prom').map(x=>x.p.name),['C','B','A']);
 assert.deepEqual(ordenar(f,'inexistente').map(x=>x.p.name),['C','B','A']);
});

test('nota por táctica: el partido de ejemplo se jugó con SUECA', async ()=>{
 const {TACTICAS_INICIALES}=await import('../js/datos.js');
 const {crearTactica}=await import('../js/tacticas-lib.js');
 S.set.tacticas=TACTICAS_INICIALES.map(t=>crearTactica(t.name,t.xml));
 const t=porTactica(perfOf(jug('Carlos Alberto Fierro')));
 assert.deepEqual(t.map(r=>[r.k,r.pj,r.v]),[['SUECA',1,1]]);
 S.set.tacticas=[];
 assert.equal(porTactica(perfOf(jug('Carlos Alberto Fierro')))[0].k,'4-2-1-3');
 const g=porTactica([fake('2026-01-01',8),{...fake('2026-01-02',6),tac:'PANAL'},{...fake('2026-01-03',7),tac:'PANAL'}]);
 assert.deepEqual(g.map(r=>[r.k,r.pj,r.prom]),[['Sin XML',1,8],['PANAL',2,6.5]]);
});
