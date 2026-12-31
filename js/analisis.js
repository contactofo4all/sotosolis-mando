/* Evaluación de rendimiento por partido: Nota SS (estimada), etiquetas, alertas e interpretación. */
import {clamp,sum} from './util.js';
import {wear} from './modelo.js';
import {S} from './estado.js';
import {matchPlayer} from './parsers.js';
import {identificar} from './tacticas-lib.js';

/* ========== Evaluación de rendimiento por partido ==========
   Nota SS (cálculo estimado, 0–10), recalibrada con autorización del usuario (diciembre de 2026):
   base 6 para todos; acciones repetidas por cada 90 minutos y con peso según los minutos jugados (completo desde 60');
   goles, asistencias, goles en contra y tarjetas valen completos; sobre 8,5 cada punto vale la mitad. */
const NOTA_POS={
 Ar:{gol:1.5,asis:1,recibido:0.6,invicta:0.7,pasRef:60,pasDiv:40,pasPeso:0.5},
 De:{gol:1.2,asis:0.8,recibido:0.3,invicta:0.4,pasRef:70,pasDiv:20,pasPeso:1},
 Me:{gol:1.5,asis:1,recibido:0.1,invicta:0,pasRef:70,pasDiv:15,pasPeso:1},
 At:{gol:1.5,asis:1,recibido:0,invicta:0,pasRef:60,pasDiv:30,pasPeso:0.5}
};
const NOTA_COMUN={golEnContra:1.5,amarilla:0.5,roja:2,victoria:0.2,derrota:0.2,minutosPesoCompleto:60,pasesPesoCompleto:15,invictaMinutos:60,techoSuave:8.5};
/* Minuto de entrada y salida según los eventos 2D; null si no se puede saber. */
function enCancha(st,ctx){
 const ev=ctx.ev||[],igual=(e,p)=>!!e&&(e.num===p.num||e.name===p.name);
 const entra=ev.find(e=>e.type==='Sub'&&igual(e,st)),sale=ev.find(e=>e.type==='Sub'&&igual(e.out,st));
 if(entra)return [entra.min,ctx.dur];
 if(sale)return [0,sale.min];
 return st.min>=ctx.dur-2?[0,ctx.dur]:null;
}
/* Goles recibidos mientras el jugador estaba en cancha: por los eventos del rival o, si faltan, en proporción a sus minutos. */
function golesRecibidosEnCancha(st,ctx){
 const goles=(ctx.oev||[]).filter(e=>e.type==='Goal'),iv=enCancha(st,ctx);
 if(iv&&goles.length===ctx.gc)return goles.filter(e=>e.min>=iv[0]&&e.min<=iv[1]).length;
 return ctx.dur?ctx.gc*Math.min(st.min,ctx.dur)/ctx.dur:0;
}
function nota(st,ctx){
 if(!st.min)return null;
 const po=NOTA_POS[st.po]?st.po:'At',w=NOTA_POS[po],C=NOTA_COMUN;
 const por90=90/Math.max(st.min,45),pesoMin=Math.min(1,st.min/C.minutosPesoCompleto);
 const pases=st.pas>0?clamp((st.pasp-w.pasRef)/w.pasDiv,-1,1)*Math.min(1,st.pas/C.pasesPesoCompleto)*w.pasPeso:0;
 const desviados=Math.max(0,st.dis-st.dg);
 let acciones=0;
 if(po==='Ar')acciones=0.35*st.par*por90;
 else if(po==='De')acciones=(0.3*st.ente-0.15*st.entf+0.3*st.int)*por90;
 else if(po==='Me')acciones=(0.04*st.pase+0.25*st.int+0.25*st.ente-0.1*st.entf+0.2*st.dg)*por90;
 else acciones=(Math.min(0.2*st.dg,1.2)-0.1*desviados+0.03*st.pase+0.1*st.int+0.1*st.ente)*por90-(st.dis===0&&st.min>=45?0.4:0);
 const recibidos=golesRecibidosEnCancha(st,ctx);
 const hechos=w.gol*st.gs+w.asis*st.a-C.golEnContra*(st.ec||0)
  -w.recibido*recibidos+(recibidos===0&&st.min>=C.invictaMinutos?w.invicta:0)
  +(ctx.gf>ctx.gc?C.victoria:ctx.gf<ctx.gc?-C.derrota:0)
  -C.amarilla*st.ta-C.roja*st.tr;
 let s=6+pesoMin*(acciones+pases)+hechos;
 if(s>C.techoSuave)s=C.techoSuave+(s-C.techoSuave)/2;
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
 if(st.pas>=5&&st.pasp<60)a.push(`Pases acertados ${st.pasp} % (menos de 60 %)`);
 if(st.ent>=4&&st.entp<40)a.push(`Entradas ganadas ${st.entp} % (menos de 40 %)`);
 if(st.posp>=25)a.push(`Posesión ${st.posp} % (25 % o más)`);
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
  if(st.min>=45){const d=wear(s.res,st.min);o.push(`Relevado al ${st.min}'. Con Resistencia ${s.res} mantiene el 100% hasta el ${s.res*9}'; al momento del cambio ${d>0?`había perdido ${d} pelotita${d>1?'s':''}`:'aún no perdía pelotitas'}.`)}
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
 if(st.po==='Ar'&&(st.par||ctx.gc))o.push(`${st.par} atajadas con Atajando ${s.at}; recibió ${ctx.gc} gol${ctx.gc===1?'':'es'}.`);
 if(st.pas>=5){
  if(st.pasp<60)o.push(`Pases ${st.pase}/${st.pas} (${st.pasp}%), bajo para Pases cortos ${s.pa} y Pases largos ${s.pl}. La distancia media de pase (${st.distpas} m) indica ${st.distpas>20?'búsqueda de envíos largos, más arriesgados':'pases cortos imprecisos'}.`);
  else if(st.pasp>=80)o.push(`Pases seguros: ${st.pase}/${st.pas} (${st.pasp}%), coherente con Pases cortos ${s.pa} y Pases largos ${s.pl}.`);
 }
 if(st.ent>=3){
  if(st.entp>=60)o.push(`Recuperación sólida: ${st.ente}/${st.ent} entradas (${st.entp}%) con Entradas ${s.en}.`);
  else if(st.entp<40)o.push(`Entradas ${st.ente}/${st.ent} (${st.entp}%): ${s.en>=8?'por debajo de lo esperado para su nivel de Entradas ('+s.en+')':'acorde a su nivel de Entradas ('+s.en+'), no es su fuerte'}.`);
 }
 if(st.int>=6)o.push(`${st.int} intercepciones: lectura de juego respaldada por Inteligencia ${s.int}.`);
 if(st.dis>0){
  let t=`${st.gs}/${st.dis} remates (${st.dg} a puerta) con Remates ${s.rem} y Cabezazos ${s.ca}.`;
  if(st.dis>=5&&!st.gs)t+=` Frenado por el arquero rival (${ctx.oppSaves} atajadas en total).`;
  if(st.gs>=2)t+=' Efectividad de goleador.';
  o.push(t);
 }
 if(st.posp>=25)o.push(`Absorbió ${st.posp}% de la posesión${st.dis===0?' sin rematar':''}; con Pases largos ${s.pl} y Pases cortos ${s.pa} distribuye más de lo que define.`);
 if(st.cor+st.tl>0)o.push(`Ejecutó ${st.cor} córner${st.cor===1?'':'s'} y ${st.tl} tiro${st.tl===1?'':'s'} libre${st.tl===1?'':'s'} (Balón parado ${s.bp}).`);
 if(p.ef<9)o.push(`Estado físico ${p.ef}: no estaba en forma óptima.`);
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
/* Memoria: identificar es costoso y perfOf lo pide por cada jugador y partido. Se guarda por análisis junto con una
   firma barata de «Mis tácticas» (id, nombre, tipo y suma de coordenadas, también de las alternativas y `extra`), recalculada en cada llamada. */
const TAC_MEMO=new WeakMap();
function sumaPos(pos){let h=0,i=0;for(const p of pos||[]){i++;for(const k of ['x','y','x1','y1','x2','y2'])h+=(+p[k]||0)*(i+k.length)}return (pos||[]).length+':'+h}
function firmaTacticas(){
 let f='';for(const t of S.set.tacticas||[])f+=t.id+'|'+t.name+'|'+(t.tipo||'')+'|'+sumaPos(t.pos)+'|'+(t.extra||[]).map(sumaPos).join(',')+';';
 return f;
}
function tacDe(an){
 const f=firmaTacticas(),m=TAC_MEMO.get(an);if(m&&m.f===f)return m.v;
 const v=tacDeCalc(an);TAC_MEMO.set(an,{f,v});return v;
}
function tacDeCalc(an){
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

export {NOTA_POS,NOTA_COMUN,golesRecibidosEnCancha,tacDe,nota,notaCls,escala,POSN,tags,alerts,interp,anaCtx,agg,perfOf};
