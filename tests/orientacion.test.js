// XML del partido con los jugadores de campo invertidos (partido de Copa vs Hungarian Olympic, dic. 2026).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {S} from '../js/estado.js';
import {SEED_RAW,TACTICAS_INICIALES} from '../js/datos.js';
import {parseTacXML} from '../js/parsers.js';
import {crearTactica,identificar,orientar,voltear} from '../js/tacticas-lib.js';

const XML=fs.readFileSync(new URL('./helpers/xml-invertido.xml',import.meta.url),'utf8');
const preparar=()=>{S.set.tacticas=TACTICAS_INICIALES.map(t=>crearTactica(t.name,t.xml))};

test('XML invertido: se voltea y se reconoce MATANZA', ()=>{
 preparar();
 const t=parseTacXML(XML);assert.equal(t.formation,'3-1-2-4');
 const o=orientar(t);assert.equal(o.invertida,true);
 const m=identificar(o);assert.equal(m.t.name,'MATANZA');assert.ok(m.ok);
 assert.equal(o.pos.find(p=>p.pos==='goalie').y,315);
});

test('sin tácticas guardadas: se voltea por tener más delanteros que defensas', ()=>{
 S.set.tacticas=[];
 const o=orientar(parseTacXML(XML));assert.equal(o.invertida,true);
 const def=o.pos.filter(p=>p.pos!=='goalie'&&p.y>=200).length;assert.equal(def,4);
});

test('el partido de ejemplo no se voltea', ()=>{
 preparar();
 for(const k of ['hx','ax'])assert.equal(orientar(parseTacXML(SEED_RAW[k])).invertida,false);
 S.set.tacticas=[];
 for(const k of ['hx','ax'])assert.equal(orientar(parseTacXML(SEED_RAW[k])).invertida,false);
});

test('una táctica creada desde el XML invertido queda volteada', ()=>{
 const t=crearTactica('Prueba',XML,'mia',326),o=voltear(parseTacXML(XML),326);
 assert.deepEqual(t.pos.map(p=>p.y),o.pos.map(p=>p.y));
});

test('análisis guardado antes de la corrección: su táctica genérica se voltea y se une con MATANZA', async ()=>{
 const {seedAnalysis,seedPlayers}=await import('../js/datos.js');
 const {applyRaw}=await import('../js/parsers.js');
 const {registrarAnalisis,reorientarAnalisis}=await import('../js/auto-historial.js');
 preparar();S.players=seedPlayers();S.matches=[];
 const an=seedAnalysis();an.id='hu';an.date='2026-12-22';delete an.hist;
 // Como quedó guardado antes: XML de SOTOSOLIS sin voltear y táctica genérica creada con esa forma
 an.raw={...an.raw,ax:XML};an.tac={home:parseTacXML(an.raw.hx),away:parseTacXML(XML)};
 an.tac.away.invertida=false;S.analyses=[an];
 const tGen=crearTactica('Propia 3-1-2-4',XML,'mia');tGen.auto=true;S.set.tacticas.push(tGen);
 S.matches=[{id:'h-hu',anaId:'hu',date:an.date,rival:an.teams[0].name,tid:tGen.id,tname:tGen.name,gf:2,gc:1}];
 const n=reorientarAnalisis();
 assert.equal(n,1);
 assert.equal(an.tac.away.invertida,true);
 assert.ok(!S.set.tacticas.some(t=>t.id===tGen.id),'la genérica se unió');
 const mat=S.set.tacticas.find(t=>t.name==='MATANZA');assert.equal(S.matches[0].tid,mat.id);assert.equal(S.matches[0].tname,'MATANZA');
 void applyRaw;void registrarAnalisis;
});
