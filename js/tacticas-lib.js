/* «Mis tácticas»: biblioteca de tácticas con nombre e identificación de la táctica de un XML. Sin DOM.
   Compara las posiciones de los 10 jugadores de campo (x, y del XML) con cada táctica guardada:
   asigna cada jugador al puesto más cercano de la otra táctica (asignación óptima) y mide la distancia media. */
import {S} from './estado.js';
import {uid} from './util.js';
import {parseTacXML} from './parsers.js';

const UMBRAL=4; // distancia media máxima (unidades del XML, cancha de unos 210 × 330) para dar la táctica por reconocida.
// El XML del partido trae las coordenadas exactas de la táctica (distancia 0); entre tácticas distintas del usuario la menor distancia es 7,7.
const ANCHO=210;

const campo=(pos,k='')=>(pos||[]).filter(p=>p.pos!=='goalie').map(p=>({x:+p['x'+k]||0,y:+p['y'+k]||0}));

/* Formación por zonas de la cancha (defensa y ≥ 200, ataque y < 110, el resto mediocampo), como la nombra ManagerZone.
   Límites aproximados, comprobados con PANAL (3-4-3) y 5-3-2 del usuario. Solo se usa en «Mis tácticas». */
function formacionZonas(pts){const c=[0,0,0];for(const p of pts)c[p.y>=200?0:p.y<110?2:1]++;return c.join('-')}
const VARIANTES=['','1','2'],VARN=['inicial','alternativa 1','alternativa 2'];
/* Formación inicial y alternativas 1 y 2 (x1/y1, x2/y2) de una táctica guardada; omite las iguales a la inicial. */
function variantes(t){
 const out=[];const base=JSON.stringify(campo(t.pos));
 VARIANTES.forEach((k,i)=>{const pts=campo(t.pos,k);if(i&&(!t.pos.some(p=>p['x'+k]!=null)||JSON.stringify(pts)===base))return;out.push({i,nombre:VARN[i],pts,formation:formacionZonas(pts)})});
 return out;
}

/* Asignación óptima exacta (programación dinámica sobre subconjuntos; 10 jugadores = 1 024 estados). */
function distanciaMedia(a,b){
 const n=a.length;if(!n||n!==b.length||n>12)return Infinity;
 const N=1<<n,dp=new Float64Array(N).fill(Infinity);dp[0]=0;
 for(let m=0;m<N;m++){
  if(dp[m]===Infinity)continue;
  let i=0;for(let k=m;k;k&=k-1)i++;
  if(i>=n)continue;
  for(let j=0;j<n;j++)if(!(m&(1<<j))){const d=Math.hypot(a[i].x-b[j].x,a[i].y-b[j].y),v=dp[m]+d;if(v<dp[m|(1<<j)])dp[m|(1<<j)]=v}
 }
 return dp[N-1]/n;
}
const espejo=pts=>pts.map(p=>({x:ANCHO-p.x,y:p.y}));

function lista(){return Array.isArray(S.set.tacticas)?S.set.tacticas:[]}

/* Devuelve {t, d, reflejada, variante, ok} con la táctica guardada (y la formación: inicial o alternativa) más parecida. */
function identificar(tac,lib=lista()){
 if(!tac||!tac.ok)return null;
 const a=campo(tac.pos);let best=null;
 for(const t of lib)for(const v of variantes(t)){
  const d1=distanciaMedia(a,v.pts),d2=distanciaMedia(a,espejo(v.pts)),d=Math.min(d1,d2);
  const c={t,d:Math.round(d*10)/10,reflejada:d2<d1,variante:v.i,varNombre:v.nombre,formation:v.formation,ok:d<=UMBRAL};
  // Ante la misma distancia gana la formación inicial: varias alternativas son copia de otra táctica (p. ej., la alternativa 1 de PANAL es SUECA).
  if(!best||c.d<best.d-0.05||(Math.abs(c.d-best.d)<=0.05&&c.variante<best.variante))best=c;
 }
 return best&&best.d<Infinity?best:null;
}

/* Nombre para mostrar: «PANAL (3-4-3)», «PANAL · alternativa 2 (…)», o solo la formación si no se reconoce. */
function nombreTactica(tac,lib){
 if(!tac||!tac.ok)return '';
 const m=identificar(tac,lib);
 return m&&m.ok?`${m.t.name}${m.variante?' · '+m.varNombre:''} (${m.formation})`:tac.formation||'';
}

/* Crea una táctica desde un XML. Lanza un error con un mensaje claro si no sirve. */
function crearTactica(nombre,xml){
 const name=String(nombre||'').trim();
 if(!name)throw new Error('Escribe un nombre para la táctica.');
 const t=parseTacXML(xml);
 if(!t)throw new Error('Pega el XML de la táctica.');
 if(!t.ok)throw new Error(t.msg);
 if(campo(t.pos).length!==10)throw new Error(`El XML trae ${campo(t.pos).length} jugadores de campo; se esperan 10.`);
 const pos=t.pos.map(p=>({pos:p.pos,pid:p.pid,x:p.x,y:p.y,x1:p.x1,y1:p.y1,x2:p.x2,y2:p.y2}));
 return {id:uid(),name,formation:formacionZonas(campo(pos)),estilo:{tactics:t.tactics,playstyle:t.playstyle,aggression:t.aggression},reglas:t.reglas||[],pos};
}

/* Textos de las reglas de la táctica (se aplican durante el partido). Valores desconocidos se muestran tal cual. */
const TXT={shortpass:'pases cortos',wings:'extremos',offensive:'ofensivo',normal:'normal',defensive:'defensivo',aggressive:'agresivo',passive:'pasivo'};
const EVT={receives_yellow:'recibe tarjeta amarilla',injured:'se lesiona',sent_off:'es expulsado'};
const TIPO={anyone:'un jugador',defender:'un defensa',midfielder:'un mediocampista',attacker:'un delantero'};
const tx=v=>TXT[v]||v;
function textoRegla(r,jug=pid=>null){
 const cond=[];
 if(r.check_time==='true')cond.push(`desde el minuto ${r.time}`);
 if(r.check_goal_condition==='true'){const g=+r.goals||0;cond.push(r.goal_condition==='down_by_at_least'?`perdiendo por ${g} o más`:r.goal_condition==='ahead_by_at_least'?`ganando por ${g} o más`:r.goal_condition==='tie'?'empatando':r.goal_condition)}
 if(r.check_player_event==='true')cond.push(`si ${TIPO[r.player_event_player_type]||r.player_event_player_type||'un jugador'} ${EVT[r.player_event]||r.player_event}`);
 const acc=[];
 if(r.formation&&r.formation!=='no_change')acc.push(r.formation==='0'?'vuelve a la formación inicial':`pasa a la alternativa ${r.formation}`);
 const est=['tactics','playstyle','aggression'].filter(k=>r[k]&&r[k]!=='no_change').map(k=>tx(r[k]));
 if(est.length)acc.push('juega '+est.join(', '));
 if(r.out_player&&r.out_player!=='no_change'){const o=r.out_player==='player_event_player'?'ese jugador':jug(r.out_player),i=jug(r.in_player_id);acc.push(`cambio: sale ${o||'pid '+r.out_player}${r.in_player_id&&r.in_player_id!=='NULL'?', entra '+(i||'pid '+r.in_player_id):''}`)}
 return {nombre:r.name||'',cuando:cond.join(', ')||'siempre',accion:acc.join('; ')||'sin cambios'};
}

export {UMBRAL,distanciaMedia,identificar,nombreTactica,crearTactica,lista,formacionZonas,variantes,textoRegla,tx};
