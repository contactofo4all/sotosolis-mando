// Respaldo .json y exportación .csv (formato fijo: el usuario ya tiene respaldos guardados).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {S} from '../js/estado.js';
import {seedPlayers} from '../js/datos.js';
import {backup,csv} from '../js/almacen.js';

S.players=seedPlayers();

test('respaldo .json: formato {app, v:1, players, matches, analyses, set}', ()=>{
 const d=JSON.parse(backup());
 assert.equal(d.app,'sotosolis-mando');assert.equal(d.v,1);
 for(const k of ['players','matches','analyses'])assert.ok(Array.isArray(d[k]),k);
 assert.equal(d.set.club,'SOTOSOLIS F.C');
 assert.equal(d.players.length,53);
});

test('plantel .csv: 20 columnas exactas, BOM y separador ;', ()=>{
 const t=csv();
 assert.ok(t.startsWith('\ufeff'));
 const l=t.slice(1).split('\r\n');
 assert.equal(l[0],'N°;Nombre;Valor;Sueldo;Edad;Temp;Ve;Res;In;Pa;Rem;Ca;At;Ctrl;En;PL;BP;Exp;EF;T');
 assert.equal(l.length,54);
 for(const r of l.slice(1))assert.equal(r.split(';').length,20);
 assert.equal(l[1],'1;Silviu Lung;989380;12522;29;71;7;9;9;2;3;2;10;2;3;5;1;10;9;53');
});

test('plantel .csv: escapa nombres con ; o comillas', ()=>{
 S.players=[{...seedPlayers()[0],name:'Ana; "La Bala"'}];
 assert.match(csv(),/;"Ana; ""La Bala""";/);
 S.players=seedPlayers();
});
