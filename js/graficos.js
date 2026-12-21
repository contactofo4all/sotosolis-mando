/* Gráficos SVG: avatar, radar de habilidades y canchas. */
import {esc,hex} from './util.js';
import {R,SK,SKL} from './modelo.js';
import {S} from './estado.js';

/* ========== Gráficos SVG ========== */
function avatar(p,size){
 if(p.photo&&/^data:image\//.test(p.photo))return `<img class="av" src="${esc(p.photo)}" alt="" width="${size}" height="${size}">`;
 const k1=hex(S.set.kit1,'#10B981'),k2=hex(S.set.kit2,'#0f2a3a'),kn=hex(S.set.kitN,'#ffffff');
 return `<svg class="av" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="${k2}"/><path d="M15 23l10-9h14l10 9-5 8-4-2v23H24V29l-4 2z" fill="${k1}"/><path d="M25 14c2 4 12 4 14 0" fill="none" stroke="${k2}" stroke-width="2"/><text x="32" y="43" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="15" fill="${kn}">${esc(p.num)}</text></svg>`;
}
function radar(p,ref){
 const n=SK.length,R0=38,pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [50+Math.cos(a)*R0*v/10,50+Math.sin(a)*R0*v/10]};
 const poly=f=>SK.map((k,i)=>pt(i,f(k)).map(x=>x.toFixed(1)).join(',')).join(' ');
 let g='';
 [2,4,6,8,10].forEach(v=>g+=`<polygon points="${poly(()=>v)}" fill="none" stroke="#2a3a55" stroke-width=".4"/>`);
 SK.forEach((k,i)=>{const [x,y]=pt(i,10);g+=`<line x1="50" y1="50" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#2a3a55" stroke-width=".4"/>`;const [lx,ly]=pt(i,11.6);const an=lx>56?"start":lx<44?"end":"middle";g+=`<text x="${lx.toFixed(1)}" y="${(ly+1.8).toFixed(1)}" text-anchor="${an}" font-size="4.6" fill="#97a8c0" font-family="Barlow,sans-serif">${SKL[k]} ${p.s[k]}</text>`});
 if(ref)g+=`<polygon points="${poly(k=>ref[k]||0)}" fill="rgba(6,182,212,.10)" stroke="#06B6D4" stroke-width=".7" stroke-dasharray="2 1.5"/>`;
 g+=`<polygon points="${poly(k=>p.s[k])}" fill="rgba(16,185,129,.28)" stroke="#10B981" stroke-width="1"/>`;
 return `<svg class="radar" viewBox="-24 -6 148 112" role="img" aria-label="Radar de habilidades">${g}</svg>`;
}
function fullPitch(inner){
 let st='';for(let i=0;i<6;i++)st+=`<rect x="3" y="${3+i*24}" width="94" height="12" fill="rgba(255,255,255,.035)"/>`;
 return `<svg class="pitch" viewBox="0 0 100 150"><rect width="100" height="150" rx="3" fill="#0e4d33"/>${st}<g fill="none" stroke="rgba(255,255,255,.5)" stroke-width=".6"><rect x="3" y="3" width="94" height="144"/><line x1="3" y1="75" x2="97" y2="75"/><circle cx="50" cy="75" r="11"/><rect x="22" y="3" width="56" height="22"/><rect x="37" y="3" width="26" height="8"/><rect x="22" y="125" width="56" height="22"/><rect x="37" y="139" width="26" height="8"/></g>${inner}</svg>`;
}
function rolePitch(set,k){
 const [x,y]=R[set][k].xy;const Y=y*1.5;
 let dots='';Object.keys(R[set]).forEach(o=>{if(o!==k){const [a,b]=R[set][o].xy;dots+=`<circle cx="${a}" cy="${b*1.5}" r="2" fill="rgba(255,255,255,.35)"/>`}});
 return fullPitch(`${dots}<circle cx="${x}" cy="${Y}" r="13" fill="rgba(16,185,129,.28)"/><circle cx="${x}" cy="${Y}" r="4.5" fill="#10B981" stroke="#fff" stroke-width="1"/>`);
}
function halfPitch(goalTop,pts){
 const box=goalTop?'<rect x="15" y="0" width="70" height="21"/><rect x="32" y="0" width="36" height="6"/>':'<rect x="15" y="79" width="70" height="21"/><rect x="32" y="94" width="36" height="6"/>';
 const mid=goalTop?'<line x1="0" y1="68" x2="100" y2="68"/><circle cx="50" cy="68" r="15"/>':'<line x1="0" y1="32" x2="100" y2="32"/><circle cx="50" cy="32" r="15"/>';
 const m=pts.map(([t,x,y])=>t==='o'?`<circle cx="${x}" cy="${y}" r="3.8" fill="#a3a3a3"/>`:`<path d="M${x-3.2} ${y-3.2}L${x+3.2} ${y+3.2}M${x+3.2} ${y-3.2}L${x-3.2} ${y+3.2}" stroke="#10B981" stroke-width="2.4" stroke-linecap="round"/>`).join('');
 return `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#05080f"/><g fill="none" stroke="#3a4558" stroke-width=".8">${box}${mid}</g>${m}</svg>`;
}

/* Evolución del puntaje por partido (una serie; la R oficial va en la tabla). Orden cronológico. */
function evolucion(entradas,E){
 const pts=[...entradas].filter(x=>x.n!=null).sort((a,b)=>String(a.an.date).localeCompare(String(b.an.date)));
 if(pts.length<2)return '';
 const W=320,H=160,L=30,Rr=12,T=22,B=26,vals=pts.map(x=>x.n).concat([E.hi,E.lo]);
 let lo=Math.floor(Math.min(...vals)),hi=Math.ceil(Math.max(...vals));if(hi-lo<2){hi+=1;lo-=1}
 const step=hi-lo>8?2:1,X=i=>L+(W-L-Rr)*(pts.length===1?.5:i/(pts.length-1)),Y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
 let g='';
 for(let v=Math.ceil(lo/step)*step;v<=hi;v+=step)g+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#1f2c44" stroke-width="1"/><text x="${L-6}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end" font-size="11" fill="#97a8c0">${v}</text>`;
 for(const [v,t] of [[E.hi,'Alto'],[E.lo,'Bajo']])g+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#97a8c0" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${W-Rr}" y="${(Y(v)-4).toFixed(1)}" text-anchor="end" font-size="10" fill="#97a8c0">${t} ${v}</text>`;
 const d=pts.map((x,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(x.n).toFixed(1)}`).join('');
 g+=`<path d="${d}" fill="none" stroke="#10B981" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
 const lbl=i=>{const m=/^\d{4}-(\d{2})-(\d{2})/.exec(pts[i].an.date||'');return m?m[2]+'/'+m[1]:''};
 const marcas=pts.length<=6?pts.map((_,i)=>i):[0,pts.length-1];
 for(const i of marcas)g+=`<text x="${X(i).toFixed(1)}" y="${H-8}" text-anchor="${i===0?'start':i===pts.length-1?'end':'middle'}" font-size="11" fill="#97a8c0">${lbl(i)}</text>`;
 pts.forEach((x,i)=>{const cx=X(i).toFixed(1),cy=Y(x.n).toFixed(1);g+=`<g class="pt"><title>${esc(lbl(i))} vs ${esc(x.opp)} · ${x.n} · ${x.st.min}'</title><circle cx="${cx}" cy="${cy}" r="12" fill="transparent"/><circle cx="${cx}" cy="${cy}" r="4.5" fill="#10B981" stroke="#131d2e" stroke-width="2"/></g>`});
 const u=pts[pts.length-1];g+=`<text x="${X(pts.length-1).toFixed(1)}" y="${(Y(u.n)-10).toFixed(1)}" text-anchor="end" font-size="12" font-weight="700" fill="#e6edf6">${u.n}</text>`;
 return `<svg class="evo" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución del ${esc(E.nombre)} por partido">${g}</svg>`;
}

export {avatar,radar,fullPitch,rolePitch,halfPitch,evolucion};
