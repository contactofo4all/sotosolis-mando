// Registro automático del análisis en el historial y tácticas con nombre genérico.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {S} from '../js/estado.js';
import {SEED_RAW,TACTICAS_INICIALES,seedAnalysis,seedPlayers} from '../js/datos.js';
import {applyRaw} from '../js/parsers.js';
import {crearTactica,identificar} from '../js/tacticas-lib.js';
import {asignarTactica,nombreGenerico,pendientes,registrarAnalisis,renombrarTactica,unirTacticas} from '../js/auto-historial.js';
import {miTac,suTac,tacticasRivales} from '../js/historial-tacticas.js';

function preparar(){
 S.players=seedPlayers();S.matches=[];
 const an=seedAnalysis();if(!an.raw)applyRaw(an,SEED_RAW);delete an.hist;
 S.analyses=[an];
 S.set.tacticas=TACTICAS_INICIALES.map(t=>crearTactica(t.name,t.xml));
 return an;
}

test('nombre genérico sin repetir', ()=>{
 const lib=[{name:'Rival 4-4-2'},{name:'Rival 4-4-2 (2)'}];
 assert.equal(nombreGenerico('rival','4-4-2',lib),'Rival 4-4-2 (3)');
 assert.equal(nombreGenerico('mia','3-4-3',lib),'Propia 3-4-3');
});

test('el análisis se registra solo en el historial, con la táctica rival nueva guardada', ()=>{
 const an=preparar();
 assert.equal(pendientes().length,1);
 const r=registrarAnalisis(an);
 assert.equal(S.matches.length,1);
 const m=r.match;
 assert.equal(m.anaId,an.id);
 assert.equal(m.gf,2);assert.equal(m.gc,1);
 assert.equal(m.tier,'');// el nivel no se deduce
 assert.equal(miTac(m),'SUECA');
 assert.equal(r.creadas.length,1);
 assert.equal(r.creadas[0].name,'Rival 4-1-3-2');
 assert.equal(r.creadas[0].tipo,'rival');
 assert.equal(suTac(m),'Rival 4-1-3-2');
 // la próxima vez se reconoce y no se duplica nada
 assert.ok(identificar(an.tac.home).ok);
 registrarAnalisis(an);
 assert.equal(S.matches.length,1);
 assert.equal(S.set.tacticas.length,TACTICAS_INICIALES.length+1);
 assert.equal(pendientes().length,0);
});

test('«Es la misma que…»: se une a otra táctica y se reconoce en adelante', ()=>{
 const an=preparar();
 const {match,creadas}=registrarAnalisis(an);
 const mat=S.set.tacticas.find(t=>t.name==='MATANZA');
 assert.ok(unirTacticas(creadas[0].id,mat.id));
 assert.ok(!S.set.tacticas.some(t=>t.id===creadas[0].id));
 assert.equal(match.rtid,mat.id);
 assert.equal(suTac(match),'MATANZA');
 const id=identificar(an.tac.home);
 assert.equal(id.t.name,'MATANZA');assert.equal(id.d,0);
 assert.deepEqual(tacticasRivales(S.matches).map(r=>[r.k,r.pj,r.mejor.k]),[['MATANZA',1,'SUECA']]);
});

test('cambiar nombre: actualiza los partidos y no permite repetidos', ()=>{
 const an=preparar();
 const {match,creadas}=registrarAnalisis(an);
 renombrarTactica(creadas[0].id,'Yerber cerrada');
 assert.equal(suTac(match),'Yerber cerrada');
 assert.equal(match.rtac,'Yerber cerrada');
 assert.ok(!creadas[0].auto);
 assert.throws(()=>renombrarTactica(creadas[0].id,'suecа'.replace('а','a')),/Ya existe/);
});

test('táctica sin reconocer en un partido registrado a mano: «Es la misma que…» corrige el historial', ()=>{
 const an=preparar();
 S.matches=[{id:'m1',anaId:an.id,date:an.date,rival:'Yerber FC',gf:2,gc:1,rtac:'4-1-3-2'}];
 const r=registrarAnalisis(an);
 assert.equal(r.creadas.length,0);// se respeta el registro manual
 assert.ok(!identificar(an.tac.home).ok);
 const mat=S.set.tacticas.find(t=>t.name==='MATANZA');
 assert.ok(asignarTactica(an,'home',mat.id));
 assert.equal(S.matches[0].rtid,mat.id);
 assert.equal(identificar(an.tac.home).t.name,'MATANZA');
});
