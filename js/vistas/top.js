/* Tarjeta «Comparación con equipos top» (Plantel). Datos y cálculo en referencia-top.js. */
import {esc,fmtM} from '../util.js';
import {S} from '../estado.js';
import {compararConTop,ELITE,TOP_FECHA} from '../referencia-top.js';

const rng=R=>`${fmtNum(R.med)}<br><span class="mu" style="font-size:12px">${fmtNum(R.min)} a ${fmtNum(R.max)}</span>`;
const fmtNum=v=>Number.isInteger(v)?String(v):String(Math.round(v*10)/10).replace('.',',');
const rngM=R=>`${fmtM(R.med)}<br><span class="mu" style="font-size:12px">${fmtM(R.min)} a ${fmtM(R.max)}</span>`;
const COLOR={falta:'var(--r)',sobra:'var(--o)',ok:'var(--g)'};

function sugerencias(r){
 const out=[];
 for(const c of r.cats){
  if(c.estado==='falta')out.push(`<b>${esc(c.n)}</b>: tiene ${c.mio}; los equipos top tienen entre ${c.ref.min} y ${c.ref.max}. Sume ${c.ref.min-c.mio} como mínimo (${Math.max(0,c.dif)} para llegar a la mediana).`);
  else if(c.estado==='sobra')out.push(`<b>${esc(c.n)}</b>: tiene ${c.mio}, más que el equipo top con más (${c.ref.max}). Considere vender ${c.mio-c.ref.max} o más.`);
  else out.push(`<b>${esc(c.n)}</b>: ${c.mio}, dentro del rango de los equipos top (mediana ${c.ref.med}).`);
 }
 if(r.cats[0].ref.min===r.cats[0].ref.max)out.push(`Los ${r.E.equipos} equipos top tienen exactamente ${r.cats[0].ref.med} jugadores de 18 años o menos: puede ser un límite del juego (por confirmar).`);
 const el=r.E.elite;
 if(r.mi.elite<el.min)out.push(`Jugadores de ${fmtM(ELITE)} o más: tiene ${r.mi.elite}; los equipos top tienen entre ${el.min} y ${el.max}. Le faltan ${el.min-r.mi.elite} como mínimo para un once y sus cambios de ese nivel.`);
 const sen=r.porCat.find(c=>c.k==='sen');
 if(sen&&sen.pct!=null&&sen.pct<90)out.push(`Sus jugadores de 22 años o más valen, en la mediana, el ${sen.pct} % de lo que valen los de los equipos top a la misma edad: la principal diferencia está en el plantel adulto.`);
 const jov=r.porCat.filter(c=>c.k!=='sen'&&c.pct!=null&&c.pct>=110);
 if(jov.length)out.push(`En ${jov.map(c=>c.n.toLowerCase()).join(' y ')} sus jugadores valen más que los de los equipos top a la misma edad (${jov.map(c=>c.pct+' %').join(' y ')}): buena base para el futuro.`);
 return out;
}

function tarjetaTop(){
 const r=compararConTop(S.players),E=r.E;
 const fila=(t,mio,ref,est)=>`<tr><td style="white-space:normal">${t}</td><td class="n"${est?` style="color:${COLOR[est]}"`:''}><b>${mio}</b></td><td class="n">${ref}</td></tr>`;
 const estR=(v,R)=>v<R.min?'falta':v>R.max?'sobra':'ok';
 return `<details class="card"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px"><h3 style="margin:0">Comparación con equipos top</h3><span class="est">Cálculo estimado</span></summary>
 <p class="note" style="margin-top:6px">Referencia: ${E.equipos} equipos top del mundo (planteles del ${TOP_FECHA}). Se muestra su mediana y, debajo, el menor y el mayor de los equipos top. Solo usa edad y valor: no mide habilidades.</p>
 <div class="scroll"><table><thead><tr><th>Categoría</th><th class="n">Su plantel</th><th class="n">Equipos top</th></tr></thead><tbody>
 ${r.cats.map(c=>fila(esc(c.n),c.mio,rng(c.ref),c.estado)).join('')}
 ${fila('Total de jugadores',r.mi.total,rng(E.total),estR(r.mi.total,E.total))}
 ${fila(`Jugadores de ${fmtM(ELITE)} o más`,r.mi.elite,rng(E.elite),estR(r.mi.elite,E.elite))}
 ${fila('Valor de los 16 más valiosos',fmtM(r.mi.top16),rngM(E.top16),estR(r.mi.top16,E.top16))}
 ${fila('Promedio de los 11 más valiosos',fmtM(r.mi.prom11),rngM(E.prom11),estR(r.mi.prom11,E.prom11))}
 ${fila('Edad media de los 16 más valiosos',fmtNum(Math.round(r.mi.edad16*10)/10),rng({med:Math.round(E.edad16.med*10)/10,min:Math.round(E.edad16.min*10)/10,max:Math.round(E.edad16.max*10)/10}),'')}
 ${r.cats.map(c=>fila('Valor · '+esc(c.n.toLowerCase()),fmtM(c.valor),rngM(c.refValor),estR(c.valor,c.refValor))).join('')}
 </tbody></table></div>
 <h3 style="margin:14px 0 4px">Valor para su edad</h3>
 <p class="note" style="margin-top:0">Valor de cada jugador contra el valor mediano de los jugadores de los equipos top con su misma edad (100 % = igual).</p>
 <div class="tiles">${r.porCat.map(c=>`<div class="tile ${c.pct==null?'':c.pct>=100?'g':'c'}"><b>${c.pct==null?'–':c.pct+' %'}</b><span>${esc(c.n)} · ${c.sobre} de ${c.total} igualan o superan</span></div>`).join('')}</div>
 <h3 style="margin:14px 0 4px">Sugerencias</h3>
 <ul style="margin:0;padding-left:18px;font-size:14px">${sugerencias(r).map(s=>`<li style="margin:4px 0">${s}</li>`).join('')}</ul>
 <p class="note">Verde: dentro del rango de los equipos top · Rojo: bajo el menor · Naranjo: sobre el mayor.</p></details>`;
}
export {tarjetaTop,sugerencias};
