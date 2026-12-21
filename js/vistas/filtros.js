/* Filtros compartidos por Historial y Partidos, y la tarjeta de partidos usados para el rendimiento. */
import {esc,fmtD,sum} from '../util.js';
import {TIERS} from '../modelo.js';
import {S,U} from '../estado.js';
import {tacDe} from '../analisis.js';
import {miTac} from '../historial-tacticas.js';
import {lista,tipoDe} from '../tacticas-lib.js';
import {competiciones} from './competicion.js';
import {render} from '../ui.js';
import {FIL0,activos,alternar,guardarVista,partidoDe,rivalDe,seleccionActual,textoSeleccion} from '../seleccion.js';

function opciones(vals,v,todos){return `<option value="">${todos}</option>${vals.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}`}

function barraFiltros(){
 const f={...FIL0,...U.fil},n=activos(f);
 const comps=[...new Set([...competiciones(),...S.matches.map(m=>m.tourn),...S.analyses.map(a=>a.comp)].filter(Boolean))];
 const tacs=[...new Set([...lista().filter(t=>tipoDe(t)==='mia').map(t=>t.name),...S.matches.map(miTac),...S.analyses.map(tacDe)].filter(x=>x&&x!=='Sin táctica'))].sort();
 return `<details class="card filtros" ${n?'open':''}><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px"><h3 style="margin:0">Filtrar partidos</h3>${n?`<span class="chip c">${n} activo${n>1?'s':''}</span>`:'<span class="note">Historial y Partidos usan los mismos filtros</span>'}</summary>
 <div class="g3" style="margin-top:6px"><label class="f">Competición<select data-fil="comp">${opciones(comps,f.comp,'Todas')}</select></label>
 <label class="f">Nivel del rival<select data-fil="tier"><option value="">Todos</option>${Object.entries(TIERS).map(([k,t])=>`<option value="${k}" ${f.tier===k?'selected':''}>${t.n}</option>`).join('')}</select></label>
 <label class="f">Mi táctica<select data-fil="tac">${opciones(tacs,f.tac,'Todas')}</select></label></div>
 <div class="g3" style="margin-top:8px"><label class="f">Rival<input data-fil="rival" type="search" value="${esc(f.rival)}" placeholder="Nombre del rival"></label>
 <label class="f">Desde<input data-fil="desde" type="date" value="${esc(f.desde)}"></label><label class="f">Hasta<input data-fil="hasta" type="date" value="${esc(f.hasta)}"></label></div>
 ${n?'<button data-act="fil-clear" style="width:100%;margin-top:8px">Quitar filtros</button>':''}
 <p class="note" style="margin:6px 0 0">El nivel del rival se toma del Historial: un análisis sin partido registrado no aparece al filtrar por nivel.</p></details>`;
}
/* Cambio en un filtro: guarda el valor y vuelve a dibujar la pestaña. */
function cambioFiltro(t){
 const k=t.dataset&&t.dataset.fil;if(!k||!(k in FIL0))return false;
 U.fil={...FIL0,...U.fil,[k]:t.value};guardarVista();render();return true;
}

/* Partidos que se usan para el rendimiento: casilla por partido, «Usar últimos 15». */
function tarjetaSeleccion(){
 const s=seleccionActual(),usados=new Set(s.ans.map(a=>a.id));
 if(!s.disponibles.length)return '<div class="empty">No hay partidos analizados con estos filtros.</div>';
 const fila=a=>{const me=a.teams[a.mine],op=a.teams[1-a.mine],gf=sum(me.players.map(p=>p.gs)),gc=op?sum(op.players.map(p=>p.gs)):0,r=gf>gc?['Ganado','g']:gf===gc?['Empate','y']:['Perdido','r'],m=partidoDe(a,S.matches);
  return `<label class="sel-it"><input type="checkbox" data-sel="${a.id}" ${usados.has(a.id)?'checked':''}><span class="chip ${r[1]}">${r[0]} ${gf}-${gc}</span><span style="flex:1;min-width:0">${fmtD(a.date)} · vs <b>${esc(rivalDe(a)||'Rival')}</b> <span class="mu">${esc(a.comp||'')}${m&&TIERS[m.tier]?' · '+TIERS[m.tier].n:''}${tacDe(a)?' · '+esc(tacDe(a)):''}</span></span></label>`};
 return `<details class="card" id="selCard" ${s.modo==='manual'?'open':''}><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Partidos usados</h3><span class="chip ${s.modo==='manual'?'y':'c'}">${esc(textoSeleccion(s))}</span></summary>
 <p class="note" style="margin:4px 0 8px">Por defecto se usan los ${s.n} partidos analizados más recientes según los filtros. Marque o desmarque partidos para elegirlos a mano; la ficha del jugador, la comparación y la tabla usan esta misma selección.</p>
 ${s.modo==='manual'?`<button data-act="sel-auto" style="width:100%;margin-bottom:8px">Volver a los últimos ${s.n}</button>`:''}
 <div class="sel-list">${s.disponibles.map(fila).join('')}</div></details>`;
}
/* Casilla de un partido: inicia la elección a mano desde la selección actual. */
function cambioSeleccion(t){
 if(!t.dataset||!t.dataset.sel)return false;
 U.sel=alternar(seleccionActual(),t.dataset.sel);
 guardarVista();render();return true;
}

export {barraFiltros,cambioFiltro,tarjetaSeleccion,cambioSeleccion};
