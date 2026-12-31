import test from 'node:test';
import assert from 'node:assert/strict';
import {TOP,estandarTop,compararConTop,indicadores} from '../js/referencia-top.js';
import {seedPlayers} from '../js/datos.js';
import {sugerencias} from '../js/vistas/top.js';

test('referencia: 7 equipos top con los planteles entregados', ()=>{
 assert.equal(TOP.length,7);
 assert.deepEqual(TOP.map(t=>t.j.length),[69,51,63,51,46,49,51]);
 assert.ok(TOP.every(t=>t.j.every(([v,a])=>v>=0&&a>=16&&a<=36)));
});

test('estándar top: mediana, menor y mayor por categoría', ()=>{
 const E=estandarTop();
 assert.deepEqual(E.total,{med:51,min:46,max:69});
 assert.deepEqual(E.cat.juv.n,{med:23,min:23,max:23});
 assert.deepEqual(E.cat.u21.n,{med:9,min:5,max:22});
 assert.deepEqual(E.cat.sen.n,{med:19,min:16,max:34});
 assert.deepEqual(E.elite,{med:16,min:14,max:18});
 assert.equal(E.valorEdad[21],850044);
});

test('comparación con el plantel de ejemplo (53 jugadores)', ()=>{
 const r=compararConTop(seedPlayers());
 assert.deepEqual(r.cats.map(c=>[c.mio,c.estado]),[[23,'ok'],[14,'ok'],[16,'ok']]);
 assert.equal(r.mi.elite,12);
 const sen=r.porCat.find(c=>c.k==='sen');assert.equal(sen.pct,84);
 const s=sugerencias(r).join(' ');
 assert.match(s,/faltan 2 como mínimo/);
 assert.match(s,/84 %/);
 assert.equal(indicadores([]).total,0);
});
