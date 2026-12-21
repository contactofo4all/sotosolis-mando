/* Lista de competiciones: Liga, Liga Mundial, Copa Oficial, Amistoso y las que agregue el usuario (S.set.comps). */
import {$,esc} from '../util.js';
import {S} from '../estado.js';
import {save} from '../almacen.js';

const BASE=['Liga','Liga Mundial','Copa Oficial','Amistoso'];
const OTRA='__otra';

function competiciones(){
 const extra=Array.isArray(S.set.comps)?S.set.comps:[];
 return [...BASE,...extra.filter(c=>!BASE.includes(c))];
}
/* Campo con lista y, al elegir «Otra…», un casillero para escribirla. Un valor guardado que no esté en la lista se conserva. */
function campoCompeticion(id,valor,etiqueta='Competición'){
 const l=competiciones();if(valor&&!l.includes(valor))l.push(valor);
 const v=valor||'Liga';
 return `<label class="f">${esc(etiqueta)}<select id="${id}" data-comp>${l.map(c=>`<option ${c===v?'selected':''}>${esc(c)}</option>`).join('')}<option value="${OTRA}">Otra…</option></select></label>
 <label class="f" id="${id}_otraL" hidden style="margin-top:6px">Nombre de la competición<input id="${id}_otra" placeholder="Ej.: Copa de Verano"></label>`;
}
/* Muestra u oculta el casillero «Otra…». Devuelve true si el cambio era de un campo de competición. */
function cambioCompeticion(t){
 if(!t.matches||!t.matches('select[data-comp]'))return false;
 const l=$('#'+t.id+'_otraL');if(l){l.hidden=t.value!==OTRA;if(!l.hidden)$('#'+t.id+'_otra').focus()}
 return true;
}
/* Lee el valor; si es una competición nueva, la agrega a la lista del usuario. */
function leerCompeticion(id){
 const s=$('#'+id);if(!s)return '';
 if(s.value!==OTRA)return s.value;
 const n=$('#'+id+'_otra').value.trim().replace(/\s+/g,' ');
 if(!n)return 'Liga';
 const ya=competiciones().find(c=>c.toLowerCase()===n.toLowerCase());
 if(ya)return ya;
 S.set.comps=[...(Array.isArray(S.set.comps)?S.set.comps:[]),n];save('set');
 return n;
}

export {BASE,competiciones,campoCompeticion,cambioCompeticion,leerCompeticion};
