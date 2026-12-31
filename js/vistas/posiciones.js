/* Pestaña Posiciones: matriz de afinidad y resistencia. */
import {$,esc} from '../util.js';
import {CATF,R,SETN,SKL,aff,best,isSen,setOf,wear} from '../modelo.js';
import {EDAD_JOVEN,META_23,META_23_ARQ,discosEdad,planEntrenamiento,proyeccion} from '../entrenamiento.js';
import {S,U} from '../estado.js';
import {tarjetaMercado} from './mercado.js';
import {GRUPOS,UMBRAL,UMBRAL_ARQUERO,MAX_ROLES,umbralDe,plantilla} from '../plantilla.js';

/* ========== Render: Posiciones y Resistencia ========== */
function matrix(players,set){
 const keys=Object.keys(R[set]);
 const col=v=>v>=90?'rgba(16,185,129,.55)':v>=80?'rgba(16,185,129,.3)':v>=70?'rgba(250,204,21,.22)':v>=55?'rgba(245,158,11,.16)':'transparent';
 return `<div class="scroll"><table><thead><tr><th>Jugador</th>${keys.map(k=>`<th class="n">${R[set][k].s}</th>`).join('')}</tr></thead><tbody>${players.map(p=>{const rs=keys.map(k=>aff(p,set,k).pct),mx=Math.max(...rs);return `<tr data-act="player" data-id="${p.id}" style="cursor:pointer"><td>${esc(p.num)}. ${esc(p.name)}</td>${rs.map(v=>`<td class="n" style="background:${col(v)};${v===mx?'font-weight:700;color:#fff':''}">${v}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>`;
}
function tarjetaPlantilla(pl){
 const r=plantilla(pl,'sen'),n=r.reduce((t,x)=>t+x.items.length,0),tot=GRUPOS.reduce((t,g)=>t+g.cupo,0);
 return `<div class="card"><h3>Plantilla recomendada · ${n} de ${tot}</h3><p class="note" style="margin-top:0">${GRUPOS.map(g=>g.cupo+' '+g.n.toLowerCase()).join(', ')}. Solo entran jugadores con ${UMBRAL} % de afinidad o más (arqueros, ${UMBRAL_ARQUERO} % o más; criterio propio) y cada uno puede aparecer hasta en ${MAX_ROLES} roles; si un rol no se completa, se indica cuántos faltan. Todos se miden con el estándar Senior, sin importar la edad. El número grande es la valoración (afinidad más habilidades secundarias, total de habilidades y experiencia), que define el orden; debajo, la afinidad.</p>
 <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px">${r.map(x=>`<div class="tile"><span style="color:var(--c);font-weight:700">${esc(x.g.n)} <span class="mu" style="font-weight:400">· ${x.g.cupo}</span></span>${x.items.map((it,i)=>`<div data-act="player" data-id="${it.p.id}" style="display:flex;justify-content:space-between;gap:6px;font-size:14px;cursor:pointer;padding:2px 0"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${i+1}. ${esc(it.p.name)}${x.g.k==='MED'?` <span class="mu">${esc(it.a.sh)}</span>`:''}${it.p.age<=21?` <span class="mu">${it.p.age} años</span>`:''}${it.otros.length?`<span class="mu" style="display:block;font-size:12px;white-space:normal">También en ${esc(it.otros.map(g=>g.n.toLowerCase()).join(', '))}</span>`:''}</span><span style="text-align:right;flex:none"><b>${it.a.v}</b><span class="mu" style="display:block;font-size:12px">afinidad ${it.a.pct}%</span></span></div>`).join('')}${x.faltan?`<div class="note" style="margin:4px 0 0;color:var(--w)">${x.faltan>1?'Faltan':'Falta'} ${x.faltan} jugador${x.faltan>1?'es':''} con ${umbralDe(x.g)} % o más.</div>`:''}</div>`).join('')}</div></div>`;
}
function renderPos(){
 const el=$('#v-posiciones'),m=U.posMode;
 const pl=S.players.filter(CATF[U.posCat]);
 const blocks=m==='auto'?[['sen',pl.filter(p=>setOf(p,'auto')==='sen'),'Desde 18 años vs estándar Senior'],['u21',pl.filter(p=>setOf(p,'auto')==='u21'),'Menores de 18 años vs estándar Sub-21']]:[[m,pl,`${pl.length} jugadores vs estándar ${SETN[m]}`]];
 const bpr=[...S.players].sort((a,b)=>b.s.bp-a.s.bp||b.s.pa-a.s.pa||b.s.ctrl-a.s.ctrl).slice(0,8);
 const sen=S.players.filter(isSen).sort((a,b)=>a.s.res-b.s.res||a.name.localeCompare(b.name));
 const youth=S.players.filter(p=>p.age<=EDAD_JOVEN).map(p=>({p,d:planEntrenamiento(p),u:best(p,'u21'),y:proyeccion(p),dd:discosEdad(p)})).sort((a,b)=>b.d.r.pct-a.d.r.pct);
 el.innerHTML=`<div class="sec-t" style="margin-top:4px"><h2>Posiciones y resistencia</h2><span class="est">Cálculo estimado</span></div>
 <div class="pills">${[['auto','Auto: desde 18 Senior / menores de 18 Sub-21'],['sen','Todos vs Senior'],['u21','Todos vs Sub-21']].map(([k,l])=>`<button class="pill" data-act="posmode" data-v="${k}" aria-pressed="${m===k}">${l}</button>`).join('')}</div>
 <div class="pills">${[['all','Todos'],['sen','Senior'],['u21','Sub-21'],['juv','Juveniles']].map(([k,l])=>`<button class="pill" data-act="poscat" data-v="${k}" aria-pressed="${U.posCat===k}">${l}</button>`).join('')}</div>
 ${tarjetaPlantilla(pl)}
 ${tarjetaMercado()}
 ${blocks.map(([set,ps,t])=>ps.length?`<div class="card"><h3 style="margin:0">Afinidad · ${esc(t)}</h3>
  <details style="margin-top:6px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--c)">Matriz completa de afinidad (%)</summary>${matrix(ps,set)}</details></div>`:'').join('')}
 <p class="note" style="margin:-4px 2px 14px">Regla: cada habilidad aporta según su peso ideal y según el cuadrado de cuánto cumple (un exceso no suma; un déficit pesa más). Si a una habilidad imprescindible del rol (ideal 9 o 10) le faltan 2 pelotitas o más, toda la afinidad se multiplica por lo que cumple de ella. Toca un jugador para ver qué pelotitas le faltan.</p>

 <div class="card"><h3>Especialistas en balón parado</h3><p class="note" style="margin-top:0">Tiros libres y córners: Balón parado, con desempate por Pases cortos y Control de balón.</p>
 ${bpr.map((p,i)=>`<div class="rk" data-act="player" data-id="${p.id}" style="cursor:pointer"><span>${i+1}. ${esc(p.name)}</span><span class="dots">${Array.from({length:10},(_,j)=>`<i class="${j<p.s.bp?'on':''}"></i>`).join('')}</span><b style="text-align:right">${p.s.bp}</b></div>`).join('')}</div>

 <div class="card"><h3>Resistencia: 9 minutos por pelotita</h3>
 <label class="f">Minuto del partido: <b id="wmv" style="color:var(--ink)">${U.wm}'</b><input id="wm" type="range" min="0" max="90" value="${U.wm}"></label>
 <div id="resOut">${resBlock(sen)}</div>
 <h3 style="margin-top:16px">Tabla de referencia (pelotitas perdidas)</h3>
 <div class="scroll"><table><thead><tr><th>Res</th><th>Aguanta</th>${[45,54,63,72,81,90].map(x=>`<th class="n">${x}'</th>`).join('')}</tr></thead><tbody>${[5,6,7,8,9,10].map(r=>`<tr><td><b>${r}</b></td><td>${r*9>=90?'90\' completo':r*9+'\''}</td>${[45,54,63,72,81,90].map(x=>{const d=wear(r,x);return `<td class="n" style="color:${d===0?'var(--g)':d===1?'var(--y)':d===2?'var(--o)':'var(--r)'}">${d?'−'+d:'0'}</td>`}).join('')}</tr>`).join('')}</tbody></table></div></div>

 <div class="card"><h3>Desarrollo de jugadores de ${EDAD_JOVEN} años o menos</h3><p class="note" style="margin-top:0">Proyección contra el estándar Senior y las 3 habilidades que conviene entrenar (sin las que ya llegaron a su máximo). «Pelotitas»: suma de habilidades contra la esperada para su edad (16 años 25, y 5 más por año hasta 60 a los 23; tabla entregada por usted). Proyección: pelotitas que tendría al cumplir 23 años (de 16 a 18 según su velocidad de entrenamiento: 4 a 7 por temporada; después, 5). Primer equipo con ${META_23} o más (arquero: ${META_23_ARQ}, con Atajando 10), en observación con hasta 10 menos y para vender con menos o si sus habilidades al máximo no le dejan llegar a 65 % en ningún rol.</p>
 ${youth.map(({p,d,u,y,dd})=>`<div class="rk" data-act="player" data-id="${p.id}" style="cursor:pointer;grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(p.name)}</b> <span class="mu">${p.age} años</span><br><span style="font-size:13px">${p.age<=21?`Sub-21: ${esc(u.n)} ${u.pct}% · `:''}Senior: <b style="color:var(--g)">${esc(d.r.n)} ${d.r.pct}%</b></span></span><span class="chip ${d.r.pct>=75?'g':d.r.pct>=60?'y':'w'}">${d.r.pct}%</span><div class="miss">${dd?`<span class="chip ${dd.estado==='meta'?'g':dd.estado==='camino'?'y':'r'}" title="Meta al terminar sus ${p.age} años: ${dd.ref}; al cumplirlos: ${dd.inicio}">${dd.total} de ${dd.ref} pelotitas${dd.estado==='camino'?' · en camino':dd.estado==='atrasado'?' · atrasado':''}</span>`:''}${y&&y.tipo?(y.tipo==='primer'?'<span class="chip g">Primer equipo</span>':y.tipo==='observacion'?'<span class="chip y">En observación</span>':`<span class="chip">Para vender</span>`):''}${d.velocidad?`<span class="chip c">${'★'.repeat(d.velocidad)}</span>`:''}${d.entrenar.slice(0,3).map(x=>`<span class="chip w">${SKL[x.k]} +${x.gap}${x.tipo==='H'?' · H':''}</span>`).join('')||'<span class="chip g">Listo</span>'}</div></div>`).join('')}</div>`;
}
function resBlock(sen){
 const m=U.wm;
 const critical=sen.filter(p=>p.s.res<=7);
 const relief=p=>{const b=best(p,'sen');return S.players.filter(q=>q.id!==p.id&&q.s.res>p.s.res).map(q=>({q,a:aff(q,'sen',b.k)})).sort((x,y)=>y.a.pct-x.a.pct)[0]};
 return `<div class="scroll"><table><thead><tr><th>Senior</th><th class="n">Res</th><th class="n">Aguanta</th><th class="n">${m}'</th></tr></thead><tbody>${sen.map(p=>{const d=wear(p.s.res,m);return `<tr data-act="player" data-id="${p.id}" style="cursor:pointer"><td>${esc(p.name)}</td><td class="n">${p.s.res}</td><td class="n">${Math.min(90,p.s.res*9)}'</td><td class="n" style="font-weight:700;color:${d===0?'var(--g)':d===1?'var(--y)':'var(--r)'}">${d?'−'+d:'100%'}</td></tr>`}).join('')}</tbody></table></div>
 ${critical.length?`<h3 style="margin-top:14px">Alertas de cambio (Res ≤ 7)</h3>${critical.map(p=>{const r=relief(p),b=best(p,'sen');return `<div class="mp"><b>${esc(p.name)}</b> <span class="chip w">Resistencia ${p.s.res}</span><div style="font-size:14px;margin-top:4px">Cae desde el ${p.s.res*9}': −1 al ${p.s.res*9+9}', −${wear(p.s.res,90)} al 90'. Cambio sugerido entre ${p.s.res*9+9}' y ${Math.min(85,p.s.res*9+18)}'.${r?` Relevo: <b style="color:var(--g)">${esc(r.q.name)}</b> (${esc(b.n)} ${r.a.pct}%, Resistencia ${r.q.s.res}).`:''}</div></div>`}).join('')}`:''}`;
}

export {matrix,tarjetaPlantilla,renderPos,resBlock};
