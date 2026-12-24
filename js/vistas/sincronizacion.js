/* Sincronización en la interfaz: tarjeta de Ajustes, elección de datos ante un conflicto y conexión por enlace. */
import {$,esc} from '../util.js';
import {openSheet,closeSheet,toast,render} from '../ui.js';
import {codigoScript} from '../sync-script.js';
import {iniciar,conectar,desconectar,resolver,sincronizar,renombrar,estado,config,clavePendiente,crearEnlace,leerEnlace,fechaCorta} from '../sync.js';

let ultimoConflicto=null;
const COLOR={ok:'var(--g)',pend:'var(--y)',sync:'var(--c)',err:'var(--r)',conf:'var(--o)',off:'var(--mu)'};
const estadoHTML=e=>`<span style="color:${COLOR[e.tipo]||'var(--mu)'};font-weight:600">● ${esc(e.txt)}</span>`;

function tarjetaSync(){
 const c=config();
 if(!c)return `<div class="card"><h3>Sincronización entre equipos</h3>
 <p class="note" style="margin-top:0">Guarda una copia de tus datos en tu Google Drive para verlos y editarlos desde cualquier computador o el iPhone. Los cambios se suben solos. Se configura una sola vez.</p>
 <label class="f">¿Ya la configuró en otro equipo? Pegue aquí el enlace<input id="sync_enl" type="url" inputmode="url" autocomplete="off" placeholder="https://contactofo4all.github.io/sotosolis-mando/?enlace=…"></label>
 <button class="pri" data-act="sync-connect" data-in="sync_enl" data-err="syncErr2" style="width:100%;margin-top:8px">Conectar con el enlace</button><p id="syncErr2" class="note" style="color:var(--r)"></p>
 <p class="note" style="margin-top:0">El enlace se obtiene en el otro equipo: Ajustes → «Copiar enlace para otro equipo».</p>
 <details><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--c);font-weight:600">Configurar por primera vez</summary>
 <ol style="padding-left:20px;margin:4px 0 10px;font-size:14px">
  <li>Toca «Copiar código». Incluye una clave única que protege tus datos.</li>
  <li>Abre <b>script.google.com</b> con tu cuenta de Google y toca «Nuevo proyecto». Borra el texto que aparece, pega el código y guarda (ícono de disquete).</li>
  <li>Toca «Implementar» → «Nueva implementación». En el engranaje elige «Aplicación web». En «Ejecutar como» deja «Yo» y en «Quién tiene acceso» elige «Cualquier usuario». Toca «Implementar».</li>
  <li>Autoriza el acceso. Si aparece «Google no verificó esta app», toca «Configuración avanzada» → «Ir a … (no seguro)»: el script es tuyo y solo guarda un archivo en tu Drive.</li>
  <li>Copia la «URL de la aplicación web» (termina en /exec), pégala abajo y toca «Conectar».</li>
 </ol>
 <button class="sec" data-act="sync-code" style="width:100%">Copiar código</button>
 <label class="f" style="margin-top:8px">URL de la aplicación web<input id="sync_url" type="url" inputmode="url" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec"></label>
 <button class="pri" data-act="sync-connect" style="width:100%;margin-top:8px">Conectar</button><p id="syncErr" class="note" style="color:var(--r)"></p></details></div>`;
 return `<div class="card"><h3>Sincronización entre equipos</h3>
 <p id="syncEstado" class="note" style="margin-top:0">${estadoHTML(estado())}</p>
 ${ultimoConflicto&&estado().tipo==='conf'?'<button class="pri" data-act="sync-conf" style="width:100%;margin-bottom:8px">Elegir qué datos conservar</button>':''}
 <label class="f">Nombre de este equipo<input id="sync_dev" value="${esc(c.device||'')}" maxlength="40"></label>
 <div class="g2" style="margin-top:8px"><button class="sec" data-act="sync-now">Sincronizar ahora</button><button class="sec" data-act="sync-link">Copiar enlace para otro equipo</button></div>
 <p class="note">El enlace incluye la clave de tus datos: ábrelo solo en tus equipos y no lo compartas.</p>
 <button class="dng" data-act="sync-off" style="width:100%">Desconectar este equipo</button></div>`;
}

function abrirConflicto(info){
 ultimoConflicto=info;
 const cuando=info.updated?`el ${esc(fechaCorta(info.updated))}${info.device?' desde «'+esc(info.device)+'»':''}`:'';
 const html=info.primera
  ?`<h2 style="margin:6px 0 8px">Ya hay datos en Google Drive</h2>
   <p>Hay datos guardados ${cuando}. ¿Qué datos quieres usar en este equipo?</p>
   <button class="pri" data-act="sync-nube" style="width:100%">Traer los datos de Google Drive (recomendado)</button>
   <button class="dng" data-act="sync-local" data-armar="1" style="width:100%;margin-top:8px">Reemplazar Google Drive con los datos de este equipo</button>`
  :`<h2 style="margin:6px 0 8px">Hay cambios en dos equipos</h2>
   <p>Google Drive tiene datos guardados ${cuando}, y este equipo tiene cambios que aún no se subieron. Elige cuáles conservar: los otros se descartan.</p>
   <button class="sec" data-act="exp-json" style="width:100%">Primero, exportar los datos de este equipo (.json)</button>
   <button class="pri" data-act="sync-nube" data-armar="1" style="width:100%;margin-top:8px">Usar los datos de Google Drive</button>
   <button class="dng" data-act="sync-local" data-armar="1" style="width:100%;margin-top:8px">Usar los datos de este equipo</button>`;
 openSheet(html+'<p class="note">Mientras no elijas, la sincronización queda en pausa. Puedes retomarla desde Ajustes.</p>');
}

function actualizarEstado(e){const el=$('#syncEstado');if(el)el.innerHTML=estadoHTML(e)}

async function copiar(texto,titulo,ok){
 try{await navigator.clipboard.writeText(texto);toast(ok);return}catch(e){}
 openSheet(`<h2 style="margin:6px 0 6px">${esc(titulo)}</h2><p class="note" style="margin-top:0">Selecciona todo el texto y cópialo.</p><textarea id="copyTxt" readonly style="min-height:220px">${esc(texto)}</textarea><button class="pri" data-act="copy" style="width:100%;margin-top:8px">Copiar</button>`);
}

/* Acciones de los botones (data-act). Devuelve true si la acción era de sincronización. */
async function accionSync(a,b){
 if(b&&b.dataset.armar&&!b.dataset.armed){b.dataset.armed='1';b.textContent='Toca de nuevo para confirmar';return true}
 switch(a){
  case 'sync-code':await copiar(codigoScript(clavePendiente()),'Código del script','Código copiado. Pégalo en script.google.com');return true;
  case 'sync-connect':{
   const btn=b,txtBtn=btn.textContent,errEl=$('#'+(btn.dataset.err||'syncErr'));btn.disabled=true;btn.textContent='Conectando…';errEl.textContent='';
   // También acepta el enlace para otro equipo (…?enlace=…), que trae la dirección y la clave.
   const txt=$('#'+(btn.dataset.in||'sync_url')).value.trim(),m=/[?&]enlace=([^&#\s]+)/.exec(txt),en=m&&leerEnlace(m[1]);
   if(m&&!en){btn.disabled=false;btn.textContent=txtBtn;errEl.textContent='El enlace no es válido. Cópielo de nuevo con «Copiar enlace para otro equipo».';return true}
   const err=en?await conectar(en.url,en.key):await conectar(txt,clavePendiente());
   if(err){btn.disabled=false;btn.textContent=txtBtn;errEl.textContent=btn.dataset.in==='sync_enl'&&!m?'Eso no es un enlace para otro equipo. Debe contener «?enlace=».':err;return true}
   toast('Equipo conectado a Google Drive');if($('#sync_url')||$('#sync_enl'))closeSheet();return true}
  case 'sync-now':sincronizar();return true;
  case 'sync-link':await copiar(crearEnlace(location.origin+location.pathname,config()),'Enlace para otro equipo','Enlace copiado. Ábrelo en el otro equipo');return true;
  case 'sync-off':if(b.dataset.armed){desconectar();closeSheet();toast('Equipo desconectado. Los datos siguen en este equipo y en Google Drive.')}else{b.dataset.armed='1';b.textContent='Toca de nuevo para desconectar'}return true;
  case 'sync-conf':if(ultimoConflicto)abrirConflicto(ultimoConflicto);return true;
  case 'sync-nube':case 'sync-local':closeSheet();ultimoConflicto=null;await resolver(a==='sync-nube'?'nube':'local');toast(a==='sync-nube'?'Se usaron los datos de Google Drive':'Se subieron los datos de este equipo');render();return true;
 }
 return false;
}
function cambioSync(t){if(t.id==='sync_dev'){renombrar(t.value);return true}return false}

/* Arranque: conecta con ?enlace=… si viene en la dirección y luego sincroniza. */
async function iniciarSync(){
 await iniciar({toast,render,conflicto:abrirConflicto,estado:actualizarEstado});
 const q=new URLSearchParams(location.search).get('enlace');
 if(!q)return;
 try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}
 const en=leerEnlace(q);
 if(!en){toast('El enlace de conexión no es válido');return}
 const c=config();
 if(c&&c.url===en.url&&c.key===en.key){toast('Este equipo ya estaba conectado');return}
 const err=await conectar(en.url,en.key);
 if(err)toast(err);else if(estado().tipo!=='conf')toast('Equipo conectado a Google Drive');
}

export {tarjetaSync,abrirConflicto,accionSync,cambioSync,iniciarSync};
