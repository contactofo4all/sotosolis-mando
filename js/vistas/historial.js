/* Pestaña Historial: registro de partidos y rendimiento por táctica. */
import {campoCompeticion} from './competicion.js';
import {$,esc,fmtD,today} from '../util.js';
import {AGG,STY,TIERS} from '../modelo.js';
import {S,U} from '../estado.js';
import {crearTactica,estiloHistorial,lista,tipoDe} from '../tacticas-lib.js';
import {save} from '../almacen.js';
import {stats,nivelValor,miTac,suTac,misTacticas,tacticasRivales} from '../historial-tacticas.js';
import {POSN,anaCtx,escala,nota} from '../analisis.js';
import {matchPlayer} from '../parsers.js';
import {analisisDe,filtrarPartidos,seleccionActual,textoSeleccion} from '../seleccion.js';
import {barraFiltros} from './filtros.js';

/* ========== Render: Historial ========== */
const myKey=miTac;
const NUEVA='__xml';
const millones=v=>+v>0?String(Math.round(v/1e5)/10):'';
/* Lista de tácticas guardadas + «Nueva (pegar XML)». Conserva el nombre de un partido antiguo sin táctica guardada. */
function selTactica(id,etiqueta,tid,viejo,tipoPref){
 const L=lista(),g1=L.filter(t=>tipoDe(t)===tipoPref),g2=L.filter(t=>tipoDe(t)!==tipoPref);
 const opt=t=>`<option value="${t.id}" ${t.id===tid?'selected':''}>${esc(t.name)} · ${esc(t.formation)}</option>`;
 const grp=(l,t)=>l.length?`<optgroup label="${t}">${l.map(opt).join('')}</optgroup>`:'';
 const sinSel=!tid||!L.some(t=>t.id===tid);
 return `<label class="f">${etiqueta}<select id="${id}" data-tac="${tipoPref}">
 <option value="" ${sinSel?'selected':''}>${viejo?esc(viejo)+' (sin táctica guardada)':tipoPref==='rival'?'No sé / sin dato':'Elegir…'}</option>
 ${grp(g1,tipoPref==='rival'?'Tácticas de rivales':'Mis tácticas')}${grp(g2,tipoPref==='rival'?'Mis tácticas':'Tácticas de rivales')}
 <option value="${NUEVA}">Nueva: pegar XML…</option></select></label>
 <div id="${id}_nueva" hidden style="margin-top:6px"><label class="f">Nombre de la táctica<input id="${id}_nom" maxlength="40" placeholder="Ej.: 4-4-2 defensivo"></label>
 <label class="f" style="margin-top:6px">XML de la táctica<textarea id="${id}_xml" style="min-height:90px" placeholder="&lt;SoccerTactics&gt;…"></textarea></label>
 <p class="note" style="margin:2px 0 0">Se guardará en ${tipoPref==='rival'?'«Tácticas de rivales»':'«Mis tácticas»'} para los próximos partidos.</p></div>`;
}
const fmtNivel={caro:'más caro',similar:'similar',barato:'más barato'};
const effCol=v=>v>=66?'rgba(16,185,129,.45)':v>=40?'rgba(250,204,21,.3)':'rgba(244,63,94,.35)';
function renderHist(){
 const el=$('#v-historial');
 const e=U.hEdit?S.matches.find(m=>m.id===U.hEdit):null;
 const f=e||U.hPrefill||{date:today(),tourn:'Liga',tier:'m',form:'4-3-3',atk:'Pases cortos',sty:'N',agg:'N',gf:'',gc:''};
 const fm=filtrarPartidos(S.matches,U.fil);
 const ms=[...fm].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const sel=seleccionActual(),usados=new Set(sel.ans.map(a=>a.id));
 const g={};fm.forEach(m=>{(g[myKey(m)]=g[myKey(m)]||[]).push(m)});
 const mt=misTacticas(fm),tr=tacticasRivales(fm),sinValor=fm.filter(m=>!nivelValor(m)).length;
 const rivals=tr.map(r=>r.k);
 const combos=['O-A','O-N','O-P','N-A','N-N','N-P','D-A','D-N','D-P'];
 el.innerHTML=`<h2 style="margin:4px 2px 12px">Historial táctico</h2>
 ${resumenTacticas(mt,tr)}
 <details class="card" id="hForm" ${e||U.hPrefill||!S.matches.length?'open':''}><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center"><h3 style="margin:0">${e?'Editar partido':'+ Registrar partido'}</h3></summary>
 <form id="hf" style="margin-top:8px">
 <div class="g3"><label class="f">Fecha<input id="h_date" type="date" value="${esc(f.date)}"></label><div>${campoCompeticion('h_tourn',f.tourn,'Competición')}</div><label class="f">Nivel rival<select id="h_tier">${Object.keys(TIERS).map(k=>`<option value="${k}" ${f.tier===k?'selected':''}>${TIERS[k].n}</option>`).join('')}</select></label></div>
 <label class="f" style="margin-top:8px">Rival<input id="h_rival" value="${esc(f.rival||'')}" required></label>
 <h3 style="margin:12px 0 6px;font-size:17px">Tácticas</h3>
 <div class="g2">${selTactica('h_tid','Mi táctica',f.tid,f.tid?'':f.tname||f.form,'mia')}<div>${selTactica('h_rtid','Táctica del rival',f.rtid,f.rtid?'':f.rtac,'rival')}</div></div>
 <div class="g3" style="margin-top:8px"><label class="f">Ataque<select id="h_atk">${['Pases cortos','Extremos','Pelotazos','Contragolpe'].map(k=>`<option ${f.atk===k?'selected':''}>${k}</option>`).join('')}</select></label><label class="f">Estilo<select id="h_sty">${Object.entries(STY).map(([k,v])=>`<option value="${k}" ${f.sty===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="f">Agresión<select id="h_agg">${Object.entries(AGG).map(([k,v])=>`<option value="${k}" ${f.agg===k?'selected':''}>${v}</option>`).join('')}</select></label></div>
 <p class="note" style="margin:4px 0 0">Al elegir su táctica se completan ataque, estilo y agresión con los de la táctica; puede cambiarlos si en el partido usó otros.</p>
 <h3 style="margin:12px 0 6px;font-size:17px">Valor de los equipos (millones de USD)</h3>
 <div class="g2"><label class="f">Mi equipo<input id="h_mval" type="number" min="0" step="0.1" inputmode="decimal" value="${millones(f.mval)}" placeholder="Ej.: 15"></label><label class="f">Rival<input id="h_rval" type="number" min="0" step="0.1" inputmode="decimal" value="${millones(f.rval)}" placeholder="Ej.: 12"></label></div>
 <div class="g2" style="margin-top:8px;grid-template-columns:repeat(4,minmax(0,1fr))"><label class="f">Goles a favor<input id="h_gf" type="number" min="0" inputmode="numeric" value="${esc(f.gf)}" required></label><label class="f">Goles en contra<input id="h_gc" type="number" min="0" inputmode="numeric" value="${esc(f.gc)}" required></label><label class="f">Posesión %<input id="h_pos" type="number" min="0" max="100" inputmode="numeric" value="${esc(f.pos??'')}"></label><label class="f">Disparos a puerta<input id="h_shots" type="number" min="0" inputmode="numeric" value="${esc(f.shots??'')}"></label></div>
 <label class="f" style="margin-top:8px">Notas<textarea id="h_notes" style="min-height:70px;font-family:inherit">${esc(f.notes||'')}</textarea></label>
 <div class="row" style="margin-top:10px"><button class="pri" type="submit">${e?'Guardar cambios':'Registrar partido'}</button>${e||U.hPrefill?'<button type="button" data-act="h-cancel">Cancelar</button>':''}</div>
 </form></details>

 ${barraFiltros()}
 <div class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:12em"><b>Rendimiento de jugadores</b><div class="note" style="margin:2px 0 0">Se calcula con ${esc(textoSeleccion(sel))}.</div></div><button class="sec" data-act="go-rend" style="flex:none">Ver rendimiento</button></div>
 ${!fm.length?`<div class="empty">${S.matches.length?'No hay partidos con estos filtros.':'Registra tus partidos para que la app aprenda qué táctica rinde mejor. Desde la pestaña Partidos puedes enviar un análisis al historial con un toque.'}</div>`:`
 <div class="card"><h3>Mis tácticas</h3><div class="scroll"><table><thead><tr><th>Táctica</th><th class="n">Partidos</th><th class="n">Ganados, empatados y perdidos</th><th class="n">Efectividad</th><th class="n">vs más caros</th><th class="n">vs similares</th><th class="n">vs más baratos</th></tr></thead><tbody>${mt.map((r,i)=>`<tr><td>${i===0&&mt.length>1?'<span class="chip g">Mejor</span> ':''}${esc(r.k)}</td><td class="n">${r.pj}${r.pj<3?'*':''}</td><td class="n">${r.pg}-${r.pe}-${r.pp}</td><td class="n" style="font-weight:700;color:${r.eff>=66?'var(--g)':r.eff>=40?'var(--y)':'var(--r)'}">${r.eff}%</td>${['caro','similar','barato'].map(n=>`<td class="n">${r[n].pj?`${r[n].pg}-${r[n].pe}-${r[n].pp}`:'·'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="note">Efectividad = puntos obtenidos / puntos posibles. Rival «más caro» o «más barato» = vale más de 10 % por encima o por debajo de su equipo (criterio propio). * menos de 3 partidos.${sinValor?` ${sinValor} partido${sinValor>1?'s':''} sin valor de los equipos.`:''}</p></div>
 <div class="card"><h3>Tácticas rivales: cuáles nos dañan y qué les funciona</h3><div class="scroll"><table><thead><tr><th>Táctica rival</th><th class="n">Partidos</th><th class="n">Ganados, empatados y perdidos</th><th class="n">Mi efectividad</th><th>Mejor respuesta</th><th class="n">Nos ganó siendo más barato</th><th class="n">Le ganamos siendo más caro</th></tr></thead><tbody>${tr.map(r=>`<tr><td>${esc(r.k)}</td><td class="n">${r.pj}</td><td class="n">${r.pg}-${r.pe}-${r.pp}</td><td class="n" style="font-weight:700;color:${r.eff>=66?'var(--g)':r.eff>=40?'var(--y)':'var(--r)'}">${r.eff}%</td><td>${r.mejor&&r.mias.length>1?`${esc(r.mejor.k)} <span class="mu">${r.mejor.eff}% · ${r.mejor.pj} partido${r.mejor.pj===1?'':'s'}</span>`:r.mejor?`<span class="mu">${esc(r.mejor.k)} (única usada)</span>`:'–'}</td><td class="n" style="${r.nosGanoMasBarato?'color:var(--r);font-weight:700':''}">${r.nosGanoMasBarato}</td><td class="n" style="${r.leGanamosMasCaro?'color:var(--g);font-weight:700':''}">${r.leGanamosMasCaro}</td></tr>`).join('')}</tbody></table></div>
 <p class="note">Ordenadas de la que más puntos nos quita a la que menos. «Nos ganó siendo más barato»: su táctica rindió por sobre lo que indicaba el valor de los equipos.</p></div>
 <div class="card"><h3>Mi táctica vs táctica rival</h3><div class="scroll"><table class="hm"><thead><tr><th>Mi táctica \\ Rival</th>${rivals.map(r=>`<th>${esc(r)}</th>`).join('')}</tr></thead><tbody>${Object.keys(g).map(k=>`<tr><td style="text-align:left;font-weight:600">${esc(k)}</td>${rivals.map(r=>{const a=g[k].filter(m=>suTac(m)===r);if(!a.length)return '<td class="mu">·</td>';const s=stats(a);return `<td style="background:${effCol(s.eff)}">${s.eff}%<small>${s.pj} partido${s.pj===1?'':'s'}${s.pj<3?' · poca muestra':''}</small></td>`}).join('')}</tr>`).join('')}</tbody></table></div></div>
 <div class="card"><h3>Rendimiento por combo${U.fil.tier&&TIERS[U.fil.tier]?' · rival '+TIERS[U.fil.tier].n:''}</h3><div class="scroll"><table class="hm"><thead><tr><th>Combo</th>${Object.values(TIERS).map(t=>`<th>${t.n}</th>`).join('')}<th>Total</th></tr></thead><tbody>${combos.filter(c=>fm.some(m=>m.sty+'-'+m.agg===c)).map(c=>`<tr><td style="text-align:left"><b>${c}</b></td>${[...Object.keys(TIERS),''].map(tk=>{const a=fm.filter(m=>m.sty+'-'+m.agg===c&&(!tk||m.tier===tk));if(!a.length)return '<td class="mu">·</td>';const s=stats(a);return `<td style="background:${effCol(s.eff)}">${s.eff}%<small>${s.pj} partido${s.pj===1?'':'s'}</small></td>`}).join('')}</tr>`).join('')}</tbody></table></div></div>`}
 <h3 style="margin:16px 2px 8px">Partidos registrados (${ms.length}${ms.length!==S.matches.length?' de '+S.matches.length:''})</h3>
 ${ms.map(m=>{const an=analisisDe(m,S.analyses),ab=!!U.hOpen[m.id];const r=+m.gf>+m.gc?['Ganado','g']:+m.gf===+m.gc?['Empate','y']:['Perdido','r'];return `<div class="mp"><div style="display:flex;gap:10px;align-items:center"><span class="chip ${r[1]}" style="font-weight:700">${r[0]} ${esc(m.gf)}-${esc(m.gc)}</span><div style="flex:1"><b>${esc(m.rival)}</b> <span class="mu">${fmtD(m.date)} · ${esc(m.tourn||'')} · ${TIERS[m.tier]?TIERS[m.tier].n:'nivel del rival sin indicar'}</span><div style="font-size:14px">${esc(myKey(m))}${m.sty&&m.agg?` · <b>${esc(m.sty+'-'+m.agg)}</b>`:''} vs ${esc(suTac(m))}${nivelValor(m)?` <span class="mu">· rival ${fmtNivel[nivelValor(m)]} (${millones(m.rval)} M vs ${millones(m.mval)} M)</span>`:''}</div></div></div>
 ${an?`<label class="sel-it" style="border:0;margin-top:4px"><input type="checkbox" data-sel="${an.id}" ${usados.has(an.id)?'checked':''}><span>Usar en el rendimiento de los jugadores</span></label>`:'<p class="note" style="margin:6px 0 0">Sin análisis: pegue las estadísticas en Partidos para ver quiénes jugaron mejor.</p>'}
 <div class="row" style="margin-top:6px">${an?`<button class="sec" data-act="h-open" data-id="${m.id}" aria-expanded="${ab}">${ab?'Ocultar jugadores':'Mejores jugadores'}</button>`:''}<button data-act="h-edit" data-id="${m.id}">Editar</button><button class="dng" data-act="h-del" data-id="${m.id}">Eliminar</button></div>
 ${an&&ab?detallePartido(an):''}</div>`}).join('')}`;
}

/* Resumen al inicio: qué táctica propia conviene contra cada táctica rival y cuál rinde más en general. */
function resumenTacticas(mt,tr){
 if(!mt.length)return '';
 const res=r=>`${r.pg} ganado${r.pg===1?'':'s'}, ${r.pe} empatado${r.pe===1?'':'s'}, ${r.pp} perdido${r.pp===1?'':'s'}`;
 const col=v=>v>=66?'var(--g)':v>=40?'var(--y)':'var(--r)';
 const riv=[...tr].filter(r=>r.k!=='Sin dato').sort((a,b)=>b.pj-a.pj||a.k.localeCompare(b.k));
 const mejor=mt[0];
 return `<div class="card"><h3>¿Qué táctica conviene?</h3>
 <p style="margin:0 0 8px">Su táctica con mejores resultados: <b>${esc(mejor.k)}</b> <span style="color:${col(mejor.eff)};font-weight:700">${mejor.eff} %</span> <span class="mu">· ${mejor.pj} partido${mejor.pj===1?'':'s'} (${res(mejor)})</span></p>
 ${riv.length?`<div class="scroll"><table><thead><tr><th>Contra la táctica rival</th><th>Use</th><th class="n">Efectividad</th><th class="n">Resultados</th></tr></thead><tbody>${riv.map(r=>{const b=r.mejor;return `<tr><td><b>${esc(r.k)}</b> <span class="mu">· ${r.pj} partido${r.pj===1?'':'s'}</span></td><td>${b?esc(b.k)+(r.mias.length===1?' <span class="mu">(única usada)</span>':''):'–'}</td><td class="n" style="font-weight:700;color:${b?col(b.eff):'inherit'}">${b?b.eff+' %':'–'}</td><td class="n">${b?b.pg+'-'+b.pe+'-'+b.pp:'–'}</td></tr>`}).join('')}</tbody></table></div>`:'<p class="note">Aún no hay partidos con la táctica del rival identificada.</p>'}
 <p class="note" style="margin-bottom:0">Efectividad = puntos obtenidos / puntos posibles. Resultados: ganados-empatados-perdidos. Con menos de 3 partidos el dato es poco confiable. Cada partido analizado se suma solo.</p></div>`;
}

/* Jugadores de mi equipo en el partido, de mejor a peor Nota SS. */
function detallePartido(an){
 const me=an.teams[an.mine];if(!me)return '';
 const ctx=anaCtx(an,an.mine),E=escala();
 const rows=me.players.filter(st=>st.min>0).map(st=>({st,p:matchPlayer(st),n:nota(st,ctx)})).sort((a,b)=>(b.n??-1)-(a.n??-1));
 return `<div class="scroll" style="margin-top:8px"><table class="hd-t"><thead><tr><th>Jugador</th><th class="n">${esc(E.corto)}</th><th>Posición</th><th class="n">Minutos</th><th class="n">Goles</th><th class="n">Asistencias</th></tr></thead><tbody>${rows.map((x,i)=>`<tr ${x.p?`class="hj-row" data-act="player" data-id="${x.p.id}"`:''}><td>${i<3?'<span class="chip g">'+(i+1)+'°</span> ':''}${esc(x.st.name)}</td><td class="n"><span class="nota ${E.cls(x.n)}" style="font-size:17px">${x.n??'–'}</span></td><td>${esc(POSN[x.st.po]||x.st.po)}</td><td class="n">${x.st.min}</td><td class="n">${x.st.gs}</td><td class="n">${x.st.a}</td></tr>`).join('')}</tbody></table></div>
 <div class="row" style="margin-top:6px"><button data-act="ana-open" data-id="${an.id}">Ver análisis completo</button></div>`;
}

/* Cambio en las listas de tácticas: muestra el casillero del XML o completa el estilo. */
function cambioTacticaHist(t){
 if(!t.matches||!t.matches('select[data-tac]'))return false;
 const nv=$('#'+t.id+'_nueva');if(nv)nv.hidden=t.value!==NUEVA;
 if(t.id==='h_tid'){const tac=lista().find(x=>x.id===t.value);if(tac){const e=estiloHistorial(tac);if(e.atk)$('#h_atk').value=e.atk;if(e.sty)$('#h_sty').value=e.sty;if(e.agg)$('#h_agg').value=e.agg}}
 return true;
}
/* Lee la táctica elegida; si es nueva, la crea en la biblioteca. Devuelve {id,name,formation} o null; lanza Error con mensaje claro. */
function leerTacticaHist(id,tipo){
 const v=$('#'+id).value;
 if(v===NUEVA){const t=crearTactica($('#'+id+'_nom').value,$('#'+id+'_xml').value,tipo);S.set.tacticas=[...lista(),t];save('set');return t}
 return lista().find(t=>t.id===v)||null;
}

export {stats,myKey,effCol,renderHist,cambioTacticaHist,leerTacticaHist};
