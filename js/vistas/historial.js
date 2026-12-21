/* Pestaña Historial: registro de partidos y rendimiento por táctica. */
import {campoCompeticion} from './competicion.js';
import {$,esc,fmtD,sum,today} from '../util.js';
import {AGG,STY,TIERS} from '../modelo.js';
import {S,U} from '../estado.js';
import {FORM} from './tacticas.js';

/* ========== Render: Historial ========== */
function stats(a){
 const pj=a.length,pg=a.filter(m=>+m.gf>+m.gc).length,pe=a.filter(m=>+m.gf===+m.gc).length,pp=pj-pg-pe,pts=pg*3+pe;
 return {pj,pg,pe,pp,pts,eff:pj?Math.round(pts/(pj*3)*100):0,win:pj?Math.round(pg/pj*100):0,gf:pj?Math.round(sum(a.map(m=>m.gf))/pj*10)/10:0,gc:pj?Math.round(sum(a.map(m=>m.gc))/pj*10)/10:0};
}
const myKey=m=>[m.tname||'Sin nombre',m.form,m.atk].filter(Boolean).join(' · ');
const effCol=v=>v>=66?'rgba(16,185,129,.45)':v>=40?'rgba(250,204,21,.3)':'rgba(244,63,94,.35)';
function renderHist(){
 const el=$('#v-historial');
 const e=U.hEdit?S.matches.find(m=>m.id===U.hEdit):null;
 const f=e||U.hPrefill||{date:today(),tourn:'Liga',tier:'m',form:'4-3-3',atk:'Pases cortos',sty:'N',agg:'N',gf:'',gc:''};
 const ms=[...S.matches].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const fm=U.hTier?S.matches.filter(m=>m.tier===U.hTier):S.matches;
 const g={};fm.forEach(m=>{(g[myKey(m)]=g[myKey(m)]||[]).push(m)});
 const rankRows=Object.entries(g).map(([k,a])=>({k,...stats(a)})).sort((a,b)=>b.eff-a.eff||b.pj-a.pj);
 const rivals=[...new Set(fm.map(m=>(m.rtac||'Sin dato').trim()))];
 const combos=['O-A','O-N','O-P','N-A','N-N','N-P','D-A','D-N','D-P'];
 el.innerHTML=`<h2 style="margin:4px 2px 12px">Historial táctico</h2>
 <details class="card" id="hForm" ${e||U.hPrefill||!S.matches.length?'open':''}><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center"><h3 style="margin:0">${e?'Editar partido':'+ Registrar partido'}</h3></summary>
 <form id="hf" style="margin-top:8px">
 <div class="g3"><label class="f">Fecha<input id="h_date" type="date" value="${esc(f.date)}"></label><div>${campoCompeticion('h_tourn',f.tourn,'Competición')}</div><label class="f">Nivel rival<select id="h_tier">${Object.keys(TIERS).map(k=>`<option value="${k}" ${f.tier===k?'selected':''}>${TIERS[k].n}</option>`).join('')}</select></label></div>
 <label class="f" style="margin-top:8px">Rival<input id="h_rival" value="${esc(f.rival||'')}" required></label>
 <h3 style="margin:12px 0 6px;font-size:17px">Mi táctica</h3>
 <div class="g2"><label class="f">Nombre<input id="h_tname" value="${esc(f.tname||'')}" placeholder="Ej.: 4-3-3 ladeada"></label><label class="f">Formación<input id="h_form" value="${esc(f.form||'')}" list="formList"></label></div>
 <datalist id="formList">${Object.keys(FORM).map(k=>`<option value="${k}">`).join('')}</datalist>
 <div class="g3" style="margin-top:8px"><label class="f">Ataque<select id="h_atk">${['Pases cortos','Extremos','Pelotazos','Contragolpe'].map(k=>`<option ${f.atk===k?'selected':''}>${k}</option>`).join('')}</select></label><label class="f">Estilo<select id="h_sty">${Object.entries(STY).map(([k,v])=>`<option value="${k}" ${f.sty===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="f">Agresión<select id="h_agg">${Object.entries(AGG).map(([k,v])=>`<option value="${k}" ${f.agg===k?'selected':''}>${v}</option>`).join('')}</select></label></div>
 <label class="f" style="margin-top:8px">Táctica rival<input id="h_rtac" value="${esc(f.rtac||'')}" placeholder="Ej.: 4-4-2 defensivo" list="rtList"></label>
 <datalist id="rtList">${[...new Set(S.matches.map(m=>m.rtac).filter(Boolean))].map(k=>`<option value="${esc(k)}">`).join('')}</datalist>
 <div class="g2" style="margin-top:8px;grid-template-columns:repeat(4,minmax(0,1fr))"><label class="f">GF<input id="h_gf" type="number" min="0" inputmode="numeric" value="${esc(f.gf)}" required></label><label class="f">GC<input id="h_gc" type="number" min="0" inputmode="numeric" value="${esc(f.gc)}" required></label><label class="f">Posesión %<input id="h_pos" type="number" min="0" max="100" inputmode="numeric" value="${esc(f.pos??'')}"></label><label class="f">Disp. a gol<input id="h_shots" type="number" min="0" inputmode="numeric" value="${esc(f.shots??'')}"></label></div>
 <label class="f" style="margin-top:8px">Notas<textarea id="h_notes" style="min-height:70px;font-family:inherit">${esc(f.notes||'')}</textarea></label>
 <div class="row" style="margin-top:10px"><button class="pri" type="submit">${e?'Guardar cambios':'Registrar partido'}</button>${e||U.hPrefill?'<button type="button" data-act="h-cancel">Cancelar</button>':''}</div>
 </form></details>

 <div class="pills">${[['','Todos los rivales'],...Object.entries(TIERS).map(([k,t])=>[k,t.n])].map(([k,l])=>`<button class="pill" data-act="h-tier" data-v="${k}" aria-pressed="${U.hTier===k}">${l}</button>`).join('')}</div>
 ${!fm.length?'<div class="empty">Registra tus partidos para que la app aprenda qué táctica rinde mejor. Desde la pestaña Partidos puedes enviar un análisis al historial con un toque.</div>':`
 <div class="card"><h3>Ranking de mis tácticas</h3><div class="scroll"><table><thead><tr><th>Táctica</th><th class="n">PJ</th><th class="n">PG</th><th class="n">PE</th><th class="n">PP</th><th class="n">Efect.</th><th class="n">% Vic.</th><th class="n">GF</th><th class="n">GC</th></tr></thead><tbody>${rankRows.map((r,i)=>`<tr><td>${i===0?'<span class="chip g">Mejor</span> ':i===rankRows.length-1&&rankRows.length>1?'<span class="chip r">Peor</span> ':''}${esc(r.k)}</td><td class="n">${r.pj}${r.pj<3?'*':''}</td><td class="n">${r.pg}</td><td class="n">${r.pe}</td><td class="n">${r.pp}</td><td class="n" style="font-weight:700;color:${r.eff>=66?'var(--g)':r.eff>=40?'var(--y)':'var(--r)'}">${r.eff}%</td><td class="n">${r.win}%</td><td class="n">${r.gf}</td><td class="n">${r.gc}</td></tr>`).join('')}</tbody></table></div><p class="note">Efectividad = puntos obtenidos / puntos posibles. * menos de 3 partidos.</p></div>
 <div class="card"><h3>Mi táctica vs táctica rival</h3><div class="scroll"><table class="hm"><thead><tr><th>Mi táctica \\ Rival</th>${rivals.map(r=>`<th>${esc(r)}</th>`).join('')}</tr></thead><tbody>${Object.keys(g).map(k=>`<tr><td style="text-align:left;font-weight:600">${esc(k)}</td>${rivals.map(r=>{const a=g[k].filter(m=>(m.rtac||'Sin dato').trim()===r);if(!a.length)return '<td class="mu">·</td>';const s=stats(a);return `<td style="background:${effCol(s.eff)}">${s.eff}%<small>PJ ${s.pj}${s.pj<3?' · poca muestra':''}</small></td>`}).join('')}</tr>`).join('')}</tbody></table></div></div>
 <div class="card"><h3>Rendimiento por combo${U.hTier?' · rival '+TIERS[U.hTier].n:''}</h3><div class="scroll"><table class="hm"><thead><tr><th>Combo</th>${Object.values(TIERS).map(t=>`<th>${t.n}</th>`).join('')}<th>Total</th></tr></thead><tbody>${combos.filter(c=>fm.some(m=>m.sty+'-'+m.agg===c)).map(c=>`<tr><td style="text-align:left"><b>${c}</b></td>${[...Object.keys(TIERS),''].map(tk=>{const a=fm.filter(m=>m.sty+'-'+m.agg===c&&(!tk||m.tier===tk));if(!a.length)return '<td class="mu">·</td>';const s=stats(a);return `<td style="background:${effCol(s.eff)}">${s.eff}%<small>PJ ${s.pj}</small></td>`}).join('')}</tr>`).join('')}</tbody></table></div></div>`}
 <h3 style="margin:16px 2px 8px">Partidos registrados (${S.matches.length})</h3>
 ${ms.map(m=>{const r=+m.gf>+m.gc?['V','g']:+m.gf===+m.gc?['E','y']:['D','r'];return `<div class="mp"><div style="display:flex;gap:10px;align-items:center"><span class="chip ${r[1]}" style="font-weight:700">${r[0]} ${esc(m.gf)}-${esc(m.gc)}</span><div style="flex:1"><b>${esc(m.rival)}</b> <span class="mu">${fmtD(m.date)} · ${esc(m.tourn||'')} · ${TIERS[m.tier]?TIERS[m.tier].n:''}</span><div style="font-size:14px">${esc(myKey(m))} · <b>${esc(m.sty+'-'+m.agg)}</b> vs ${esc(m.rtac||'—')}</div></div></div>
 <div class="row" style="margin-top:6px"><button data-act="h-edit" data-id="${m.id}">Editar</button><button class="dng" data-act="h-del" data-id="${m.id}">Eliminar</button></div></div>`}).join('')}`;
}

export {stats,myKey,effCol,renderHist};
