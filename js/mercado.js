/* Jugador del mercado: leer el texto copiado de su ficha en ManagerZone y evaluar si aportaría al plantel
   (pedido del usuario, diciembre de 2026). Cálculo estimado con la misma afinidad y la misma plantilla
   recomendada de la app; no considera precio ni sueldo. Sin DOM. */
import {R,SK,aff} from './modelo.js';
import {money} from './util.js';
import {parsePotencial} from './entrenamiento.js';
import {GRUPOS,plantilla} from './plantilla.js';

/* Nombres de las habilidades como aparecen en la ficha de ManagerZone en español. */
const ETIQUETAS={ve:'Velocidad',res:'Resistencia',int:'Inteligencia',pa:'Pases(?!\\s*Largos)',rem:'Remates',ca:'Cabezazos',at:'Atajando',
 ctrl:'Control\\s+de\\s+b\\S*',en:'Entradas',pl:'Pases\\s+Largos',bp:'Bal[oó]n\\s+Parado'};
const num=v=>{const n=parseInt(v,10);return Number.isFinite(n)?n:null};

/* Lee el texto copiado. Devuelve los datos que encuentra y `faltan` (habilidades no encontradas); nunca inventa valores. */
function parseMercado(txt){
 const s=String(txt||'').replace(/\u00A0/g,' ');
 const sinH=s.replace(/\[[^\]\n]*\]/g,' ');// el encabezado [H4 Pases Largos,Velocidad] nombra habilidades sin valor
 const out={name:'',age:null,value:0,salary:0,s:{},exp:null,ef:null,pot:null,total:null,faltan:[]};
 for(const k of SK){
  // «Velocidad1 … (8)» o «Velocidad 8»: la cifra pegada al nombre es la marca H/L de la extensión, no el valor.
  const re=new RegExp(`(?:^|[\\s>])${ETIQUETAS[k]}\\s*[12]?[^(\\n]{0,40}(?:\\n[^(\\n]{0,40}){0,2}\\(\\s*(\\d{1,2})\\s*\\)`,'i');
  const re2=new RegExp(`(?:^|\\n)\\s*${ETIQUETAS[k]}\\s*[12]?[ \\t:]+(\\d{1,2})\\b`,'i');
  const m=re.exec(sinH)||re2.exec(sinH),v=m?num(m[1]):null;
  if(v!=null&&v>=0&&v<=10)out.s[k]=v;else out.faltan.push(k);
 }
 const e=/Experiencia\s*[\s\S]{0,60}?\(\s*(\d{1,2})\s*\)/i.exec(s);if(e)out.exp=num(e[1]);
 const f=/Estado\s+f[ií]sico\s*[\s\S]{0,60}?\(\s*(\d{1,2})\s*\)/i.exec(s);if(f)out.ef=num(f[1]);
 const a=/Edad\s*:?\s*(\d{2})/i.exec(s);if(a)out.age=num(a[1]);
 const tt=/Total\s+de\s+atributos\s*:?\s*(\d{1,3})/i.exec(s);if(tt)out.total=num(tt[1]);
 const val=/Valor\s*:?\s*([\d][\d .]*)\s*USD/i.exec(s);if(val)out.value=money(val[1]);
 const sal=/Sueldo\s*:?\s*([\d][\d .]*)\s*USD/i.exec(s);if(sal)out.salary=money(sal[1]);
 const p=parsePotencial(s).out;
 if(p&&p.length){out.name=p[0].name;out.pot=p[0].pot||null;if(p[0].pid)out.pid=p[0].pid}
 if(!out.name){const l=s.split('\n').map(x=>x.trim()).find(x=>x&&!/^(Edad|Valor|Sueldo|Temp)/i.test(x));out.name=l?l.replace(/\s*\[.*$/,'').slice(0,40):''}
 return out;
}

/* Evalúa al jugador contra el plantel (estándar Senior, como la plantilla recomendada).
   roles: su afinidad en cada rol y en qué lugar quedaría entre los jugadores propios.
   entra: grupos de la plantilla recomendada donde entraría y a quién dejaría fuera. */
function evaluar(cand,players){
 const c={...cand,id:'__mercado',s:{...cand.s}};
 const roles=Object.keys(R.sen).map(k=>{
  const a=aff(c,'sen',k),propios=players.map(p=>{const x=aff(p,'sen',k);return {p,pct:x.pct,v:x.v}}).sort((x,y)=>y.v-x.v||y.pct-x.pct);
  const lugar=propios.filter(x=>x.v>a.v).length+1;
  return {k,n:R.sen[k].n,pct:a.pct,v:a.v,comp:a.comp,criticas:a.criticas,miss:a.miss,lugar,de:propios.length+1,mejorPropio:propios[0]||null};
 }).sort((x,y)=>y.v-x.v||y.pct-x.pct);
 const antes=plantilla(players,'sen'),despues=plantilla([...players,c],'sen');
 const entra=[];
 despues.forEach((r,i)=>{
  const it=r.items.findIndex(x=>x.p.id===c.id);if(it<0)return;
  const idsAhora=new Set(r.items.map(x=>x.p.id));
  const sale=antes[i].items.find(x=>!idsAhora.has(x.p.id))||null;
  entra.push({g:r.g,lugar:it+1,de:r.g.cupo,pct:r.items[it].a.pct,v:r.items[it].a.v,rol:r.items[it].a.n,sale:sale?{p:sale.p,pct:sale.a.pct,v:sale.a.v,rol:sale.a.n}:null,llenaFalta:!sale&&antes[i].faltan>0,
   lista:r.items.map(x=>({p:x.p,pct:x.a.pct,v:x.a.v,rol:x.a.n,cand:x.p.id===c.id}))});
 });
 /* Roles útiles: los de los grupos donde entraría y, siempre, su mejor rol. El resto se muestra aparte. */
 const gruposEntra=new Set(entra.map(e=>e.g.k));
 roles.forEach((r,i)=>{const g=GRUPOS.find(x=>x.roles.sen.includes(r.k));r.util=i===0||(g&&gruposEntra.has(g.k))});
 return {roles,entra,mejor:roles[0]};
}

/* Habilidades del ideal de un rol: candidato contra otro jugador (para la tabla de comparación). */
function compararRol(k,cand,otro){
 const b=R.sen[k].b;
 return Object.keys(b).sort((x,y)=>b[y]-b[x]||SK.indexOf(x)-SK.indexOf(y)).map(s=>({k:s,ideal:b[s],cand:cand.s[s]??0,otro:otro?otro.s[s]??0:null}));
}

export {ETIQUETAS,parseMercado,evaluar,compararRol,GRUPOS};
