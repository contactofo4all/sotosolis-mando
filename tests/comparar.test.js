// Comparación de jugadores: mejor valor por métrica.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedPlayers,seedAnalysis} from '../js/datos.js';
import {S} from '../js/estado.js';
import {tablaPlantel} from '../js/historial-jugador.js';
import {comparar,sugeridos,rolDe} from '../js/comparar.js';

S.players=seedPlayers();S.analyses=[seedAnalysis()];S.set.tacticas=[];
const filas=tablaPlantel();
const f=n=>filas.find(x=>x.p.name===n);

test('defensas del partido de ejemplo: sugiere los de más minutos', ()=>{
 const ids=sugeridos(filas,'De',2);
 assert.equal(ids.length,2);
 assert.ok(ids.every(id=>filas.find(x=>x.p.id===id).po==='De'));
});

test('marca el mejor; tarjetas: gana el menor; sin atajadas si no hay arquero', ()=>{
 const c=comparar([f('Carlos Alberto Fierro'),f('Francisco Hernández')]);
 const r=k=>c.find(x=>x.k===k);
 assert.deepEqual([...r('gs').mejor],[0]);
 assert.deepEqual([...r('a').mejor],[1]);
 assert.equal(r('par'),undefined);
 assert.equal(r('pj').mejor.size,0);
 const t=comparar([{...f('Carlos Alberto Fierro'),ta:2,tr:0},{...f('Francisco Hernández'),ta:0,tr:0}]).find(x=>x.k==='tarj');
 assert.deepEqual([...t.mejor],[1]);
});

test('empate total o un solo valor: no marca a nadie', ()=>{
 const c=comparar([f('Carlos Alberto Fierro')]);
 assert.ok(c.every(x=>x.mejor.size===0));
 const e=comparar([{...f('Silviu Lung')},{...f('Silviu Lung')}]);
 assert.ok(e.every(x=>x.mejor.size===0));
 assert.ok(e.some(x=>x.k==='par'));
});

test('rol del benchmark por posición', ()=>{
 assert.equal(rolDe('Me','sen'),'MPC');assert.equal(rolDe('Me','u21'),'MED');assert.equal(rolDe('Ar','sen'),'ARQ');assert.equal(rolDe('X','sen'),null);
});
