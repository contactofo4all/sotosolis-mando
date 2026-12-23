/* Cada análisis se registra solo en el Historial (pedido del usuario, diciembre de 2026):
   - si la táctica de un equipo no está guardada, se guarda con un nombre genérico («Rival 5-2-1-1-1»),
     para acumular datos sobre ella; el usuario puede cambiarle el nombre o unirla con otra;
   - se crea el partido del historial con fecha, competición, rival, tácticas, valores y resultado.
   El nivel del rival no se puede deducir: queda vacío hasta que el usuario lo indique. Sin DOM. */
import {S} from './estado.js';
import {sum} from './util.js';
import {crearTactica,distanciaMedia,estiloHistorial,formacionZonas,identificar,lista,voltear} from './tacticas-lib.js';
const campo=pos=>(pos||[]).filter(p=>p.pos!=='goalie').map(p=>({x:+p.x||0,y:+p.y||0}));
import {applyRaw} from './parsers.js';
import {partidoDe} from './seleccion.js';

/* «Rival 5-2-1-1-1», «Rival 5-2-1-1-1 (2)»… sin repetir un nombre existente. */
function nombreGenerico(tipo,formation,lib=lista()){
 const base=`${tipo==='rival'?'Rival':'Propia'} ${formation||'sin formación'}`;
 const hay=new Set(lib.map(t=>String(t.name).toLowerCase()));
 if(!hay.has(base.toLowerCase()))return base;
 let n=2;while(hay.has(`${base} (${n})`.toLowerCase()))n++;
 return `${base} (${n})`;
}

/* Táctica guardada de un lado del partido; si no se reconoce, la crea con nombre genérico. Devuelve {t, nueva} o null. */
function asegurarTactica(an,lado,tipo){
 const tac=an.tac&&an.tac[lado],xml=an.raw&&(lado==='home'?an.raw.hx:an.raw.ax);
 if(!tac||!tac.ok)return null;
 const m=identificar(tac);
 if(m&&m.ok)return {t:m.t,nueva:false};
 if(!xml)return null;
 let t;try{t=crearTactica(nombreGenerico(tipo,tac.formation),xml,tipo,tac.invertida?tac.centro:null)}catch(e){return null}
 t.auto=true;
 S.set.tacticas=[...lista(),t];
 return {t,nueva:true};
}

/* Registra el análisis en el historial si aún no tiene partido. Devuelve {match, creadas:[tácticas nuevas]} o null. */
function registrarAnalisis(an){
 if(!an||!an.teams||an.mine==null||!an.teams[an.mine])return null;
 an.hist=1;
 // Ya registrado a mano: se respeta lo que eligió el usuario y no se crean tácticas.
 const ya=partidoDe(an,S.matches);
 if(ya){if(!ya.anaId)ya.anaId=an.id;return {match:ya,creadas:[]}}
 const ms=an.mine===0?'home':'away',os=ms==='home'?'away':'home';
 const mia=asegurarTactica(an,ms,'mia'),riv=asegurarTactica(an,os,'rival');
 const creadas=[mia,riv].filter(x=>x&&x.nueva).map(x=>x.t);
 const me=an.teams[an.mine],op=an.teams[1-an.mine]||{name:'',players:[],sum:{}};
 const goles=t=>sum((t.players||[]).map(p=>+p.gs||0));
 const tiros=t=>sum((t.players||[]).map(p=>+p.dg||0));
 const e=estiloHistorial(mia&&mia.t);
 const match={id:'h-'+an.id,anaId:an.id,date:an.date,tourn:an.comp||'',tier:'',rival:op.name||'',
  tid:mia?mia.t.id:'',tname:mia?mia.t.name:'',form:mia?mia.t.formation:(an.tac&&an.tac[ms]&&an.tac[ms].formation)||'',
  atk:e.atk||'',sty:e.sty||'',agg:e.agg||'',
  rtid:riv?riv.t.id:'',rtac:riv?riv.t.name:'',
  mval:me.sum&&+me.sum.value||'',rval:op.sum&&+op.sum.value||'',
  gf:goles(me),gc:goles(op),pos:me.sum&&me.sum.poss!=null?me.sum.poss:'',shots:tiros(me),notes:'',auto:1};
 S.matches.push(match);
 return {match,creadas};
}

/* Análisis que aún no pasaron por el registro automático (partidos cargados antes de este cambio). */
function pendientes(){return (S.analyses||[]).filter(a=>a&&!a.hist&&a.raw)}

/* «Esta táctica es la misma que…»: la táctica `desde` pasa a ser una variante de `hacia`.
   Sus posiciones se guardan en `hacia.extra` (así se reconoce en los próximos partidos),
   los partidos del historial pasan a `hacia` y `desde` se elimina. */
function unirTacticas(desdeId,haciaId){
 const L=lista(),d=L.find(t=>t.id===desdeId),h=L.find(t=>t.id===haciaId);
 if(!d||!h||d===h)return false;
 h.extra=[...(h.extra||[]),d.pos,...(d.extra||[])];
 for(const m of S.matches||[]){
  if(m.tid===d.id){m.tid=h.id;m.tname=h.name;m.form=h.formation}
  if(m.rtid===d.id){m.rtid=h.id;m.rtac=h.name}
 }
 S.set.tacticas=L.filter(t=>t!==d);
 return true;
}

/* Táctica sin reconocer de un partido ya registrado a mano: «Es la misma que…» guarda sus posiciones
   como variante de la táctica elegida y corrige el partido del historial enlazado. */
function asignarTactica(an,lado,haciaId){
 const tac=an&&an.tac&&an.tac[lado],h=lista().find(t=>t.id===haciaId);
 if(!tac||!tac.ok||!h)return false;
 h.extra=[...(h.extra||[]),tac.pos.map(p=>({pos:p.pos,x:p.x,y:p.y}))];
 const m=partidoDe(an,S.matches),mio=(lado==='home')===(an.mine===0);
 if(m){if(mio){m.tid=h.id;m.tname=h.name;m.form=h.formation}else{m.rtid=h.id;m.rtac=h.name}}
 return true;
}

/* Cambia el nombre de una táctica y de los partidos que la usan. Lanza Error con mensaje claro. */
function renombrarTactica(id,nombre){
 const n=String(nombre||'').trim(),t=lista().find(x=>x.id===id);
 if(!t)throw new Error('No se encontró la táctica.');
 if(!n)throw new Error('Escribe un nombre.');
 if(lista().some(x=>x!==t&&x.name.toLowerCase()===n.toLowerCase()))throw new Error('Ya existe una táctica con ese nombre. Si es la misma, use «Es la misma que…».');
 t.name=n;delete t.auto;
 for(const m of S.matches||[]){if(m.tid===id)m.tname=n;if(m.rtid===id)m.rtac=n}
}

/* Una vez (dic. 2026): vuelve a leer los XML de los análisis guardados con la orientación corregida.
   Si un lado venía invertido y su táctica se guardó sola (nombre genérico), se voltea; si entonces coincide
   con otra táctica guardada, se une con ella; si no, se le pone el nombre genérico de su formación real.
   Devuelve cuántos lados se corrigieron. */
function reorientarAnalisis(){
 let n=0;
 for(const an of S.analyses||[]){
  if(!an||!an.raw)continue;
  applyRaw(an,an.raw);
  for(const lado of ['home','away']){
   const tac=an.tac&&an.tac[lado];if(!tac||!tac.invertida)continue;
   n++;
   const m=partidoDe(an,S.matches);if(!m)continue;
   const mio=(lado==='home')===(an.mine===0),id=mio?m.tid:m.rtid,t=lista().find(x=>x.id===id);
   if(!t||!t.auto)continue;
   const v=voltear({ok:true,pos:t.pos},tac.centro);
   t.pos=v.pos;t.formation=formacionZonas(t.pos.filter(p=>p.pos!=='goalie'));
   const otras=lista().filter(x=>x!==t),igual=identificar(tac,otras);
   if(igual&&igual.ok){unirTacticas(t.id,igual.t.id);continue}
   t.name=nombreGenerico(mio?'mia':'rival',tac.formation,otras);
   for(const x of S.matches||[]){if(x.tid===t.id){x.tname=t.name;x.form=t.formation}if(x.rtid===t.id)x.rtac=t.name}
  }
 }
 return n;
}

/* Táctica reconocida que no era la correcta: este partido pasa a la táctica elegida (o a una nueva genérica si haciaId es null).
   Quita de la táctica anterior las posiciones de este XML que se le hubieran agregado; no borra ni une tácticas. */
function reasignarTactica(an,lado,haciaId){
 const tac=an&&an.tac&&an.tac[lado];if(!tac||!tac.ok)return null;
 const m=partidoDe(an,S.matches),mio=(lado==='home')===(an.mine===0),pts=campo(tac.pos);
 for(const t of lista())if(Array.isArray(t.extra))t.extra=t.extra.filter(pos=>!(distanciaMedia(campo(pos),pts)<0.5));
 let h=haciaId?lista().find(t=>t.id===haciaId):null;
 if(haciaId&&!h)return null;
 if(!h){
  const xml=an.raw&&(lado==='home'?an.raw.hx:an.raw.ax);
  try{h=crearTactica(nombreGenerico(mio?'mia':'rival',tac.formation),xml,mio?'mia':'rival',tac.invertida?tac.centro:null)}catch(e){return null}
  h.auto=true;S.set.tacticas=[...lista(),h];
 }else{
  const id=identificar(tac,[h]);if(!(id&&id.ok&&id.d<0.5))h.extra=[...(h.extra||[]),tac.pos.map(p=>({pos:p.pos,x:p.x,y:p.y}))];
 }
 if(m){if(mio){m.tid=h.id;m.tname=h.name;m.form=h.formation}else{m.rtid=h.id;m.rtac=h.name}}
 return h;
}
/* Una vez, tras la regla «gana la formación inicial reconocida»: los partidos cuya táctica cambió con esa regla
   se pasan a la táctica reconocida (y se quitan las posiciones que la corrección anterior había agregado a la otra). */
function reidentificarPartidos(){
 let n=0;
 for(const an of S.analyses||[]){
  const m=an&&partidoDe(an,S.matches);if(!m||!an.tac)continue;
  for(const lado of ['home','away']){
   const tac=an.tac[lado];if(!tac||!tac.ok||!tac.invertida)continue;
   // Sin las posiciones unidas (`extra`): la corrección anterior pudo haber agregado este mismo XML a la táctica equivocada.
   const mio=(lado==='home')===(an.mine===0),actual=mio?m.tid:m.rtid,id=identificar(tac,lista().map(t=>({...t,extra:[]})));
   if(id&&id.ok&&id.variante===0&&id.t.id!==actual&&!(lista().find(t=>t.id===actual)||{}).auto){reasignarTactica(an,lado,id.t.id);n++}
  }
 }
 return n;
}

export {reasignarTactica,reidentificarPartidos,reorientarAnalisis,nombreGenerico,asegurarTactica,registrarAnalisis,pendientes,unirTacticas,asignarTactica,renombrarTactica};
