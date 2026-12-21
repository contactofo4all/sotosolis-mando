/* Pestaña Partidos: análisis de estadísticas, XML y eventos. */
import {$,clamp,esc,fmtD,fmtM,norm,pctOf,sum,today,uid} from '../util.js';
import {wear} from '../modelo.js';
import {S,U} from '../estado.js';
import {applyRaw,matchPlayer,parseRatings,parseStats,ratingOf} from '../parsers.js';
import {save} from '../almacen.js';
import {agg,alerts,anaCtx,interp,tags} from '../analisis.js';
import {puntaje,escala} from '../calibracion.js';
import {tarjetaCalibracion} from './calibracion.js';
import {fullPitch} from '../graficos.js';
import {ORDEN,ordenar,tablaPlantel} from '../historial-jugador.js';
import {closeSheet,go,openSheet,toast} from '../ui.js';

/* ========== Render: Partidos ========== */
function renderAna(){
 const el=$('#v-partidos');
 const list=[...S.analyses].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 if(!U.ana||!S.analyses.find(a=>a.id===U.ana))U.ana=list[0]?list[0].id:null;
 const an=S.analyses.find(a=>a.id===U.ana);
 const chip=a=>{const t=a.teams,ga=t[0]?sum(t[0].players.map(p=>p.gs)):0,gb=t[1]?sum(t[1].players.map(p=>p.gs)):0;return `${fmtD(a.date)} · ${esc(t[0]?t[0].name||'Local':'?')} ${ga}-${gb} ${esc(t[1]?t[1].name||'Visita':'')}`};
 const modo=`<div class="pills" role="group" aria-label="Vista">${[['partido','Por partido'],['jugador','Por jugador']].map(([k,l])=>`<button class="pill" data-act="ana-modo" data-v="${k}" aria-pressed="${(U.anaModo||'partido')===k}">${l}</button>`).join('')}</div>`;
 if(U.anaModo==='jugador'){el.innerHTML=`<div class="sec-t" style="margin-top:4px"><h2>Historial por jugador</h2></div>${modo}${rankingJugadores()}`;return}
 el.innerHTML=`<div class="sec-t" style="margin-top:4px"><h2>Análisis de partidos</h2><button class="pri" data-act="ana-new" style="flex:none">+ Nuevo</button></div>
 ${modo}
 ${list.length?`<div class="pills">${list.map(a=>`<button class="pill" data-act="ana-sel" data-id="${a.id}" aria-pressed="${a.id===U.ana}">${chip(a)}</button>`).join('')}</div>`:''}
 ${an?anaView(an):'<div class="empty">Pega la tabla de estadísticas de ManagerZone para analizar tu primer partido.</div>'}
 ${tarjetaCalibracion()}`;
}
/* Tabla del plantel con todos los partidos analizados. Toca una fila para abrir la ficha. */
function rankingJugadores(){
 const filas=tablaPlantel();
 if(!filas.length)return '<div class="empty">Todavía no hay partidos analizados de tu equipo.</div>';
 const E=escala(),k=ORDEN[U.hjSort]?U.hjSort:'prom',pc=v=>v==null?'–':v+'%';
 const TD={sube:'↑',baja:'↓'};
 const cols=[['prom',E.corto],['pj','PJ'],['min','Min'],['gs','G'],['a','A'],['pasp','Pas%'],['entp','Ent%'],['int','Int'],['promR','R MZ']];
 const th=cols.map(([c,l])=>`<th class="n"><button class="hj-s" data-act="hj-sort" data-v="${c}" aria-pressed="${k===c}" aria-label="Ordenar por ${esc(ORDEN[c])}">${esc(l)}${k===c?' ▾':''}</button></th>`).join('');
 const nAn=S.analyses.filter(a=>a.teams&&a.teams[a.mine]).length;
 return `<div class="card"><p class="note" style="margin-top:0">${nAn} partido${nAn===1?'':'s'} analizado${nAn===1?'':'s'} · ${filas.length} jugadores con minutos. ${esc(E.nombre)}: promedio por partido, <span class="est">Cálculo estimado</span>. ↑/↓: tendencia de los últimos 3 partidos (desde 4 partidos). Toca un jugador para ver su ficha.</p>
 <div class="scroll"><table><thead><tr><th>Jugador</th><th>Po</th>${th}</tr></thead><tbody>${ordenar(filas,k).map(f=>`<tr class="hj-row" data-act="player" data-id="${f.p.id}"><td>${esc(f.p.num)}. ${esc(f.p.name)}${f.tend&&f.tend.dir!=='estable'?` <span class="hj-tend ${f.tend.dir}" title="Tendencia">${TD[f.tend.dir]}</span>`:''}</td><td>${esc(f.po)}</td><td class="n"><span class="nota ${E.cls(f.prom)}" style="font-size:17px">${f.prom??'–'}</span></td><td class="n">${f.pj}</td><td class="n">${f.min}</td><td class="n">${f.gs}</td><td class="n">${f.a}</td><td class="n">${pc(f.pasp)}</td><td class="n">${pc(f.entp)}</td><td class="n">${f.int}</td><td class="n">${f.promR??'–'}</td></tr>`).join('')}</tbody></table></div></div>`;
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
 const rows=me.players.map(st=>{const p=matchPlayer(st);return {st,p,n:puntaje(st,ctx),r:ratingOf(an,st)}});
 const played=rows.filter(x=>x.st.min>0).sort((a,b)=>(b.n??-1)-(a.n??-1));
 const mvp=played[0];
 const sumRow=(tm,label)=>tm&&tm.sum&&Object.keys(tm.sum).length?`<tr><td>${esc(label)}</td><td class="n">${tm.sum.value?fmtM(tm.sum.value):'–'}</td><td class="n">${tm.sum.age??'–'}</td><td class="n">${tm.sum.fouls??'–'}</td><td class="n">${tm.sum.corners??'–'}</td><td class="n">${tm.sum.sog??'–'}</td><td class="n">${tm.sum.poss!=null?tm.sum.poss+'%':'–'}</td></tr>`:'';
 const sr=sumRow(me,me.name||S.set.club)+sumRow(op,opName);
 return `<div class="card"><div class="score">
  <div class="tm ${homeFirst?'me':''}">${esc(an.teams[0].name||'Local')}</div><div class="big">${sum(an.teams[0].players.map(p=>p.gs))} – ${an.teams[1]?sum(an.teams[1].players.map(p=>p.gs)):0}</div><div class="tm ${homeFirst?'':'me'}">${esc(an.teams[1]?an.teams[1].name||'Visita':'')}</div></div>
  <p class="note" style="text-align:center;margin:6px 0 0">${fmtD(an.date)} · ${esc(an.comp||'')} · ${ctx.dur} min · ${gf>gc?'<b style="color:var(--g)">Victoria</b>':gf===gc?'<b style="color:var(--y)">Empate</b>':'<b style="color:var(--r)">Derrota</b>'}${mvp?` · Mejor ${E.calibrada?'R estimado':'nota'}: <b>${esc(mvp.st.name)}</b> ${mvp.n}`:''}</p>
  <div class="row" style="margin-top:10px"><button class="sec" data-act="ana-hist">Registrar en historial</button><button data-act="ana-raw">XML / eventos / ratings</button><button class="dng" data-act="ana-del" style="flex:0 1 130px">Eliminar</button></div></div>
 <div class="card"><div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:4px"><span style="color:var(--g)">${esc(me.name||S.set.club)}</span><span class="mu">${esc(opName)}</span></div>
  ${metrics.map(([l,a,b])=>{const t=(+a)+(+b)||1;return `<div class="cmp"><span class="lbl">${l}</span><b>${a}</b><div class="two"><span style="width:${a/t*100}%"></span><span style="width:${b/t*100}%"></span></div><b>${b}</b></div>`}).join('')}
  ${sr?`<div class="scroll" style="margin-top:10px"><table><thead><tr><th>Resumen</th><th class="n">Valor</th><th class="n">Edad</th><th class="n">Faltas</th><th class="n">Córn.</th><th class="n">Disp. gol</th><th class="n">Pos.</th></tr></thead><tbody>${sr}</tbody></table></div>`:''}
  <p class="note" style="margin-bottom:0">${me.check&&me.check.ok!=null?(me.check.ok?'Validación: ':'Atención: ')+esc(me.check.msg):''}</p></div>
 ${formCard(an)}${timelineCard(an)}
 <div class="sec-t"><h3 style="margin:0">Cómo jugó cada jugador</h3><span class="est">${E.nombre} · Cálculo estimado</span></div>
 <p class="note" style="margin:-4px 2px 10px">${E.calibrada?`R estimado: calculado con la calibración que aprobaste (sección «Calibración de la nota», al final). Se compara directamente con el R oficial de ManagerZone.`:`Nota SS 0–10 calculada por posición desde la tabla (Ar: atajadas y goles recibidos; De: entradas ganadas, intercepciones y pases; Me: pases, recuperación y llegada; At: goles, asistencias y disparos a puerta).`} R MZ es el rating oficial si lo pegaste.</p>
 ${rows.map(({st,p,n,r},i)=>{const tg=tags(st),al=alerts(st,ctx),open=U.open[an.id+'-'+i];return `<div class="mp"><button class="mp-h" data-act="ana-toggle" data-k="${an.id}-${i}" aria-expanded="${!!open}">
  <span class="nota ${E.cls(n)}">${n??'–'}</span>
  <span style="flex:1"><b>${esc(st.num)}. ${esc(st.name)}</b> <span class="mu">${esc(st.po)} · ${st.min}'${r!=null?' · R '+r:''}</span><br>${tg.map(([t,c])=>`<span class="chip ${c}">${t}</span>`).join(' ')} ${al.map(a=>`<span class="chip w">${esc(a)}</span>`).join(' ')}${!p?'<span class="chip r">Sin cruce</span>':''}</span></button>
  ${open?`<ul>${interp(st,p,ctx).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
  <div class="kv"><div>Gs / A<b>${st.gs} / ${st.a}</b></div><div>Dis / DG<b>${st.dis} / ${st.dg}</b></div><div>Pases<b>${st.pase}/${st.pas} · ${st.pasp}%</b></div><div>Entradas<b>${st.ente}/${st.ent} · ${st.entp}%</b></div><div>Int<b>${st.int}</b></div><div>Pos%<b>${st.posp}%</b></div><div>DistPas<b>${st.distpas}</b></div><div>Par<b>${st.par}</b></div></div>
  ${p?`<div class="row" style="margin-top:8px"><button data-act="player" data-id="${p.id}">Ver ficha de ${esc(p.name.split(' ')[0])}</button></div>`:''}`:''}</div>`}).join('')}
 ${op?`<div class="card"><h3>${esc(opName)} · scouting</h3><div class="scroll"><table><thead><tr><th>Jugador</th><th>Po</th><th class="n">Min</th><th class="n">Gs</th><th class="n">Dis/DG</th><th class="n">Pas%</th><th class="n">Ent%</th><th class="n">Par</th><th class="n">${E.corto}</th><th class="n">R</th></tr></thead><tbody>${op.players.map(st=>{const c2=anaCtx(an,1-mi),n2=puntaje(st,c2),r2=ratingOf(an,st);return `<tr><td>${esc(st.num)}. ${esc(st.name)}</td><td>${esc(st.po)}</td><td class="n">${st.min}'</td><td class="n">${st.gs}</td><td class="n">${st.dis}/${st.dg}</td><td class="n">${st.pasp}%</td><td class="n">${st.entp}%</td><td class="n">${st.par}</td><td class="n">${n2??'–'}</td><td class="n">${r2??'–'}</td></tr>`}).join('')}</tbody></table></div>${op.check&&op.check.ok!=null?`<p class="note">${esc(op.check.msg)}</p>`:''}</div>`:''}
 ${an.xml?`<div class="card"><h3>Inspector XML</h3>${an.xml.ok?'':`<p style="color:var(--r)">${esc(an.xml.msg)}</p>`}<p class="note">${an.xml.total||0} etiquetas leídas. Si el esquema cambia, aquí ves qué contiene.</p><div class="scroll"><table><thead><tr><th>Etiqueta</th><th class="n">Cantidad</th><th>Atributos</th></tr></thead><tbody>${(an.xml.tags||[]).map(t=>`<tr><td>${esc(t.n)}</td><td class="n">${t.c}</td><td style="white-space:normal">${esc(t.a.join(', '))}</td></tr>`).join('')}</tbody></table></div>${an.xml.players&&an.xml.players.length?`<p class="note">Jugadores detectados en el XML: ${esc(an.xml.players.join(', '))}</p>`:''}</div>`:''}`;
}
function openNewAna(){
 openSheet(`<h2 style="margin:6px 0 4px">Nuevo análisis</h2>
 <p class="note" style="margin-top:0">Pega la tabla de estadísticas de ManagerZone de ambos equipos (cada jugador en 3 líneas o en 1 línea, con sus 31 columnas: Po, Min, Gs, A, Dis… Par). La fila «Equipo» separa un equipo del otro y sirve para validar.</p>
 <div class="g2"><label class="f">Fecha<input id="na_date" type="date" value="${today()}"></label><label class="f">Competición<input id="na_comp" value="Liga"></label></div>
 <div class="g2" style="margin-top:8px"><label class="f">Equipo 1 (local)<input id="na_t1" placeholder="Se detecta de la fila Equipo"></label><label class="f">Equipo 2 (visita)<input id="na_t2" placeholder="Se detecta de la fila Equipo"></label></div>
 <label class="f" style="margin-top:8px">Tabla de estadísticas<textarea id="na_txt" style="min-height:170px" placeholder="1&#9;T. Donovan&#9;Ar&#9;92'&#9;0 …"></textarea></label>
 <label class="f" style="margin-top:8px">Ratings R de la vista resumen (opcional)<textarea id="na_rat" style="min-height:80px" placeholder="S. Lung 10.56&#10;C. Alberto Fierro 12.32"></textarea></label>
 <div class="g2" style="margin-top:8px"><label class="f">Mi posesión % (opcional)<input id="na_pm" type="number" inputmode="numeric"></label><label class="f">Posesión rival % (opcional)<input id="na_po" type="number" inputmode="numeric"></label></div>
 ${rawFields('na',null)}
 <button class="pri" data-act="ana-proc" style="width:100%;margin-top:10px">Procesar partido</button><div id="naOut"></div>`);
}
const readRaw=p=>({hx:$('#'+p+'_hx').value,ax:$('#'+p+'_ax').value,he:$('#'+p+'_he').value,ae:$('#'+p+'_ae').value});
function rawFields(pfx,an){
 const r=(an&&an.raw)||{};
 const ta=(k,l,ph)=>`<label class="f" style="margin-top:8px">${l}<textarea id="${pfx}_${k}" style="min-height:90px" placeholder="${esc(ph)}">${esc(r[k]||'')}</textarea></label>`;
 return `<details ${an?'open':''} style="margin-top:8px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">XML de táctica y eventos de la vista 2D (opcional)</summary>
 <p class="note" style="margin:0">En la vista 2D del partido usa «CopiarXML(local)» y «CopiarXML(visitante)», y copia la lista de eventos de cada lado (Save, Goal, Miss y cambios).</p>
 ${ta('hx','XML local','<?xml version="1.0" ?><SoccerTactics>…')}${ta('ax','XML visitante','<?xml version="1.0" ?><SoccerTactics>…')}${ta('he','Eventos local (columna izquierda)',"7' Tomas Donovan(1) Save")}${ta('ae','Eventos visitante (columna derecha)',"28' Carlos Alberto Fierro(7) Goal")}</details>`;
}
function openRaw(an){
 const rt=Object.entries(an.ratings||{}).map(([k,v])=>k+' | '+v).join('\n');
 openSheet(`<h2 style="margin:6px 0 4px">XML, eventos y ratings</h2><p class="note" style="margin-top:0">${esc(an.teams.map(t=>t.name).join(' vs '))} · ${fmtD(an.date)}</p>${rawFields('xa',an)}<label class="f" style="margin-top:8px">Ratings R de la vista resumen (ambos equipos)<textarea id="xa_rat" style="min-height:90px" placeholder="S. Lung 10.56&#10;C. Alberto Fierro 12.32">${esc(rt)}</textarea></label><p class="note" style="margin:4px 0 0">Sirven para calibrar la nota. Los nombres guardados aparecen sin tildes ni mayúsculas: es normal.</p><button class="pri" data-act="raw-save" style="width:100%;margin-top:10px">Guardar y analizar</button>`);
}
function tacPitch(t,mine){
 return fullPitch(t.pos.map((p,i)=>{
  const X=clamp(3+p.x/210*94,6,94),Y=clamp(3+p.y/330*144,6,144);
  const pl=mine?S.players.find(q=>q.pid&&q.pid===p.pid):null;
  return `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="5" fill="${p.pos==='goalie'?'#facc15':mine?'#10B981':'#a3a3a3'}" stroke="#fff" stroke-width=".7"/><text x="${X.toFixed(1)}" y="${(Y+1.6).toFixed(1)}" text-anchor="middle" font-size="4.4" font-weight="700" fill="#03121a" font-family="Barlow Condensed,sans-serif">${pl?esc(pl.num):i+1}</text>${pl?`<text x="${X.toFixed(1)}" y="${(Y+9.6).toFixed(1)}" text-anchor="middle" font-size="4" fill="#fff" font-weight="600" font-family="Barlow,sans-serif">${esc(pl.name.split(' ').slice(-1)[0])}</text>`:''}`;
 }).join(''));
}
function formCard(an){
 if(!an.tac||(!an.tac.home&&!an.tac.away))return '';
 const ms=an.mine===0?'home':'away',os=ms==='home'?'away':'home',me=an.tac[ms],op=an.tac[os];
 const nm=s=>(an.teams[s==='home'?0:1]||{}).name||(s==='home'?'Local':'Visita');
 const same=me&&op&&me.ok&&op.ok&&me.pos.map(p=>p.pid).sort().join()===op.pos.map(p=>p.pid).sort().join();
 const blk=(t,s,mine)=>!t?`<div><b>${esc(nm(s))}</b><p class="note">Sin XML.</p></div>`:!t.ok?`<div><b>${esc(nm(s))}</b><p class="note" style="color:var(--o)">${esc(t.msg)}</p></div>`:`<div><div style="min-height:58px"><b style="display:block;${mine?'color:var(--g)':''}">${esc(nm(s))}</b><span style="font-family:var(--hd);font-size:24px;white-space:nowrap">${esc(t.formation||'—')}</span></div>${tacPitch(t,mine)}${[t.tactics,t.playstyle,t.aggression].some(Boolean)?`<p class="note">Táctica: ${esc([t.tactics,t.playstyle,t.aggression].filter(Boolean).join(' · '))}</p>`:''}</div>`;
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
 return `<div class="card"><h3>Formaciones del partido (XML)</h3><div class="g2">${blk(me,ms,true)}${blk(op,os,false)}</div>
 <p class="note">Formación deducida agrupando a los jugadores por altura en la cancha, desde la defensa hacia el ataque. Amarillo = arquero.${me&&me.ok&&!me.alt?' Las posiciones alternativas del XML (x1/y1, x2/y2) son iguales a la base.':''}${me&&me.ok&&!me.tactics&&!me.playstyle?' El XML no trae estilo ni agresión (vienen como «null»).':''}</p>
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
 if(subs.length)ins.push('Cambios: '+subs.map(e=>{const p=S.players.find(q=>q.num===e.out.num&&norm(q.name)===norm(e.out.name))||matchPlayer({name:e.out.name,num:e.out.num});return `${e.min}' sale ${esc(e.out.name)}${p?` (Res ${p.s.res}, −${wear(p.s.res,e.min)} pelotita${wear(p.s.res,e.min)===1?'':'s'})`:''}, entra ${esc(e.name)}`}).join(' · ')+'.');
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
 const txt=$('#na_txt').value,teams=parseStats(txt);
 if(!teams.length){$('#naOut').innerHTML='<div class="empty" style="margin-top:10px">No se detectaron jugadores. Cada fila debe tener N°, Nombre y las 31 columnas (Po, Min, Gs…).</div>';return}
 const n1=$('#na_t1').value.trim(),n2=$('#na_t2').value.trim();
 if(teams[0]&&n1)teams[0].name=n1;if(teams[1]&&n2)teams[1].name=n2;
 const club=norm(S.set.club);
 let mine=teams.findIndex(t=>norm(t.name).includes(club)||club.includes(norm(t.name))&&norm(t.name));
 if(mine<0){const sc=teams.map(t=>t.players.filter(st=>matchPlayer(st)).length);mine=sc.length?sc.indexOf(Math.max(...sc)):0}
 const pm=$('#na_pm').value,po=$('#na_po').value;
 if(teams[mine]&&pm!=='')teams[mine].sum.poss=+pm;
 if(teams[1-mine]&&po!=='')teams[1-mine].sum.poss=+po;
 const an={id:uid(),date:$('#na_date').value||today(),comp:$('#na_comp').value,teams,mine:teams.length?mine:null,ratings:parseRatings($('#na_rat').value),xml:null};applyRaw(an,readRaw('na'));
 S.analyses.push(an);save('analyses');U.ana=an.id;closeSheet();
 toast(`Partido procesado: ${teams.map(t=>t.players.length).join(' + ')} jugadores`);
 go('partidos');
}

export {renderAna,anaView,openNewAna,readRaw,rawFields,openRaw,tacPitch,formCard,EVN,timelineCard,procAna};
