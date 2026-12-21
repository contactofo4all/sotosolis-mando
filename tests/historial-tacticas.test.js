// Historial: tácticas según resultado y valor de los equipos.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stats,nivelValor,misTacticas,tacticasRivales} from '../js/historial-tacticas.js';

const M=(tname,rtac,gf,gc,mval,rval)=>({tname,rtac,gf,gc,mval,rval});
const ms=[
 M('SUECA','4-4-2',2,0,15e6,12e6),   // victoria contra más barato
 M('SUECA','4-4-2',0,1,15e6,12e6),   // derrota contra más barato: su táctica nos dañó
 M('PANAL','4-4-2',1,1,15e6,15.5e6), // empate, similar
 M('PANAL','5-4-1',2,1,15e6,20e6),   // victoria contra más caro
 M('PANAL','5-4-1',1,0,15e6,null),   // sin valor
];

test('nivel por valor: ±10 % es similar', ()=>{
 assert.equal(nivelValor({mval:15e6,rval:12e6}),'barato');
 assert.equal(nivelValor({mval:15e6,rval:16.4e6}),'similar');
 assert.equal(nivelValor({mval:15e6,rval:16.6e6}),'caro');
 assert.equal(nivelValor({mval:15e6}),null);
});

test('mis tácticas: totales y separadas por valor del rival', ()=>{
 const t=misTacticas(ms);
 assert.deepEqual(t.map(r=>[r.k,r.pj,r.eff]),[['PANAL',3,78],['SUECA',2,50]]);
 const p=t[0];
 assert.deepEqual([p.caro.pj,p.caro.pg,p.similar.pe,p.barato.pj,p.sinValor],[1,1,1,0,1]);
});

test('tácticas rivales: la que más nos daña primero, con la mejor respuesta mía', ()=>{
 const r=tacticasRivales(ms);
 assert.deepEqual(r.map(x=>x.k),['4-4-2','5-4-1']);
 assert.equal(r[0].nosGanoMasBarato,1);
 assert.equal(r[0].mejor.k,'SUECA');
 assert.equal(r[1].leGanamosMasCaro,1);
});

test('stats: efectividad y promedios', ()=>{
 assert.deepEqual(stats([{gf:2,gc:0},{gf:1,gc:1}]).eff,67);
 assert.equal(stats([]).eff,0);
});
