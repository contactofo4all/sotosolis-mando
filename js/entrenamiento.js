/* Orientación de entrenamiento: potencial del ojeador (H/L), velocidad de entrenamiento,
   habilidades al máximo, techo estimado y proyección de juveniles. Sin DOM (se prueba en Node). */
import {norm,sum} from './util.js';
import {SK,SKN as SKN_LARGO,R,aff,rank} from './modelo.js';
import {UMBRAL,UMBRAL_ARQUERO} from './plantilla.js';

/* Nombres de habilidad tal como los muestra MZ (español e inglés). */
const NOMBRES={
 'velocidad':'ve','speed':'ve',
 'resistencia':'res','stamina':'res',
 'inteligencia':'int','play intelligence':'int','intelligence':'int',
 'pases':'pa','pases cortos':'pa','passing':'pa',
 'remates':'rem','shooting':'rem',
 'cabezazos':'ca','heading':'ca',
 'atajando':'at','atajadas':'at','keeping':'at',
 'control de balon':'ctrl','ball control':'ctrl',
 'entradas':'en','entrada':'en','tackling':'en',
 'pases largos':'pl','aerial passing':'pl',
 'balon parado':'bp','set plays':'bp'
};
const habDe=t=>NOMBRES[norm(t)]||null;

/* Estudio de potencial entregado por el usuario (no es dato oficial de MZ):
   el ojeador califica las 4 mejores habilidades y nombra 2. */
const HP={4:{min:37,max:40},3:{min:34,max:36},2:{min:null,max:33}};
const VELOCIDAD={1:'Muy lento',2:'Lento',3:'Rápido',4:'Muy rápido'};
const DECLINA=['ve','res'], EDAD_DECLIVE=30, EDAD_VENTA=21, PESO_CLAVE=8;

/* Lee el encabezado de los perfiles: «1. Silviu Lung[H4 Atajando,Control de balón] [L2 Pases,Remates] S1 … id: 225272786». */
function parsePotencial(txt){
 const s=String(txt||'').replace(/\u00A0/g,' ');
 const re=/(?:^|\n)[ \t]*(?:(\d+)[ \t]*[.)-]?[ \t]*)?([^\n[\]]*?)[ \t]*\[\s*H\s*([1-4])\s+([^\]]+)\][ \t]*(?:\[\s*L\s*([1-4])\s+([^\]]+)\])?[ \t]*(?:S\s*([1-4]))?/g;
 const out=[],errs=[];let m;const idx=[];
 while((m=re.exec(s)))idx.push({m,at:m.index,end:re.lastIndex});
 idx.forEach(({m,end},i)=>{
  const tramo=s.slice(end,i+1<idx.length?idx[i+1].at:s.length);
  const id=/\bid\s*[:#]?\s*(\d{5,})/i.exec(tramo);
  const name=m[2].trim();
  const lista=t=>String(t||'').split(/[,/;]/).map(x=>x.trim()).filter(Boolean);
  const h=lista(m[4]).map(habDe),l=lista(m[6]).map(habDe);
  const malo=[...lista(m[4]),...lista(m[6])].filter(x=>!habDe(x));
  if(!name){errs.push('Línea sin nombre: '+m[0].trim());return}
  if(malo.length){errs.push(`${name}: habilidad no reconocida (${malo.join(', ')})`);return}
  out.push({num:m[1]?+m[1]:null,name,pid:id?id[1]:'',pot:{h:h.slice(0,2),hs:+m[3],l:l.slice(0,2),ls:m[5]?+m[5]:null,s:m[7]?+m[7]:null}});
 });
 return {out,errs};
}

/* Une cada informe con un jugador del plantel: por ID, por nombre o por dorsal + nombre parecido. */
function emparejar(players,items){
 const porPid=new Map(players.filter(p=>p.pid).map(p=>[String(p.pid),p]));
 const porNom=new Map(players.map(p=>[norm(p.name),p]));
 return items.map(it=>({it,p:(it.pid&&porPid.get(it.pid))||porNom.get(norm(it.name))||null}));
}

const esMax=(p,k)=>Array.isArray(p.max)&&p.max.includes(k);
const top4=p=>SK.map(k=>p.s[k]||0).sort((a,b)=>b-a).slice(0,4);

/* Techo estimado de cada habilidad según el estudio: suma máxima de las 4 mejores, las H como tope de las demás
   y las habilidades marcadas como «al máximo». Devuelve también la información del rango. */
function techo(p){
 const pot=p.pot||{},rango=HP[pot.hs]||null,t4=top4(p),actual=sum(t4),v4=t4[3];
 const restante=rango?Math.max(0,rango.max-actual):null;
 const h=pot.h||[];
 const hMax=h.filter(k=>esMax(p,k)).map(k=>p.s[k]);
 const topeH=hMax.length?Math.min(...hMax):10;
 const enTop=new Set();{const ord=[...SK].sort((a,b)=>(p.s[b]||0)-(p.s[a]||0));ord.slice(0,4).forEach(k=>enTop.add(k))}
 const por={};
 for(const k of SK){
  const v=p.s[k]||0;
  if(esMax(p,k)){por[k]={v:v,motivo:'max'};continue}
  let c=10,motivo=null;
  if(restante!=null){const b=enTop.has(k)?v+restante:v4+restante;if(b<c){c=b;motivo='suma'}}
  if(!h.includes(k)&&topeH<c){c=topeH;motivo='h'}
  por[k]={v:Math.max(v,c),motivo};
 }
 return {rango,hs:pot.hs||null,actual,top4:t4,restante,fuera:rango?actual>rango.max:false,por};
}

/* Color de la línea de cada habilidad: 'max' (llegó a su tope; tiene prioridad, pedido del usuario dic. 2026),
   'ok' (alcanzó el ideal de su rol y aún puede subir) o 'sube' (en proceso). */
function estadoHab(p,k,ideal){
 if(esMax(p,k))return 'max';
 const v=p.s[k]||0;
 return ideal&&ideal[k]&&v>=ideal[k]?'ok':'sube';
}

/* Plan de entrenamiento hacia el ideal Senior de su mejor rol. */
function planEntrenamiento(p){
 const r=rank(p,'sen')[0],b=R.sen[r.k].b,pot=p.pot||{},tc=techo(p);
 const h=pot.h||[],l=pot.l||[];
 const entrenar=[],descartadas=[];
 for(const k of Object.keys(b)){
  const v=p.s[k]||0,ideal=b[k];if(v>=ideal)continue;
  if(esMax(p,k)){descartadas.push({k,v,motivo:'max'});continue}
  if(p.age>=EDAD_DECLIVE&&DECLINA.includes(k)){descartadas.push({k,v,motivo:'edad'});continue}
  const c=tc.por[k].v,hasta=Math.min(ideal,c);
  if(hasta<=v){descartadas.push({k,v,motivo:tc.por[k].motivo==='h'?'h':'suma'});continue}
  entrenar.push({k,v,hasta,ideal,gap:hasta-v,limitado:hasta<ideal,tipo:h.includes(k)?'H':l.includes(k)?'L':'',pr:(hasta-v)*ideal});
 }
 const orden={H:0,'':1,L:2};
 entrenar.sort((a,c)=>orden[a.tipo]-orden[c.tipo]||c.pr-a.pr);
 const declive=p.age>=EDAD_DECLIVE?DECLINA.filter(k=>(p.s[k]||0)>0):[];
 return {r,entrenar,descartadas,declive,techo:tc,velocidad:pot.s||null};
}

/* Mejores opciones de rol para entrenar (pedido del usuario, dic. 2026; criterio propio): afinidad alcanzable si cada
   habilidad sube hasta su techo estimado, salvo las marcadas al máximo, las L (potencial bajo: se consideran sin subir)
   y Velocidad y Resistencia desde los 30 años. Orden: promedio entre la afinidad actual y la alcanzable (pesa igual lo que rinde hoy
   y lo que puede llegar a rendir), luego cuántas H son clave (ideal ≥ 8), luego la afinidad actual.
   Sin informe del ojeador ni habilidades al máximo no hay con qué proyectar: se ordena por afinidad actual. */
function opcionesRol(p,set){
 const pot=p.pot||{},h=pot.h||[],l=pot.l||[],tc=techo(p);
 const conDatos=!!(p.pot||(Array.isArray(p.max)&&p.max.length));
 const fija=k=>esMax(p,k)||l.includes(k)||(p.age>=EDAD_DECLIVE&&DECLINA.includes(k));
 const proy={...p,s:{...p.s}};
 if(conDatos)for(const k of SK)if(!fija(k))proy.s[k]=Math.max(p.s[k]||0,tc.por[k].v);
 const roles=rank(p,set).map(r=>{
  const b=R[set][r.k].b;
  return {...r,alc:conDatos?aff(proy,set,r.k).pct:null,hClave:h.filter(k=>(b[k]||0)>=PESO_CLAVE).length,
   falta:r.miss.map(([k,g])=>({k,g,tipo:esMax(p,k)?'max':l.includes(k)?'L':h.includes(k)?'H':(p.age>=EDAD_DECLIVE&&DECLINA.includes(k))?'edad':''}))};
 });
 if(conDatos){roles.forEach(r=>r.orden=(r.pct+r.alc)/2);roles.sort((a,c)=>c.orden-a.orden||c.hClave-a.hClave||c.pct-a.pct)}
 return {roles,conDatos};
}

/* Proyección de juveniles (≤ 21 años). Criterio aprobado por el usuario:
   «Primer equipo» si ya alcanza el umbral de la plantilla en un rol Senior, o con velocidad 3–4 y al menos una H clave
   (peso ≥ 8) en un rol Senior; si no, «Para vender a los 21». */
function proyeccion(p){
 if(!(p.age<=EDAD_VENTA))return null;
 const pot=p.pot||{};
 const anos0=Math.max(0,EDAD_VENTA-p.age);
 // Regla agregada por el usuario (dic. 2026): si ya alcanza el umbral de la plantilla recomendada en un rol Senior
 // (65 %; arquero 60 %), es de primer equipo sin importar la velocidad de entrenamiento ni el informe del ojeador.
 const listo=rank(p,'sen').find(r=>r.pct>=(r.k==='ARQ'?UMBRAL_ARQUERO:UMBRAL));
 if(listo)return {tipo:'primer',rol:listo,anos:anos0,listo:true,motivo:`Ya alcanza ${listo.pct} % como ${listo.n} con el estándar Senior (umbral de la plantilla: ${listo.k==='ARQ'?UMBRAL_ARQUERO:UMBRAL} %).`};
 if(!pot.s||!(pot.h||[]).length)return {tipo:null,motivo:'Falta el informe del ojeador (H, L y velocidad).'};
 const roles=rank(p,'sen');
 const clave=()=>roles.find(x=>pot.h.some(s=>(R.sen[x.k].b[s]||0)>=PESO_CLAVE));
 const rol=pot.h.some(s=>(R.sen[roles[0].k].b[s]||0)>=PESO_CLAVE)?roles[0]:clave();
 const anos=Math.max(0,EDAD_VENTA-p.age);
 if(pot.s>=3&&rol)return {tipo:'primer',rol,anos,motivo:`Entrena ${VELOCIDAD[pot.s].toLowerCase()} (${pot.s} estrellas) y su potencial alto sirve como ${rol.n}.`};
 return {tipo:'vender',rol:rol||null,anos,motivo:pot.s<3?`Entrena ${VELOCIDAD[pot.s].toLowerCase()} (${pot.s} estrella${pot.s>1?'s':''}): conviene desarrollarlo para venderlo a los ${EDAD_VENTA}.`:`Su potencial alto no es clave en ningún rol Senior: conviene desarrollarlo para venderlo a los ${EDAD_VENTA}.`};
}

/* Pelotitas esperadas según la edad (tabla entregada por el usuario, diciembre de 2026; no es dato oficial de MZ):
   suma de las 11 habilidades que debería tener como mínimo un jugador de 16 a 23 años. */
const DISCOS_EDAD={16:25,17:30,18:35,19:40,20:45,21:50,22:55,23:60};
const EDAD_JOVEN=23;
/* La cifra de la tabla es la meta al terminar esa edad (pedido del usuario, dic. 2026: un jugador que recién cumplió
   17 tiene toda la temporada para llegar a 30). Al cumplir la edad se exige la meta de la edad anterior (`inicio`);
   para 16 años, 20 (la tabla sube 5 por año; inferido, no lo entregó el usuario).
   estado: 'meta' (ya llegó a la meta de su edad), 'camino' (entre el inicio y la meta: cumple) o 'atrasado' (bajo el inicio). */
function discosEdad(p){
 const ref=DISCOS_EDAD[p.age];if(ref==null)return null;
 const inicio=DISCOS_EDAD[p.age-1]??ref-5;
 const total=sum(SK.map(k=>+p.s[k]||0));
 const estado=total>=ref?'meta':total>=inicio?'camino':'atrasado';
 return {ref,inicio,total,dif:total-ref,ok:estado!=='atrasado',estado,faltan:Math.max(0,ref-total),atraso:Math.max(0,inicio-total)};
}

/* Evaluación de un jugador de 23 años o menos: criterios del usuario, cada uno cumple (true), no cumple (false) o sin dato (null).
   1) pelotitas para su edad; 2) velocidad de entrenamiento 3–4; 3) potencial alto (H) clave (ideal ≥ 8) en un rol Senior;
   4) potencial bajo (L) que no sea clave en ese rol. «Hacia dónde va»: el mejor rol Senior donde sus H son clave. */
function evaluarJoven(p){
 if(!(p.age<=EDAD_JOVEN))return null;
 const d=discosEdad(p),pot=p.pot||{},h=pot.h||[],l=pot.l||[];
 const roles=rank(p,'sen');
 const clave=(r,ks)=>ks.filter(k=>(R.sen[r.k].b[k]||0)>=PESO_CLAVE);
 const conH=h.length?roles.filter(r=>clave(r,h).length):[];
 const rumbo=conH[0]||roles[0];
 const nombre=k=>SKN_LARGO[k]||k;
 const criterios=[
  {k:'discos',t:'Pelotitas para su edad',ok:d?d.ok:null,
   txt:!d?`Sin referencia para ${p.age} años (la tabla va de 16 a 23).`
    :d.estado==='meta'?`Tiene ${d.total}: ya alcanzó lo esperado al terminar sus ${p.age} años (${d.ref}).`
    :d.estado==='camino'?`Tiene ${d.total}: va en camino. Al cumplir ${p.age} años se esperaban ${d.inicio} y al terminar la temporada debería llegar a ${d.ref} (le faltan ${d.faltan}).`
    :`Tiene ${d.total}: va atrasado. Al cumplir ${p.age} años ya se esperaban ${d.inicio} (le faltan ${d.atraso}) y al terminar la temporada, ${d.ref}.`},
  {k:'vel',t:'Velocidad de entrenamiento',ok:pot.s?pot.s>=3:null,
   txt:pot.s?`${VELOCIDAD[pot.s]} (${pot.s} estrella${pot.s>1?'s':''}); se busca 3 o 4.`:'Falta el informe del ojeador (velocidad).'},
  {k:'h',t:'Potencial alto (H)',ok:h.length?conH.length>0:null,
   txt:h.length?(conH.length?`H${pot.hs||''} en ${h.map(nombre).join(' y ')}: clave para ${conH[0].n}.`:`H${pot.hs||''} en ${h.map(nombre).join(' y ')}: no son clave en ningún rol Senior.`):'Falta el informe del ojeador (H).'},
  {k:'l',t:'Potencial bajo (L)',ok:l.length?clave(rumbo,l).length===0:null,
   txt:l.length?(clave(rumbo,l).length?`L en ${clave(rumbo,l).map(nombre).join(' y ')}, clave para ${rumbo.n}: le costará llegar al ideal.`:`L en ${l.map(nombre).join(' y ')}: no afecta a ${rumbo.n}.`):'Falta el informe del ojeador (L).'}
 ];
 const evaluables=criterios.filter(c=>c.ok!=null).length,cumple=criterios.filter(c=>c.ok).length;
 return {d,criterios,cumple,evaluables,rumbo,techo:pot.hs?techo(p):null,proy:proyeccion(p)};
}

export {opcionesRol,DISCOS_EDAD,EDAD_JOVEN,discosEdad,evaluarJoven,estadoHab,NOMBRES,habDe,HP,VELOCIDAD,DECLINA,EDAD_DECLIVE,EDAD_VENTA,PESO_CLAVE,parsePotencial,emparejar,techo,planEntrenamiento,proyeccion};
