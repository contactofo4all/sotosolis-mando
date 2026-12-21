// Cálculos del modelo: afinidad, resistencia, categoría por edad y Teoría de Combos.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SK,R,aff,rank,setOf,wear,total,tierFromPos,comboName,TIERS,devPlan} from '../js/modelo.js';

const jugador=(s,age=25)=>({age,s:Object.fromEntries(SK.map(k=>[k,s[k]??0]))});

test('afinidad: 100% si cumple todos los ideales y el exceso no suma', ()=>{
 const p=jugador({at:10,int:10,res:10,pl:10});
 assert.equal(aff(p,'sen','ARQ').pct,100);
 assert.deepEqual(aff(p,'sen','ARQ').miss,[]);
});

test('afinidad: Σ (cumplimiento)²·ideal / Σ ideal, con habilidad imprescindible', ()=>{
 // Arquero Senior: At 10, In 10, Res 8, PL 7 (Σ ideal = 35)
 const p=jugador({at:5,int:10,res:8,pl:7});
 // Atajando 5 de 10: aporta 0,25·10; además es imprescindible (ideal 10, faltan 5) → × 0,5
 assert.equal(aff(p,'sen','ARQ').pct,Math.round((2.5+10+8+7)/35*0.5*100));
 assert.deepEqual(aff(p,'sen','ARQ').criticas,['at']);
 // falta 1 pelotita en una imprescindible: solo el cuadrado, sin multiplicar
 const q=jugador({at:9,int:10,res:8,pl:7});
 assert.equal(aff(q,'sen','ARQ').pct,Math.round((8.1+10+8+7)/35*100));
 // un jugador de campo ya no sirve de arquero (antes 74 %)
 const mancini=jugador({ve:7,res:7,int:10,pa:7,rem:7,ca:9,at:2,ctrl:9,en:8,pl:9,bp:5},30);
 assert.equal(aff(mancini,'sen','ARQ').pct,13);
 assert.deepEqual(aff(p,'sen','ARQ').miss,[['at',5]]);
 assert.equal(aff(p,'sen','ARQ').gap,5);
});

test('benchmarks: coinciden con CLAUDE.md', ()=>{
 assert.deepEqual(R.sen.DEF.b,{en:10,res:9,int:9,pl:8,ve:7});
 assert.deepEqual(R.sen.DCA.b,{ca:10,rem:10,ctrl:9,int:9,res:7,ve:6});
 assert.deepEqual(R.u21.MED.b,{en:8,res:8,pl:7,ve:5,ctrl:5,int:4,pa:4});
 assert.deepEqual(Object.keys(R.sen),['ARQ','DEF','MPC','MEX','EXT','DPC','DCA']);
 assert.deepEqual(Object.keys(R.u21),['ARQ','DEF','MED','EXT','DPC','DCA']);
});

test('rank: ordena por afinidad descendente', ()=>{
 const r=rank(jugador({at:10,int:10,res:8,pl:7}),'sen');
 assert.equal(r[0].k,'ARQ');
 for(let i=1;i<r.length;i++)assert.ok(r[i-1].pct>=r[i].pct);
});

test('categoría automática: > 21 Senior, ≤ 21 Sub-21', ()=>{
 assert.equal(setOf({age:22},'auto'),'sen');
 assert.equal(setOf({age:21},'auto'),'u21');
 assert.equal(setOf({age:17},'auto'),'u21');
 assert.equal(setOf({age:17},'sen'),'sen');
});

test('resistencia: 100% hasta Res×9 y luego −1 pelotita cada 9 min', ()=>{
 assert.equal(wear(7,63),0);
 assert.equal(wear(7,71),0);
 assert.equal(wear(7,72),1);
 assert.equal(wear(7,86),2);
 assert.equal(wear(10,90),0);
 assert.equal(wear(5,90),5);
});

test('T: suma de las 11 habilidades', ()=>{
 assert.equal(total(jugador(Object.fromEntries(SK.map(k=>[k,2])))),22);
});

test('Teoría de Combos: liga de 12', ()=>{
 const t=[1,2,3,4,5,6,7,8,9,10,11,12].map(p=>tierFromPos(p,12));
 assert.deepEqual(t,['mf','mf','mf','f','f','f','m','m','m','d','d','d']);
 assert.deepEqual(TIERS.mf.c,['N-P','D-N']);
 assert.deepEqual(TIERS.f.c,['O-P','N-N','D-A']);
 assert.deepEqual(TIERS.m.c,['O-N','N-A']);
 assert.deepEqual(TIERS.d.c,['O-A']);
 assert.equal(comboName('O-A'),'Ofensivo – Agresivo');
 assert.equal(comboName('D-P'),'Defensivo – Pasivo');
});

test('Teoría de Combos: otros tamaños por cuartiles', ()=>{
 assert.deepEqual([1,4,5,8,9,12,13,16].map(p=>tierFromPos(p,16)),['mf','mf','f','f','m','m','d','d']);
});

test('plan de desarrollo: prioriza brechas grandes en habilidades de mayor peso', ()=>{
 const d=devPlan(jugador({at:5,int:10,res:8,pl:7},18));
 assert.equal(d.r.k,'ARQ');
 assert.deepEqual(d.list.map(x=>x.k),['at']);
});
