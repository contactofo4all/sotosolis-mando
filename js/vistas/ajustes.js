/* Hoja de Ajustes: club, respaldo e importación. */
import {esc,hex} from '../util.js';
import {S} from '../estado.js';
import {DB,STORE,aplicarRespaldo} from '../almacen.js';
import {tarjetaSync} from './sincronizacion.js';
import {closeSheet,openSheet,render,toast} from '../ui.js';

/* ========== Ajustes y respaldo ========== */
function openSettings(){
 const st=S.set;
 openSheet(`<h2 style="margin:6px 0 12px">Ajustes y respaldo</h2>
 <div class="card"><h3>Club</h3>
 <label class="f">Nombre del club<input id="s_club" value="${esc(st.club)}"></label>
 <div class="g3" style="margin-top:8px"><label class="f">Camiseta<input id="s_k1" type="color" value="${hex(st.kit1,'#10B981')}" style="padding:3px"></label><label class="f">Fondo / cuello<input id="s_k2" type="color" value="${hex(st.kit2,'#0f2a3a')}" style="padding:3px"></label><label class="f">Dorsal<input id="s_kn" type="color" value="${hex(st.kitN,'#ffffff')}" style="padding:3px"></label></div>
 <label class="f" style="margin-top:8px">Equipos en la liga<input id="s_league" type="number" min="4" max="40" inputmode="numeric" value="${st.league}"></label>
 <button class="pri" data-act="set-save" style="width:100%;margin-top:10px">Guardar ajustes</button></div>
 ${tarjetaSync()}
 <div class="card"><h3>Respaldo</h3><p class="note" style="margin-top:0">Los datos se guardan en este dispositivo (${DB?'IndexedDB activo':STORE==='mem'?'<b style="color:var(--r)">sin almacenamiento: exporta antes de cerrar</b>':'almacenamiento local básico'}). Exporta un respaldo para guardar una copia o llevarlos a otro equipo sin sincronización.</p>
 <div class="g2"><button class="sec" data-act="exp-json">Exportar .json</button><button class="sec" data-act="exp-csv">Exportar plantel .csv</button></div>
 <label class="sec" style="display:grid;place-items:center;border-radius:12px;min-height:44px;font-weight:600;cursor:pointer;margin-top:8px">Importar respaldo .json<input id="jsonFile" type="file" accept=".json,application/json" hidden></label>
 <details style="margin-top:8px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--c);font-weight:600">o pegar el contenido del respaldo</summary><textarea id="jsonTxt"></textarea><button data-act="imp-json-paste" style="width:100%;margin-top:6px">Importar texto pegado</button></details></div>
 <div class="card"><h3>Restaurar</h3><p class="note" style="margin-top:0">Vuelve a cargar los 53 jugadores originales y el partido de ejemplo vs Yerber FC. Se reemplazan el plantel (fotos y notas incluidas) y los análisis; el historial táctico se conserva.</p>
 <button class="dng" data-act="restore" style="width:100%">Restaurar datos iniciales</button></div>
 <p class="note">Puntuaciones de afinidad y notas de partido son cálculos estimados a partir de los benchmarks y la tabla de estadísticas; no son datos oficiales de ManagerZone.</p>`);
}
async function offerFile(name,text,mime){
 try{const u=URL.createObjectURL(new Blob([text],{type:mime}));const l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Archivo descargado: '+name);return}catch(e){}
 openSheet(`<h2 style="margin:6px 0 6px">${esc(name)}</h2><p class="note" style="margin-top:0">La descarga directa no está disponible en esta vista. Copia el contenido y guárdalo en Notas o Archivos.</p><textarea id="copyTxt" readonly style="min-height:260px">${esc(text)}</textarea><button class="pri" data-act="copy" style="width:100%;margin-top:8px">Copiar</button>`);
}
function importBackup(txt){
 let r;
 try{r=aplicarRespaldo(JSON.parse(txt))}catch(e){toast('El archivo no es un respaldo válido');return}
 closeSheet();toast(`Respaldo importado: ${r.players} jugadores, ${r.matches} partidos`);render();
}

export {openSettings,offerFile,importBackup};
