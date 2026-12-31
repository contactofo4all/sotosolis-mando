/* Pestaña Plantel: tarjetas, ficha del jugador, edición, importador y fotos. */
import {$,clamp,esc,fmtD,fmtM,fmtN,norm,sum} from '../util.js';
import {CATF,FAM,FAMN,R,SETN,SK,SKL,SKN,best,isJuv,isSen,isU21,rank,setOf,total,wear} from '../modelo.js';
import {S,U} from '../estado.js';
import {save} from '../almacen.js';
import {POSN,escala,perfOf} from '../analisis.js';
import {avatar,evolucion,radar,rolePitch} from '../graficos.js';
import {porTactica,resumen} from '../historial-jugador.js';
import {seleccionActual,textoSeleccion} from '../seleccion.js';
import {bloqueJoven} from './mercado.js';
import {tarjetaTop} from './top.js';
import {opcionesRol,estadoHab,EDAD_DECLIVE,EDAD_VENTA,VELOCIDAD,emparejar,planEntrenamiento,proyeccion} from '../entrenamiento.js';
import {closeSheet,openSheet,render,toast} from '../ui.js';

/* ========== Render: Plantel ========== */
function renderPlantel(){
 const ps=S.players,el=$('#v-plantel'),c=f=>ps.filter(f).length;
 const vs=ps.map(p=>p.value).sort((a,b)=>b-a);
 const tiles=[['Todos',ps.length,''],['Hasta 23 años',c(p=>p.age<=23),''],['Hasta 21 años',c(p=>p.age<=21),''],['Hasta 18 años',c(p=>p.age<=18),''],['Valor total',fmtM(sum(vs)),'g'],['16 más valiosos',fmtM(sum(vs.slice(0,16))),'c'],['11 más valiosos',fmtM(sum(vs.slice(0,11))),'c'],['Sueldos por semana',fmtM(sum(ps.map(p=>p.salary))),'']];
 const cats=[['all','Todos',ps.length],['sen','Senior',c(isSen)],['u21','Sub-21',c(isU21)],['juv','Juveniles',c(isJuv)]];
 el.innerHTML=`
 <div class="card"><div class="tiles">${tiles.map(([l,v,k])=>`<div class="tile ${k}"><b>${v}</b><span>${l}</span></div>`).join('')}</div></div>
 ${tarjetaTop()}
 <div class="row" style="margin-bottom:10px"><button class="pri" data-act="import">+ Importar Plantel Resumido</button><button class="sec" data-act="newp" style="flex:0 1 150px">+ Jugador</button></div>
 <button class="sec" data-act="pot-open" style="width:100%;margin:-2px 0 10px">Importar informe del ojeador (potencial)</button>
 <div class="pills" role="group" aria-label="Categoría">${cats.map(([k,l,n])=>`<button class="pill" data-act="cat" data-v="${k}" aria-pressed="${U.cat===k}">${l} (${n})</button>`).join('')}</div>
 <div class="row" style="margin-bottom:12px">
  <input id="q" type="search" placeholder="Buscar por nombre o dorsal" value="${esc(U.q)}" aria-label="Buscar jugador">
  <select id="ffam" aria-label="Posición ideal"><option value="">Todas las posiciones</option>${Object.keys(FAMN).map(k=>`<option value="${k}" ${U.fam===k?'selected':''}>${FAMN[k]}</option>`).join('')}</select>
  <select id="fsort" aria-label="Ordenar">${[['aff','Afinidad'],['t','T pelotitas'],['value','Valor'],['salary','Sueldo'],['age','Edad'],['res','Resistencia'],['ef','EF'],['bp','Balón parado'],['num','Dorsal']].map(([k,l])=>`<option value="${k}" ${U.sort===k?'selected':''}>Ordenar: ${l}</option>`).join('')}</select>
 </div>
 <p class="note" style="margin:-4px 0 10px"><span style="color:var(--r)">Rojo</span>: al máximo · <span style="color:var(--g)">Verde</span>: alcanzó el ideal de su rol · <span style="color:var(--y)">Amarillo</span>: puede subir. Resaltadas, con su ideal, las habilidades principales de su rol; atenuadas, las demás.</p>
 <div id="plist" class="plist"></div>`;
 renderPlist();
}
function renderPlist(){
 let list=S.players.filter(CATF[U.cat]);
 if(U.q.trim()){const q=norm(U.q);list=list.filter(p=>norm(p.name).includes(q)||String(p.num)===U.q.trim())}
 const bm=new Map(S.players.map(p=>[p.id,best(p)]));
 if(U.fam)list=list.filter(p=>FAM[bm.get(p.id).k]===U.fam);
 const key={aff:p=>bm.get(p.id).pct,t:p=>p.t,value:p=>p.value,salary:p=>p.salary,age:p=>p.age,res:p=>p.s.res,ef:p=>p.ef,bp:p=>p.s.bp,num:p=>-p.num}[U.sort]||(p=>0);
 list.sort((a,b)=>key(b)-key(a)||b.t-a.t);
 $('#plist').innerHTML=list.length?list.map(p=>card(p,bm.get(p.id))).join(''):'<div class="empty">No hay jugadores con estos filtros.</div>';
}
function card(p,b){
 const bad=total(p)!==p.t;
 return `<button class="pc" data-act="player" data-id="${p.id}">
 <div class="pc-h">${avatar(p,52)}<div class="pc-n"><b>${esc(p.num)}. ${esc(p.name)}</b><span>${p.age} años · Temporada ${esc(p.temp)}</span><span>${fmtM(p.value)} USD · ${fmtN(p.salary)} por semana</span></div>
 <div class="pc-r"><span class="ef ${p.ef<9?'bad':''}">Estado físico ${p.ef}</span><span class="tt">Total ${p.t}</span></div></div>
 <div class="pc-role"><span class="rn">${esc(b.n)}</span><span class="chip g">${b.pct}%</span><span class="chip">${SETN[b.set]}</span>${p.s.res<=7?`<span class="chip w">Resistencia ${p.s.res} · baja desde el minuto ${p.s.res*9}</span>`:''}${bad?'<span class="chip r">El total no cuadra</span>':''}${p.s.bp>=5?'<span class="chip y">Especialista en balón parado</span>':''}${chipProy(p)}</div>
 <div class="sk">${SK.map(k=>{const id=R[b.set][b.k].b,e=estadoHab(p,k,id);return `<div class="${id[k]?'clave':'otra'}"><span class="mu">${SKL[k]}${id[k]?` · ideal ${id[k]}`:''}</span><span class="bar ${COLOR[e]}" title="${TITULO[e]}"><span style="width:${clamp(p.s[k],0,10)*10}%"></span></span><b${e==='max'?' class="maxd"':''}>${p.s[k]}</b></div>`}).join('')}</div></button>`;
}
const COLOR={ok:'g',max:'r',sube:''},TITULO={ok:'Alcanzó el ideal de su rol',max:'Llegó a su máximo',sube:'En proceso de subida'};
const maxd=(p,k)=>Array.isArray(p.max)&&p.max.includes(k);
const estrellas=n=>n?'★'.repeat(n)+'☆'.repeat(4-n):'–';
/* Veredicto de la proyección (16 a 23 años): primer equipo, en observación o para vender. */
const PROY={primer:['g','Primer equipo'],observacion:['y','En observación'],vender:['w','Para vender']};
function chipProy(p){
 const y=proyeccion(p);if(!y||!PROY[y.tipo])return '';
 return `<span class="chip ${PROY[y.tipo][0]}">Proyección: ${PROY[y.tipo][1].toLowerCase()} · ${y.det.a23} pelotitas a los 23</span>`;
}

/* ========== Historial del jugador (dentro de la ficha) ========== */
const TEND={sube:'↑ En alza',baja:'↓ En baja',estable:'→ Estable'};
const p90=v=>v==null?'–':String(v);
function historialJugador(perf,E){
 const h=resumen(perf),pc=v=>v==null?'–':v+'%';
 const tend=h.tend?`<p style="margin:8px 0 0">Tendencia: <span class="hj-tend ${h.tend.dir}">${TEND[h.tend.dir]}</span> <span class="note">(últimos 3: ${h.tend.rec} · anteriores: ${h.tend.ant})</span></p>`:`<p class="note" style="margin:8px 0 0">La tendencia se calcula desde 4 partidos con puntaje.</p>`;
 const ar=h.po==='Ar';
 return `<div class="tiles"><div class="tile"><b>${h.pj}</b><span>Partidos</span></div><div class="tile"><b>${h.min}'</b><span>Minutos</span></div><div class="tile g"><b>${h.prom??'–'}</b><span>${esc(E.corto)} promedio</span></div><div class="tile"><b>${h.mejor??'–'}</b><span>Mejor nota</span></div></div>
 <div class="kv"><div>Resultados<b>${h.v} ganados · ${h.e} empatados · ${h.d} perdidos</b></div><div>Goles<b>${h.gs}</b></div><div>Asistencias<b>${h.a}</b></div><div>Remates<b>${h.dg}/${h.dis}</b></div>
 <div>Pases<b>${pc(h.pasp)}</b></div><div>Entradas<b>${pc(h.entp)}</b></div><div>Intercepciones<b>${h.int}</b></div><div>${ar?'Atajadas<b>'+h.par:'Tarjetas<b>'+(h.ta+h.tr)}</b></div></div>
 <p class="note" style="margin:8px 0 0">Por 90': goles ${p90(h.g90)} · asistencias ${p90(h.a90)} · intercepciones ${p90(h.int90)} · entradas ganadas ${p90(h.ente90)}${h.min<90?' (desde 90 minutos jugados)':''}.</p>
 ${tend}
 ${evolucion(perf,E)}
 ${tablaTacticas(perf,E)}
 <div class="scroll"><table><thead><tr><th>Fecha</th><th>Rival</th><th>Resultado</th><th>Posición</th><th class="n">Minutos</th><th class="n">${esc(E.corto)}</th></tr></thead><tbody>${perf.map(x=>`<tr><td>${fmtD(x.an.date)}</td><td>${esc(x.opp)}</td><td>${({V:'Ganado',E:'Empate',D:'Perdido'})[x.res]||''} ${x.gf}-${x.gc}</td><td>${esc(POSN[x.st.po]||x.st.po)}</td><td class="n">${x.st.min}</td><td class="n"><span class="nota ${E.cls(x.n)}" style="font-size:17px">${x.n??'–'}</span></td></tr>`).join('')}</tbody></table></div>`;
}

function tablaTacticas(perf,E){
 const t=porTactica(perf);
 if(!t.length||(t.length===1&&t[0].k==='Sin XML'))return '';
 return `<h3 style="font-size:17px;margin:12px 0 4px">Según la táctica del equipo</h3><div class="scroll"><table><thead><tr><th>Táctica</th><th class="n">Partidos</th><th class="n">Minutos</th><th class="n">Resultados</th><th class="n">${esc(E.corto)} promedio</th></tr></thead><tbody>${t.map(r=>`<tr><td>${esc(r.k)}</td><td class="n">${r.pj}</td><td class="n">${r.min}</td><td class="n">${r.v} ganados · ${r.e} empatados · ${r.d} perdidos</td><td class="n"><span class="nota ${E.cls(r.prom)}" style="font-size:17px">${r.prom??'–'}</span></td></tr>`).join('')}</tbody></table></div>
 <p class="note" style="margin:4px 0 0">Con pocos partidos por táctica, la diferencia puede deberse al rival y no a la táctica.</p>`;
}

/* ========== Ficha de jugador ========== */
function openPlayer(id){
 const p=S.players.find(x=>x.id===id);if(!p)return;
 U.pid=id;if(!U.pMode)U.pMode='auto';
 const set=setOf(p,U.pMode),rk=rank(p,set),b=rk[0];
 const bpRank=[...S.players].sort((a,c)=>c.s.bp-a.s.bp||c.s.pa-a.s.pa).findIndex(x=>x.id===p.id)+1;
 const E=escala(),sel=seleccionActual(),perf=perfOf(p,sel.ans),nn=perf.map(x=>x.n).filter(x=>x!=null),avg=nn.length?Math.round(sum(nn)/nn.length*10)/10:null;
 const verdict=avg==null?'Sin partidos analizados todavía.':nn.length<3?`Promedio ${avg} en ${nn.length} partido${nn.length>1?'s':''}: muestra insuficiente (mínimo 3).`:avg>=E.hi?`Rendimiento alto: ${avg} en ${nn.length} partidos.`:avg>=E.lo?`Cumple: ${avg} en ${nn.length} partidos.`:`Rendimiento bajo: ${avg} en ${nn.length} partidos. Evaluar rol o reemplazo.`;
 openSheet(`
 <div style="display:flex;gap:14px;align-items:center;margin-top:6px">${avatar(p,88)}
  <div style="flex:1"><h2>${esc(p.num)}. ${esc(p.name)}</h2><div class="mu">${p.age} años · Temporada ${esc(p.temp)} · Experiencia ${p.exp}${p.pid?' · ID '+esc(p.pid):''}</div>
  <div class="row" style="margin-top:6px;gap:6px"><span class="ef ${p.ef<9?'bad':''}" style="flex:none">Estado físico ${p.ef}${p.ef<9?' · fuera de forma':''}</span><span class="chip y" style="flex:none">Total ${p.t}${total(p)!==p.t?' (la suma da '+total(p)+')':''}</span></div></div></div>
 <div class="row" style="margin:10px 0"><label class="sec" style="display:grid;place-items:center;border-radius:12px;min-height:44px;font-weight:600;cursor:pointer">Subir foto<input id="photoIn" type="file" accept="image/*" hidden></label>${p.photo?'<button data-act="photo-del">Quitar foto</button>':''}<button data-act="edit-p">Editar datos</button></div>
 <div class="g2" style="margin-bottom:12px"><div class="tile"><b>${fmtN(p.value)}</b><span>Valor USD</span></div><div class="tile"><b>${fmtN(p.salary)}</b><span>Sueldo semanal USD</span></div></div>
 ${resumenFicha(p,set,b)}
 <div class="card"><div class="sec-t" style="margin:0 0 6px"><h3 style="margin:0">Habilidades</h3><span class="note">línea cian = ideal ${esc(b.n)}</span></div>${radar(p,R[set][b.k].b)}
  <div style="display:grid;gap:4px;margin-top:8px">${SK.map(k=>`<div class="${R[set][b.k].b[k]?'clave':'otra'}" style="display:grid;grid-template-columns:7.5em minmax(0,1fr) 1.5em;gap:8px;align-items:center;font-size:14px"><span>${SKN[k]}${etqPot(p,k)}${R[set][b.k].b[k]?`<br><span class="note" style="font-size:12px">ideal ${R[set][b.k].b[k]}</span>`:''}</span><span class="dots ${({ok:'okd',max:'maxd',sube:''})[estadoHab(p,k,R[set][b.k].b)]}" title="${TITULO[estadoHab(p,k,R[set][b.k].b)]}">${Array.from({length:10},(_,i)=>`<i class="${i<p.s[k]?'on':''}"></i>`).join('')}</span><b style="text-align:right"${estadoHab(p,k,R[set][b.k].b)==='max'?' class="maxd"':''}>${p.s[k]}</b></div>`).join('')}</div>
  <p class="note" style="margin:6px 0 0"><span style="color:var(--r)">Rojo</span>: llegó a su máximo · <span style="color:var(--g)">Verde</span>: alcanzó el ideal de ${esc(b.n)} · <span style="color:var(--y)">Amarillo</span>: puede subir. Resaltadas, con su ideal, las principales de ${esc(b.n)}.${p.pot?' H = potencial alto · L = potencial bajo, según el informe del ojeador.':''}</p></div>
 <div class="card"><div class="sec-t" style="margin:0 0 8px"><h3 style="margin:0">Posiciones <span class="est">Cálculo estimado</span></h3></div>
  <div class="pills">${[['auto','Auto (edad)'],['sen','Estándar Senior'],['u21','Estándar Sub-21']].map(([k,l])=>`<button class="pill" data-act="pmode" data-v="${k}" aria-pressed="${U.pMode===k}">${l}</button>`).join('')}</div>
  <div class="g2" style="align-items:center"><div>${rolePitch(set,b.k)}</div><div><div class="mu" style="font-size:13px">Rol principal</div><div style="font-family:var(--hd);font-size:26px;color:var(--g)">${esc(b.n)}</div><div style="font-family:var(--hd);font-size:40px">${b.pct}%</div><div class="note">Benchmark ${SETN[set]}. Cada habilidad aporta según su valor ideal y el cuadrado de cuánto lo cumple; si a una imprescindible (ideal 9 o 10) le faltan 2 pelotitas o más, la afinidad se reduce en proporción.</div></div></div>
  ${opcionesHtml(p,set,b)}</div>
 ${planCard(p)}
 <div class="card"><h3>Simulador de desgaste</h3><p class="note" style="margin-top:0">Regla: 100% hasta el minuto Res × 9 (${p.s.res} × 9 = ${p.s.res*9}'); luego −1 pelotita cada 9'.</p>
  <label class="f">Minuto: <b id="wm2v">${U.wm}'</b><input id="wm2" type="range" min="0" max="90" step="1" value="${U.wm}"></label>
  <div id="wearOut">${wearBlock(p,b)}</div></div>
 <div class="card"><h3>Rendimiento en partidos <span class="est">Cálculo estimado</span></h3><p class="note" style="margin-top:0">Según ${esc(textoSeleccion(sel))}. Se cambia en Partidos → «Por jugador».</p><p style="margin-top:0">${esc(verdict)}</p>${perf.length?historialJugador(perf,E)+`<button data-act="cmp-from" data-id="${p.id}" data-v="${esc(resumen(perf).po)}" style="width:100%;margin-top:10px">Comparar con otros jugadores</button>`:''}</div>
 <div class="card"><h3>Indicadores</h3><div class="kv"><div>Experiencia<b>${p.exp}</b></div><div>Estado físico<b>${p.ef}</b></div><div>Balón parado<b>${p.s.bp}</b></div><div>Puesto en balón parado<b>#${bpRank}</b></div></div>
  ${p.s.bp>=5?'<p style="margin:8px 0 0"><span class="chip y">Especialista en balón parado del club</span></p>':''}
  <label class="f" style="margin-top:10px">Notas personales<textarea id="pnotes" placeholder="Observaciones, plan de entrenamiento, ofertas…" style="font-family:inherit">${esc(p.notes||'')}</textarea></label></div>
 <button class="dng" data-act="del-p" style="width:100%">Eliminar jugador</button>`);
}
/* Resumen de lectura rápida (pedido del usuario): principales de su rol, al máximo, por subir y proyección. */
function resumenFicha(p,set,b){
 // Siempre con el estándar Senior (meta final): el mismo rol si existe en Senior; si no, su mejor rol Senior.
 if(set!=='sen'){const k=R.sen[b.k]?b.k:rank(p,'sen')[0].k;b={k,n:R.sen[k].n};set='sen'}
 const id=R[set][b.k].b,keys=Object.keys(id).sort((x,y)=>id[y]-id[x]);
 const mx=SK.filter(k=>maxd(p,k)),sube=keys.filter(k=>!maxd(p,k)&&(p.s[k]||0)<id[k]);
 const tope=keys.filter(k=>maxd(p,k)&&(p.s[k]||0)<id[k]);
 const y=proyeccion(p);
 const lin=(t,html)=>`<div style="display:grid;grid-template-columns:8.5em minmax(0,1fr);gap:8px;padding:6px 0;border-top:1px solid var(--ln)"><span class="mu">${t}</span><span style="display:flex;flex-wrap:wrap;gap:4px">${html}</span></div>`;
 const proy=!y||!PROY[y.tipo]?'':`<span class="chip ${PROY[y.tipo][0]}">${PROY[y.tipo][1]}${y.tipo!=='vender'?' como '+esc(y.rol.n):''} · ${y.det.a23} pelotitas a los 23</span>`;
 return `<div class="card"><h3 style="margin:0 0 4px">De un vistazo</h3>
 ${lin('Principales de '+esc(b.n)+' (Senior)',keys.map(k=>`<span class="chip ${maxd(p,k)?'r':(p.s[k]||0)>=id[k]?'g':'y'}">${SKN[k]} ${p.s[k]||0} de ${id[k]}</span>`).join(''))}
 ${lin('Al máximo',mx.length?mx.map(k=>`<span class="chip r">${SKN[k]} ${p.s[k]||0}</span>`).join(''):'<span class="note">Ninguna marcada</span>')}
 ${lin('Por subir para su rol',sube.length?sube.map(k=>`<span class="chip y">${SKN[k]} +${id[k]-(p.s[k]||0)}</span>`).join(''):'<span class="note">Nada: cumple el ideal o lo que falta ya está al máximo</span>')}
 ${tope.length?lin('No llegará al ideal',tope.map(k=>`<span class="chip r">${SKN[k]} se queda en ${p.s[k]||0} (ideal ${id[k]})</span>`).join('')):''}
 ${proy?lin('Proyección',proy):''}</div>`;
}
const FALTA_TXT={max:' · al máximo',L:' · potencial bajo',H:' · potencial alto',edad:' · declina por edad'};
function filaRol(r,b,conDatos){
 return `<div class="rk"><span>${esc(r.n)}</span><span class="bar ${r.k===b.k?'g':'c'}"><span style="width:${r.pct}%"></span></span><b style="text-align:right">${r.pct}%</b><div class="miss">${conDatos?`<span class="note" style="width:100%;margin:0 0 2px">Hoy ${r.pct} % · puede alcanzar ${r.alc} %</span>`:''}${r.falta.length?r.falta.map(f=>`<span class="chip ${f.tipo==='H'?'g':'w'}"${f.tipo==='max'||f.tipo==='L'||f.tipo==='edad'?' style="color:var(--r);border-color:var(--r)"':''}>${SKN[f.k]} +${f.g}${FALTA_TXT[f.tipo]||''}</span>`).join(''):'<span class="chip g">Cumple el ideal</span>'}</div></div>`;
}
/* Las 3 mejores opciones de rol según H, L y habilidades al máximo (opcionesRol); el resto, plegado. */
function opcionesHtml(p,set,b){
 const op=opcionesRol(p,set),top=op.roles.slice(0,3),resto=op.roles.slice(3);
 return `<h3 style="margin:12px 0 2px">Sus 3 mejores opciones</h3>
 <p class="note" style="margin:0 0 6px">${op.conDatos?'Ordenadas por lo que rinde hoy y lo que puede alcanzar con su potencial: las habilidades al máximo y las de potencial bajo (L) se consideran sin subir, y Velocidad y Resistencia tampoco desde los 30 años. En rojo, lo que le falta y no podrá subir.':'Ordenadas por afinidad actual. Con el informe del ojeador (H y L) y las habilidades al máximo se ordenan según lo que puede alcanzar.'}</p>
 ${top.map(r=>filaRol(r,b,op.conDatos)).join('')}
 ${resto.length?`<details style="margin-top:6px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--c)">Ver los otros ${resto.length} roles</summary>${resto.map(r=>filaRol(r,b,op.conDatos)).join('')}</details>`:''}`;
}
function etqPot(p,k){
 const pot=p.pot||{};
 return (pot.h||[]).includes(k)?' <span class="chip g" style="padding:0 6px">H</span>':(pot.l||[]).includes(k)?' <span class="chip w" style="padding:0 6px">L</span>':'';
}
const MOTIVO={max:'ya llegó a su máximo',edad:`desde los ${EDAD_DECLIVE} años declina`,h:'no puede superar a sus habilidades H',suma:'sus 4 mejores habilidades ya están cerca del tope de su potencial'};
function planCard(p){
 const pl=planEntrenamiento(p),pot=p.pot||{},tc=pl.techo,y=proyeccion(p);
 const info=p.pot?`<div class="kv"><div>Entrenamiento<b>${estrellas(pot.s)}${pot.s?' · '+VELOCIDAD[pot.s]:''}</b></div><div>Potencial alto (H${pot.hs||''})<b>${(pot.h||[]).map(k=>SKN[k]).join(', ')||'–'}</b></div><div>Potencial bajo (L${pot.ls||''})<b>${(pot.l||[]).map(k=>SKN[k]).join(', ')||'–'}</b></div><div>Al máximo<b>${(p.max||[]).map(k=>SKN[k]).join(', ')||'Ninguna marcada'}</b></div></div>`
  :'<p class="note" style="margin:0 0 8px">Sin informe del ojeador. Péguelo con «Importar informe del ojeador» en Plantel o complételo en «Editar datos» para orientar mejor el entrenamiento.</p>';
 const rango=tc.rango?`<p class="note" style="margin:8px 0 0">Potencial H${tc.hs}: sus 4 mejores habilidades suman hoy ${tc.actual} (${tc.top4.join(' + ')}); según el estudio deberían terminar ${tc.rango.min?`entre ${tc.rango.min} y ${tc.rango.max}`:`en ${tc.rango.max} o menos`}${tc.fuera?'. <b style="color:var(--w)">Ya supera ese rango: el estudio no aplica a este jugador.</b>':tc.restante===0?'. <b>Ya alcanzó el tope: no se esperan más subidas en sus mejores habilidades.</b>':`: quedan como máximo ${tc.restante} pelotitas para ellas.`}${tc.hs===2?' (H2 es hipótesis del estudio).':''}</p>`:'';
 const proy=y&&PROY[y.tipo]?`<div class="hj-tend ${y.tipo==='primer'?'sube':y.tipo==='vender'?'baja':''}" style="display:block;margin:10px 0 0;padding:8px 10px;border-radius:10px"><b>Proyección: ${PROY[y.tipo][1].toLowerCase()}${y.tipo!=='vender'?' como '+esc(y.rol.n):''}</b><br><span style="font-size:14px;font-weight:400;color:var(--ink)">${esc(y.motivo)}${y.tipo==='vender'?(y.anos?` Le quedan ${y.anos} año${y.anos>1?'s':''} para cumplir ${EDAD_VENTA}, la mejor edad para venderlo.`:p.age===EDAD_VENTA?` Ya tiene ${EDAD_VENTA}: es la mejor edad para venderlo.`:''):''}</span></div>`:'';
 const lista=pl.entrenar.length?`<ol style="margin:8px 0 0;padding-left:20px">${pl.entrenar.map(x=>`<li style="margin:4px 0">Subir <b>${SKN[x.k]}</b> de ${x.v} a ${x.hasta} <span class="chip w">+${x.gap}</span>${x.tipo==='H'?' <span class="chip g">H · potencial alto</span>':x.tipo==='L'?' <span class="chip">L · sube poco</span>':''}${x.limitado?` <span class="note">(ideal ${x.ideal}; techo estimado ${x.hasta})</span>`:''}</li>`).join('')}</ol>`:'<p style="margin:8px 0 0">No quedan habilidades útiles por entrenar para su rol.</p>';
 const desc=pl.descartadas.length?`<p class="note" style="margin:8px 0 0">No entrenar: ${pl.descartadas.map(x=>`${SKN[x.k]} (${MOTIVO[x.motivo]})`).join('; ')}.</p>`:'';
 const decl=pl.declive.length?`<p style="margin:8px 0 0"><span class="chip r">${p.age} años</span> Desde los ${EDAD_DECLIVE} años pierde ${pl.declive.map(k=>SKN[k]).join(' y ')}: no conviene invertir entrenamiento en ellas.</p>`:'';
 return `<div class="card"><h3>Orientación de entrenamiento <span class="est">Cálculo estimado</span></h3>${info}${bloqueJoven(p)}${proy}
  <p class="note" style="margin:10px 0 0">Objetivo: ideal Senior de su mejor rol, <b style="color:var(--ink)">${esc(pl.r.n)}</b> (${pl.r.pct}%).</p>${lista}${desc}${decl}${rango}
  <p class="note">Orden: primero habilidades H, luego el resto y al final las L; dentro de cada grupo, pelotitas faltantes × peso en el rol. Techos y rangos H según el estudio de potencial entregado por usted (no es dato oficial de MZ). Proyección: primer equipo con velocidad 3–4 y al menos una H clave (ideal ≥ 8) en un rol Senior.</p></div>`;
}
function wearBlock(p,b){
 const d=wear(p.s.res,U.wm),set=b.set,keys=Object.keys(R[set][b.k].b);
 return `<p style="margin:6px 0">${d?`Al ${U.wm}' pierde <b style="color:var(--r)">${d} pelotita${d>1?'s':''}</b> en sus habilidades principales.`:`Al ${U.wm}' rinde al 100%.`}</p>
 ${keys.map(k=>{const v=p.s[k],e=Math.max(0,v-d);return `<div style="display:grid;grid-template-columns:7.5em minmax(0,1fr) 2.6em;gap:8px;align-items:center;font-size:14px;margin:3px 0"><span>${SKN[k]}</span><span class="dots">${Array.from({length:10},(_,i)=>`<i class="${i<e?'on':i<v?'lost':''}"></i>`).join('')}</span><b style="text-align:right">${e}${d?`<small class="mu">/${v}</small>`:''}</b></div>`}).join('')}`;
}
function editForm(p){
 const isNew=!p;p=p||{num:'',name:'',value:0,salary:0,age:18,temp:'',s:Object.fromEntries(SK.map(k=>[k,0])),exp:0,ef:9};
 openSheet(`<h2 style="margin:6px 0 12px">${isNew?'Nuevo jugador':'Editar '+esc(p.name)}</h2>
 <form id="pform" data-id="${isNew?'':p.id}">
 <div class="g3"><label class="f">N°<input id="e_num" inputmode="numeric" value="${esc(p.num)}"></label><label class="f" style="grid-column:span 2">Nombre<input id="e_name" value="${esc(p.name)}" required></label></div>
 <div class="g2" style="margin-top:8px"><label class="f">Valor USD<input id="e_value" inputmode="numeric" value="${p.value}"></label><label class="f">Sueldo USD<input id="e_salary" inputmode="numeric" value="${p.salary}"></label></div>
 <div class="g3" style="margin-top:8px"><label class="f">Edad<input id="e_age" inputmode="numeric" value="${p.age}"></label><label class="f">Temporada<input id="e_temp" inputmode="numeric" value="${esc(p.temp)}"></label><label class="f">Experiencia<input id="e_exp" inputmode="numeric" value="${p.exp}"></label></div>
 <label class="f" style="margin-top:8px">ID ManagerZone (pid)<input id="e_pid" inputmode="numeric" value="${esc(p.pid||'')}" placeholder="Opcional: une el jugador con los XML"></label>
 <h3 style="margin-top:14px">Habilidades (0–10)</h3>
 <div class="g3">${SK.map(k=>`<label class="f">${SKN[k]}<input id="e_${k}" type="number" min="0" max="10" inputmode="numeric" value="${p.s[k]}"></label>`).join('')}<label class="f">Estado físico (0–9)<input id="e_ef" type="number" min="0" max="9" inputmode="numeric" value="${p.ef}"></label></div>
 <p class="note">T se calcula sumando las 11 habilidades.</p>
 ${potForm(p)}
 <button class="pri" type="submit" style="width:100%">Guardar</button></form>`);
}

function potForm(p){
 const pot=p.pot||{},h=pot.h||[],l=pot.l||[];
 const sel=(id,v)=>`<select id="${id}"><option value="">–</option>${SK.map(k=>`<option value="${k}" ${v===k?'selected':''}>${SKN[k]}</option>`).join('')}</select>`;
 const est=(id,v,ops)=>`<select id="${id}"><option value="">–</option>${ops.map(n=>`<option value="${n}" ${+v===n?'selected':''}>${n} ${'★'.repeat(n)}</option>`).join('')}</select>`;
 return `<h3 style="margin-top:14px">Informe del ojeador</h3>
 <div class="g3"><label class="f">H · habilidad 1${sel('e_h1',h[0])}</label><label class="f">H · habilidad 2${sel('e_h2',h[1])}</label><label class="f">H · estrellas${est('e_hs',pot.hs,[2,3,4])}</label>
 <label class="f">L · habilidad 1${sel('e_l1',l[0])}</label><label class="f">L · habilidad 2${sel('e_l2',l[1])}</label><label class="f">L · estrellas${est('e_ls',pot.ls,[1,2,3,4])}</label></div>
 <label class="f" style="margin-top:8px">Velocidad de entrenamiento${est('e_vs',pot.s,[1,2,3,4])}</label>
 <fieldset class="card" style="margin:10px 0"><legend class="note">Habilidades al máximo (en rojo en MZ)</legend><div class="g3">${SK.map(k=>`<label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" class="e_max" value="${k}" ${maxd(p,k)?'checked':''} style="width:22px;min-height:22px">${SKN[k]}</label>`).join('')}</div></fieldset>`;
}
function leerPotForm(){
 const v=id=>($('#'+id)||{}).value||'';
 const h=[v('e_h1'),v('e_h2')].filter(Boolean),l=[v('e_l1'),v('e_l2')].filter(Boolean);
 const n=id=>v(id)?+v(id):null;
 const pot=h.length||l.length||v('e_vs')?{h,hs:n('e_hs'),l,ls:n('e_ls'),s:n('e_vs')}:null;
 const max=[...document.querySelectorAll('.e_max:checked')].map(x=>x.value);
 return {pot,max};
}

/* ========== Informe del ojeador (potencial) ========== */
function openPot(){
 U.pot=null;
 openSheet(`<h2 style="margin:6px 0 4px">Importar informe del ojeador</h2>
 <p class="note" style="margin-top:0">Copie la página «Perfiles de Jugadores» de ManagerZone y péguela aquí. Se leen las líneas como «1. Silviu Lung[H4 Atajando,Control de balón] [L2 Pases,Remates] S1» y su «id: …». Las habilidades al máximo (en rojo) no se copian: márquelas en «Editar datos» de cada jugador.</p>
 <textarea id="potTxt" style="min-height:180px" placeholder="1. Nombre[H4 Habilidad,Habilidad] [L2 Habilidad,Habilidad] S1"></textarea>
 <button class="pri" data-act="pot-parse" style="width:100%;margin-top:8px">Analizar pegado</button>
 <div id="potOut"></div>`);
}
function renderPotPreview(){
 const r=U.pot;if(!r)return;
 const m=emparejar(S.players,r.out);r.m=m;
 const ok=m.filter(x=>x.p).length;
 $('#potOut').innerHTML=`<div class="card" style="margin-top:12px"><div class="tiles"><div class="tile g"><b>${r.out.length}</b><span>Leídos</span></div><div class="tile c"><b>${ok}</b><span>En el plantel</span></div><div class="tile"><b>${r.out.length-ok}</b><span>Sin coincidencia</span></div></div>
 ${r.errs.length?`<ul style="margin:8px 0 0;padding-left:18px;font-size:14px;color:var(--r)">${r.errs.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>`:''}</div>
 ${m.length?`<div class="scroll card" style="padding:6px"><table><thead><tr><th>Jugador</th><th>H</th><th>L</th><th>Velocidad</th></tr></thead><tbody>${m.map(({it,p})=>`<tr><td>${p?esc(p.name):`<span style="color:var(--r)">${esc(it.name)} (no está)</span>`}</td><td>H${it.pot.hs} ${it.pot.h.map(k=>SKL[k]).join(', ')}</td><td>${it.pot.ls?'L'+it.pot.ls+' ':''}${it.pot.l.map(k=>SKL[k]).join(', ')}</td><td>${estrellas(it.pot.s)}</td></tr>`).join('')}</tbody></table></div>
 ${ok?`<button class="pri" data-act="pot-save" style="width:100%">Guardar en ${ok} jugador${ok>1?'es':''}</button>`:''}`:'<div class="empty">No se encontraron líneas con [H…] [L…] S…</div>'}`;
}
function applyPot(){
 const r=U.pot;if(!r||!r.m)return;let n=0;
 r.m.forEach(({it,p})=>{if(!p)return;p.pot=it.pot;if(!p.pid&&it.pid)p.pid=it.pid;n++});
 save('players');closeSheet();toast(`Informe guardado en ${n} jugador${n>1?'es':''}`);render();
}

/* ========== Importador de plantel ========== */
function openImport(){
 U.imp=null;U.impHtml='';
 openSheet(`<h2 style="margin:6px 0 4px">Importar Plantilla Resumida</h2>
 <p class="note" style="margin-top:0">Copia la tabla desde ManagerZone (vista «Plantilla Resumida», extensión MZY) y pégala aquí. Acepta 5 líneas por jugador (N°, Nombre, Valor, Sueldo y 16 números) o una línea por jugador separada por tabulador, | o ;. Al pegar con Ctrl + V (o «Pegar» en el iPhone) también se leen los números en rojo: las habilidades al máximo se marcan solas.</p>
 <textarea id="impTxt" placeholder="N° | Nombre | Valor | Sueldo | Edad | Temp | Ve | Res | In | Pa | Rem | Ca | At | Ctrl | En | PL | BP | Exp | EF | T" style="min-height:180px"></textarea>
 <button class="pri" data-act="imp-parse" style="width:100%;margin-top:8px">Analizar pegado</button>
 <div id="impOut"></div>`);
}
function renderImpPreview(){
 const r=U.imp;if(!r)return;
 const mx=r.maxInfo||{jugadores:[],conColor:false,rojos:0},maxOk=mx.conColor&&mx.rojos>0;
 const mxBy=new Map(mx.jugadores.map(j=>[norm(j.name),j]));
 const byName=new Map(S.players.map(p=>[norm(p.name),p])),byNum=new Map(S.players.map(p=>[p.num,p]));
 const inNames=new Set(r.out.map(p=>norm(p.name)));
 const rows=r.out.map(p=>{let m=byName.get(norm(p.name));if(!m){const q=byNum.get(p.num);if(q&&!inNames.has(norm(q.name)))m=q}const j=mxBy.get(norm(p.name));return {p,m,max:maxOk&&j?j.max:null}});
 r.maxOk=maxOk;
 const nMax=rows.filter(x=>x.max&&x.max.length).length;
 const avisoMax=maxOk?`<p style="margin:10px 0 0;color:var(--g)">Habilidades al máximo: se leyeron ${mx.rojos} en ${nMax} jugador${nMax===1?'':'es'}. Al guardar reemplazan las marcadas.</p>`
  :U.impHtml?`<p class="note" style="margin:10px 0 0">El pegado trae formato, pero no se encontraron números en rojo: se conservan las habilidades al máximo ya marcadas. Si en ManagerZone sí aparecen en rojo, <button data-act="imp-html" style="display:inline;min-height:32px;padding:2px 10px">descargue el formato pegado</button> y envíelo para revisarlo.</p>`
  :'<p class="note" style="margin:10px 0 0">El pegado no trae colores (por ejemplo, si se pegó como texto sin formato): se conservan las habilidades al máximo ya marcadas.</p>';
 const used=new Set(rows.filter(x=>x.m).map(x=>x.m.id));
 const bajas=S.players.filter(p=>!used.has(p.id));
 r.rows=rows;r.bajas=bajas;
 const nNew=rows.filter(x=>!x.m).length;
 // Si el pegado trae al menos el 80 % del plantel guardado, es la planilla completa: las bajas se marcan para eliminar (criterio propio).
 const completo=S.players.length>0&&(rows.length-nNew)>=0.8*S.players.length;
 $('#impOut').innerHTML=`<div class="card" style="margin-top:12px"><div class="tiles"><div class="tile g"><b>${r.out.length}</b><span>Detectados</span></div><div class="tile c"><b>${rows.length-nNew}</b><span>Actualizados</span></div><div class="tile"><b>${nNew}</b><span>Nuevos</span></div><div class="tile"><b>${bajas.length}</b><span>Bajas</span></div></div>
 ${r.errs.length?`<div style="margin-top:10px"><b style="color:var(--r)">Errores de cuadratura o lectura</b><ul style="margin:4px 0;padding-left:18px;font-size:14px">${r.errs.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></div>`:'<p style="margin:10px 0 0;color:var(--g)">Sin errores: todas las sumas cuadran con T.</p>'}
 ${avisoMax}
 ${bajas.length?`<p class="note">Bajas (en la app pero no en el pegado): ${bajas.map(p=>esc(p.name)).join(', ')}</p>`:''}</div>
 ${r.out.length?`<div class="scroll card" style="padding:6px"><table><thead><tr><th>Estado</th><th>N°</th><th>Nombre</th><th class="n">Edad</th><th class="n">Total</th><th class="n">Estado físico</th><th class="n">Valor</th>${maxOk?'<th>Al máximo</th>':''}</tr></thead><tbody>${rows.map(({p,m,max})=>`<tr><td>${m?'<span class="chip c">Actualiza</span>':'<span class="chip g">Nuevo</span>'}</td><td>${p.num}</td><td>${esc(p.name)}</td><td class="n">${p.age}</td><td class="n" style="${total(p)!==p.t?'color:var(--r)':''}">${p.t}</td><td class="n">${p.ef}</td><td class="n">${fmtM(p.value)}</td>${maxOk?`<td style="color:var(--r)">${(max||[]).map(k=>SKN[k]).join(', ')}</td>`:''}</tr>`).join('')}</tbody></table></div>
 <fieldset class="card" style="margin:0 0 10px"><legend class="note">Modo de guardado</legend>
 <label style="display:flex;gap:10px;align-items:flex-start;padding:6px 0"><input type="radio" name="impMode" value="sync" checked style="width:22px;min-height:22px;margin-top:2px"><span><b>Actualizar / Sincronizar</b> (recomendado): actualiza habilidades, edad, valor, sueldo, estado físico y habilidades al máximo; conserva fotos, notas e informe del ojeador.</span></label>
 <label style="display:flex;gap:10px;align-items:flex-start;padding:6px 0"><input type="radio" name="impMode" value="add" style="width:22px;min-height:22px;margin-top:2px"><span><b>Agregar</b> solo los nuevos, sin tocar los existentes.</span></label>
 <label style="display:flex;gap:10px;align-items:flex-start;padding:6px 0"><input type="radio" name="impMode" value="replace" style="width:22px;min-height:22px;margin-top:2px"><span><b>Reemplazar todo</b> el plantel (se pierden fotos y notas).</span></label>
 ${bajas.length?`<label style="display:flex;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--ln);margin-top:6px"><input id="impBajas" type="checkbox"${completo?' checked':''} style="width:22px;min-height:22px"><span>Eliminar de la app ${bajas.length===1?'el jugador que ya no está':'los '+bajas.length+' jugadores que ya no están'} en el pegado (${bajas.map(p=>esc(p.name)).join(', ')})${completo?'. Marcado porque el pegado trae casi todo el plantel; desmárquelo si alguno sigue en su club.':''}</span></label>`:''}
 </fieldset><button class="pri" data-act="imp-save" style="width:100%">Guardar en el plantel</button>`:'<div class="empty">No se detectaron jugadores. Revisa que el pegado incluya N°, Nombre, Valor, Sueldo y los 16 números.</div>'}`;
}
function applyImport(){
 const r=U.imp;if(!r||!r.out.length)return;
 const mode=(document.querySelector('input[name=impMode]:checked')||{}).value||'sync';
 if(r.maxOk)r.rows.forEach(x=>{if(x.max)x.p.max=[...x.max]});
 if(mode==='replace')S.players=r.out;
 else if(mode==='add')S.players.push(...r.rows.filter(x=>!x.m).map(x=>x.p));
 else{
  r.rows.forEach(({p,m,max})=>{if(m){Object.assign(m,{num:p.num,name:p.name,value:p.value,salary:p.salary,age:p.age,temp:p.temp,s:p.s,exp:p.exp,ef:p.ef,t:p.t});if(max)m.max=[...max]}else S.players.push(p)});
  if($('#impBajas')&&$('#impBajas').checked){const del=new Set(r.bajas.map(p=>p.id));S.players=S.players.filter(p=>!del.has(p.id))}
 }
 save('players');closeSheet();toast(`Plantel actualizado: ${S.players.length} jugadores`);render();
}
function procPhoto(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const img=new Image();img.onerror=rej;img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=256;const s=Math.min(img.naturalWidth,img.naturalHeight);c.getContext('2d').drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,256,256);res(c.toDataURL('image/jpeg',0.75))};img.src=fr.result};fr.readAsDataURL(file)})}

export {renderPlantel,renderPlist,card,openPlayer,wearBlock,editForm,leerPotForm,openPot,renderPotPreview,applyPot,openImport,renderImpPreview,applyImport,procPhoto};
