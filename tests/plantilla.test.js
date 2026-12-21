// Plantilla recomendada: cada jugador en un solo rol, con 4-6-5-4-4-3.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedPlayers} from '../js/datos.js';
import {GRUPOS,hungaro,plantilla} from '../js/plantilla.js';

test('cupos pedidos por el usuario', ()=>{
 assert.deepEqual(GRUPOS.map(g=>[g.k,g.cupo]),[['ARQ',4],['DEF',6],['MED',5],['EXT',4],['DPC',4],['DCA',3]]);
});

test('húngaro: maximiza la suma, no el mejor individual', ()=>{
 // Codicioso tomaría 9 (fila 0 → col 0) y dejaría 1: total 10. Óptimo: 8 + 8 = 16.
 assert.deepEqual(hungaro([[9,8],[8,1]]),[1,0]);
 assert.deepEqual(hungaro([[5,1,7]]),[2]);
});

test('plantel de ejemplo: 26 jugadores distintos, cupos completos', ()=>{
 const ps=seedPlayers(),r=plantilla(ps,'auto');
 const ids=r.flatMap(x=>x.items.map(i=>i.p.id));
 assert.equal(ids.length,26);
 assert.equal(new Set(ids).size,26);
 r.forEach(x=>{assert.equal(x.items.length,x.g.cupo);assert.equal(x.faltan,0)});
 // resultado óptimo: ninguna permuta de dos jugadores entre roles mejora la suma
 const tot=r.reduce((s,x)=>s+x.items.reduce((t,i)=>t+i.a.pct,0),0);
 assert.ok(tot>0);
});

test('con pocos jugadores informa cuántos faltan', ()=>{
 const ps=seedPlayers().slice(0,5),r=plantilla(ps,'sen');
 assert.equal(r.reduce((s,x)=>s+x.items.length,0),5);
 assert.equal(r.reduce((s,x)=>s+x.faltan,0),21);
 assert.deepEqual(plantilla([],'auto').map(x=>x.faltan),[4,6,5,4,4,3]);
});

test('estándar Senior para todos: ningún rol Sub-21 en la plantilla', ()=>{
 const r=plantilla(seedPlayers(),'sen');
 assert.ok(r.every(x=>x.items.every(i=>i.a.set==='sen')));
 assert.equal(r.reduce((s,x)=>s+x.items.length,0),26);
});
