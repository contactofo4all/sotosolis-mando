// El XML y los eventos se asignan al equipo correcto aunque se peguen en el lado contrario.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {S} from '../js/estado.js';
import {SEED_RAW,TACTICAS_INICIALES,seedAnalysis,seedPlayers} from '../js/datos.js';
import {crearTactica} from '../js/tacticas-lib.js';
import {ordenarCrudos} from '../js/orden-crudos.js';

function preparar(){S.players=seedPlayers();S.set.tacticas=TACTICAS_INICIALES.map(t=>crearTactica(t.name,t.xml));return seedAnalysis()}

test('partido de ejemplo bien pegado: no se cambia nada', ()=>{
 const an=preparar(),o=ordenarCrudos(SEED_RAW,an.teams,an.mine);
 assert.equal(o.xml,'ok');assert.equal(o.eventos,'ok');
 assert.deepEqual(o.raw,{...SEED_RAW});
});

test('XML y eventos pegados al revés: se corrigen (SOTOSOLIS jugó SUECA)', ()=>{
 const an=preparar(),rev={hx:SEED_RAW.ax,ax:SEED_RAW.hx,he:SEED_RAW.ae,ae:SEED_RAW.he};
 const o=ordenarCrudos(rev,an.teams,an.mine);
 assert.equal(o.xml,'invertido');assert.equal(o.eventos,'invertido');
 assert.equal(o.raw.ax,SEED_RAW.ax);assert.equal(o.raw.ae,SEED_RAW.ae);
});

test('sin tácticas propias guardadas ni eventos: no se decide', ()=>{
 const an=preparar();S.set.tacticas=[];
 const o=ordenarCrudos({hx:SEED_RAW.ax,ax:SEED_RAW.hx,he:'',ae:''},an.teams,an.mine);
 assert.equal(o.xml,'sin_dato');assert.equal(o.eventos,'sin_dato');
 assert.equal(o.raw.hx,SEED_RAW.ax);
});
