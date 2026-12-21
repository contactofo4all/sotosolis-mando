// Análisis del partido de ejemplo: resistencia en los cambios y Nota SS (cálculo estimado).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedPlayers,seedAnalysis,CT_ATT,CT_DEF} from '../js/datos.js';
import {S} from '../js/estado.js';
import {nota,anaCtx,tags,alerts,agg} from '../js/analisis.js';
import {wear} from '../js/modelo.js';

S.players=seedPlayers();
const an=seedAnalysis();

test('partido de ejemplo: SOTOSOLIS es el visitante (mine = 1)', ()=>{
 assert.equal(an.mine,1);
 assert.equal(an.teams[an.mine].name,'SOTOSOLIS F.C');
 const ctx=anaCtx(an,1);
 assert.equal(ctx.gc,1);assert.equal(ctx.dur,92);assert.equal(ctx.oppSaves,16);
});

test('cambios al 86\': Marchesani y Festuccia, Res 7 → −2 pelotitas', ()=>{
 const subs=an.ev.away.filter(e=>e.type==='Sub');
 const r=subs.map(e=>{const p=S.players.find(q=>q.num===e.out.num&&q.name===e.out.name);return [e.out.name,p.s.res,wear(p.s.res,e.min)]});
 assert.deepEqual(r,[['Amos Marchesani',7,2],['Francesco Festuccia',7,2]]);
});

test('atajadas por eventos coinciden con Par', ()=>{
 const par=t=>an.teams[t].players.find(p=>p.po==='Ar').par;
 assert.equal(an.ev.home.filter(e=>e.type==='Save').length,par(0));
 assert.equal(an.ev.away.filter(e=>e.type==='Save').length,par(1));
});

test('Nota SS: valores de la fórmula recalibrada (diciembre de 2026, autorizada por el usuario)', ()=>{
 const ctx=anaCtx(an,1);
 const n=an.teams[1].players.filter(s=>s.min).map(s=>[s.name,nota(s,ctx)]);
 assert.deepEqual(n,[['S. Lung',9.4],['N. Șora',6.7],['T. Van Bever',6.5],['F. Hernández',9.8],['K. Kandal',7],['E. Mancini',9.4],['A. Marchesani',8.8],['F. Festuccia',7.5],['C. Rhodes',7.4],['C. Alberto Fierro',9.7],['D. Bran',7.3],['E. Lewicki',6.4],['R. Walters',6.2]]);
});

test('Nota SS: reglas de la recalibración', ()=>{
 const ctx={gf:1,gc:1,dur:90,ev:[],oev:[]};
 const base={num:5,name:'X',po:'Me',min:90,gs:0,a:0,dis:0,dg:0,ec:0,pas:0,pase:0,pasf:0,pasp:0,int:0,ent:0,ente:0,entf:0,ta:0,tr:0,par:0};
 // base 6 para todos: un mediocampista sin acciones en un empate y sin goles recibidos queda en 6 menos lo recibido
 assert.equal(nota(base,{...ctx,gc:0,gf:0}),6);
 // 4 pases con 25 %: el ajuste se topa en −1 y pesa 4/15 → −0,27 (antes −2,67); el pase bueno suma 0,04
 assert.equal(nota({...base,pas:4,pase:1,pasp:25},{...ctx,gc:0,gf:0}),5.8);
 // gol en contra: −1,5
 assert.equal(nota({...base,ec:1},{...ctx,gc:0,gf:0}),4.5);
 // valla invicta del defensa (60' o más) y del arquero
 assert.equal(nota({...base,po:'De'},{...ctx,gc:0,gf:0}),6.4);
 assert.equal(nota({...base,po:'Ar'},{...ctx,gc:0,gf:0}),6.7);
 // un gol de un suplente vale completo; sus acciones pesan según los minutos
 assert.equal(nota({...base,min:10,gs:1},{...ctx,gc:0,gf:0}),7.5);
 // goles recibidos en cancha según los eventos: el que entró después del gol no lo carga
 const ev={...ctx,gc:1,gf:1,oev:[{min:20,type:'Goal'}],ev:[{min:70,type:'Sub',num:5,name:'X',out:{num:9,name:'Y'}}]};
 assert.equal(nota({...base,po:'De',min:20},ev),6);
 assert.equal(nota({...base,po:'De',num:9,name:'Y',min:70},ev),5.7);
 // sobre 8,5 cada punto vale la mitad: 6 + 0,6 + 4,5 + 0,2 = 11,3 → 8,5 + 2,8 / 2 = 9,9
 assert.equal(nota({...base,po:'At',gs:3,dis:3,dg:3},{...ctx,gc:0,gf:3}),9.9);
});

test('Nota SS: sin minutos no hay nota y siempre queda entre 0 y 10', ()=>{
 const ctx=anaCtx(an,1);
 assert.equal(nota({...an.teams[1].players[0],min:0},ctx),null);
 for(const t of [0,1])for(const s of an.teams[t].players.filter(x=>x.min)){const v=nota(s,anaCtx(an,t));assert.ok(v>=0&&v<=10,s.name)}
});

// La tabla de MZ registra 82 min para Marchesani, aunque el evento marca su cambio al 86'.
test('etiquetas y alertas del partido', ()=>{
 const st=n=>an.teams[1].players.find(p=>p.name===n);
 assert.ok(tags(st('C. Alberto Fierro')).some(t=>t[0]==='Finalizador letal'));
 assert.ok(tags(st('S. Lung')).some(t=>t[0]==='Arquero salvador'));
 assert.ok(alerts(st('A. Marchesani'),anaCtx(an,1)).includes("Relevado al 82'"));
 assert.equal(agg(an.teams[1]).gs,2);
});

test('contratácticas: 9 ofensivas y 9 defensivas', ()=>{
 assert.equal(CT_ATT.length,9);assert.equal(CT_DEF.length,9);
 for(const c of [...CT_ATT,...CT_DEF])for(const [t,x,y] of c.p){assert.ok(t==='o'||t==='x');assert.ok(x>=0&&x<=100&&y>=0&&y<=100)}
});
