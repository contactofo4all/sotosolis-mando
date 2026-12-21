/* Panel «Calibración de la nota» (pestaña Partidos): mide la coincidencia con R, propone un modelo y pide aprobación. */
import {esc,fmtD} from '../util.js';
import {S,U} from '../estado.js';
import {save} from '../almacen.js';
import {toast} from '../ui.js';
import {medir,calibrar,calibActiva,factores,LINEAS,LINEAN,MIN_PARTIDOS} from '../calibracion.js';

const fr=v=>v==null?'–':v.toLocaleString('es-CL',{maximumFractionDigits:2});
const corr=v=>v==null?'–':v.toLocaleString('es-CL',{minimumFractionDigits:2,maximumFractionDigits:2});

function tablaLineas(c){
 return `<div class="scroll"><table><thead><tr><th>Línea</th><th class="n">Jugadores</th><th class="n">Error nuevo</th><th class="n">Error Nota SS</th><th>Usa</th></tr></thead><tbody>
 ${LINEAS.map(ln=>{const l=c.lineas[ln];return `<tr><td>${LINEAN[ln]}</td><td class="n">${l.n}</td><td class="n"><b>${fr(l.mae)}</b></td><td class="n">${fr(l.maeNota)}</td><td>${l.tipo==='modelo'?'<span class="chip g">Modelo nuevo</span>':'<span class="chip">Nota SS en escala R</span>'}</td></tr>`}).join('')}
 </tbody></table></div>
 ${LINEAS.filter(ln=>c.lineas[ln].tipo==='modelo').map(ln=>`<p class="note" style="margin:6px 0 0"><b style="color:var(--ink)">${LINEAN[ln]}:</b> ${factores(c.lineas[ln],4).map(f=>`${esc(f.txt)} ${f.v>0?'+':'−'}${fr(Math.abs(f.v))}`).join(' · ')}</p>`).join('')}`;
}

function tarjetaCalibracion(){
 const m=medir(S.analyses),act=calibActiva(),prop=U.calProp;
 const total=S.analyses.length;
 let h=`<div class="card" id="calCard"><div class="sec-t" style="margin:0 0 6px"><h3 style="margin:0">Calibración de la nota</h3><span class="est">Cálculo estimado</span></div>
 <p class="note" style="margin-top:0">Compara la nota de la app con el rating R oficial de ManagerZone, usando los partidos que tienen ratings (los dos equipos cuentan). Para agregar ratings a un partido ya guardado: «XML / eventos / ratings».</p>
 <div class="kv"><div>Partidos con R<b>${m.partidos} de ${total}</b></div><div>Jugadores con R<b>${m.n}</b></div><div>Coincidencia<b>${corr(m.r)}</b></div><div>Mínimo<b>${MIN_PARTIDOS}–10 partidos</b></div></div>
 <p class="note">Coincidencia de la Nota SS con R (correlación de −1 a 1; 1 = mismo orden): ${LINEAS.map(ln=>`${LINEAN[ln]} ${corr(m.porLinea[ln].r)} (${m.porLinea[ln].n})`).join(' · ')}.</p>`;
 if(act)h+=`<p style="margin:8px 0"><span class="chip g">Calibración activa</span> desde el ${fmtD(act.fecha.slice(0,10))}, con ${act.partidos} partidos. Las notas se muestran como <b>R estimado</b>. Error medio: ${fr(act.mae)} (Nota SS: ${fr(act.maeNota)}).</p>`;
 if(prop){
  if(!prop.ok)h+=`<p style="margin:8px 0;color:var(--o)">Aún faltan datos para calibrar:</p><ul style="margin:0;padding-left:18px">${prop.faltan.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`;
  else h+=`<h3 style="margin-top:12px">Propuesta (${prop.partidos} partidos, ${prop.n} jugadores)</h3>
   <p class="note" style="margin-top:0">Error medio al estimar el R de un partido que el modelo no vio: <b style="color:var(--ink)">${fr(prop.mae)}</b> frente a ${fr(prop.maeNota)} de la Nota SS. Colores: verde desde R ${fr(prop.umbrales.hi)}, rojo bajo R ${fr(prop.umbrales.lo)} (cuartiles de tus partidos).</p>
   ${tablaLineas(prop)}
   ${prop.mejora?'':'<p class="note" style="color:var(--o)">El modelo no mejora a la Nota SS en ninguna línea: solo se cambiaría la escala.</p>'}
   <div class="g2" style="margin-top:10px"><button class="pri" data-act="cal-ok">Aprobar y usar</button><button data-act="cal-no">Descartar</button></div>`;
 }
 h+=`<div class="row" style="margin-top:10px">${prop&&prop.ok?'':`<button class="sec" data-act="cal-calc">${act?'Recalcular con los datos actuales':'Calcular calibración'}</button>`}${act?'<button class="dng" data-act="cal-off" style="flex:0 1 170px">Volver a la Nota SS</button>':''}</div></div>`;
 return h;
}

/* Acciones del panel. Devuelve true si se manejó. */
function accionCalibracion(a,b,redibujar){
 switch(a){
  case 'cal-calc':U.calProp=calibrar(S.analyses);redibujar();return true;
  case 'cal-no':U.calProp=null;redibujar();return true;
  case 'cal-ok':if(U.calProp&&U.calProp.ok){S.set.calib=U.calProp;U.calProp=null;save('set');toast('Calibración aprobada: las notas se muestran como R estimado');redibujar()}return true;
  case 'cal-off':if(b.dataset.armed){delete S.set.calib;save('set');toast('Se volvió a la Nota SS');redibujar()}else{b.dataset.armed='1';b.textContent='Toca de nuevo para confirmar'}return true;
 }
 return false;
}

export {tarjetaCalibracion,accionCalibracion};
