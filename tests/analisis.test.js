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

test('Nota SS: valores actuales (cambiar solo si se recalibra la fórmula con autorización)', ()=>{
 const ctx=anaCtx(an,1);
 const n=an.teams[1].players.filter(s=>s.min).map(s=>[s.name,nota(s,ctx)]);
 assert.deepEqual(n,[['S. Lung',9.8],['N. Șora',6.6],['T. Van Bever',4.9],['F. Hernández',10],['K. Kandal',6.2],['E. Mancini',8.5],['A. Marchesani',7.5],['F. Festuccia',6.6],['C. Rhodes',4.5],['C. Alberto Fierro',10],['D. Bran',5.5],['E. Lewicki',5.7],['R. Walters',5.6]]);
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
