/* Evaluación de rendimiento por partido: Nota SS (estimada), etiquetas, alertas e interpretación. */
import {clamp,sum} from './util.js';
import {wear} from './modelo.js';
import {S} from './estado.js';
import {matchPlayer} from './parsers.js';
import {identificar} from './tacticas-lib.js';

/* ========== Evaluación de rendimiento por partido ========== */
function nota(st,ctx){
 if(!st.min)return null;
 let s;const pas=st.pas>=4;
 if(st.po==='Ar')s=6+0.3*st.par-0.9*ctx.gc+(st.pas>=5?(st.pasp-60)/40:0);
 else if(st.po==='De')s=4+st.ente*0.35+st.int*0.25+(pas?(st.pasp-60)/20:0)+st.gs*1.5+st.a-st.entf*0.1;
 else if(st.po==='Me')s=4+st.pase*0.08+(pas?(st.pasp-65)/15:0)+st.int*0.2+st.ente*0.25+st.a*1.2+st.gs*1.8+st.dg*0.2;
 else s=4+st.gs*2+st.a*1.2+st.dg*0.25+st.pase*0.05+(pas?(st.pasp-60)/30:0)+st.int*0.1-(st.dis>=5&&!st.gs?1:0)-(st.dis===0?0.5:0);
 s-=st.ta*0.5+st.tr*2;
 if(st.min<45)s=6+(s-6)*st.min/45;
 return Math.round(clamp(s,0,10)*10)/10;
}
const POSN={Ar:'Arquero',De:'Defensa',Me:'Mediocampista',At:'Delantero'};
const notaCls=n=>n==null?'':n>=7.5?'n-hi':n>=6?'n-md':'n-lo';
function tags(st){
 const t=[];
 if(st.gs>=2||(st.gs>=1&&st.gp>=30))t.push(['Finalizador letal','g']);
 if(st.dis>=5&&!st.gs)t.push(['Volumen sin puntería','w']);
 if(st.posp>=25||st.pas>=20)t.push(['Aglutinador de posesión','c']);
 if(st.ente+st.int>=12||(st.entp>=60&&st.ent>=5))t.push(['Muro de recuperación','g']);
 if(st.po==='Ar'&&st.par>=8)t.push(['Arquero salvador','g']);
 return t;
}
function alerts(st,ctx){
 const a=[];
 if(st.pas>=5&&st.pasp<60)a.push(`Pas% ${st.pasp}% < 60%`);
 if(st.ent>=4&&st.entp<40)a.push(`Ent% ${st.entp}% < 40%`);
 if(st.posp>=25)a.push(`Pos% ${st.posp}% ≥ 25%`);
 if(st.dis>=5&&!st.gs)a.push(`${st.dis} disparos sin gol`);
 if(st.min>0&&st.min<ctx.dur)a.push(st.min>=45?`Relevado al ${st.min}'`:`Suplente: jugó ${st.min}'`);
 if(st.ta)a.push('Amarilla');if(st.tr)a.push('Roja');
 return a;
}
function interp(st,p,ctx){
 const o=[];
 if(!p)return ['No se encontró en el plantel: revisa el nombre o el dorsal para cruzar sus habilidades.'];
 const s=p.s;
 if(st.min>0&&st.min<ctx.dur){
  if(st.min>=45){const d=wear(s.res,st.min);o.push(`Relevado al ${st.min}'. Con Res ${s.res} mantiene el 100% hasta el ${s.res*9}'; al momento del cambio ${d>0?`había perdido ${d} pelotita${d>1?'s':''}`:'aún no perdía pelotitas'}.`)}
  else o.push(`Ingresó desde la banca y jugó ${st.min}': muestra corta, la nota se acerca a 6.`);
 }
 const evs=ctx.ev||[];
 const so=evs.find(e=>e.type==='Sub'&&e.out&&e.out.num===st.num);
 if(so){const d=wear(s.res,so.min);o.push(`El registro de eventos marca su cambio al ${so.min}' (entró ${so.name}); a ese minuto llevaba −${d} pelotita${d===1?'':'s'} por resistencia.`)}
 const si=evs.find(e=>e.type==='Sub'&&e.num===st.num);
 if(si)o.push(`Entró al ${si.min}' por ${si.out.name}.`);
 const gl=evs.filter(e=>e.type==='Goal'&&e.num===st.num);if(gl.length)o.push(`Goles al ${gl.map(e=>e.min+"'").join(' y ')}.`);
 const mi=evs.filter(e=>e.type==='Miss'&&e.num===st.num);if(mi.length)o.push(`Remate desviado al ${mi.map(e=>e.min+"'").join(', ')}.`);
 if(st.po==='Ar'){const sv=evs.filter(e=>e.type==='Save'&&e.num===st.num);if(sv.length)o.push(`Atajadas: ${sv.filter(e=>e.min<=45).length} en el primer tiempo y ${sv.filter(e=>e.min>45).length} en el segundo (minutos ${sv.map(e=>e.min).join(', ')}).`)}
 if(st.po==='Ar'&&(st.par||ctx.gc))o.push(`${st.par} atajadas con At ${s.at}; recibió ${ctx.gc} gol${ctx.gc===1?'':'es'}.`);
 if(st.pas>=5){
  if(st.pasp<60)o.push(`Pases ${st.pase}/${st.pas} (${st.pasp}%), bajo para Pa ${s.pa} / PL ${s.pl}. DistPas ${st.distpas} m indica ${st.distpas>20?'búsqueda de envíos largos, más arriesgados':'pases cortos imprecisos'}.`);
  else if(st.pasp>=80)o.push(`Pases seguros: ${st.pase}/${st.pas} (${st.pasp}%), coherente con Pa ${s.pa} y PL ${s.pl}.`);
 }
 if(st.ent>=3){
  if(st.entp>=60)o.push(`Recuperación sólida: ${st.ente}/${st.ent} entradas (${st.entp}%) con En ${s.en}.`);
  else if(st.entp<40)o.push(`Entradas ${st.ente}/${st.ent} (${st.entp}%): ${s.en>=8?'por debajo de lo esperado para su En '+s.en:'acorde a su En '+s.en+', no es su fuerte'}.`);
 }
 if(st.int>=6)o.push(`${st.int} intercepciones: lectura de juego respaldada por In ${s.int}.`);
 if(st.dis>0){
  let t=`${st.gs}/${st.dis} remates (${st.dg} a puerta) con Rem ${s.rem} y Ca ${s.ca}.`;
  if(st.dis>=5&&!st.gs)t+=` Frenado por el arquero rival (${ctx.oppSaves} atajadas en total).`;
  if(st.gs>=2)t+=' Efectividad de goleador.';
  o.push(t);
 }
 if(st.posp>=25)o.push(`Absorbió ${st.posp}% de la posesión${st.dis===0?' sin rematar':''}; con PL ${s.pl} y Pa ${s.pa} distribuye más de lo que define.`);
 if(st.cor+st.tl>0)o.push(`Ejecutó ${st.cor} córner${st.cor===1?'':'s'} y ${st.tl} tiro${st.tl===1?'':'s'} libre${st.tl===1?'':'s'} (BP ${s.bp}).`);
 if(p.ef<9)o.push(`EF ${p.ef}: no estaba en forma óptima.`);
 if(!o.length)o.push('Partido discreto, sin registros destacados en la tabla.');
 return o;
}
function anaCtx(an,ti){
 const me=an.teams[ti],op=an.teams[1-ti]||{players:[]};
 const dur=Math.max(90,...an.teams.flatMap(t=>t.players.map(p=>p.min)));
 return {gc:sum(op.players.map(p=>p.gs)),gf:sum(((me||{}).players||[]).map(p=>p.gs)),oppSaves:sum(op.players.map(p=>p.par)),dur,ev:(an.ev&&an.ev[ti===0?'home':'away'])||[],oev:(an.ev&&an.ev[ti===0?'away':'home'])||[]};
}
function agg(tm){
 const P=tm.players,s=k=>sum(P.map(p=>p[k]));
 return {gs:s('gs'),dis:s('dis'),dg:s('dg'),pas:s('pas'),pase:s('pase'),ent:s('ent'),ente:s('ente'),int:s('int'),par:s('par'),cor:s('cor'),pos:s('pos'),ta:s('ta')};
}
/* Táctica de mi equipo en el análisis: nombre identificado en «Mis tácticas», o la formación, o ''. */
function tacDe(an){
 const ti=an.mine;if(ti==null)return '';
 const xt=an.tac&&an.tac[ti===0?'home':'away'],it=xt&&xt.ok?identificar(xt):null;
 return it&&it.ok?it.t.name:(xt&&xt.ok?xt.formation:'');
}
function perfOf(p,ans=S.analyses){
 const out=[];
 for(const an of ans){
  const ti=an.mine;if(ti==null||!an.teams[ti])continue;
  const ctx=anaCtx(an,ti),tac=tacDe(an);
  for(const st of an.teams[ti].players){if(st.min>0&&matchPlayer(st)===p){out.push({an,st,n:nota(st,ctx),tac,opp:(an.teams[1-ti]||{}).name||'Rival',gf:ctx.gf,gc:ctx.gc,res:ctx.gf>ctx.gc?'V':ctx.gf<ctx.gc?'D':'E'})}}
 }
 return out.sort((a,b)=>String(b.an.date).localeCompare(String(a.an.date)));
}

/* Escala de la nota que muestra la app (Nota SS, 0–10). */
const escala=()=>({nombre:'Nota SS',corto:'Nota SS',hi:7.5,lo:6,cls:notaCls});

export {tacDe,nota,notaCls,escala,POSN,tags,alerts,interp,anaCtx,agg,perfOf};
