// Enlace Historial ↔ Partidos, filtros compartidos y selección de partidos (últimos 15 o elegidos a mano).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedAnalysis,seedPlayers,TACTICAS_INICIALES} from '../js/datos.js';
import {crearTactica} from '../js/tacticas-lib.js';
import {S,U} from '../js/estado.js';
import {perfOf} from '../js/analisis.js';
import {tablaPlantel} from '../js/historial-jugador.js';
import {CLAVE_VISTA,limpiarVista,guardarVista,cargarVista,analisisDe,partidoDe,filtrarPartidos,filtrarAnalisis,seleccion,alternar,activos,N_ULTIMOS} from '../js/seleccion.js';

const fecha=i=>`2026-${String(1+Math.floor(i/28)).padStart(2,'0')}-${String(1+i%28).padStart(2,'0')}`;
// 20 análisis (copias del partido de ejemplo) con fechas distintas
const ANS=Array.from({length:20},(_,i)=>({...seedAnalysis(),id:'a'+i,date:fecha(i),comp:i%2?'Liga':'Amistoso'}));
const partido=(o)=>({id:'m'+Math.random(),date:fecha(0),tourn:'Liga',tier:'m',rival:'Yerber FC',gf:2,gc:1,tname:'SUECA',sty:'N',agg:'N',...o});

test('enlace: por anaId y, en partidos antiguos, por fecha y rival', ()=>{
 const m1=partido({anaId:'a5',date:'2020-01-01',rival:'Otro'});
 assert.equal(analisisDe(m1,ANS).id,'a5');
 const m2=partido({date:fecha(3),rival:'yerber'});
 assert.equal(analisisDe(m2,ANS).id,'a3');
 assert.equal(analisisDe(partido({date:fecha(3),rival:'Colo Colo'}),ANS),null);
 S.analyses=ANS;
 assert.equal(partidoDe(ANS[5],[m1,m2]),m1);
 assert.equal(partidoDe(ANS[3],[m1,m2]),m2);
 assert.equal(partidoDe(ANS[7],[m1,m2]),null);
});

test('filtros compartidos: competición, rival, nivel, táctica y fechas', ()=>{
 assert.equal(filtrarAnalisis(ANS,[],{comp:'Liga'}).length,10);
 assert.equal(filtrarAnalisis(ANS,[],{rival:'yerb'}).length,20);
 assert.equal(filtrarAnalisis(ANS,[],{rival:'Colo'}).length,0);
 S.set.tacticas=TACTICAS_INICIALES.map(t=>crearTactica(t.name,t.xml));
 assert.equal(filtrarAnalisis(ANS,[],{tac:'SUECA'}).length,20);
 assert.equal(filtrarAnalisis(ANS,[],{tac:'PANAL'}).length,0);
 assert.equal(filtrarAnalisis(ANS,[],{desde:fecha(10),hasta:fecha(14)}).length,5);
 // el nivel del rival viene del partido del historial enlazado
 const ms=[partido({anaId:'a1',tier:'f'}),partido({anaId:'a2',tier:'d'})];
 S.analyses=ANS;
 assert.deepEqual(filtrarAnalisis(ANS,ms,{tier:'f'}).map(a=>a.id),['a1']);
 const hs=[partido({tourn:'Liga'}),partido({tourn:'Copa Oficial',rival:'Colo Colo'})];
 assert.equal(filtrarPartidos(hs,{comp:'Copa Oficial'}).length,1);
 assert.equal(filtrarPartidos(hs,{rival:'colo'}).length,1);
 assert.equal(activos({comp:'Liga',rival:''}),1);
});

test('selección: últimos 15 por fecha; a mano reemplaza; alternar parte de lo actual', ()=>{
 const s=seleccion(ANS,[],{},[]);
 assert.equal(N_ULTIMOS,15);
 assert.equal(s.modo,'auto');
 assert.equal(s.ans.length,15);
 assert.equal(s.ans[0].id,'a19');
 assert.equal(s.ans[14].id,'a5');
 const man=alternar(s,'a19');
 assert.equal(man.length,14);
 const s2=seleccion(ANS,[],{},man);
 assert.equal(s2.modo,'manual');
 assert.ok(!s2.ans.some(a=>a.id==='a19'));
 const s3=seleccion(ANS,[],{},alternar(s,'a0'));
 assert.equal(s3.ans.length,16);
 // con filtros, la elección a mano solo cuenta dentro de lo filtrado; sin coincidencias vuelve a «últimos»
 assert.equal(seleccion(ANS,[],{comp:'Liga'},['a2']).modo,'auto');
 assert.equal(seleccion(ANS,[],{comp:'Liga'},[]).ans.length,10);
});

test('rendimiento del jugador según la selección', ()=>{
 S.players=seedPlayers();
 const lung=S.players.find(p=>p.name==='Silviu Lung');
 assert.equal(perfOf(lung,ANS).length,20);
 const s=seleccion(ANS,[],{},[]);
 assert.equal(perfOf(lung,s.ans).length,15);
 const f=tablaPlantel(S.players,s.ans).find(x=>x.p===lung);
 assert.equal(f.pj,15);
});

test('filtros y partidos elegidos se guardan entre sesiones (localStorage)', ()=>{
 const mem={};const ls={setItem:(k,v)=>{mem[k]=v},getItem:k=>mem[k]??null};
 U.fil={...U.fil,comp:'Liga',rival:'Yerber'};U.sel=['a1','a2'];
 guardarVista(ls);
 assert.ok(mem[CLAVE_VISTA]);
 U.fil={};U.sel=[];
 cargarVista(ls);
 assert.equal(U.fil.comp,'Liga');assert.equal(U.fil.rival,'Yerber');assert.equal(U.fil.tier,'');
 assert.deepEqual(U.sel,['a1','a2']);
 // datos dañados o ajenos no rompen la app
 mem[CLAVE_VISTA]='{no es json';cargarVista(ls);assert.deepEqual(U.sel,[]);assert.equal(U.fil.comp,'');
 assert.deepEqual(limpiarVista({fil:{comp:5,otra:'x'},sel:['a',3]}),{fil:{comp:'',tier:'',rival:'',tac:'',desde:'',hasta:''},sel:['a']});
 cargarVista(null);assert.deepEqual(U.sel,[]);
});
