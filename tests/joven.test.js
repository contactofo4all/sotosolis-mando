// Jugadores de 23 años o menos: pelotitas para la edad (tabla del usuario) y criterios de potencial.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DISCOS_EDAD,discosEdad,evaluarJoven} from '../js/entrenamiento.js';

const jugador=(age,s,pot)=>({age,s:{ve:0,res:0,int:0,pa:0,rem:0,ca:0,at:0,ctrl:0,en:0,pl:0,bp:0,...s},pot});

test('tabla del usuario: 16 años 25 … 23 años 60', ()=>{
 assert.deepEqual(DISCOS_EDAD,{16:25,17:30,18:35,19:40,20:45,21:50,22:55,23:60});
 assert.equal(discosEdad(jugador(24,{ve:5})),null);
 assert.equal(discosEdad(jugador(15,{ve:5})),null);
 const d=discosEdad(jugador(19,{ve:5,res:5,int:5,pa:5,rem:5,ca:5,at:5,ctrl:5}));
 assert.deepEqual(d,{ref:40,inicio:35,total:40,dif:0,ok:true,estado:'meta',faltan:0,atraso:0});// justo la cifra cuenta como cumple
 // La cifra es la meta al terminar la edad: recién cumplidos 19, basta con la de 18 (35).
 const c=discosEdad(jugador(19,{ve:10,res:10,int:10,pa:6}));assert.equal(c.estado,'camino');assert.equal(c.ok,true);assert.equal(c.faltan,4);
 const a=discosEdad(jugador(19,{ve:10,res:10,int:10,pa:4}));assert.equal(a.estado,'atrasado');assert.equal(a.ok,false);assert.equal(a.atraso,1);
 // 16 años: inicio 20 (la tabla sube 5 por año).
 assert.equal(discosEdad(jugador(16,{ve:10,res:10})).estado,'camino');
 assert.equal(discosEdad(jugador(16,{ve:10,res:9})).estado,'atrasado');
});

test('joven prometedor (18): pelotitas, velocidad, H y L, más la proyección a los 23', ()=>{
 const p=jugador(18,{ve:6,res:5,int:5,pa:3,rem:2,ca:2,at:1,ctrl:5,en:2,pl:6,bp:1},{h:['pl','ve'],hs:4,l:['at','bp'],ls:2,s:4});
 const e=evaluarJoven(p);
 assert.equal(e.d.total,38);assert.equal(e.d.ok,true);
 assert.deepEqual(e.criterios.map(c=>c.k),['discos','vel','h','l','meta']);
 assert.equal(e.cumple,4);assert.equal(e.evaluables,5);
 assert.equal(e.rumbo.k,'EXT');
 assert.equal(e.proy.det.a23,65);assert.equal(e.proy.tipo,'observacion');
});

test('de 19 a 23 años no se usan velocidad, H ni L: pesan las pelotitas y las habilidades al máximo', ()=>{
 const e=evaluarJoven(jugador(22,{ve:5,res:5}));
 assert.deepEqual(e.criterios.map(c=>c.k),['discos','max','meta']);
 assert.equal(e.evaluables,3);assert.equal(e.cumple,1);
 assert.equal(e.proy.tipo,'vender');
 const m=evaluarJoven({...jugador(20,{ve:8,res:8,int:3,pa:1,rem:1,at:1,ctrl:6,en:8,pl:3,bp:2},{h:['en'],hs:3,l:[],s:4}),max:['en']});
 assert.equal(m.criterios.find(c=>c.k==='max').ok,false);
 assert.equal(m.criterios.find(c=>c.k==='vel'),undefined);
 assert.equal(evaluarJoven(jugador(24,{})),null);
});

test('L en una habilidad clave del rol hacia el que va (18 años): no cumple', ()=>{
 const p=jugador(18,{ve:8,res:6,int:6,pa:5,rem:4,ca:3,at:1,ctrl:6,en:3,pl:8,bp:1},{h:['pl','ve'],hs:3,l:['ctrl','bp'],ls:2,s:2});
 const e=evaluarJoven(p),l=e.criterios.find(c=>c.k==='l'),v=e.criterios.find(c=>c.k==='vel');
 assert.equal(e.rumbo.k,'EXT');assert.equal(l.ok,false);assert.equal(v.ok,false);
});
