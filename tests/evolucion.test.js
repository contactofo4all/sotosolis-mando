// Evolución de los jugadores en el tiempo (Partidos → Por jugador).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {S} from '../js/estado.js';
import {seedAnalysis,seedPlayers} from '../js/datos.js';
import {evolucion} from '../js/historial-jugador.js';

function partidos(n){
 const base=seedAnalysis();
 return Array.from({length:n},(_,i)=>{const c=JSON.parse(JSON.stringify(base));c.id='e'+i;c.date='2026-11-'+String(i+1).padStart(2,'0');return c});
}

test('columnas del más antiguo al más reciente, máximo 8', ()=>{
 S.players=seedPlayers();S.set.tacticas=[];
 const ans=partidos(10),ev=evolucion(S.players,[...ans].reverse());
 assert.equal(ev.total,10);
 assert.deepEqual(ev.cols.map(a=>a.id),['e2','e3','e4','e5','e6','e7','e8','e9']);
 const lung=ev.filas.find(f=>/Lung/.test(f.p.name));
 assert.equal(lung.notas.length,8);assert.ok(lung.notas.every(x=>x&&x.n===9.4));
 assert.equal(lung.tend.dir,'estable');
 assert.equal(ev.sube.length,0);assert.equal(ev.baja.length,0);
});

test('detecta al jugador en alza y deja «·» donde no jugó', ()=>{
 S.players=seedPlayers();S.set.tacticas=[];
 const ans=partidos(5);
 // Walters marca 2 goles en los 3 últimos partidos
 for(const a of ans.slice(2)){const st=a.teams[a.mine].players.find(p=>/Walters/.test(p.name));st.gs+=2}
 // Lewicki no juega el primero
 const lw=ans[0].teams[ans[0].mine].players.find(p=>/Lewicki/.test(p.name));lw.min=0;
 const ev=evolucion(S.players,ans);
 assert.ok(ev.sube.some(f=>/Walters/.test(f.p.name)));
 const fila=ev.filas.find(f=>/Lewicki/.test(f.p.name));
 assert.equal(fila.notas[0],null);assert.equal(fila.pj,4);
 // ordenadas por el promedio de los últimos 3
 for(let i=1;i<ev.filas.length;i++)assert.ok((ev.filas[i-1].ult3??-1)>=(ev.filas[i].ult3??-1));
});
