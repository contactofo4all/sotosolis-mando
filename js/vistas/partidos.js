/* Pestaña Partidos: análisis de estadísticas, XML y eventos. */
import {ordenarCrudos} from '../orden-crudos.js';
import {$,clamp,esc,fmtD,fmtM,norm,pctOf,sum,today,uid} from '../util.js';
import {wear} from '../modelo.js';
import {S,U} from '../estado.js';
import {applyRaw,matchPlayer,parseStats,parseTacXML} from '../parsers.js';
import {save} from '../almacen.js';
import {NOTA_COMUN,NOTA_POS,POSN,agg,alerts,anaCtx,escala,interp,nota,tags} from '../analisis.js';
import {campoCompeticion,leerCompeticion} from './competicion.js';
import {crearTactica,identificar,parecidas} from '../tacticas-lib.js';
import {registrarAnalisis} from '../auto-historial.js';
import {fullPitch} from '../graficos.js';
import {MIN_TENDENCIA,ORDEN,evolucion,ordenar,tablaPlantel} from '../historial-jugador.js';
import {comparar,rolDe,sugeridos} from '../comparar.js';
import {R,SK,SKN,aff,setOf} from '../modelo.js';
import {closeSheet,go,openSheet,toast} from '../ui.js';
import {activos,filtrarAnalisis,partidoDe,seleccionActual,textoSeleccion} from '../seleccion.js';
import {barraFiltros,tarjetaSeleccion} from './filtros.js';

/* ========== Render: Partidos ========== */
function renderAna(){
 const el=$('#v-partidos');
 const fil=filtrarAnalisis(S.analyses,S.matches,U.fil);
 const list=[...fil,...(activos(U.fil)?[]:S.analyses.filter(a=>!fil.includes(a)))].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 if(U.ana&&!list.some(a=>a.id===U.ana))U.ana=null;
 if(!U.ana)U.ana=list[0]?list[0].id:null;
 const an=S.analyses.find(a=>a.id===U.ana);
 const chip=a=>{const t=a.teams,ga=t[0]?sum(t[0].players.map(p=>p.gs)):0,gb=t[1]?sum(t[1].players.map(p=>p.gs)):0;return `${fmtD(a.date)} · ${esc(t[0]?t[0].name||'Local':'?')} ${ga}-${gb} ${esc(t[1]?t[1].name||'Visita':'')}`};
 const modo=`<div class="pills" role="group" aria-label="Vista">${[['jugador','Por jugador'],['partido','Por partido']].map(([k,l])=>`<button class="pill" data-act="ana-modo" data-v="${k}" aria-pressed="${(U.anaModo||'jugador')===k}">${l}</button>`).join('')}</div>`;
 if(U.anaModo==='jugador'){el.innerHTML=`<div class="sec-t" style="margin-top:4px"><h2>Rendimiento por jugador</h2><button class="pri" data-act="ana-new" style="flex:none">+ Nuevo partido</button></div>${modo}${barraFiltros()}${tarjetaEvolucion()}${tarjetaSeleccion()}${tarjetaComparar()}${rankingJugadores()}`;return}
 el.innerHTML=`<div class="sec-t" style="margin-top:4px"><h2>Análisis de partidos</h2><button class="pri" data-act="ana-new" style="flex:none">+ Nuevo partido</button></div>
 ${modo}
 ${barraFiltros()}
 ${list.length?`<label class="f" style="margin:0 0 12px">Partido (${list.length})<select id="anaSel">${list.map(a=>`<option value="${a.id}" ${a.id===U.ana?'selected':''}>${chip(a)}</option>`).join('')}</select></label>`:''}
 ${an?anaView(an):`<div class="empty">${S.analyses.length?'No hay partidos analizados con estos filtros.':'Pega la tabla de estadísticas de ManagerZone para analizar tu primer partido.'}</div>`}`;
}
/* Evolución: quién viene mejor o peor, con la Nota SS de cada partido (del más antiguo al más reciente). */
function tarjetaEvolucion(){
 const sel=seleccionActual(),ev=evolucion(S.players,sel.ans);
 if(!ev.filas.length)return '';
 const E=escala(),corto=n=>{const t=String(n).split(' ');return t.length>1?t[0][0]+'. '+t.slice(1).join(' '):n};
 const rivalCorto=a=>{const n=(a.teams[1-a.mine]||{}).name||'Rival';return n.length>12?n.slice(0,11)+'…':n};
 const res=a=>{const g=x=>sum(((a.teams[x]||{}).players||[]).map(p=>+p.gs||0)),f=g(a.mine),c=g(1-a.mine);return f>c?'G':f<c?'P':'E'};
 const lista=(l,signo)=>l.length?l.slice(0,6).map(f=>`<button class="pill" data-act="player" data-id="${f.p.id}">${esc(corto(f.p.name))} <b>${signo}${Math.abs(f.tend.dif).toString().replace('.',',')}</b></button>`).join(''):'<span class="note">Nadie por ahora.</span>';
 const TD={sube:'↑',baja:'↓',estable:'='};
 const cols=[...ev.cols].reverse();// en el teléfono se ve primero lo más reciente
 return `<div class="card"><h3>Cómo vienen los jugadores <span class="est">Cálculo estimado</span></h3>
 <p class="note" style="margin-top:0">Promedio de la Nota SS de los últimos 3 partidos comparado con el de los anteriores (desde ${MIN_TENDENCIA} partidos jugados; cambio de 0,3 o más). Según ${esc(textoSeleccion(sel))}.</p>
 <div style="margin:6px 0"><b style="color:var(--g)">↑ En alza</b><div class="pills" style="flex-wrap:wrap;margin:4px 0 0">${lista(ev.sube,'+')}</div></div>
 <div style="margin:6px 0 10px"><b style="color:var(--r)">↓ En baja</b><div class="pills" style="flex-wrap:wrap;margin:4px 0 0">${lista(ev.baja,'−')}</div></div>
 <div class="scroll"><table class="evo-t"><thead><tr><th>Jugador</th><th class="n">Últimos 3</th><th class="n">Tendencia</th>${cols.map((a,i)=>`<th class="n" title="${esc(a.date)}">${i===0?'<div style="color:var(--c);font-size:11px">Más reciente</div>':''}${esc(fmtD(a.date).slice(0,5))}<div class="mu" style="font-weight:400">${esc(rivalCorto(a))} · ${res(a)}</div></th>`).join('')}</tr></thead>
 <tbody>${ev.filas.map(f=>{const nt=[...f.notas].reverse();return `<tr class="hj-row" data-act="player" data-id="${f.p.id}"><td>${esc(corto(f.p.name))}<div class="mu" style="font-size:12px">${esc(POSN[f.po]||f.po)}</div></td><td class="n"><b>${f.ult3??'–'}</b></td><td class="n">${f.tend?`<span class="hj-tend ${f.tend.dir}">${TD[f.tend.dir]}</span> <span class="mu">${f.tend.dif>0?'+':''}${f.tend.dif}</span>`:`<span class="mu" style="font-size:12px">${f.pj} de ${MIN_TENDENCIA} partidos</span>`}</td>${nt.map(x=>x?`<td class="n"><span class="nota ${E.cls(x.n)}" style="font-size:16px">${x.n??'–'}</span>${x.min<45?`<div class="mu" style="font-size:11px">${x.min}'</div>`:''}</td>`:'<td class="n mu">·</td>').join('')}</tr>`}).join('')}</tbody></table></div>
 <p class="note" style="margin-bottom:0">Columnas de partidos: los últimos ${cols.length} (de ${ev.total}), del más reciente al más antiguo; deslice hacia el lado para ver los anteriores. G/E/P = ganado, empatado o perdido. «·» = no jugó; bajo la nota, los minutos si jugó menos de 45. Toque un jugador para ver su ficha.</p></div>`;
}
/* Comparar jugadores: elegir posición y hasta 4 jugadores; se marca el mejor valor de cada fila. */
const MAX_CMP=4;
function tarjetaComparar(){
 const filas=tablaPlantel(S.players,seleccionActual().ans);if(!filas.length)return '';
 const po=U.cmpPos||'',dePos=filas.filter(f=>!po||f.po===po).sort((a,b)=>b.min-a.min||a.p.name.localeCompare(b.p.name));
 let sel=(U.cmpSel||[]).filter(id=>filas.some(f=>f.p.id===id));
 if(!sel.length)sel=sugeridos(filas,po,2);
 U.cmpSel=sel;
 const elegidos=sel.map(id=>filas.find(f=>f.p.id===id)).filter(Boolean);
 const E=escala(),c=comparar(elegidos);
 const corto=n=>{const t=String(n).split(' ');return t.length>1?t[0][0]+'. '+t.slice(1).join(' '):n};
 const celda=(r,i)=>{const v=r.vals[i];if(v==null)return '<td class="n mu">–</td>';const b=r.mejor.has(i);return `<td class="n${b?' cmp-best':''}">${r.k==='prom'?`<span class="nota ${E.cls(+v)}" style="font-size:17px">${esc(v)}</span>`:esc(v)}${b&&r.k!=='prom'?' ▲':''}</td>`};
 // Habilidades del puesto (benchmark Senior/Sub-21 según la edad) y afinidad: cálculo estimado
 const roles=elegidos.map(f=>{const set=setOf(f.p),k=rolDe(f.po,set);return {set,k,b:k&&R[set][k]?R[set][k].b:null}});
 const claves=[...new Set(roles.flatMap(r=>r.b?Object.keys(r.b):[]))].sort((a,b)=>SK.indexOf(a)-SK.indexOf(b));
 const filaSk=k=>{const v=elegidos.map(f=>f.p.s[k]),mx=Math.max(...v),dif=new Set(v).size>1;return `<tr><td>${esc(SKN[k])}</td>${v.map(x=>`<td class="n${dif&&x===mx?' cmp-best':''}">${x}${dif&&x===mx?' ▲':''}</td>`).join('')}</tr>`};
 const af=roles.map((r,i)=>r.k?aff(elegidos[i].p,r.set,r.k).pct:null),afMx=Math.max(...af.filter(x=>x!=null));
 return `<div class="card" id="cmpCard"><h3>Comparar jugadores <span class="est">Cálculo estimado</span></h3>
 <div class="pills">${[['','Todas'],['Ar','Arqueros'],['De','Defensas'],['Me','Mediocampistas'],['At','Delanteros']].map(([k,l])=>`<button class="pill" data-act="cmp-pos" data-v="${k}" aria-pressed="${po===k}">${l}</button>`).join('')}</div>
 <p class="note" style="margin:0 0 6px">Elija hasta ${MAX_CMP} jugadores (${elegidos.length} elegidos). Se ordenan por minutos jugados.</p>
 <div class="pills" style="flex-wrap:wrap">${dePos.map(f=>`<button class="pill" data-act="cmp-tog" data-id="${f.p.id}" aria-pressed="${sel.includes(f.p.id)}">${esc(f.p.num)}. ${esc(corto(f.p.name))} <span class="mu">${f.min}'</span></button>`).join('')||'<span class="note">No hay jugadores con minutos en esa posición.</span>'}</div>
 ${elegidos.length<2?'<p class="note">Elija al menos 2 jugadores para comparar.</p>':`
 <div class="scroll"><table class="cmp-t"><thead><tr><th></th>${elegidos.map(f=>`<th class="n"><button class="hj-s" data-act="player" data-id="${f.p.id}">${esc(corto(f.p.name))}</button><div class="mu" style="font-weight:400">${esc(POSN[f.po]||f.po)} · ${f.p.age} años</div></th>`).join('')}</tr></thead>
 <tbody>${c.map(r=>`<tr><td>${esc(r.l)}</td>${elegidos.map((_,i)=>celda(r,i)).join('')}</tr>`).join('')}
 <tr><th colspan="${elegidos.length+1}" style="padding-top:12px">Habilidades del puesto</th></tr>
 <tr><td>Afinidad con su puesto</td>${af.map(x=>`<td class="n${x!=null&&x===afMx&&new Set(af).size>1?' cmp-best':''}">${x==null?'–':x+'%'}</td>`).join('')}</tr>
 ${claves.map(filaSk).join('')}</tbody></table></div>
 <p class="note">▲ = mejor valor de la fila (en tarjetas, el menor). Por 90': solo desde 90 minutos jugados. Habilidades del ideal ${roles.some(r=>r.set==='u21')?'Senior o Sub-21 según la edad':'Senior'} de su posición habitual. Con pocos partidos, la comparación es poco confiable.</p>`}</div>`;
}

/* Tabla del plantel con todos los partidos analizados. Toca una fila para abrir la ficha. */
function rankingJugadores(){
 const sel=seleccionActual(),filas=tablaPlantel(S.players,sel.ans);
 if(!filas.length)return '<div class="empty">No hay jugadores con minutos en los partidos elegidos.</div>';
 const E=escala(),k=ORDEN[U.hjSort]?U.hjSort:'prom',pc=v=>v==null?'–':v+'%';
 const TD={sube:'↑',baja:'↓'};
 const cols=[['prom',E.corto],['pj','Partidos'],['min','Minutos'],['gs','Goles'],['a','Asistencias'],['pasp','Pases %'],['entp','Entradas %'],['int','Intercepciones']];
 const th=cols.map(([c,l])=>`<th class="n"><button class="hj-s" data-act="hj-sort" data-v="${c}" aria-pressed="${k===c}" aria-label="Ordenar por ${esc(ORDEN[c])}">${esc(l)}${k===c?' ▾':''}</button></th>`).join('');
 return `<div class="card"><p class="note" style="margin-top:0">Según ${esc(textoSeleccion(sel))} · ${filas.length} jugadores con minutos. ${esc(E.nombre)}: promedio por partido, <span class="est">Cálculo estimado</span>. ↑/↓: tendencia de los últimos 3 partidos (desde 4 partidos). Toca un jugador para ver su ficha.</p>
 <div class="scroll"><table><thead><tr><th>Jugador</th><th>Posición</th>${th}</tr></thead><tbody>${ordenar(filas,k).map(f=>`<tr class="hj-row" data-act="player" data-id="${f.p.id}"><td>${esc(f.p.num)}. ${esc(f.p.name)}${f.tend&&f.tend.dir!=='estable'?` <span class="hj-tend ${f.tend.dir}" title="Tendencia">${TD[f.tend.dir]}</span>`:''}</td><td>${esc(POSN[f.po]||f.po)}</td><td class="n"><span class="nota ${E.cls(f.prom)}" style="font-size:17px">${f.prom??'–'}</span></td><td class="n">${f.pj}</td><td class="n">${f.min}</td><td class="n">${f.gs}</td><td class="n">${f.a}</td><td class="n">${pc(f.pasp)}</td><td class="n">${pc(f.entp)}</td><td class="n">${f.int}</td></tr>`).join('')}</tbody></table></div></div>`;
}
/* Cómo se calcula la Nota SS: se arma con los mismos pesos que usa nota(), para que el texto no quede desactualizado. */
function explicacionNota(){
 const C=NOTA_COMUN,P=NOTA_POS,n=v=>String(v).replace('.',',');
 return `<details class="card" style="margin:-4px 0 12px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">¿Cómo se calcula la Nota SS?</summary>
 <p class="note" style="margin-top:4px">Nota de 0 a 10 calculada solo con las estadísticas de este partido. Es un cálculo propio, no la nota oficial de ManagerZone.</p>
 <ul style="margin:6px 0;padding-left:20px;font-size:14px">
 <li>Todos parten en 6 (cumplió).</li>
 <li>Las acciones repetidas (pases, entradas, intercepciones, remates y atajadas) se cuentan por cada 90 minutos y pesan según los minutos jugados: completas desde el minuto ${C.minutosPesoCompleto}.</li>
 <li>Goles, asistencias, goles en contra y tarjetas valen completos, aunque haya jugado poco.</li>
 <li>Precisión de pases: suma o resta como máximo 1 punto, y cuenta completa desde ${C.pasesPesoCompleto} pases.</li>
 <li>Goles recibidos mientras estaba en cancha: arquero −${n(P.Ar.recibido)}, defensa −${n(P.De.recibido)} y mediocampista −${n(P.Me.recibido)} por gol. Valla invicta jugando ${C.invictaMinutos} minutos o más: arquero +${n(P.Ar.invicta)} y defensa +${n(P.De.invicta)}.</li>
 <li>Resultado del equipo: victoria +${n(C.victoria)} y derrota −${n(C.derrota)}. Gol en contra −${n(C.golEnContra)}, tarjeta amarilla −${n(C.amarilla)} y tarjeta roja −${n(C.roja)}.</li>
 <li>Sobre ${n(C.techoSuave)}, cada punto vale la mitad, para que el 10 sea excepcional.</li></ul>
 <div class="scroll"><table><thead><tr><th>Por cada 90 minutos</th><th class="n">Arquero</th><th class="n">Defensa</th><th class="n">Mediocampista</th><th class="n">Delantero</th></tr></thead><tbody>
 <tr><td>Gol / asistencia</td>${['Ar','De','Me','At'].map(k=>`<td class="n">+${n(P[k].gol)} / +${n(P[k].asis)}</td>`).join('')}</tr>
 <tr><td>Atajada</td><td class="n">+0,35</td><td class="n">–</td><td class="n">–</td><td class="n">–</td></tr>
 <tr><td>Entrada ganada / perdida</td><td class="n">–</td><td class="n">+0,3 / −0,15</td><td class="n">+0,25 / −0,1</td><td class="n">+0,1 / –</td></tr>
 <tr><td>Intercepción</td><td class="n">–</td><td class="n">+0,3</td><td class="n">+0,25</td><td class="n">+0,1</td></tr>
 <tr><td>Pase bueno</td><td class="n">–</td><td class="n">–</td><td class="n">+0,04</td><td class="n">+0,03</td></tr>
 <tr><td>Remate a puerta</td><td class="n">–</td><td class="n">–</td><td class="n">+0,2</td><td class="n">+0,2 (máximo +1,2)</td></tr>
 <tr><td>Remate desviado</td><td class="n">–</td><td class="n">–</td><td class="n">–</td><td class="n">−0,1</td></tr>
 <tr><td>No remató (45 minutos o más)</td><td class="n">–</td><td class="n">–</td><td class="n">–</td><td class="n">−0,4</td></tr>
 <tr><td>Peso de la precisión de pases</td>${['Ar','De','Me','At'].map(k=>`<td class="n">${P[k].pasPeso===1?'completo':'la mitad'}</td>`).join('')}</tr>
 </tbody></table></div></details>`;
}
function anaView(an){
 const mi=an.mine,me=an.teams[mi],op=an.teams[1-mi];
 if(!me)return '<div class="empty">Este análisis no tiene equipos válidos.</div>';
 const ctx=anaCtx(an,mi),A=agg(me),B=op?agg(op):agg({players:[]});
 const gf=A.gs,gc=B.gs;
 const posMe=me.sum&&me.sum.poss?+me.sum.poss:(A.pos+B.pos?Math.round(A.pos/(A.pos+B.pos)*100):50);
 const posOp=op&&op.sum&&op.sum.poss?+op.sum.poss:100-posMe;
 const metrics=[['Posesión %',posMe,posOp],['Disparos',A.dis,B.dis],['Disparos a puerta',A.dg,B.dg],['Pases %',pctOf(A.pase,A.pas),pctOf(B.pase,B.pas)],['Entradas %',pctOf(A.ente,A.ent),pctOf(B.ente,B.ent)],['Intercepciones',A.int,B.int],['Atajadas',A.par,B.par],['Córners',A.cor,B.cor]];
 const opName=op?op.name||'Rival':'Rival';
 const homeFirst=mi===0;
 const E=escala();
 const rows=me.players.map(st=>{const p=matchPlayer(st);return {st,p,n:nota(st,ctx)}});
 const played=rows.filter(x=>x.st.min>0).sort((a,b)=>(b.n??-1)-(a.n??-1));
 const mvp=played[0];
 const sumRow=(tm,label)=>tm&&tm.sum&&Object.keys(tm.sum).length?`<tr><td>${esc(label)}</td><td class="n">${tm.sum.value?fmtM(tm.sum.value):'–'}</td><td class="n">${tm.sum.age??'–'}</td><td class="n">${tm.sum.fouls??'–'}</td><td class="n">${tm.sum.corners??'–'}</td><td class="n">${tm.sum.sog??'–'}</td><td class="n">${tm.sum.poss!=null?tm.sum.poss+'%':'–'}</td></tr>`:'';
 const sr=sumRow(me,me.name||S.set.club)+sumRow(op,opName);
 return `<div class="card"><div class="score">
  <div class="tm ${homeFirst?'me':''}">${esc(an.teams[0].name||'Local')}</div><div class="big">${sum(an.teams[0].players.map(p=>p.gs))} – ${an.teams[1]?sum(an.teams[1].players.map(p=>p.gs)):0}</div><div class="tm ${homeFirst?'':'me'}">${esc(an.teams[1]?an.teams[1].name||'Visita':'')}</div></div>
  <p class="note" style="text-align:center;margin:6px 0 0">${fmtD(an.date)} · ${esc(an.comp||'')} · ${ctx.dur} min · ${gf>gc?'<b style="color:var(--g)">Victoria</b>':gf===gc?'<b style="color:var(--y)">Empate</b>':'<b style="color:var(--r)">Derrota</b>'}${mvp?` · Mejor nota: <b>${esc(mvp.st.name)}</b> ${mvp.n}`:''}</p>
  <label class="sel-it" style="border:0;justify-content:center;margin-top:6px"><input type="checkbox" data-sel="${an.id}" ${seleccionActual().ans.some(a=>a.id===an.id)?'checked':''}><span>Usar en el rendimiento de los jugadores</span></label>
  <div class="row" style="margin-top:6px">${(m=>m?`<button class="sec" data-act="h-goto" data-id="${m.id}">Ver en historial</button>`:'<button class="sec" data-act="ana-hist">Registrar en historial</button>')(partidoDe(an,S.matches))}<button data-act="ana-raw">Editar XML</button><button class="dng" data-act="ana-del" style="flex:0 1 130px">Eliminar</button></div></div>
 <div class="card"><div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:4px"><span style="color:var(--g)">${esc(me.name||S.set.club)}</span><span class="mu">${esc(opName)}</span></div>
  ${metrics.map(([l,a,b])=>{const t=(+a)+(+b)||1;return `<div class="cmp"><span class="lbl">${l}</span><b>${a}</b><div class="two"><span style="width:${a/t*100}%"></span><span style="width:${b/t*100}%"></span></div><b>${b}</b></div>`}).join('')}
  ${sr?`<div class="scroll" style="margin-top:10px"><table><thead><tr><th>Resumen</th><th class="n">Valor</th><th class="n">Edad</th><th class="n">Faltas</th><th class="n">Córners</th><th class="n">Disparos a puerta</th><th class="n">Posesión</th></tr></thead><tbody>${sr}</tbody></table></div>`:''}
  <p class="note" style="margin-bottom:0">${me.check&&me.check.ok!=null?(me.check.ok?'Validación: ':'Atención: ')+esc(me.check.msg):''}</p></div>
 ${formCard(an)}${timelineCard(an)}
 <div class="sec-t"><h3 style="margin:0">Cómo jugó cada jugador</h3><span class="est">${E.nombre} · Cálculo estimado</span></div>
 ${explicacionNota()}
 ${rows.map(({st,p,n},i)=>{const tg=tags(st),al=alerts(st,ctx),open=U.open[an.id+'-'+i];return `<div class="mp"><button class="mp-h" data-act="ana-toggle" data-k="${an.id}-${i}" aria-expanded="${!!open}">
  <span class="nota ${E.cls(n)}">${n??'–'}</span>
  <span style="flex:1"><b>${esc(st.num)}. ${esc(st.name)}</b> <span class="mu">${esc(POSN[st.po]||st.po)} · ${st.min} min</span><br>${tg.map(([t,c])=>`<span class="chip ${c}">${t}</span>`).join(' ')} ${al.map(a=>`<span class="chip w">${esc(a)}</span>`).join(' ')}${!p?'<span class="chip r">Sin cruce</span>':''}</span></button>
  ${open?`<ul>${interp(st,p,ctx).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
  <div class="kv"><div>Goles / asistencias<b>${st.gs} / ${st.a}</b></div><div>Remates / a puerta<b>${st.dis} / ${st.dg}</b></div><div>Pases buenos<b>${st.pase}/${st.pas} · ${st.pasp}%</b></div><div>Entradas ganadas<b>${st.ente}/${st.ent} · ${st.entp}%</b></div><div>Intercepciones<b>${st.int}</b></div><div>Posesión<b>${st.posp}%</b></div><div>Distancia de pase<b>${st.distpas}</b></div><div>Atajadas<b>${st.par}</b></div><div>Distancia recorrida<b>${st.dist}</b></div><div>Goles en contra<b>${st.ec||0}</b></div><div>Tiros libres ejecutados<b>${st.tl||0}</b></div><div>Tarjetas<b>${st.ta} amarilla${st.ta===1?'':'s'} · ${st.tr} roja${st.tr===1?'':'s'}</b></div></div>
  ${p?`<div class="row" style="margin-top:8px"><button data-act="player" data-id="${p.id}">Ver ficha de ${esc(p.name.split(' ')[0])}</button></div>`:''}`:''}</div>`}).join('')}
 ${op?`<div class="card"><h3>${esc(opName)} · scouting</h3><div class="scroll"><table><thead><tr><th>Jugador</th><th>Posición</th><th class="n">Minutos</th><th class="n">Goles</th><th class="n">Remates (a puerta)</th><th class="n">Pases %</th><th class="n">Entradas %</th><th class="n">Atajadas</th><th class="n">${E.corto}</th></tr></thead><tbody>${op.players.map(st=>{const c2=anaCtx(an,1-mi),n2=nota(st,c2);return `<tr><td>${esc(st.num)}. ${esc(st.name)}</td><td>${esc(POSN[st.po]||st.po)}</td><td class="n">${st.min}</td><td class="n">${st.gs}</td><td class="n">${st.dis} (${st.dg})</td><td class="n">${st.pasp}%</td><td class="n">${st.entp}%</td><td class="n">${st.par}</td><td class="n"><span class="nota ${E.cls(n2)}" style="font-size:17px">${n2??'–'}</span></td></tr>`}).join('')}</tbody></table></div>${op.check&&op.check.ok!=null?`<p class="note">${esc(op.check.msg)}</p>`:''}</div>`:''}
 ${an.xml?`<div class="card"><h3>Inspector XML</h3>${an.xml.ok?'':`<p style="color:var(--r)">${esc(an.xml.msg)}</p>`}<p class="note">${an.xml.total||0} etiquetas leídas. Si el esquema cambia, aquí ves qué contiene.</p><div class="scroll"><table><thead><tr><th>Etiqueta</th><th class="n">Cantidad</th><th>Atributos</th></tr></thead><tbody>${(an.xml.tags||[]).map(t=>`<tr><td>${esc(t.n)}</td><td class="n">${t.c}</td><td style="white-space:normal">${esc(t.a.join(', '))}</td></tr>`).join('')}</tbody></table></div>${an.xml.players&&an.xml.players.length?`<p class="note">Jugadores detectados en el XML: ${esc(an.xml.players.join(', '))}</p>`:''}</div>`:''}`;
}
function openNewAna(){
 U.naSwap=false;
 openSheet(`<h2 style="margin:6px 0 4px">Nuevo análisis</h2>
 <p class="note" style="margin-top:0">1) Pega la tabla de estadísticas de ManagerZone de ambos equipos, tal como se copia (nombre del equipo, encabezado y jugadores). El primer equipo de la tabla es el local. 2) Pega el XML de táctica de ambos equipos.</p>
 <div class="g2"><label class="f">Fecha<input id="na_date" type="date" value="${today()}"></label><div>${campoCompeticion('na_comp','Liga')}</div></div>
 <label class="f" style="margin-top:8px">Tabla de estadísticas<textarea id="na_txt" style="min-height:170px" placeholder="SOTOSOLIS F.C&#10;Po  Min  Gs  A  Dis …&#10;1&#10;S. Lung&#10;Ar  93'  0  0 …"></textarea></label>
 <div id="naDet"><p class="note" style="margin:4px 0 0">Al pegar la tabla se detectan aquí el local, la visita y su equipo.</p></div>
 <div class="g2" style="margin-top:8px"><label class="f">Valor de mi equipo (millones USD)<input id="na_mv" type="number" min="0" step="0.1" inputmode="decimal" placeholder="Ej.: 15"></label><label class="f">Valor del rival (millones USD)<input id="na_rv" type="number" min="0" step="0.1" inputmode="decimal" placeholder="Ej.: 12"></label></div>
 <div class="g2" style="margin-top:8px"><label class="f">Mi posesión % (opcional)<input id="na_pm" type="number" inputmode="numeric"></label><label class="f">Posesión rival % (opcional)<input id="na_po" type="number" inputmode="numeric"></label></div>
 ${rawFields('na',null)}
 <button class="pri" data-act="ana-proc" style="width:100%;margin-top:10px">Procesar partido</button><div id="naOut"></div>`);
}
/* Su equipo: por el nombre del club (sin espacios ni puntos) o, si no coincide, por la cantidad de jugadores reconocidos del plantel. */
const compacto=t=>norm(t).replace(/[^a-z0-9]/g,'');
function equipoPropio(teams){
 const club=compacto(S.set.club);
 let i=club?teams.findIndex(t=>{const n=compacto(t.name);return n&&(n.includes(club)||club.includes(n))}):-1;
 if(i<0){const sc=teams.map(t=>t.players.filter(st=>matchPlayer(st)).length);i=sc.length?sc.indexOf(Math.max(...sc)):0}
 return i;
}
function equiposPegados(){
 const teams=parseStats($('#na_txt').value);
 if(U.naSwap&&teams.length===2)teams.reverse();
 return teams;
}
/* Muestra lo detectado mientras se pega la tabla. */
function detectarEquipos(){
 const el=$('#naDet');if(!el)return;
 const t=equiposPegados();
 if(!t.length){el.innerHTML=$('#na_txt').value.trim()?'<p class="note" style="margin:4px 0 0;color:var(--o)">Todavía no se reconocen jugadores en la tabla.</p>':'';return}
 const mi=equipoPropio(t),nm=(x,k)=>esc(x&&x.name?x.name:k);
 const val=t.map((x,i)=>x.check&&x.check.ok===false?`<li>${nm(x,i?'Visita':'Local')}: ${esc(x.check.msg)}</li>`:'').join('');
 el.innerHTML=`<div class="card" style="margin:8px 0 0;padding:10px 12px"><div class="kv" style="margin:0;grid-template-columns:repeat(2,minmax(0,1fr))"><div>Local<b>${nm(t[0],'Local')}${mi===0?' · su equipo':''}</b></div><div>Visita<b>${t[1]?nm(t[1],'Visita'):'—'}${mi===1?' · su equipo':''}</b></div></div>
 <p class="note" style="margin:6px 0 0">${t.map(x=>x.players.length).join(' + ')} jugadores.${t.length<2?' Falta el segundo equipo.':''}</p>${val?`<ul class="note" style="color:var(--o);margin:4px 0 0;padding-left:18px">${val}</ul>`:''}
 ${t.length===2?'<button data-act="na-swap" style="margin-top:6px">Invertir local y visita</button>':''}</div>`;
}
/* Los eventos 2D no se pueden copiar desde MZ (dic. 2026): el campo solo aparece en análisis antiguos que ya los traen. */
const valor=id=>{const e=$(id);return e?e.value:''};
const readRaw=p=>({hx:valor('#'+p+'_hx'),ax:valor('#'+p+'_ax'),he:valor('#'+p+'_he'),ae:valor('#'+p+'_ae')});
function rawFields(pfx,an){
 const r=(an&&an.raw)||{};
 const ta=(k,l,ph)=>`<label class="f" style="margin-top:8px">${l}<textarea id="${pfx}_${k}" style="min-height:90px" placeholder="${esc(ph)}">${esc(r[k]||'')}</textarea></label>`;
 return `<h3 style="margin:14px 0 0;font-size:17px">Tácticas (XML, obligatorio)</h3>
 <p class="note" style="margin:2px 0 0">En la vista 2D del partido usa «CopiarXML(local)» y «CopiarXML(visitante)». Con ellos se identifica la táctica de cada equipo.</p>
 ${ta('hx','XML local','<?xml version="1.0" ?><SoccerTactics>…')}${ta('ax','XML visitante','<?xml version="1.0" ?><SoccerTactics>…')}
 ${r.he||r.ae?`<details style="margin-top:8px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">Eventos de la vista 2D (opcional)</summary>
 <p class="note" style="margin:0">Copia la lista de eventos de cada lado (atajadas, goles, remates desviados y cambios).</p>
 ${ta('he','Eventos local (columna izquierda)',"7' Tomas Donovan(1) Save")}${ta('ae','Eventos visitante (columna derecha)',"28' Carlos Alberto Fierro(7) Goal")}</details>`:''}`;
}
function openRaw(an){
 openSheet(`<h2 style="margin:6px 0 4px">XML del partido</h2><p class="note" style="margin-top:0">${esc(an.teams.map(t=>t.name).join(' vs '))} · ${fmtD(an.date)}</p>${rawFields('xa',an)}<button class="pri" data-act="raw-save" style="width:100%;margin-top:10px">Guardar y analizar</button>`);
}
function tacPitch(t,mine){
 return fullPitch(t.pos.map((p,i)=>{
  const X=clamp(3+p.x/210*94,6,94),Y=clamp(3+p.y/330*144,6,144);
  const pl=mine?S.players.find(q=>q.pid&&q.pid===p.pid):null;
  return `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="5" fill="${p.pos==='goalie'?'#facc15':mine?'#10B981':'#a3a3a3'}" stroke="#fff" stroke-width=".7"/><text x="${X.toFixed(1)}" y="${(Y+1.6).toFixed(1)}" text-anchor="middle" font-size="4.4" font-weight="700" fill="#03121a" font-family="Barlow Condensed,sans-serif">${pl?esc(pl.num):i+1}</text>${pl?`<text x="${X.toFixed(1)}" y="${(Y+9.6).toFixed(1)}" text-anchor="middle" font-size="4" fill="#fff" font-weight="600" font-family="Barlow,sans-serif">${esc(pl.name.split(' ').slice(-1)[0])}</text>`:''}`;
 }).join(''));
}
function tacNombre(t,lado){
 const m=identificar(t);
 if(m&&m.ok)return `<span style="font-family:var(--hd);font-size:24px;white-space:nowrap">${esc(m.t.name)}</span> <span class="mu">${esc(m.formation)}${m.variante&&m.varNombre?' · '+esc(m.varNombre):''}${m.reflejada?' · reflejada':''}</span>${corregirTactica(t,m.t,lado)}`;
 const otras=parecidas(t).slice(0,8);
 return `<span style="font-family:var(--hd);font-size:24px;white-space:nowrap">${esc(t.formation||'—')}</span><br><span class="note">Sin identificar.</span>
 ${otras.length?`<label class="f" style="margin-top:4px">Es la misma que<select id="tu_${lado}"><option value="">Elegir…</option>${otras.map((x,i)=>`<option value="${x.t.id}">${esc(x.t.name)} · ${esc(x.t.formation)}${i===0?' (la más parecida)':''}</option>`).join('')}</select></label>
 <button data-act="tac-asig" data-s="${lado}" style="margin-top:6px;width:100%">Asignar esa táctica</button>`:''}
 <button data-act="tac-save-xml" data-s="${lado}" style="margin-top:6px;width:100%">O guardarla como nueva</button>`;
}
/* Corregir la táctica reconocida: cambiar su nombre o indicar que es la misma que otra (se unen). */
function corregirTactica(tac,t,lado){
 const otras=parecidas(tac).filter(x=>x.t.id!==t.id).slice(0,8);
 // Táctica guardada por el usuario: solo se corrige este partido (unir o renombrar cambiaría la táctica en todos los partidos).
 if(!t.auto)return `<details style="margin-top:4px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">¿No era ${esc(t.name)}?</summary>
 <label class="f">En este partido jugó<select id="tu_${lado}"><option value="">Elegir…</option>${otras.map(x=>`<option value="${x.t.id}">${esc(x.t.name)} · ${esc(x.t.formation)}</option>`).join('')}<option value="nueva">Una táctica que no tengo guardada</option></select></label>
 <button data-act="tac-reasig" data-s="${lado}" style="width:100%;margin-top:6px">Corregir este partido</button>
 <p class="note" style="margin:4px 0 0">Solo cambia este partido; ${esc(t.name)} no se modifica.</p></details>`;
 return `${t.auto?'<p class="note" style="margin:2px 0 0;color:var(--y)">Táctica nueva, guardada con nombre genérico para acumular datos.</p>':''}
 <details ${t.auto?'open':''} style="margin-top:4px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">Corregir táctica</summary>
 ${otras.length?`<label class="f">Es la misma que<select id="tu_${lado}"><option value="">Elegir…</option>${otras.map((x,i)=>`<option value="${x.t.id}">${esc(x.t.name)} · ${esc(x.t.formation)}${i===0?' (la más parecida)':''}</option>`).join('')}</select></label>
 <button data-act="tac-unir" data-id="${t.id}" data-s="${lado}" style="width:100%;margin-top:6px">Unir con esa táctica</button>`:''}
 <label class="f" style="margin-top:8px">O cambiar el nombre<input id="tr_${lado}" maxlength="40" value="${esc(t.name)}"></label>
 <button data-act="tac-ren" data-id="${t.id}" data-s="${lado}" style="width:100%;margin-top:6px">Cambiar nombre</button></details>`;
}
function formCard(an){
 if(!an.tac||(!an.tac.home&&!an.tac.away))return '';
 const ms=an.mine===0?'home':'away',os=ms==='home'?'away':'home',me=an.tac[ms],op=an.tac[os];
 const nm=s=>(an.teams[s==='home'?0:1]||{}).name||(s==='home'?'Local':'Visita');
 const same=me&&op&&me.ok&&op.ok&&me.pos.map(p=>p.pid).sort().join()===op.pos.map(p=>p.pid).sort().join();
 const blk=(t,s,mine)=>!t?`<div><b>${esc(nm(s))}</b><p class="note">Sin XML.</p></div>`:!t.ok?`<div><b>${esc(nm(s))}</b><p class="note" style="color:var(--o)">${esc(t.msg)}</p></div>`:`<div><div style="min-height:58px"><b style="display:block;${mine?'color:var(--g)':''}">${esc(nm(s))}</b>${tacNombre(t,s)}</div>${tacPitch(t,mine)}${[t.tactics,t.playstyle,t.aggression].some(Boolean)?`<p class="note">Táctica: ${esc([t.tactics,t.playstyle,t.aggression].filter(Boolean).join(' · '))}</p>`:''}</div>`;
 let map='';
 if(me&&me.ok){
  const mapped=me.pos.filter(p=>S.players.some(q=>q.pid===p.pid)).length;
  const cand=[...new Set((an.teams[an.mine]||{players:[]}).players.filter(st=>st.min>0).map(matchPlayer).filter(Boolean))];
  const rest=S.players.filter(p=>!cand.includes(p)).sort((a,b)=>a.num-b.num);
  const opt=(q,cur)=>`<option value="${q.id}" ${cur===q?'selected':''}>${esc(q.num)}. ${esc(q.name)}</option>`;
  map=`<details id="pidDet" ${U.pidOpen?'open':''} style="margin-top:6px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">Vincular IDs (pid) con tus jugadores · ${mapped}/${me.pos.length}</summary>
  <p class="note" style="margin-top:0">El pid aparece en la dirección del perfil del jugador en ManagerZone (…&pid=221844537). Se asigna una sola vez: queda en su ficha y los próximos XML lo reconocen solos.</p>
  ${me.pos.map((p,i)=>{const cur=S.players.find(q=>q.pid===p.pid);return `<label class="f" style="margin-top:6px">${i+1} · ${p.pos==='goalie'?'Arquero':'Jugador de campo'} · pid ${esc(p.pid)}<select class="pidmap" data-pid="${esc(p.pid)}"><option value="">Sin asignar</option><optgroup label="Jugaron este partido">${cand.map(q=>opt(q,cur)).join('')}</optgroup><optgroup label="Resto del plantel">${rest.map(q=>opt(q,cur)).join('')}</optgroup></select></label>`}).join('')}</details>`;
 }
 const o=an.orden||{},corr=[o.xml==='invertido'&&'los XML de táctica',o.eventos==='invertido'&&'los eventos'].filter(Boolean);
 const aviso=corr.length?`<p class="note" style="margin-top:0;color:var(--c)">Se pegaron en el lado contrario y se corrigieron solos: ${corr.join(' y ')} (se reconoció su táctica y los nombres de cada equipo).</p>`:o.xml==='sin_dato'?'<p class="note" style="margin-top:0;color:var(--o)">No se pudo comprobar cuál XML es el suyo (su táctica no está guardada o ambas se parecen a tácticas suyas). Revise que la de su equipo sea la correcta.</p>':'';
 const inv=[me&&me.invertida&&'su equipo',op&&op.invertida&&'el rival'].filter(Boolean);
 const avisoInv=inv.length?`<p class="note" style="margin-top:0;color:var(--c)">El XML de ${inv.join(' y de ')} venía invertido (delanteros junto al propio arco) y se dio vuelta para dibujarlo y reconocer la táctica.</p>`:'';
 return `<div class="card"><h3>Formaciones del partido (XML)</h3>${aviso}${avisoInv}<div class="g2">${blk(me,ms,true)}${blk(op,os,false)}</div>
 <p class="note">Formación deducida agrupando a los jugadores por altura en la cancha, desde la defensa hacia el ataque. El nombre sale de «Mis tácticas» (pestaña Tácticas): se compara la ubicación de los 10 jugadores de campo. Amarillo = arquero.${me&&me.ok&&!me.alt?' Las posiciones alternativas del XML (x1/y1, x2/y2) son iguales a la base.':''}${me&&me.ok&&!me.tactics&&!me.playstyle?' El XML no trae estilo ni agresión (vienen como «null»).':''}</p>
 ${same?'<p class="note" style="color:var(--o)">Ojo: ambos XML traen exactamente los mismos 11 pid. La copia del rival parece repetir los IDs, así que el cruce por ID se aplica solo a tu equipo; la forma (posiciones) sí es distinta.</p>':''}${map}</div>`;
}
const EVN={Goal:['Gol','g'],Save:['Atajada','c'],Miss:['Remate desviado','w'],Sub:['Cambio','']};
function timelineCard(an){
 if(!an.ev||(!an.ev.home.length&&!an.ev.away.length))return '';
 const ms=an.mine===0?'home':'away',os=ms==='home'?'away':'home',mine=an.ev[ms],opp=an.ev[os];
 const myN=(an.teams[an.mine]||{}).name||S.set.club,opN=(an.teams[1-an.mine]||{}).name||'Rival';
 const L=['1–15','16–30','31–45','46–60','61–75','76–90+'],seg=m=>Math.min(5,Math.floor(Math.max(0,m-1)/15));
 const T=L.map(()=>({mg:0,og:0,ms:0,os:0,mm:0,om:0}));
 mine.forEach(e=>{const t=T[seg(e.min)];if(e.type==='Goal')t.mg++;else if(e.type==='Save')t.os++;else if(e.type==='Miss')t.mm++});
 opp.forEach(e=>{const t=T[seg(e.min)];if(e.type==='Goal')t.og++;else if(e.type==='Save')t.ms++;else if(e.type==='Miss')t.om++});
 T.forEach(t=>{t.a=t.ms+t.mg+t.mm;t.b=t.os+t.og+t.om;t.d=t.a-t.b});
 const bestI=T.reduce((bi,t,i)=>t.d>T[bi].d?i:bi,0),worstI=T.reduce((bi,t,i)=>t.d<T[bi].d?i:bi,0);
 const ins=[];
 if(T[bestI].d>0)ins.push(`Tu mejor tramo fue el ${L[bestI]}': ${T[bestI].a} llegadas (${T[bestI].ms+T[bestI].mg} a puerta${T[bestI].mg?', incluido'+(T[bestI].mg>1?'s ':' ')+T[bestI].mg+' gol'+(T[bestI].mg>1?'es':''):''}) contra ${T[bestI].b} del rival.`);
 if(T[worstI].d<0)ins.push(`El rival dominó el ${L[worstI]}': ${T[worstI].b} llegadas contra ${T[worstI].a} tuyas${T[worstI].og?', con '+T[worstI].og+' gol en contra':''}.`);
 const h1=T.slice(0,3),h2=T.slice(3);ins.push(`Por tiempos: primer tiempo ${sum(h1.map(t=>t.a))} llegadas tuyas vs ${sum(h1.map(t=>t.b))} del rival; segundo tiempo ${sum(h2.map(t=>t.a))} vs ${sum(h2.map(t=>t.b))}.`);
 const late=mine.filter(e=>e.type==='Goal'&&e.min>=80);if(late.length)ins.push(`Gol${late.length>1?'es':''} en el cierre: ${late.map(e=>esc(e.name)+' al '+e.min+"'").join(', ')}.`);
 const subs=mine.filter(e=>e.type==='Sub');
 if(subs.length)ins.push('Cambios: '+subs.map(e=>{const p=S.players.find(q=>q.num===e.out.num&&norm(q.name)===norm(e.out.name))||matchPlayer({name:e.out.name,num:e.out.num});return `${e.min}' sale ${esc(e.out.name)}${p?` (Resistencia ${p.s.res}, −${wear(p.s.res,e.min)} pelotita${wear(p.s.res,e.min)===1?'':'s'})`:''}, entra ${esc(e.name)}`}).join(' · ')+'.');
 const all=[...mine.map(e=>({...e,me:1})),...opp.map(e=>({...e,me:0}))].sort((a,b)=>a.min-b.min);
 return `<div class="card"><h3>Dominio por tramos (eventos 2D)</h3>
 <p class="note" style="margin-top:0">Llegada = remate a puerta (atajada del arquero contrario o gol) + remate desviado.</p>
 <div style="display:flex;justify-content:space-between;font-weight:700;font-size:14px"><span style="color:var(--g)">${esc(myN)}</span><span class="mu">${esc(opN)}</span></div>
 ${T.map((t,i)=>{const s=t.a+t.b||1;return `<div class="cmp"><span class="lbl">${L[i]}'${t.mg?' · gol tuyo':''}${t.og?' · gol rival':''}</span><b>${t.a}</b><div class="two"><span style="width:${t.a/s*100}%"></span><span style="width:${t.b/s*100}%"></span></div><b>${t.b}</b></div>`}).join('')}
 <ul style="margin:10px 0 0;padding-left:18px">${ins.map(x=>`<li style="margin:4px 0">${x}</li>`).join('')}</ul>
 <details style="margin-top:8px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">Ver los ${all.length} eventos</summary>
 ${all.map(e=>{const k=EVN[e.type]||[e.type,''];return `<div style="display:grid;grid-template-columns:3em auto minmax(0,1fr);gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--ln);font-size:14px"><b style="color:${e.me?'var(--g)':'var(--mu)'}">${e.min}'</b><span class="chip ${k[1]}">${k[0]}</span><span>${esc(e.name)}${e.type==='Sub'?' por '+esc(e.out.name):''} <span class="mu">· ${esc(e.me?myN:opN)}</span></span></div>`}).join('')}</details></div>`;
}
function procAna(){
 const out=$('#naOut'),fallo=m=>{out.innerHTML=`<div class="empty" style="margin-top:10px;color:var(--o)">${m}</div>`;out.scrollIntoView({behavior:'smooth',block:'nearest'})};
 const teams=equiposPegados();
 if(!teams.length)return fallo('No se detectaron jugadores. Pega la tabla completa de estadísticas (cada jugador con su N°, nombre y las 31 columnas).');
 if(teams.length<2)return fallo('Solo se detectó un equipo. Pega la tabla de los dos equipos.');
 const raw=readRaw('na'),hx=parseTacXML(raw.hx),ax=parseTacXML(raw.ax);
 const xmlMal=(t,l)=>!t?`Falta el XML ${l}.`:!t.ok?`XML ${l}: ${esc(t.msg)}`:'';
 const err=[xmlMal(hx,'local'),xmlMal(ax,'visitante')].filter(Boolean);
 if(err.length)return fallo(err.join('<br>'));
 teams.forEach((t,i)=>{if(!t.name)t.name=i?'Visita':'Local'});
 const mine=equipoPropio(teams);
 const pm=$('#na_pm').value,po=$('#na_po').value;
 if(pm!=='')teams[mine].sum.poss=+pm;
 if(po!=='')teams[1-mine].sum.poss=+po;
 const mv=parseFloat($('#na_mv').value),rv=parseFloat($('#na_rv').value);
 if(mv>0)teams[mine].sum.value=Math.round(mv*1e6);
 if(rv>0)teams[1-mine].sum.value=Math.round(rv*1e6);
 const ord=ordenarCrudos(raw,teams,mine);
 const an={id:uid(),date:$('#na_date').value||today(),comp:leerCompeticion('na_comp'),teams,mine,ratings:{},xml:null,orden:{xml:ord.xml,eventos:ord.eventos}};applyRaw(an,ord.raw);
 S.analyses.push(an);
 const reg=registrarAnalisis(an);
 save('analyses');save('matches');if(reg&&reg.creadas.length)save('set');
 U.ana=an.id;U.anaModo='partido';closeSheet();
 const avisos=[];
 if(ord.xml==='invertido')avisos.push('los XML de táctica venían en el lado contrario y se corrigieron');
 if(ord.eventos==='invertido')avisos.push('los eventos venían en el lado contrario y se corrigieron');
 if(ord.xml==='sin_dato')avisos.push('no se pudo comprobar cuál XML es el suyo: revise «Formaciones del partido»');
 toast(`Partido procesado y registrado en el historial${reg&&reg.creadas.length?' · táctica nueva guardada: '+reg.creadas.map(t=>t.name).join(', '):''}${avisos.length?' · '+avisos.join(' · '):''}`);
 go('partidos');
}

/* Guardar en «Mis tácticas» la táctica de un equipo de este partido. */
function guardarDesdePartido(lado){
 const an=S.analyses.find(a=>a.id===U.ana);if(!an||!an.raw)return;
 const t=an.tac&&an.tac[lado];if(!t||!t.ok)return;
 U.tacPend={xml:lado==='home'?an.raw.hx:an.raw.ax,tipo:(lado==='home')===(an.mine===0)?'mia':'rival'};
 openSheet(`<h2 style="margin:6px 0 4px">Guardar táctica</h2><p class="note" style="margin-top:0">Formación ${esc(t.formation)} de ${esc((an.teams[lado==='home'?0:1]||{}).name||'')}. Se guardará en ${U.tacPend.tipo==='rival'?'«Tácticas de rivales»':'«Mis tácticas»'}; desde ahora, los partidos con esta táctica la mostrarán con este nombre.</p>
 <label class="f">Nombre<input id="tp_name" maxlength="40" placeholder="Ej.: PANAL"></label><div id="tpOut"></div>
 <button class="pri" data-act="tac-save-ok" style="width:100%;margin-top:10px">Guardar en Mis tácticas</button>`);
}
function confirmarDesdePartido(){
 try{const t=crearTactica($('#tp_name').value,U.tacPend&&U.tacPend.xml,U.tacPend&&U.tacPend.tipo);S.set.tacticas=[...(S.set.tacticas||[]),t];save('set');U.tacPend=null;closeSheet();renderAna();toast('Táctica guardada')}
 catch(e){$('#tpOut').innerHTML=`<p style="color:var(--o)">${esc(e.message)}</p>`}
}

export {MAX_CMP,renderAna,anaView,openNewAna,readRaw,rawFields,openRaw,tacPitch,formCard,EVN,timelineCard,procAna,detectarEquipos,guardarDesdePartido,confirmarDesdePartido};
