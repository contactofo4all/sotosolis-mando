/* Orientación de entrenamiento: potencial del ojeador (H/L), velocidad de entrenamiento,
   habilidades al máximo, techo estimado y proyección de juveniles. Sin DOM (se prueba en Node). */
import {norm,sum} from './util.js';
import {SK,R,rank} from './modelo.js';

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

/* Color de la línea de cada habilidad: 'ok' (alcanzó el ideal de su rol), 'max' (llegó a su tope) o 'sube' (en proceso). */
function estadoHab(p,k,ideal){
 const v=p.s[k]||0;
 if(ideal&&ideal[k]&&v>=ideal[k])return 'ok';
 return esMax(p,k)?'max':'sube';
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

/* Proyección de juveniles (≤ 21 años). Criterio aprobado por el usuario:
   «Primer equipo» con velocidad 3–4 y al menos una H clave (peso ≥ 8) en un rol Senior; si no, «Para vender a los 21». */
function proyeccion(p){
 if(!(p.age<=EDAD_VENTA))return null;
 const pot=p.pot||{};
 if(!pot.s||!(pot.h||[]).length)return {tipo:null,motivo:'Falta el informe del ojeador (H, L y velocidad).'};
 const roles=rank(p,'sen');
 const clave=()=>roles.find(x=>pot.h.some(s=>(R.sen[x.k].b[s]||0)>=PESO_CLAVE));
 const rol=pot.h.some(s=>(R.sen[roles[0].k].b[s]||0)>=PESO_CLAVE)?roles[0]:clave();
 const anos=Math.max(0,EDAD_VENTA-p.age);
 if(pot.s>=3&&rol)return {tipo:'primer',rol,anos,motivo:`Entrena ${VELOCIDAD[pot.s].toLowerCase()} (${pot.s} estrellas) y su potencial alto sirve como ${rol.n}.`};
 return {tipo:'vender',rol:rol||null,anos,motivo:pot.s<3?`Entrena ${VELOCIDAD[pot.s].toLowerCase()} (${pot.s} estrella${pot.s>1?'s':''}): conviene desarrollarlo para venderlo a los ${EDAD_VENTA}.`:`Su potencial alto no es clave en ningún rol Senior: conviene desarrollarlo para venderlo a los ${EDAD_VENTA}.`};
}

export {estadoHab,NOMBRES,habDe,HP,VELOCIDAD,DECLINA,EDAD_DECLIVE,EDAD_VENTA,PESO_CLAVE,parsePotencial,emparejar,techo,planEntrenamiento,proyeccion};
