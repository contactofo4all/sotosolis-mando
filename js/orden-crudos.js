/* Comprueba que el XML de táctica y los eventos 2D de cada lado correspondan al equipo correcto
   (pedido del usuario, dic. 2026: el orden local/visita de MZ no siempre coincide con el de la tabla). Sin DOM. */
import {norm} from './util.js';
import {identificar,lista,orientar,tipoDe} from './tacticas-lib.js';
import {parseEvents,parseTacXML} from './parsers.js';

/* La tabla de MZ abrevia el nombre («T. Donovan») y los eventos lo traen completo («Tomas Donovan»): se compara inicial + apellidos. */
const clave=nombre=>{const t=norm(nombre).split(' ').filter(Boolean);return t.length>1?t[0][0]+' '+t.slice(1).join(' '):t.join(' ')};
/* Cuántos nombres de los eventos aparecen en la tabla de un equipo. */
function coincidencias(ev,team){
 const nombres=new Set((team.players||[]).map(p=>clave(p.name)));
 let n=0;for(const e of ev){if(nombres.has(clave(e.name)))n++;if(e.out&&nombres.has(clave(e.out.name)))n++}
 return n;
}
const esMia=id=>!!(id&&id.ok&&tipoDe(id.t)==='mia');

/* raw = {hx,ax,he,ae}; teams[0] = primer equipo de la tabla; mine = índice del propio equipo.
   Devuelve {raw (corregido), xml:'ok'|'invertido'|'sin_dato', eventos:'ok'|'invertido'|'sin_dato'}. */
function ordenarCrudos(raw,teams,mine,lib=lista()){
 const r={...raw},res={raw:r,xml:'sin_dato',eventos:'sin_dato'};
 // XML: el lado del propio equipo debe coincidir con una táctica suya y el otro no.
 const idH=identificar(orientar(parseTacXML(r.hx),lib),lib),idA=identificar(orientar(parseTacXML(r.ax),lib),lib);
 const propio=mine===0?idH:idA,otro=mine===0?idA:idH;
 if(esMia(propio)&&!esMia(otro))res.xml='ok';
 else if(!esMia(propio)&&esMia(otro)){[r.hx,r.ax]=[r.ax,r.hx];res.xml='invertido'}
 // Eventos: los nombres de cada columna deben estar en la tabla de su equipo.
 const eh=parseEvents(r.he),ea=parseEvents(r.ae);
 if(teams.length===2&&(eh.length||ea.length)){
  const directo=coincidencias(eh,teams[0])+coincidencias(ea,teams[1]),cruzado=coincidencias(eh,teams[1])+coincidencias(ea,teams[0]);
  if(cruzado>directo){[r.he,r.ae]=[r.ae,r.he];res.eventos='invertido'}else if(directo>cruzado)res.eventos='ok';
 }
 return res;
}

export {ordenarCrudos,coincidencias};
