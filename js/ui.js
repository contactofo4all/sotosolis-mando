/* Hoja modal, avisos y navegación entre pestañas. */
import {$,esc} from './util.js';
import {S,U} from './estado.js';

/* ========== Hoja modal y avisos ========== */
/* `sucio`: el usuario escribió o eligió algo en la hoja; al cerrarla tocando fuera, con ✕ o deslizando se pide confirmación. */
let sucio=false;
function openSheet(html){$('#shBody').innerHTML=html;$('#sheet').hidden=false;document.body.style.overflow='hidden';$('.sh').scrollTop=0;sucio=false}
function closeSheet(){$('#sheet').hidden=true;$('#shBody').innerHTML='';document.body.style.overflow='';U.pid=null;U.pMode=null;sucio=false}
function marcarCambio(t){if(t&&t.closest&&t.closest('#shBody')&&t.id!=='pnotes')sucio=true}
const hojaConDatos=()=>sucio&&!$('#sheet').hidden;
/* Cierre pedido por el usuario (fuera de la hoja, ✕ o deslizar): si hay datos ingresados, pregunta antes. */
function cerrarHoja(){if(hojaConDatos()&&!confirm('¿Cerrar y descartar los datos ingresados?'))return false;closeSheet();return true}
let tt=null;
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,Math.min(9000,2600+Math.max(0,String(m).length-60)*40))}
/* ========== Navegación ========== */
const TABS=['plantel','posiciones','tacticas','historial','partidos'];
const RENDER={};/* app.js registra aquí la función de cada pestaña */
function render(){
 $('#clubName').textContent=S.set.club||'SOTOSOLIS F.C';
 TABS.forEach(t=>{$('#v-'+t).hidden=t!==U.tab});
 document.querySelectorAll('nav.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.t===U.tab?'page':'false'));
 try{RENDER[U.tab]()}catch(e){$('#v-'+U.tab).innerHTML='<div class="empty">Ocurrió un error al dibujar esta sección: '+esc(e.message)+'</div>';console.error(e)}
}
function go(t){if(!TABS.includes(t))t='plantel';U.tab=t;if(location.hash!=='#'+t)try{history.replaceState(null,'','#'+t)}catch(e){}render();window.scrollTo(0,0)}
function renderIfTab(t){if(U.tab===t)render()}

export {openSheet,closeSheet,marcarCambio,hojaConDatos,cerrarHoja,toast,TABS,RENDER,render,go,renderIfTab};
