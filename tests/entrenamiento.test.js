// Orientación de entrenamiento: lectura del informe del ojeador, techo estimado, plan y proyección de juveniles.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedPlayers} from '../js/datos.js';
import {SK} from '../js/modelo.js';
import {estadoHab,parsePotencial,emparejar,techo,planEntrenamiento,proyeccion,habDe} from '../js/entrenamiento.js';

const PERFILES=`Perfiles de Jugadores
1. Silviu Lung[H4 Atajando,Control de balón] [L2 Pases,Remates] S1
id: 225272786
Edad: 29
30. Guido Soto[H4 Velocidad,Entradas] [L2 Balón Parado,Atajando] S3
id: 234659128`;

const jug=(s,age=25,extra={})=>({age,s:Object.fromEntries(SK.map(k=>[k,s[k]??0])),...extra});

test('parsePotencial: lee H, L, velocidad e ID del encabezado de MZ', ()=>{
 const {out,errs}=parsePotencial(PERFILES);
 assert.deepEqual(errs,[]);
 assert.equal(out.length,2);
 assert.deepEqual(out[0],{num:1,name:'Silviu Lung',pid:'225272786',pot:{h:['at','ctrl'],hs:4,l:['pa','rem'],ls:2,s:1}});
 assert.deepEqual(out[1],{num:30,name:'Guido Soto',pid:'234659128',pot:{h:['ve','en'],hs:4,l:['bp','at'],ls:2,s:3}});
});

test('parsePotencial: espacio duro, nombres en inglés y habilidad desconocida', ()=>{
 const r=parsePotencial('7.\u00A0Ana Pérez [H3 Speed, Ball control] [L1 Heading,Set plays] S2');
 assert.deepEqual(r.out[0].pot,{h:['ve','ctrl'],hs:3,l:['ca','bp'],ls:1,s:2});
 assert.equal(r.out[0].name,'Ana Pérez');
 const e=parsePotencial('8. X Y[H2 Volar,Pases] [L2 Pases,Remates] S1');
 assert.equal(e.out.length,0);
 assert.match(e.errs[0],/Volar/);
 assert.equal(habDe('Control de balón'),'ctrl');
 assert.equal(habDe('PASES LARGOS'),'pl');
});

test('emparejar: por ID y, si no, por nombre', ()=>{
 const ps=seedPlayers();
 const {out}=parsePotencial(PERFILES);
 const m=emparejar(ps,out);
 assert.equal(m[0].p.name,'Silviu Lung');
 assert.equal(m[1].p.name,'Guido Soto');
});

test('techo: H4 limita la suma de las 4 mejores a 40', ()=>{
 // 4 mejores: 10 + 9 + 9 + 9 = 37 → quedan 3 pelotitas en total
 const p=jug({at:10,int:9,res:9,pl:9,ve:5},25,{pot:{h:['at','int'],hs:4}});
 const t=techo(p);
 assert.equal(t.actual,37);
 assert.equal(t.restante,3);
 assert.equal(t.por.res.v,10);   // en el top 4: 9 + 3 → tope 10
 assert.equal(t.por.ve.v,10);    // fuera del top 4: 9 + 3 → tope 10
});

test('techo: H3 completo (36) ya no sube; la H al máximo topa a las demás', ()=>{
 const p=jug({pl:10,ve:10,res:8,ctrl:8,int:8,pa:8},30,{pot:{h:['ve','pl'],hs:3}});
 const t=techo(p);
 assert.equal(t.restante,0);
 assert.equal(t.por.int.v,8);    // no puede pasar a la 4.ª mejor
 const q=jug({at:9,int:7,res:7},25,{pot:{h:['at','int'],hs:4},max:['at']});
 const u=techo(q);
 assert.equal(u.por.at.v,9);
 assert.equal(u.por.at.motivo,'max');
 assert.equal(u.por.res.v,9);    // no supera a la H que llegó a 9
 assert.equal(u.por.res.motivo,'h');
 assert.equal(u.por.int.v,10);   // la otra H no queda topada
});

test('plan: no recomienda habilidades al máximo ni Ve/Res desde los 30; H primero y L al final', ()=>{
 const p=jug({en:6,res:6,int:6,pl:6,ve:5},31,{pot:{h:['int','ve'],hs:4,l:['en'],ls:2,s:2},max:['pl']});
 const pl=planEntrenamiento(p);
 assert.equal(pl.r.k,'DEF');
 const ks=pl.entrenar.map(x=>x.k);
 assert.deepEqual(ks,['int','en']);
 assert.equal(pl.entrenar[0].tipo,'H');
 assert.equal(pl.entrenar[1].tipo,'L');
 assert.deepEqual(pl.descartadas.map(x=>x.k+':'+x.motivo).sort(),['pl:max','res:edad','ve:edad']);
 assert.deepEqual(pl.declive,['ve','res']);
});

test('plan: sin informe del ojeador funciona como antes (ideal Senior)', ()=>{
 const p=jug({en:8,res:9,int:9,pl:8,ve:7});
 const pl=planEntrenamiento(p);
 assert.deepEqual(pl.entrenar.map(x=>[x.k,x.hasta]),[['en',10]]);
 assert.equal(pl.velocidad,null);
});

test('proyección 16–23: pelotitas al cumplir 23, velocidad solo hasta los 18 y habilidades al máximo', ()=>{
 const ps=seedPlayers();
 const base={ve:0,res:0,int:0,pa:0,rem:0,ca:0,at:0,ctrl:0,en:0,pl:0,bp:0};
 // 16 años con 25: de 16 a 18 sube según velocidad (4 → 7 por temporada), de 19 a 22 sube 5.
 const j16={name:'J',age:16,s:{...base,ve:4,res:3,int:2,pa:3,rem:2,ca:2,at:1,ctrl:3,en:2,pl:3},pot:{h:['ve','pl'],hs:4,l:['at','bp'],ls:2,s:4}};
 let y=proyeccion(j16);assert.deepEqual(y.det.ritmo,[7,7,7,5,5,5,5]);assert.equal(y.det.a23,66);assert.equal(y.tipo,'primer');// umbral 65 (ajustado por el usuario)
 y=proyeccion({...j16,pot:{...j16.pot,s:1}});assert.equal(y.det.a23,57);assert.equal(y.tipo,'observacion');
 y=proyeccion({...j16,pot:null});assert.equal(y.det.a23,60);assert.equal(y.det.sinVel,true);
  // Daniel Solis (21): 58 + 2 × 5 = 68 → primer equipo como cabeceador.
 const solis={name:'Daniel Solis',age:21,s:{ve:7,res:7,int:6,pa:4,rem:10,ca:9,at:0,ctrl:9,en:1,pl:3,bp:2},max:['ve','res','rem']};
 y=proyeccion(solis);assert.equal(y.tipo,'primer');assert.equal(y.det.a23,68);assert.equal(y.rol.k,'DCA');
 assert.equal(proyeccion({...solis,s:{...solis.s,int:8}}).tipo,'primer');
 // De 19 en adelante la velocidad no cuenta.
 assert.equal(proyeccion({...solis,pot:{h:['ca'],hs:4,l:[],s:4}}).det.a23,68);
 // José Javier Isaguirre (20): 41 + 15 = 56 → en observación (55–64); Entradas al máximo bajo el ideal de su rol.
 const isa={name:'Isaguirre',age:20,s:{ve:8,res:8,int:3,pa:1,rem:1,ca:0,at:1,ctrl:6,en:8,pl:3,bp:2},max:['en']};
 y=proyeccion(isa);assert.equal(y.tipo,'observacion');assert.equal(y.det.a23,56);assert.deepEqual(y.det.maxClave,['en']);
 // Todo al máximo y bajo el umbral en todos los roles: vender aunque tenga pelotitas.
 const tope={name:'T',age:20,s:{ve:6,res:6,int:6,pa:6,rem:6,ca:6,at:6,ctrl:6,en:6,pl:6,bp:6},max:['ve','res','int','pa','rem','ca','at','ctrl','en','pl','bp']};
 y=proyeccion(tope);assert.equal(y.tipo,'vender');assert.equal(y.det.a23,66);assert.match(y.motivo,/no le permiten/);
 assert.equal(proyeccion(ps.find(p=>p.name==='Silviu Lung')),null);
});

test('estadoHab: rojo si llegó a su tope (aunque cumpla el ideal), verde si alcanza el ideal, amarillo si sigue subiendo', ()=>{
 const p=jug({en:10,res:7,int:6,bp:3},25,{max:['res','bp','en']});
 const ideal={en:10,res:9,int:9};
 assert.equal(estadoHab(p,'en',ideal),'max');   // alcanzó el ideal y está al máximo: gana el rojo
 assert.equal(estadoHab(p,'res',ideal),'max');
 assert.equal(estadoHab(p,'int',ideal),'sube');
 assert.equal(estadoHab(p,'bp',ideal),'max');   // fuera del rol, al máximo
 assert.equal(estadoHab(p,'ve',ideal),'sube');
});

test('proyección de arqueros: primer equipo desde 50 y Atajando 10 sí o sí', ()=>{
 const base={ve:2,res:6,int:4,pa:1,rem:1,ca:1,at:8,ctrl:1,en:1,pl:5,bp:0};// 30 pelotitas a los 20
 let y=proyeccion({name:'A',age:20,s:base});
 assert.equal(y.rol.k,'ARQ');assert.equal(y.det.a23,45);assert.equal(y.det.meta,50);assert.equal(y.tipo,'observacion');
 y=proyeccion({name:'A',age:20,s:{...base,ve:4,pa:4}});// 35 + 15 = 50
 assert.equal(y.tipo,'primer');assert.match(y.motivo,/arquero: 50, con Atajando 10; hoy tiene 8/);
 // Atajando al máximo bajo 10: el rol de arquero no se considera.
 y=proyeccion({name:'A',age:20,s:{...base,ve:4,pa:4},max:['at']});
 assert.notEqual(y.rol.k,'ARQ');assert.match(y.motivo,/Atajando quedó en 8 y se exige 10/);
 // A los 23 ya no quedan temporadas: necesita Atajando 10 hoy.
 assert.notEqual(proyeccion({name:'A',age:23,s:{...base,ve:9,pa:9,int:10}}).rol.k,'ARQ');
 assert.equal(proyeccion({name:'A',age:23,s:{...base,at:10,int:10,res:8,pl:7,ve:9,pa:9}}).tipo,'primer');
});

test('proyección de arqueros: solo si Atajando es su habilidad más alta o una H', ()=>{
 const s={ve:4,res:3,int:2,pa:3,rem:2,ca:2,at:1,ctrl:3,en:2,pl:3,bp:0};
 assert.notEqual(proyeccion({name:'J',age:16,s}).rol.k,'ARQ');
 assert.equal(proyeccion({name:'J',age:16,s:{...s,at:4}}).rol.k,'ARQ');
});
