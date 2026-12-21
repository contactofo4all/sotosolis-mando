/* Sincronización automática entre equipos a través del script del usuario en Google Drive (ver sync-script.js).
   - Cada cambio guardado marca «pendiente» y se sube a los pocos segundos.
   - Al abrir la app o volver a ella, si la nube tiene una revisión más nueva se descarga.
   - Si hay cambios en los dos lados, no se sobrescribe nada: se pregunta al usuario (conflicto).
   La configuración del equipo (dirección, clave, revisión conocida) se guarda en localStorage, no en el respaldo. */
import {backup,aplicarRespaldo,alCambiar} from './almacen.js';

const CFG_KEY='sotosolis-sync';
const PEND_KEY='sotosolis-sync-clave';
const URL_RE=/^https:\/\/script\.google\.com\/(?:a\/[^/?#]+\/)?macros\/s\/[\w-]+\/exec$/;
const ESPERA=4000, REINTENTO=60000;

/* ---------- Configuración ---------- */
function leerCfg(){try{const c=JSON.parse(localStorage.getItem(CFG_KEY));return c&&URL_RE.test(c.url)&&c.key?c:null}catch(e){return null}}
function guardarCfg(c){try{if(c)localStorage.setItem(CFG_KEY,JSON.stringify(c));else localStorage.removeItem(CFG_KEY)}catch(e){}}
function nuevaClave(){
 const a=new Uint8Array(18);crypto.getRandomValues(a);
 return btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
/* La clave que va en el código copiado se conserva hasta conectar, para que coincidan. */
function clavePendiente(){
 try{let k=localStorage.getItem(PEND_KEY);if(!k){k=nuevaClave();localStorage.setItem(PEND_KEY,k)}return k}catch(e){return nuevaClave()}
}
const urlValida=u=>URL_RE.test(String(u||'').trim());
const nombreEquipo=()=>{const ua=typeof navigator!=='undefined'?navigator.userAgent:'';return /iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/Mac/.test(ua)?'Mac':'PC'};

/* Enlace para conectar otro equipo: la dirección de la app con ?enlace=… (incluye la clave). */
const b64u=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const deB64u=s=>decodeURIComponent(escape(atob(String(s).replace(/-/g,'+').replace(/_/g,'/'))));
function crearEnlace(base,cfg){return base+'?enlace='+b64u(JSON.stringify({u:cfg.url,k:cfg.key}))}
function leerEnlace(param){
 try{const o=JSON.parse(deB64u(param));return urlValida(o.u)&&typeof o.k==='string'&&o.k.length>=16?{url:o.u,key:o.k}:null}catch(e){return null}
}

/* ---------- Decisión ---------- */
/* remoteRev: revisión de la nube; cfg.rev: última revisión que este equipo conoce; cfg.dirty: cambios sin subir. */
function decidir(remoteRev,cfg){
 if(remoteRev===cfg.rev)return cfg.dirty?'subir':'nada';
 if(remoteRev>cfg.rev)return cfg.dirty||!cfg.rev?'conflicto':'bajar';
 return 'subir'; /* la nube tiene menos revisiones (script reinstalado): se vuelve a subir */
}

/* ---------- Comunicación con el script ---------- */
async function llamar(cfg,op,extra,fetchFn){
 const f=fetchFn||fetch;let r;
 if(op==='put')r=await f(cfg.url,{method:'POST',body:JSON.stringify({k:cfg.key,op,...extra}),redirect:'follow'});
 else r=await f(cfg.url+'?op='+op+'&k='+encodeURIComponent(cfg.key)+'&_='+Date.now(),{redirect:'follow'});
 if(!r.ok)throw new Error('http '+r.status);
 let j;try{j=await r.json()}catch(e){throw new Error('respuesta')}
 if(j&&j.error==='clave')throw new Error('clave');
 if(!j||(j.ok!==true&&!j.conflict))throw new Error('respuesta');
 return j;
}

/* ---------- Orquestación ---------- */
const H={toast:()=>{},render:()=>{},conflicto:()=>{},estado:()=>{}};
let cfg=null,timer=null,ocupado=false,otraVez=false,enConflicto=false,avisoError=false,fetchFn=null;
let est={tipo:'off',txt:'Sin configurar'};

function setEstado(tipo,txt){est={tipo,txt};H.estado(est)}
function estado(){return est}
function config(){return cfg}
function programar(ms){clearTimeout(timer);timer=setTimeout(()=>sincronizar(),ms==null?ESPERA:ms)}

function iniciar(hooks,opts){
 Object.assign(H,hooks||{});fetchFn=opts&&opts.fetch||null;
 cfg=leerCfg();
 alCambiar(()=>{if(!cfg)return;cfg.dirty=true;guardarCfg(cfg);setEstado('pend','Cambios pendientes de subir');if(!enConflicto)programar()});
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&cfg&&!enConflicto)sincronizar()});
 if(typeof addEventListener==='function')addEventListener('online',()=>{if(cfg&&!enConflicto)sincronizar()});
 if(cfg){setEstado(cfg.dirty?'pend':'ok',cfg.dirty?'Cambios pendientes de subir':'Conectado');return sincronizar()}
 return Promise.resolve();
}

async function sincronizar(){
 if(!cfg||enConflicto)return;
 if(ocupado){otraVez=true;return}
 ocupado=true;clearTimeout(timer);
 try{
  setEstado('sync','Sincronizando…');
  const info=await llamar(cfg,'info',null,fetchFn);
  const d=decidir(info.rev,cfg);
  if(d==='bajar')await bajar();
  else if(d==='subir')await subir(false);
  else if(d==='conflicto'){pedirDecision(info);return}
  if(!enConflicto)listo();
 }catch(e){fallo(e)}
 finally{ocupado=false;if(otraVez&&!enConflicto){otraVez=false;programar()}}
}
function listo(){
 avisoError=false;
 setEstado(cfg.dirty?'pend':'ok',cfg.dirty?'Cambios pendientes de subir':'Sincronizado'+(cfg.last?' · '+fechaCorta(cfg.last):''));
}
function fallo(e){
 const clave=e&&e.message==='clave';
 setEstado('err',clave?'La clave no coincide con el script de Google. Vuelve a conectar este equipo.':'Sin conexión con Google Drive: se reintentará.');
 if(!avisoError){avisoError=true;H.toast(clave?'Sincronización: la clave no coincide':'No se pudo sincronizar con Google Drive. Se reintentará.')}
 if(!clave)programar(REINTENTO);
}
async function subir(force){
 const data=backup();cfg.dirty=false;
 let r;
 try{r=await llamar(cfg,'put',{base:cfg.rev,force:!!force,device:cfg.device||'',data},fetchFn)}
 catch(e){cfg.dirty=true;guardarCfg(cfg);throw e}
 if(r.conflict){cfg.dirty=true;guardarCfg(cfg);pedirDecision(r);return}
 cfg.rev=r.rev;cfg.last=r.updated;guardarCfg(cfg);
}
async function bajar(){
 const r=await llamar(cfg,'get',null,fetchFn);
 if(cfg.dirty){pedirDecision(r);return}
 if(r.data){aplicarRespaldo(JSON.parse(r.data),{silencioso:true});H.render();H.toast('Datos actualizados desde Google Drive')}
 cfg.rev=r.rev;cfg.last=r.updated;guardarCfg(cfg);
}
function pedirDecision(info){
 enConflicto=true;
 setEstado('conf','Hay que elegir qué datos conservar');
 H.conflicto({rev:info.rev,updated:info.updated,device:info.device,primera:!cfg.rev});
}
/* El usuario eligió: 'nube' descarta los cambios de este equipo; 'local' sobrescribe la nube. */
async function resolver(opcion){
 if(!cfg)return;
 enConflicto=false;ocupado=true;
 try{
  setEstado('sync','Sincronizando…');
  if(opcion==='nube'){cfg.dirty=false;guardarCfg(cfg);await bajar()}
  else{cfg.dirty=true;await subir(true)}
  if(!enConflicto)listo();
 }catch(e){fallo(e)}
 finally{ocupado=false}
}

/* Conecta este equipo. Devuelve un texto de error o '' si quedó conectado. */
async function conectar(url,key,device){
 url=String(url||'').trim();
 if(!urlValida(url))return 'La dirección debe ser la «URL de la aplicación web» de Google, que termina en /exec.';
 const nuevo={url,key,rev:0,dirty:false,device:device||nombreEquipo(),last:null};
 let info;
 try{info=await llamar(nuevo,'info',null,fetchFn)}
 catch(e){return e.message==='clave'?'El script no reconoce la clave. Copia de nuevo el código, reemplázalo en Google y vuelve a implementarlo.':'No se pudo conectar con el script. Revisa que esté implementado como «Aplicación web» con acceso para «Cualquier usuario».'}
 cfg=nuevo;guardarCfg(cfg);enConflicto=false;
 try{localStorage.removeItem(PEND_KEY)}catch(e){}
 if(info.rev>0)pedirDecision(info);
 else{cfg.dirty=true;await sincronizar()}
 return '';
}
function desconectar(){clearTimeout(timer);cfg=null;enConflicto=false;guardarCfg(null);setEstado('off','Sin configurar')}
function renombrar(nombre){if(!cfg)return;cfg.device=String(nombre||'').trim().slice(0,40)||nombreEquipo();guardarCfg(cfg)}

function fechaCorta(iso){
 const d=new Date(iso);if(isNaN(d))return '';const p=n=>String(n).padStart(2,'0');
 return p(d.getDate())+'-'+p(d.getMonth()+1)+' '+p(d.getHours())+':'+p(d.getMinutes());
}

export {CFG_KEY,leerCfg,guardarCfg,nuevaClave,clavePendiente,urlValida,nombreEquipo,crearEnlace,leerEnlace,decidir,llamar,
 iniciar,sincronizar,resolver,conectar,desconectar,renombrar,estado,config,fechaCorta};
