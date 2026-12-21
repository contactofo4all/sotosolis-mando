/* Pestaña Tácticas: combos, contratácticas y XI sugerido. */
import {$,esc,sum} from '../util.js';
import {R,SKL,TIERS,aff,comboName,tierFromPos} from '../modelo.js';
import {S,U} from '../estado.js';
import {CT_ATT,CT_DEF} from '../datos.js';
import {fullPitch,halfPitch} from '../graficos.js';
import {stats} from './historial.js';
import {tacPitch} from './partidos.js';
import {crearTactica,lista,textoRegla,tx,variantes} from '../tacticas-lib.js';
import {save} from '../almacen.js';
import {toast} from '../ui.js';

const FORM={
 '4-4-2':[['GK',50,89],['DF',14,74],['DF',38,78],['DF',62,78],['DF',86,74],['MW',13,50],['MC',38,54],['MC',62,54],['MW',87,50],['FW',38,22],['FW',62,22]],
 '4-3-3':[['GK',50,89],['DF',14,74],['DF',38,78],['DF',62,78],['DF',86,74],['MC',27,52],['MC',50,56],['MC',73,52],['WG',15,23],['FW',50,18],['WG',85,23]],
 '3-5-2':[['GK',50,89],['DF',27,77],['DF',50,79],['DF',73,77],['MW',11,50],['MC',31,55],['MC',50,51],['MC',69,55],['MW',89,50],['FW',38,22],['FW',62,22]],
 '4-5-1':[['GK',50,89],['DF',14,74],['DF',38,78],['DF',62,78],['DF',86,74],['MW',12,48],['MC',32,55],['MC',50,52],['MC',68,55],['MW',88,48],['FW',50,20]],
 '5-3-2':[['GK',50,89],['DF',10,70],['DF',30,77],['DF',50,79],['DF',70,77],['DF',90,70],['MC',28,52],['MC',50,55],['MC',72,52],['FW',38,22],['FW',62,22]],
 '3-4-3':[['GK',50,89],['DF',27,77],['DF',50,79],['DF',73,77],['MW',12,50],['MC',38,55],['MC',62,55],['MW',88,50],['WG',15,23],['FW',50,18],['WG',85,23]]
};
const SLOT={pc:{GK:'ARQ',DF:'DEF',MC:'MPC',MW:'MPC',FW:'DPC',WG:'EXT'},ext:{GK:'ARQ',DF:'DEF',MC:'MEX',MW:'EXT',FW:'DCA',WG:'EXT'}};
const slotRole=(type,style,set)=>{const k=SLOT[style][type];return set==='u21'&&(k==='MPC'||k==='MEX')?'MED':k};
function suggestXI(){
 const cat=U.xiCat,set=cat==='sen'?'sen':'u21';
 const pool=S.players.filter(p=>cat==='sen'?true:cat==='u21'?p.age<=21:p.age<=18);
 const slots=FORM[U.xiForm].map(([t,x,y],i)=>({i,t,x,y,k:slotRole(t,U.xiStyle,set)}));
 const pairs=[];slots.forEach(s=>pool.forEach(p=>{const a=aff(p,set,s.k);pairs.push({s,p,a,sc:a.pct-(9-p.ef)*3})}));
 pairs.sort((a,b)=>b.sc-a.sc);
 const usedP=new Set(),fill={};
 for(const pr of pairs){if(fill[pr.s.i]||usedP.has(pr.p.id))continue;fill[pr.s.i]=pr;usedP.add(pr.p.id)}
 const xi=slots.map(s=>fill[s.i]).filter(Boolean);
 const bench=pool.filter(p=>!usedP.has(p.id));
 const bp=xi.map(x=>x.p).sort((a,b)=>b.s.bp-a.s.bp||b.s.pa-a.s.pa)[0];
 const benchUsed=new Set();
 const subs=xi.filter(x=>x.s.t!=='GK').map(x=>({x,m:x.p.s.res*9+9})).filter(o=>o.m<=81).sort((a,b)=>a.m-b.m||a.x.a.pct-b.x.a.pct).slice(0,3).map(o=>{
  const cand=bench.filter(q=>!benchUsed.has(q.id)).map(q=>({q,a:aff(q,set,o.x.s.k)})).sort((a,b)=>((b.q.s.res>o.x.p.s.res)-(a.q.s.res>o.x.p.s.res))||b.a.pct-a.a.pct)[0];
  if(cand)benchUsed.add(cand.q.id);return {...o,in:cand};
 });
 return {set,slots,xi,bench,bp,subs,avg:xi.length?Math.round(sum(xi.map(x=>x.a.pct))/xi.length):0};
}
function histCombos(tier){
 const ms=S.matches.filter(m=>!tier||m.tier===tier),g={};
 ms.forEach(m=>{const k=m.sty+'-'+m.agg;(g[k]=g[k]||[]).push(m)});
 return Object.entries(g).map(([k,a])=>({k,...stats(a)})).sort((a,b)=>b.eff-a.eff||b.pj-a.pj);
}
function renderTac(){
 const el=$('#v-tacticas'),n=+S.set.league||12;
 const auto=U.rivalPos?tierFromPos(+U.rivalPos,n):'';
 const tier=U.tier||auto||'';
 const T=TIERS[tier];
 const hc=tier?histCombos(tier):[];
 const CT=U.ctKind==='att'?CT_ATT:CT_DEF,sel=CT[U.ctSel-1]||CT[0];
 const xi=suggestXI();
 el.innerHTML=`<h2 style="margin:4px 2px 12px">Tácticas</h2>
 <div class="card"><h3>1 · ¿Cómo está el rival en la tabla? <span class="mu" style="font-family:inherit;font-size:14px;font-weight:500">Teoría de Combos</span></h3>
 <div class="g3"><label class="f">Posición del rival<select id="rivalPos"><option value="">—</option>${Array.from({length:n},(_,i)=>`<option ${+U.rivalPos===i+1?'selected':''}>${i+1}</option>`).join('')}</select></label>
 <label class="f">Equipos en la liga<input id="league" type="number" min="4" max="40" inputmode="numeric" value="${n}"></label>
 <label class="f">Nivel del rival<select id="tierSel"><option value="">${auto?'Auto: '+TIERS[auto].n:'Elegir'}</option>${Object.keys(TIERS).map(k=>`<option value="${k}" ${U.tier===k?'selected':''}>${TIERS[k].n}</option>`).join('')}</select></label></div>
 ${T?`<div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;align-items:center"><span class="chip c" style="font-size:14px">${T.n} · ${T.pts} puntos</span></div>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:10px">${T.c.map((c,i)=>`<div class="tile"><div class="combo">${c}</div><span>${comboName(c)}${i===0?' · principal':''}</span></div>`).join('')}</div>
  <p class="note">Puntuación: Estilo (Ofensivo 3, Normal 2, Defensivo 1) + Agresión (Agresivo 3, Normal 2, Pasivo 1) = ${T.pts}.</p>
  <h3 style="margin-top:12px">Según tu historial contra rivales ${T.n}</h3>${hc.length?`<div class="scroll"><table><thead><tr><th>Combo</th><th class="n">PJ</th><th class="n">PG-PE-PP</th><th class="n">Efect.</th></tr></thead><tbody>${hc.map(h=>`<tr><td><b>${h.k}</b> <span class="mu">${comboName(h.k)}</span></td><td class="n">${h.pj}${h.pj<3?' *':''}</td><td class="n">${h.pg}-${h.pe}-${h.pp}</td><td class="n" style="color:${h.eff>=66?'var(--g)':h.eff>=40?'var(--y)':'var(--r)'}">${h.eff}%</td></tr>`).join('')}</tbody></table></div><p class="note">* menos de 3 partidos: muestra poco fiable.</p>`:'<p class="note">Aún no registras partidos contra este nivel de rival.</p>'}`
 :`<p class="note" style="margin-bottom:0">Elige la posición del rival o su nivel para ver la recomendación.</p>`}
 <div class="scroll" style="margin-top:12px"><table><thead><tr><th>Rival</th><th>Posición (liga de ${n})</th><th>Jugarle</th></tr></thead><tbody>${Object.entries(TIERS).map(([k,t],i)=>{const lo=Math.floor(n*i/4)+1,hi=Math.floor(n*(i+1)/4);return `<tr style="${k===tier?'background:rgba(16,185,129,.12)':''}"><td>${t.n}</td><td>${lo}°–${hi}°</td><td><b>${t.c.join(' o ')}</b></td></tr>`}).join('')}</tbody></table></div></div>

 <div class="card"><h3>2 · Contratáctica en cancha</h3>
 <div class="pills"><button class="pill" data-act="ct-kind" data-v="att" aria-pressed="${U.ctKind==='att'}">Si el rival defiende así → ataco</button><button class="pill" data-act="ct-kind" data-v="def" aria-pressed="${U.ctKind==='def'}">Si el rival ataca así → defiendo</button></div>
 <p class="note" style="margin:0 0 8px">Puntos grises = rival · Cruces verdes = mi equipo.</p>
 <div class="ct-grid">${CT.map((c,i)=>`<button data-act="ct-sel" data-v="${i+1}" aria-pressed="${U.ctSel===i+1}" aria-label="Contratáctica ${i+1}"><b>${i+1}</b>${halfPitch(U.ctKind==='att',c.p)}</button>`).join('')}</div>
 <div class="ct-big"><div>${halfPitch(U.ctKind==='att',sel.p)}</div><div><div class="mu" style="font-size:13px">${U.ctKind==='att'?'Si el rival defiende con':'Si el rival ataca con'}</div><b style="font-size:16px">${esc(sel.t)}</b><div class="mu" style="font-size:13px;margin-top:10px">${U.ctKind==='att'?'Mi equipo ataca':'Mi equipo defiende'}</div><div style="font-family:var(--hd);font-size:19px;color:var(--g);line-height:1.2">${esc(sel.a)}</div></div></div></div>

 <div class="card"><h3>3 · XI ideal sugerido <span class="est">Cálculo estimado</span></h3>
 <div class="g3"><label class="f">Categoría<select id="xiCat">${[['sen','Senior / Liga'],['u21','Sub-21'],['u18','U18']].map(([k,l])=>`<option value="${k}" ${U.xiCat===k?'selected':''}>${l}</option>`).join('')}</select></label>
 <label class="f">Formación<select id="xiForm">${Object.keys(FORM).map(k=>`<option ${U.xiForm===k?'selected':''}>${k}</option>`).join('')}</select></label>
 <label class="f">Estilo de ataque<select id="xiStyle"><option value="pc" ${U.xiStyle==='pc'?'selected':''}>Pases cortos</option><option value="ext" ${U.xiStyle==='ext'?'selected':''}>Extremos</option></select></label></div>
 ${xi.xi.length<11?`<p class="note">Solo hay ${xi.xi.length} jugadores elegibles en esta categoría.</p>`:''}
 <div style="max-width:420px;margin:12px auto 0">${fullPitch(xi.xi.map(x=>{const nm=x.p.name.split(' ').slice(-1)[0];return `<g data-act="player" data-id="${x.p.id}" style="cursor:pointer"><circle cx="${x.s.x}" cy="${x.s.y*1.5}" r="5.2" fill="${x.a.pct>=85?'#10B981':x.a.pct>=70?'#06B6D4':'#f59e0b'}" stroke="#fff" stroke-width=".7"/><text x="${x.s.x}" y="${x.s.y*1.5+1.6}" text-anchor="middle" font-size="4.4" font-weight="700" fill="#03121a" font-family="Barlow Condensed,sans-serif">${esc(x.p.num)}</text><text x="${x.s.x}" y="${x.s.y*1.5+9.6}" text-anchor="middle" font-size="4.1" fill="#fff" font-family="Barlow,sans-serif" font-weight="600">${esc(nm)}</text><text x="${x.s.x}" y="${x.s.y*1.5+14}" text-anchor="middle" font-size="3.4" fill="#cfe" font-family="Barlow,sans-serif">${R[xi.set][x.s.k].s} ${x.a.pct}%</text></g>`}).join(''))}</div>
 <div class="tiles" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:10px"><div class="tile g"><b>${xi.avg}%</b><span>Afinidad media</span></div><div class="tile"><b style="font-size:17px">${xi.bp?esc(xi.bp.name):'–'}</b><span>Balón parado (BP ${xi.bp?xi.bp.s.bp:'–'})</span></div><div class="tile c"><b>${xi.subs.length}</b><span>Cambios programados</span></div></div>
 <h3 style="margin-top:14px">Cambios por desgaste</h3>
 ${xi.subs.length?xi.subs.map(o=>`<div class="mp" style="font-size:14px"><b style="color:var(--o)">${o.m}'</b> · Sale <b>${esc(o.x.p.name)}</b> (Res ${o.x.p.s.res}, ya −1 pelotita) ${o.in?`→ entra <b style="color:var(--g)">${esc(o.in.q.name)}</b> (${R[xi.set][o.x.s.k].s} ${o.in.a.pct}%, Res ${o.in.q.s.res})`:'→ sin relevo disponible'}</div>`).join(''):'<p class="note">Ningún titular pierde pelotitas antes del 81\'.</p>'}
 <details style="margin-top:8px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">Titulares en detalle</summary><div class="scroll"><table><thead><tr><th>Puesto</th><th>Jugador</th><th class="n">Afin.</th><th class="n">Res</th><th class="n">EF</th><th>Le falta</th></tr></thead><tbody>${xi.xi.map(x=>`<tr data-act="player" data-id="${x.p.id}" style="cursor:pointer"><td>${R[xi.set][x.s.k].s}</td><td>${esc(x.p.name)}</td><td class="n">${x.a.pct}%</td><td class="n">${x.p.s.res}</td><td class="n" style="${x.p.ef<9?'color:var(--r)':''}">${x.p.ef}</td><td>${x.a.miss.map(([k,g])=>SKL[k]+' +'+g).join(', ')||'—'}</td></tr>`).join('')}</tbody></table></div></details>
 <p class="note">Asignación: se cruzan todos los jugadores elegibles con cada puesto y se ocupan primero los pares de mayor afinidad; EF bajo resta 3 puntos por punto de forma.</p></div>
 ${misTacticas()}`;
}

/* ========== Mis tácticas (las de ManagerZone, con su nombre) ========== */
const jugPid=pid=>{const p=S.players.find(q=>q.pid&&String(q.pid)===String(pid));return p?p.name:null};
function tacItem(t){
 const e=t.estilo||{},est=[e.tactics,e.playstyle,e.aggression].filter(Boolean).map(tx).join(' · ');
 const alts=variantes(t).filter(v=>v.i);
 const rg=(t.reglas||[]).map(r=>textoRegla(r,jugPid));
 return `<div class="tac-it"><div style="display:flex;justify-content:space-between;gap:6px;align-items:baseline"><b style="font-family:var(--hd);font-size:20px">${esc(t.name)}</b><span class="mu">${esc(t.formation)}</span></div>
 ${est?`<div class="note">${esc(est)}</div>`:''}${tacPitch({pos:t.pos},false)}
 ${alts.length?`<p class="note" style="margin:4px 0 0">Alternativas: ${alts.map(v=>esc(v.nombre+' '+v.formation)).join(' · ')}</p>`:''}
 ${rg.length?`<details style="margin-top:4px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">Reglas (${rg.length})</summary><ul style="margin:0;padding-left:16px;font-size:13px">${rg.map(r=>`<li style="margin:4px 0"><b>${esc(r.nombre)}</b><br><span class="mu">Cuándo:</span> ${esc(r.cuando)}<br><span class="mu">Qué hace:</span> ${esc(r.accion)}</li>`).join('')}</ul></details>`:''}
 <button class="dng" data-act="tac-del" data-id="${t.id}" style="width:100%;margin-top:6px">Eliminar</button></div>`;
}
function misTacticas(){
 const L=lista();
 return `<div class="card" id="misTac"><h3>4 · Mis tácticas</h3>
 <p class="note" style="margin-top:0">Guarde aquí sus tácticas de ManagerZone con el mismo nombre que usa en el juego. En cada partido analizado, la app compara la ubicación de los jugadores del XML con la formación inicial y las alternativas 1 y 2 de estas tácticas, y muestra el nombre de la que coincide. Las reglas se aplican durante el partido (por ejemplo, si va perdiendo).</p>
 ${L.length?`<div class="tac-grid">${L.map(tacItem).join('')}</div>`:'<div class="empty" style="margin-bottom:8px">Todavía no hay tácticas guardadas.</div>'}
 <details ${L.length?'':'open'} style="margin-top:8px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">+ Agregar táctica</summary>
 <p class="note" style="margin-top:0">En ManagerZone: Tácticas → elija la táctica → «Importar / Exportar táctica» y copie el XML. También puede guardarla desde un partido analizado («Guardar con nombre»).</p>
 <label class="f">Nombre<input id="tac_name" maxlength="40" placeholder="Ej.: PANAL"></label>
 <label class="f" style="margin-top:8px">XML de la táctica<textarea id="tac_xml" style="min-height:110px" placeholder="&lt;SoccerTactics&gt;…"></textarea></label>
 <div id="tacOut"></div><button class="pri" data-act="tac-add" style="width:100%;margin-top:8px">Guardar táctica</button></details></div>`;
}
function agregarTactica(){
 try{
  const t=crearTactica($('#tac_name').value,$('#tac_xml').value);
  const igual=lista().find(x=>x.name.toLowerCase()===t.name.toLowerCase());
  S.set.tacticas=igual?lista().map(x=>x===igual?{...t,id:x.id}:x):[...lista(),t];
  save('set');toast(igual?'Táctica actualizada':'Táctica guardada');renderTac();$('#misTac').scrollIntoView({block:'start'});
 }catch(e){$('#tacOut').innerHTML=`<p style="color:var(--o);margin:6px 0 0">${esc(e.message)}</p>`}
}
function borrarTactica(id,b){
 if(!b.dataset.armed){b.dataset.armed='1';b.textContent='Confirmar';return}
 S.set.tacticas=lista().filter(t=>t.id!==id);save('set');toast('Táctica eliminada');renderTac();
}

export {FORM,SLOT,slotRole,suggestXI,histCombos,renderTac,agregarTactica,borrarTactica};
