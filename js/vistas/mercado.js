/* Evaluar un jugador del mercado contra el plantel (Posiciones → «Evaluar jugador del mercado»). */
import {$,esc,fmtM} from '../util.js';
import {SK,SKN} from '../modelo.js';
import {S} from '../estado.js';
import {openSheet} from '../ui.js';
import {UMBRAL} from '../plantilla.js';
import {compararRol,evaluar,parseMercado} from '../mercado.js';

function tarjetaMercado(){
 return `<div class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:12em"><b>Evaluar jugador del mercado</b><div class="note" style="margin:2px 0 0">Pegue la ficha de un jugador en venta y vea en qué rol aportaría y a quién superaría en su plantel.</div></div><button class="sec" data-act="mk-open" style="flex:none">Evaluar jugador</button></div>`;
}

function abrirMercado(){
 openSheet(`<h2 style="margin:6px 0 4px">Evaluar jugador del mercado</h2>
 <p class="note" style="margin-top:0">En ManagerZone, en la ficha del jugador (mercado de transferencias), seleccione desde su nombre hasta «Estado físico», cópielo y péguelo aquí. Revise los valores leídos: puede corregirlos a mano.</p>
 <label class="f">Ficha copiada<textarea id="mk_txt" style="min-height:120px" placeholder="Jorge Cabrera [H4 Pases Largos,Velocidad] …&#10;Edad: 35&#10;Velocidad (8)&#10;…"></textarea></label>
 <div class="g2" style="margin-top:8px"><label class="f">Nombre<input id="mk_name" maxlength="40"></label><label class="f">Edad<input id="mk_age" type="number" min="15" max="45" inputmode="numeric"></label></div>
 <div class="g3" style="margin-top:8px">${SK.map(k=>`<label class="f">${esc(SKN[k])}<input id="mk_${k}" class="mk-sk" type="number" min="0" max="10" inputmode="numeric"></label>`).join('')}</div>
 <div id="mkOut" style="margin-top:12px"></div>`);
}

let datos=null;// lo último leído del texto (valor, sueldo, total, informe del ojeador)
function leerTexto(){
 datos=parseMercado($('#mk_txt').value);
 $('#mk_name').value=datos.name||'';
 $('#mk_age').value=datos.age??'';
 SK.forEach(k=>{$('#mk_'+k).value=datos.s[k]??''});
 mostrar();
}
function candidato(){
 const s={};let falta=[];
 SK.forEach(k=>{const v=$('#mk_'+k).value;if(v===''){falta.push(k);s[k]=0}else s[k]=Math.max(0,Math.min(10,parseInt(v,10)||0))});
 return {c:{name:$('#mk_name').value.trim()||'Jugador del mercado',age:parseInt($('#mk_age').value,10)||0,s},falta};
}
function mostrar(){
 const out=$('#mkOut');if(!out)return;
 const {c,falta}=candidato();
 if(falta.length===SK.length){out.innerHTML='';return}
 const ev=evaluar(c,S.players),d=datos||{};
 const suma=SK.reduce((t,k)=>t+c.s[k],0);
 const avisos=[];
 if(falta.length)avisos.push(`Faltan habilidades (se cuentan como 0): ${falta.map(k=>SKN[k]).join(', ')}.`);
 if(d.total!=null&&d.total!==suma)avisos.push(`La suma de habilidades (${suma}) no coincide con el «Total de atributos» de la ficha (${d.total}). Revise los valores.`);
 if(c.age>=30)avisos.push(`Tiene ${c.age} años: Velocidad y Resistencia irán bajando (criterio de declive desde los 30 años).`);
 const entra=ev.entra.length?`<ul style="margin:6px 0;padding-left:20px">${ev.entra.map(e=>`<li>Entraría como <b>${e.lugar}° de ${e.de} ${esc(e.g.n.toLowerCase())}</b> (${esc(e.rol)} ${e.pct} %)${e.sale?`, en lugar de <b>${esc(e.sale.p.name)}</b> (${e.sale.pct} %)`:', en un cupo que hoy está vacío'}.</li>`).join('')}</ul>`
  :`<p style="margin:6px 0">No entraría en la plantilla recomendada: en ningún rol supera a sus jugadores actuales con ${UMBRAL} % o más.</p>`;
 const rol=ev.entra[0]?ev.roles.find(r=>r.n===ev.entra[0].rol)||ev.mejor:ev.mejor;
 const rival=ev.entra[0]&&ev.entra[0].sale?ev.entra[0].sale.p:rol.mejorPropio&&rol.mejorPropio.p;
 const filas=compararRol(rol.k,c,rival);
 out.innerHTML=`<div class="card" style="margin:0"><h3 style="margin-bottom:4px">${esc(c.name)} <span class="est">Cálculo estimado</span></h3>
 <p class="note" style="margin:0">${c.age?c.age+' años · ':''}${d.value?'Valor '+fmtM(d.value)+' USD · ':''}${d.salary?'Sueldo '+fmtM(d.salary)+' USD · ':''}Suma de habilidades ${suma}${d.total!=null&&d.total===suma?' (cuadra con la ficha)':''}</p>
 ${avisos.length?`<ul class="note" style="color:var(--o);margin:6px 0;padding-left:18px">${avisos.map(a=>`<li>${esc(a)}</li>`).join('')}</ul>`:''}
 <h3 style="font-size:17px;margin:10px 0 0">¿Aportaría a su plantel?</h3>${entra}
 <div class="scroll"><table><thead><tr><th>Rol</th><th class="n">Afinidad</th><th class="n">Lugar</th><th>Su mejor jugador</th></tr></thead><tbody>${ev.roles.map(r=>`<tr><td>${esc(r.n)}</td><td class="n"><b>${r.pct} %</b></td><td class="n">${r.lugar}° de ${r.de}</td><td>${r.mejorPropio?`${esc(r.mejorPropio.p.name)} <span class="mu">${r.mejorPropio.pct} %</span>`:'–'}</td></tr>`).join('')}</tbody></table></div>
 <h3 style="font-size:17px;margin:12px 0 4px">${esc(rol.n)}: habilidades del ideal</h3>
 <div class="scroll"><table><thead><tr><th>Habilidad</th><th class="n">Ideal</th><th class="n">${esc(c.name.split(' ')[0])}</th>${rival?`<th class="n">${esc(rival.name.split(' ').slice(-1)[0])}</th>`:''}</tr></thead><tbody>${filas.map(f=>`<tr><td>${esc(SKN[f.k])}</td><td class="n">${f.ideal}</td><td class="n" style="${f.cand>=f.ideal?'color:var(--g);font-weight:700':f.ideal-f.cand>=2?'color:var(--r)':''}">${f.cand}</td>${rival?`<td class="n" style="${f.otro>=f.ideal?'color:var(--g);font-weight:700':f.ideal-f.otro>=2?'color:var(--r)':''}">${f.otro}</td>`:''}</tr>`).join('')}</tbody></table></div>
 <p class="note" style="margin-bottom:0">Misma afinidad y misma plantilla recomendada de la app (estándar Senior, hasta 2 roles por jugador). Solo compara habilidades: no considera precio, sueldo, experiencia ni rendimiento en partidos. «Lugar»: posición que tendría entre sus jugadores en ese rol. Verde = cumple el ideal; rojo = le faltan 2 pelotitas o más.</p></div>`;
}
/* Eventos de la hoja: devuelve true si los atendió. */
function inputMercado(t){
 if(t.id==='mk_txt'){leerTexto();return true}
 if(t.id==='mk_name'||t.id==='mk_age'||(t.classList&&t.classList.contains('mk-sk'))){mostrar();return true}
 return false;
}

export {tarjetaMercado,abrirMercado,inputMercado};
