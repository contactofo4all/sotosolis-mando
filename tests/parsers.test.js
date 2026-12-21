// Lectores de datos pegados desde ManagerZone, con los datos reales del partido vs Yerber FC.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SEED,SEED_MATCH,SEED_RATINGS,SEED_RAW} from '../js/datos.js';
import {readXML,parseRoster,parseStats,parseRatings,parseEvents,parseTacXML,formationOf,inspectXML,ratingOf,matchPlayer} from '../js/parsers.js';
import {total} from '../js/modelo.js';
import {S} from '../js/estado.js';
import {seedPlayers} from '../js/datos.js';

const filas=SEED.trim().split('\n').map(l=>l.split('|'));
const NB='\u00A0';
const usd=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,NB)+NB+'USD';

test('plantel: 1 línea por jugador separada por tabulador, | o ;', ()=>{
 for(const sep of ['\t','|',';']){
  const {out,errs}=parseRoster(filas.map(f=>f.join(sep)).join('\n'));
  assert.equal(out.length,53,'separador '+JSON.stringify(sep));
  assert.deepEqual(errs,[]);
 }
});

test('plantel: formato de 5 líneas de MZ con espacios duros y «USD»', ()=>{
 const txt=filas.map(f=>[f[0],f[1],usd(f[2]),usd(f[3]),f.slice(4).join('\t')].join('\n')).join('\n');
 const {out,errs}=parseRoster(txt);
 assert.equal(out.length,53);
 assert.deepEqual(errs,[]);
 assert.equal(out[0].name,'Silviu Lung');
 assert.equal(out[0].value,989380);
 assert.equal(out[0].salary,12522);
});

test('plantel: 53 jugadores, todos con T cuadrado y EF entre 0 y 9', ()=>{
 const {out}=parseRoster(filas.map(f=>f.join('|')).join('\n'));
 for(const p of out){assert.equal(total(p),p.t,p.name);assert.ok(p.ef>=0&&p.ef<=9,p.name)}
 const lung=out.find(p=>p.name==='Silviu Lung');
 assert.deepEqual([lung.age,lung.temp,lung.s.ve,lung.s.res,lung.s.at,lung.exp,lung.ef,lung.t],[29,71,7,9,10,10,9,53]);
});

test('plantel: avisa si T no cuadra o faltan números', ()=>{
 const f=[...filas[0]];f[19]='54';
 assert.match(parseRoster(f.join('|')).errs[0],/suma de habilidades 53 ≠ T 54/);
 assert.match(parseRoster(filas[0].slice(0,15).join('|')).errs[0],/se esperaban 16 números/);
});

test('estadísticas: Yerber 1 – 2 SOTOSOLIS y fila Equipo validada en ambos equipos', ()=>{
 const t=parseStats(SEED_MATCH);
 assert.equal(t.length,2);
 assert.deepEqual(t.map(x=>x.name),['Yerber FC','SOTOSOLIS F.C']);
 assert.deepEqual(t.map(x=>x.players.reduce((a,p)=>a+p.gs,0)),[1,2]);
 assert.deepEqual(t.map(x=>x.check.ok),[true,true]);
});

test('estadísticas: columnas por posición (A asistencias ≠ A amarillas) y nombres con Ș y CJK', ()=>{
 const t=parseStats(SEED_MATCH);
 const all=t.flatMap(x=>x.players);
 const fierro=all.find(p=>p.name==='C. Alberto Fierro');
 assert.equal(fierro.gs,2);
 assert.ok(all.some(p=>p.name==='N. Șora'));
 assert.ok(all.some(p=>p.name==='梅霖德'));
 const lung=all.find(p=>p.name==='S. Lung');
 assert.equal(lung.po,'Ar');assert.equal(lung.par,13);
 const don=all.find(p=>p.name==='T. Donovan');
 assert.equal(don.par,16);assert.equal(don.min,92);assert.equal(don.pos,211);assert.equal(don.posp,16);
});

test('estadísticas: detecta una fila Equipo que no cuadra', ()=>{
 const lineas=SEED_MATCH.split('\n');
 const i=lineas.findIndex(l=>l.startsWith('2|'));
 lineas.splice(i,1);
 const t=parseStats(lineas.join('\n'));
 assert.equal(t[0].check.ok,false);
});

test('ratings: 24 jugadores, nombres normalizados y CJK', ()=>{
 const r=parseRatings(SEED_RATINGS);
 assert.equal(Object.keys(r).length,24);
 assert.equal(r['s lung'],10.56);
 assert.equal(r['n sora'],5.04);
 assert.equal(r['梅霖德'],7.71);
 assert.equal(parseRatings('A. Pérez 7,5')['a perez'],7.5);
 assert.equal(ratingOf({ratings:r},{name:'S. Lung'}),10.56);
});

test('eventos: atajadas Donovan 16 y Lung 13, iguales a Par', ()=>{
 const h=parseEvents(SEED_RAW.he),a=parseEvents(SEED_RAW.ae);
 assert.equal(h.filter(e=>e.type==='Save'&&e.name==='Tomas Donovan').length,16);
 assert.equal(a.filter(e=>e.type==='Save'&&e.name==='Silviu Lung').length,13);
 assert.deepEqual(h.filter(e=>e.type==='Goal').map(e=>[e.min,e.name,e.num]),[[22,'Gheorghe Ispir',11]]);
 assert.deepEqual(a.filter(e=>e.type==='Goal').map(e=>e.min),[28,92]);
 assert.deepEqual(h.filter(e=>e.type==='Miss').map(e=>[e.min,e.num]),[[53,19]]);
});

test('eventos: cambios al 86\' y líneas «null» y «preset» ignoradas', ()=>{
 const a=parseEvents(SEED_RAW.ae);
 const subs=a.filter(e=>e.type==='Sub');
 assert.deepEqual(subs.map(e=>[e.min,e.name,e.num,e.out.name,e.out.num]),[[86,'Edmund Lewicki',9,'Amos Marchesani',17],[86,'Roy Walters',14,'Francesco Festuccia',6]]);
 assert.equal(a.length,18);
 assert.equal(parseEvents("null null null\npreset60'[null null]").length,0);
 for(let i=1;i<a.length;i++)assert.ok(a[i-1].min<=a[i].min);
});

test('XML de táctica: formaciones local 4-1-3-2 y visita 4-2-1-3', ()=>{
 const h=parseTacXML(SEED_RAW.hx),a=parseTacXML(SEED_RAW.ax);
 assert.equal(h.ok,true);assert.equal(a.ok,true);
 assert.equal(h.formation,'4-1-3-2');
 assert.equal(a.formation,'4-2-1-3');
 assert.equal(h.pos.length,11);
 assert.equal(h.pos.filter(p=>p.pos==='goalie').length,1);
 assert.deepEqual(h.pos[0],{pos:'goalie',pid:'221844537',x:103,y:315,x1:103,y1:315,x2:103,y2:315,pt:'15',fk:'15'});
});

test('XML de táctica: estilo y agresión llegan como «null» y ambos XML repiten los 11 pid', ()=>{
 const h=parseTacXML(SEED_RAW.hx),a=parseTacXML(SEED_RAW.ax);
 assert.equal(h.tactics,null);assert.equal(h.playstyle,null);assert.equal(h.aggression,null);
 assert.equal(h.alt,false);
 assert.deepEqual(h.pos.map(p=>p.pid).sort(),a.pos.map(p=>p.pid).sort());
});

test('XML de táctica: vacío, inválido o de otro tipo', ()=>{
 assert.equal(parseTacXML(''),null);
 assert.equal(parseTacXML('   '),null);
 const roto=parseTacXML('<SoccerTactics><Pos pos="goalie"></SoccerTactics>');
 assert.equal(roto.ok,false);assert.match(roto.msg,/formato inválido/);
 const otro=parseTacXML('<Match><Player name="A"/><Player name="B"/></Match>');
 assert.equal(otro.ok,false);assert.match(otro.msg,/no es una táctica «SoccerTactics». Etiquetas: Player \(2\), Match \(1\)/);
 assert.equal(parseTacXML('<SoccerTactics><Team tactics="x&amp;y"/></SoccerTactics>').tactics,'x&y');
});

test('inspectXML: etiquetas, atributos y nombres de jugadores', ()=>{
 const g=inspectXML('<Match><Player name="Ana"><x a="1"/></Player><Player><name> Beto </name></Player></Match>');
 assert.equal(g.ok,true);assert.equal(g.total,5);
 assert.deepEqual(g.tags[0],{n:'Player',c:2,a:['name']});
 assert.deepEqual(g.players,['Ana','Beto']);
 assert.equal(inspectXML('<a><b></a>').ok,false);
 assert.equal(inspectXML(''),null);
});

test('formación: agrupa por altura con umbral de 30', ()=>{
 const p=(y,pos='normal')=>({pos,y});
 assert.equal(formationOf([p(315,'goalie'),p(250),p(250),p(250),p(250),p(150),p(150),p(150),p(60),p(60),p(60)]),'4-3-3');
 assert.equal(formationOf([]),'');
});

test('cruce de nombres: abreviaturas de MZ con el plantel', ()=>{
 S.players=seedPlayers();
 const t=parseStats(SEED_MATCH)[1];
 for(const st of t.players)assert.ok(matchPlayer(st),'sin cruce: '+st.name);
 assert.equal(matchPlayer({name:'C. Alberto Fierro',num:7}).name,'Carlos Alberto Fierro');
 assert.equal(matchPlayer({name:'Nadie Conocido',num:99}),null);
});

test('XML: rechaza lo mismo que el navegador (& suelto, prefijos sin declarar, etiquetas cruzadas)', ()=>{
 for(const x of ['<a>texto & más</a>','<a>&nbsp;</a>','<a><b></a>','<a/><b/>','<x:y/>','<a b="1" b="2"/>','<a b="<"/>','hola'])
  assert.equal(readXML(x),null,x);
 for(const x of ['<a>texto &amp; más</a>','<a><!-- c --><![CDATA[<x>]]></a>','<x:y xmlns:x="u"/>',"<a b='1'/>",'\n<?xml version="1.0" ?><a/>'])
  assert.ok(readXML(x),x);
});

test('tabla copiada con nombre de equipo y encabezado: detecta nombres y orden local/visita', ()=>{
 const H='Po\tMin\tGs\tA\tDis\tG%\tDG\tDisG%\tEC\tPas\tPasE\tPasF\tPas%\tDistPas\tInt\tEnt\tEntE\tEntF\tEnt%\tPos\tPos%\tDist\tDistPos\tVelPos\tVelCorr\tCor\tTL\tPen\tA\tR\tPar';
 const filas=SEED_MATCH.split('\n');
 const corte=filas.findIndex(l=>l.startsWith('Equipo|'))+1;
 const a=filas.slice(0,corte),b=filas.slice(corte);
 const tres=l=>{const c=l.split('|');return c[0]==='Equipo'?c.join('\t'):[c[0],c[1],c.slice(2).join('\t')].join('\n')};
 const txt=['Yerber FC',H,...a.map(tres),'SOTOSOLIS F.C',H,...b.map(tres)].join('\n');
 const t=parseStats(txt);
 assert.deepEqual(t.map(x=>x.name),['Yerber FC','SOTOSOLIS F.C']);
 assert.deepEqual(t.map(x=>x.players.length),parseStats(SEED_MATCH).map(x=>x.players.length));
 assert.ok(t.every(x=>x.check.ok));
 // Sin fila «Equipo»: el nombre del encabezado igual separa los equipos.
 const sinEq=['Yerber FC',H,...a.filter(l=>!l.startsWith('Equipo')).map(tres),'SOTOSOLIS F.C',H,...b.filter(l=>!l.startsWith('Equipo')).map(tres)].join('\n');
 assert.deepEqual(parseStats(sinEq).map(x=>x.name),['Yerber FC','SOTOSOLIS F.C']);
});
