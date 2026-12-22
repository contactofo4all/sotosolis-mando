// Jugador del mercado: lectura de la ficha copiada y evaluación contra el plantel.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {S} from '../js/estado.js';
import {seedPlayers} from '../js/datos.js';
import {parseMercado,evaluar} from '../js/mercado.js';

// Texto armado a partir de la ficha de transferencias que mostró el usuario (Jorge Cabrera, id 219887127).
const FICHA=`Jorge Cabrera [H4 Pases Largos,Velocidad] [L2 Remates,Atajando] S1 Jugador Nacional id: 219887127
Edad:	35
Temp:	Temporada 65
Peso:	80 kg
Altura:	172 cm
Pie:	Zurdo
Total de atributos:	79
Valor:	1 710 679 USD	Sueldo:	21 764 USD
Velocidad1		(8) -77.6%
Resistencia		(8) -77.6%
Inteligencia		(8) 0%
Pases		(9) 0%
Remates2		(7) 0%
Cabezazos		(6) 67.4%
Atajando2		(5) 0%
Control de balón		(8) 0%
Entradas		(8) 0%
Pases Largos1		(10) 0%
Balón Parado		(2) 0%
Experiencia		(10)
Estado físico		(9)`;

test('lee la ficha copiada de ManagerZone', ()=>{
 const m=parseMercado(FICHA);
 assert.deepEqual(m.faltan,[]);
 assert.deepEqual(m.s,{ve:8,res:8,int:8,pa:9,rem:7,ca:6,at:5,ctrl:8,en:8,pl:10,bp:2});
 assert.equal(m.total,79);
 assert.equal(Object.values(m.s).reduce((a,b)=>a+b,0),79);
 assert.equal(m.age,35);assert.equal(m.value,1710679);assert.equal(m.salary,21764);
 assert.equal(m.exp,10);assert.equal(m.ef,9);
 assert.equal(m.name,'Jorge Cabrera');
 assert.deepEqual(m.pot.h,['pl','ve']);assert.equal(m.pot.s,1);
});

test('también lee una habilidad por línea con el valor separado por espacio', ()=>{
 const m=parseMercado('Velocidad 7\nResistencia 9\nPases 6\nPases Largos 8');
 assert.equal(m.s.ve,7);assert.equal(m.s.res,9);assert.equal(m.s.pa,6);assert.equal(m.s.pl,8);
 assert.ok(m.faltan.includes('at'));
});

test('evaluación: lugar en cada rol y si entra en la plantilla recomendada', ()=>{
 S.players=seedPlayers();
 const m=parseMercado(FICHA),ev=evaluar(m,S.players);
 assert.equal(ev.roles.length,7);
 for(let i=1;i<ev.roles.length;i++)assert.ok(ev.roles[i-1].pct>=ev.roles[i].pct);
 ev.roles.forEach(r=>{assert.ok(r.lugar>=1&&r.lugar<=r.de);assert.equal(r.de,54)});
 // donde entra, desplaza a alguien o llena un cupo vacío
 ev.entra.forEach(e=>assert.ok(e.sale||e.llenaFalta));
 console.log(ev.roles.map(r=>`${r.n} ${r.pct}% ${r.lugar}°`).join(' | '));
 console.log(ev.entra.map(e=>`${e.g.n} ${e.lugar}° ${e.sale?'sale '+e.sale.p.name:'cupo vacío'}`).join(' | '));
});
