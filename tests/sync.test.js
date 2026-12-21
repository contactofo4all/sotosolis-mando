// Sincronización con Google Drive: script de Google, decisiones y flujo completo en un equipo.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motorGoogle} from './helpers/google.js';

// localStorage en memoria (en Node no existe)
const mem={};
globalThis.localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]}};

const {codigoScript}=await import('../js/sync-script.js');
const sync=await import('../js/sync.js');
const {S}=await import('../js/estado.js');
const {seedPlayers}=await import('../js/datos.js');
const {save}=await import('../js/almacen.js');

const URL_OK='https://script.google.com/macros/s/AKfycbTEST_123-abc/exec';
const CLAVE='clave-de-prueba-0123456789';

test('decidir: qué hacer según la revisión de la nube y los cambios locales', ()=>{
 const d=(r,rev,dirty)=>sync.decidir(r,{rev,dirty});
 assert.equal(d(3,3,false),'nada');
 assert.equal(d(3,3,true),'subir');
 assert.equal(d(4,3,false),'bajar');
 assert.equal(d(4,3,true),'conflicto');
 assert.equal(d(2,0,false),'conflicto'); // equipo nuevo y la nube ya tiene datos: se pregunta
 assert.equal(d(1,5,false),'subir');    // script reinstalado
});

test('direcciones y enlaces de conexión', ()=>{
 assert.ok(sync.urlValida(URL_OK));
 assert.ok(sync.urlValida('https://script.google.com/a/midominio.cl/macros/s/AKfy_x-1/exec'));
 for(const u of ['','http://script.google.com/macros/s/x/exec','https://script.google.com/macros/s/x/dev','https://evil.com/macros/s/x/exec','https://script.google.com/macros/s/x/exec?a=1'])assert.equal(sync.urlValida(u),false,u);
 const en=sync.crearEnlace('https://contactofo4all.github.io/sotosolis-mando/',{url:URL_OK,key:CLAVE});
 assert.deepEqual(sync.leerEnlace(new URL(en).searchParams.get('enlace')),{url:URL_OK,key:CLAVE});
 assert.equal(sync.leerEnlace('basura'),null);
 assert.match(sync.nuevaClave(),/^[A-Za-z0-9_-]{24}$/);
});

test('código del script: incluye la clave y rechaza claves raras', ()=>{
 assert.match(codigoScript(CLAVE),/const CLAVE = 'clave-de-prueba-0123456789';/);
 assert.throws(()=>codigoScript("x'; borrar()//"));
});

test('script de Google: clave, revisiones y conflicto', async ()=>{
 const g=motorGoogle(codigoScript(CLAVE));
 const cfg={url:URL_OK,key:CLAVE};
 await assert.rejects(sync.llamar({url:URL_OK,key:'otra-clave-0000000000'},'info',null,g.fetch),/clave/);
 assert.deepEqual(await sync.llamar(cfg,'info',null,g.fetch),{ok:true,v:1,rev:0,updated:null,device:null});
 assert.equal((await sync.llamar(cfg,'get',null,g.fetch)).data,null);
 const r1=await sync.llamar(cfg,'put',{base:0,data:'{"a":1}',device:'PC casa'},g.fetch);
 assert.equal(r1.rev,1);assert.equal(r1.device,'PC casa');
 const c=await sync.llamar(cfg,'put',{base:0,data:'{"a":2}'},g.fetch);
 assert.equal(c.conflict,true);assert.equal(c.rev,1);
 assert.equal((await sync.llamar(cfg,'get',null,g.fetch)).data,'{"a":1}');
 const f=await sync.llamar(cfg,'put',{base:0,force:true,data:'{"a":3}'},g.fetch);
 assert.equal(f.rev,2);
 assert.equal((await sync.llamar(cfg,'get',null,g.fetch)).data,'{"a":3}');
 assert.equal(Object.keys(g.files).length,1);
});

test('flujo en un equipo: conectar, subir, bajar cambios de otro equipo y conflicto', async ()=>{
 const g=motorGoogle(codigoScript(CLAVE));
 const avisos={toast:[],conf:[],render:0};
 S.players=seedPlayers();S.matches=[];S.analyses=[];
 await sync.iniciar({toast:m=>avisos.toast.push(m),render:()=>avisos.render++,conflicto:i=>avisos.conf.push(i)},{fetch:g.fetch});
 assert.equal(sync.config(),null);

 // 1) Conectar: la nube está vacía, se suben los datos del equipo
 assert.match(await sync.conectar('https://script.google.com/macros/s/x/dev',CLAVE),/termina en \/exec/);
 assert.match(await sync.conectar(URL_OK,'otra-clave-0000000000'),/no reconoce la clave/);
 assert.equal(await sync.conectar(URL_OK,CLAVE,'PC casa'),'');
 assert.equal(sync.config().rev,1);assert.equal(sync.config().dirty,false);
 const nube=JSON.parse(g.files.f1.content);
 assert.equal(nube.app,'sotosolis-mando');assert.equal(nube.v,1);assert.equal(nube.players.length,53);

 // 2) Otro equipo sube un partido: este equipo lo descarga
 const otro={...nube,matches:[{id:'m1',rival:'Rival de otro PC',gf:1,gc:0}]};
 await sync.llamar({url:URL_OK,key:CLAVE},'put',{base:1,data:JSON.stringify(otro),device:'PC oficina'},g.fetch);
 await sync.sincronizar();
 assert.deepEqual(S.matches.map(m=>m.rival),['Rival de otro PC']);
 assert.equal(sync.config().rev,2);
 assert.ok(avisos.toast.includes('Datos actualizados desde Google Drive'));

 // 3) Un cambio local queda pendiente y se sube
 S.matches.push({id:'m2',rival:'Rival local',gf:0,gc:0});save('matches');
 assert.equal(sync.config().dirty,true);
 await sync.sincronizar();
 assert.equal(sync.config().rev,3);assert.equal(sync.config().dirty,false);
 assert.equal(JSON.parse(g.files.f1.content).matches.length,2);

 // 4) Cambios en los dos lados: no se sobrescribe nada y se pregunta
 await sync.llamar({url:URL_OK,key:CLAVE},'put',{base:3,data:JSON.stringify({...otro,matches:[{id:'x',rival:'Solo en la nube'}]}),device:'PC oficina'},g.fetch);
 S.matches.push({id:'m3',rival:'Otro local'});save('matches');
 await sync.sincronizar();
 assert.equal(avisos.conf.length,1);
 assert.equal(avisos.conf[0].device,'PC oficina');
 assert.equal(sync.estado().tipo,'conf');
 assert.equal(JSON.parse(g.files.f1.content).matches[0].rival,'Solo en la nube');
 assert.equal(S.matches.length,3);
 await sync.sincronizar(); // en pausa mientras no se elija
 assert.equal(avisos.conf.length,1);

 // 5) Elegir «nube»: se descartan los cambios locales
 await sync.resolver('nube');
 assert.deepEqual(S.matches.map(m=>m.rival),['Solo en la nube']);
 assert.equal(sync.config().rev,4);assert.equal(sync.estado().tipo,'ok');

 // 6) Nuevo conflicto y elegir «local»: se sobrescribe la nube
 await sync.llamar({url:URL_OK,key:CLAVE},'put',{base:4,data:JSON.stringify({...otro,matches:[]}),device:'PC oficina'},g.fetch);
 S.matches.push({id:'m4',rival:'Gana el local'});save('matches');
 await sync.sincronizar();
 assert.equal(avisos.conf.length,2);
 await sync.resolver('local');
 assert.deepEqual(JSON.parse(g.files.f1.content).matches.map(m=>m.rival),['Solo en la nube','Gana el local']);
 assert.equal(sync.config().rev,6);

 // 7) Desconectar borra solo la configuración del equipo
 sync.desconectar();
 assert.equal(sync.config(),null);assert.equal(mem['sotosolis-sync'],undefined);
 assert.equal(S.matches.length,2);
});

test('si Google no responde, los cambios quedan pendientes', async ()=>{
 const caido=async()=>{throw new Error('red')};
 const g=motorGoogle(codigoScript(CLAVE));
 await sync.iniciar({},{fetch:g.fetch});
 await sync.conectar(URL_OK,CLAVE,'PC');
 await sync.iniciar({toast:()=>{}},{fetch:caido});
 S.matches.push({id:'z'});save('matches');
 await sync.sincronizar();
 assert.equal(sync.estado().tipo,'err');
 assert.equal(sync.config().dirty,true);
 sync.desconectar();
});
