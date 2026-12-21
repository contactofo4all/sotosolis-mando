// «Mis tácticas»: identificación de la táctica de un XML por la ubicación de los jugadores.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SEED_RAW,TACTICAS_INICIALES} from '../js/datos.js';
import {parseTacXML} from '../js/parsers.js';
import {distanciaMedia,identificar,nombreTactica,crearTactica,variantes,textoRegla} from '../js/tacticas-lib.js';

const loc=parseTacXML(SEED_RAW.hx),vis=parseTacXML(SEED_RAW.ax);
const lib=[crearTactica('LOCAL',SEED_RAW.hx),crearTactica('VISITA',SEED_RAW.ax)];

test('la misma táctica tiene distancia 0 y se reconoce por su nombre', ()=>{
 const m=identificar(loc,lib);
 assert.equal(m.t.name,'LOCAL');assert.equal(m.d,0);assert.equal(m.ok,true);
 assert.equal(nombreTactica(vis,lib),'VISITA (4-3-3)');
});

test('el orden de los jugadores en el XML no importa', ()=>{
 const rev={...vis,pos:[...vis.pos].reverse()};
 assert.equal(identificar(rev,lib).t.name,'VISITA');
});

test('la táctica reflejada (izquierda ↔ derecha) se reconoce y se indica', ()=>{
 const esp={...loc,pos:loc.pos.map(p=>({...p,x:210-p.x}))};
 const m=identificar(esp,[lib[0]]);
 assert.equal(m.ok,true);assert.equal(m.d,0);
});

test('una táctica distinta no se reconoce: queda solo la formación', ()=>{
 const otra={...loc,pos:loc.pos.map(p=>p.pos==='goalie'?p:{...p,y:p.y-60})};
 assert.equal(identificar(otra,[lib[0]]).ok,false);
 assert.equal(nombreTactica(loc,[]),'4-1-3-2');
});

test('asignación óptima: no depende del orden y es exacta', ()=>{
 const a=[{x:0,y:0},{x:10,y:0}],b=[{x:10,y:1},{x:0,y:1}];
 assert.equal(distanciaMedia(a,b),1);
 assert.equal(distanciaMedia(a,[{x:0,y:0}]),Infinity);
});

test('crear táctica exige nombre y un XML válido', ()=>{
 assert.throws(()=>crearTactica('',SEED_RAW.hx),/nombre/);
 assert.throws(()=>crearTactica('X',''),/XML/);
 assert.throws(()=>crearTactica('X','<a/>'),/SoccerTactics/);
});

const mias=TACTICAS_INICIALES.map(t=>crearTactica(t.name,t.xml));
const [panal,t532]=mias;

test('tácticas del usuario: formación por zonas igual a la que muestra ManagerZone', ()=>{
 assert.equal(panal.formation,'3-4-3');
 assert.equal(t532.formation,'5-3-2');
 assert.deepEqual(panal.estilo,{tactics:'shortpass',playstyle:'offensive',aggression:'normal'});
 assert.equal(panal.reglas.length,5);assert.equal(t532.reglas.length,6);
});

test('PANAL tiene alternativas 1 y 2 distintas de la inicial', ()=>{
 assert.deepEqual(variantes(panal).map(v=>v.i),[0,1,2]);
});

const conVar=(t,k)=>({ok:true,formation:'x',pos:t.pos.map(p=>({pos:p.pos,x:p['x'+k],y:p['y'+k]}))});
const por=n=>mias.find(t=>t.name===n);

test('las 7 tácticas del usuario son distintas y su formación coincide con ManagerZone', ()=>{
 assert.deepEqual(mias.map(t=>t.name+' '+t.formation),['PANAL 3-4-3','5-3-2 5-3-2','CABILDO 5-4-1','SUECA 4-3-3','ANTI SUECA 4-3-3','MATANZA 5-3-2','LADEADA 4-4-2']);
 for(const t of mias){const m=identificar(conVar(t,''),mias);assert.equal(m.t.name,t.name);assert.equal(m.variante,0);assert.equal(m.d,0)}
});

test('una alternativa igual a otra táctica se nombra por esa táctica (gana la inicial)', ()=>{
 const a1=identificar(conVar(panal,'1'),mias),a2=identificar(conVar(panal,'2'),mias);
 assert.deepEqual([a1.t.name,a1.variante],['SUECA',0]);
 assert.deepEqual([a2.t.name,a2.variante],['MATANZA',0]);
});

test('una alternativa propia se reconoce como alternativa', ()=>{
 const m=identificar(conVar(por('CABILDO'),'2'),mias);
 assert.deepEqual([m.t.name,m.variante,m.d],['CABILDO',2,0]);
 assert.match(nombreTactica(conVar(por('CABILDO'),'2'),mias),/^CABILDO · alternativa 2 \(/);
});

test('partido de ejemplo: SOTOSOLIS jugó SUECA; el rival no coincide con ninguna', ()=>{
 assert.equal(identificar(vis,mias).t.name,'SUECA');assert.equal(identificar(vis,mias).d,0);
 assert.equal(identificar(loc,mias).ok,false);
});

test('reglas en texto', ()=>{
 const r=textoRegla(panal.reglas[0]);
 assert.equal(r.cuando,'desde el minuto 45, perdiendo por 1 o más');
 assert.equal(r.accion,'pasa a la alternativa 2; juega pases cortos, ofensivo, normal');
 const c=textoRegla(panal.reglas[2],pid=>pid==='222803686'?'Kandal':null);
 assert.equal(c.accion,'cambio: sale Kandal, entra pid 224247383');
});

test('reglas con lesión o expulsión', ()=>{
 const r=textoRegla(por('CABILDO').reglas.find(x=>x.name==='DEF LESIONADO'));
 assert.equal(r.cuando,'si un defensa se lesiona');
 assert.equal(r.accion,'cambio: sale ese jugador, entra pid 227133772');
 assert.equal(textoRegla(por('SUECA').reglas.find(x=>x.name==='DEF EXPULSADO')).cuando,'si un defensa es expulsado');
});
