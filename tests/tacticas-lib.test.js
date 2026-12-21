// «Mis tácticas»: identificación de la táctica de un XML por la ubicación de los jugadores.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SEED_RAW} from '../js/datos.js';
import {parseTacXML} from '../js/parsers.js';
import {distanciaMedia,identificar,nombreTactica,crearTactica} from '../js/tacticas-lib.js';

const loc=parseTacXML(SEED_RAW.hx),vis=parseTacXML(SEED_RAW.ax);
const lib=[crearTactica('LOCAL',SEED_RAW.hx),crearTactica('VISITA',SEED_RAW.ax)];

test('la misma táctica tiene distancia 0 y se reconoce por su nombre', ()=>{
 const m=identificar(loc,lib);
 assert.equal(m.t.name,'LOCAL');assert.equal(m.d,0);assert.equal(m.ok,true);
 assert.equal(nombreTactica(vis,lib),'VISITA (4-2-1-3)');
});

test('el orden de los jugadores en el XML no importa', ()=>{
 const rev={...vis,pos:[...vis.pos].reverse()};
 assert.equal(identificar(rev,lib).t.name,'VISITA');
});

test('la táctica reflejada (izquierda ↔ derecha) se reconoce y se indica', ()=>{
 const esp={...loc,pos:loc.pos.map(p=>({...p,x:210-p.x}))};
 const m=identificar(esp,[lib[0]]);
 assert.equal(m.ok,true);assert.equal(m.d,0);
});

test('una táctica distinta no se reconoce: queda solo la formación', ()=>{
 const otra={...loc,pos:loc.pos.map(p=>p.pos==='goalie'?p:{...p,y:p.y-60})};
 assert.equal(identificar(otra,[lib[0]]).ok,false);
 assert.equal(nombreTactica(loc,[]),'4-1-3-2');
});

test('asignación óptima: no depende del orden y es exacta', ()=>{
 const a=[{x:0,y:0},{x:10,y:0}],b=[{x:10,y:1},{x:0,y:1}];
 assert.equal(distanciaMedia(a,b),1);
 assert.equal(distanciaMedia(a,[{x:0,y:0}]),Infinity);
});

test('crear táctica exige nombre y un XML válido', ()=>{
 assert.throws(()=>crearTactica('',SEED_RAW.hx),/nombre/);
 assert.throws(()=>crearTactica('X',''),/XML/);
 assert.throws(()=>crearTactica('X','<a/>'),/SoccerTactics/);
});
