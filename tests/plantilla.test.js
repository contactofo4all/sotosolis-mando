// Plantilla recomendada: 4-6-5-4-4-3, hasta 2 roles por jugador, solo aptos (≥ 65 %).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedPlayers} from '../js/datos.js';
import {GRUPOS,UMBRAL,UMBRAL_ARQUERO,MAX_ROLES,umbralDe,plantilla} from '../js/plantilla.js';

test('cupos pedidos por el usuario', ()=>{
 assert.deepEqual(GRUPOS.map(g=>[g.k,g.cupo]),[['ARQ',4],['DEF',6],['MED',5],['EXT',4],['DPC',4],['DCA',3]]);
 assert.equal(UMBRAL,65);assert.equal(UMBRAL_ARQUERO,60);
 assert.deepEqual(GRUPOS.map(g=>umbralDe(g)),[60,65,65,65,65,65]);assert.equal(MAX_ROLES,2);
});

test('plantel de ejemplo: solo aptos, máximo 2 roles, nunca repetido en un rol', ()=>{
 const r=plantilla(seedPlayers(),'sen');
 const cuenta=new Map();
 for(const x of r){
  assert.ok(x.items.length<=x.g.cupo);
  assert.equal(x.faltan,x.g.cupo-x.items.length);
  const ids=x.items.map(i=>i.p.id);
  assert.equal(new Set(ids).size,ids.length);
  x.items.forEach(i=>{assert.ok(i.a.pct>=umbralDe(x.g));cuenta.set(i.p.id,(cuenta.get(i.p.id)||0)+1)});
  // ordenados de mayor a menor valoración (el umbral sigue siendo de afinidad)
  x.items.forEach((i,n)=>{if(n)assert.ok(x.items[n-1].a.v>=i.a.v)});
 }
 assert.ok([...cuenta.values()].every(n=>n<=MAX_ROLES));
 assert.ok([...cuenta.values()].some(n=>n===2),'algún jugador debería servir en 2 roles');
});

test('Ercole Mancini ya no aparece como arquero', ()=>{
 const r=plantilla(seedPlayers(),'sen');
 const arq=r.find(x=>x.g.k==='ARQ');
 assert.ok(!arq.items.some(i=>/Mancini/.test(i.p.name)));
 assert.ok(arq.items.every(i=>i.p.s.at>=8));
 // Lizarzaburu (20 años, 60 % Senior) entra con el umbral de arqueros
 assert.deepEqual(arq.items.map(i=>[i.p.name,i.a.pct]),[['Silviu Lung',85],['Jon-Ander Lizarzaburu',60]]);
 assert.equal(arq.faltan,2);
});

test('sin jugadores aptos informa cuántos faltan', ()=>{
 assert.deepEqual(plantilla([],'auto').map(x=>x.faltan),[4,6,5,4,4,3]);
 const debil=seedPlayers().slice(0,3).map(p=>({...p,s:Object.fromEntries(Object.keys(p.s).map(k=>[k,1]))}));
 assert.equal(plantilla(debil,'sen').reduce((s,x)=>s+x.items.length,0),0);
});

test('estándar Senior para todos: ningún rol Sub-21 en la plantilla', ()=>{
 const r=plantilla(seedPlayers(),'sen');
 assert.ok(r.every(x=>x.items.every(i=>i.a.set==='sen')));
});
