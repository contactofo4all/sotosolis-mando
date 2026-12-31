import test from 'node:test';
import assert from 'node:assert/strict';
import {maxDesdeHtml,rgbDe,esRojo} from '../js/parsers.js';
import {opcionesRol} from '../js/entrenamiento.js';

const td=(v,rojo)=>`<td style="text-align: center;${rojo?' color: rgb(255, 0, 0);':' color: rgb(0, 0, 0);'} background-color: rgb(255, 0, 0, 0)">${v}</td>`;
// Fila como la copia el navegador: N°, Nombre (enlace), Valor, Sueldo, Edad, Temp, 11 habilidades, Exp, EF, T y la casilla.
function fila(num,name,val,sal,nums,rojos){
 return `<tr style="background-color: rgb(230, 240, 240)"><td>${num}</td><td><a href="?p=players&amp;pid=1" style="color: rgb(0, 102, 51)">${name}</a></td><td>${val}&nbsp;USD</td><td>${sal}&nbsp;USD</td>`+
  nums.map((v,i)=>td(v,i>=2&&i<13&&rojos.includes(i-2))).join('')+'<td><input type="checkbox"></td></tr>';
}
const VERDUGO=fila(15,'Felipe Verdugo','1 078 528','14 633',[24,77,8,9,8,8,5,2,0,9,0,9,1,7,9,59],[0,2,3,9]);
const LUNG=fila(1,'Silviu Lung','998 986','12 823',[30,71,7,8,9,2,3,2,10,2,3,5,1,10,9,52],[0,1,2,6]);
const HTML=`<html><body><table><thead><tr><th>N°</th><th>Nombre</th><th style="color: rgb(255, 0, 0)">Valor</th></tr></thead><tbody>${LUNG}${VERDUGO}</tbody></table></body></html>`;

test('colores: rgb, hexadecimal y nombre; el rojo de MZY se reconoce y el fondo no cuenta', ()=>{
 assert.deepEqual(rgbDe('rgb(255, 0, 0)'),[255,0,0]);
 assert.deepEqual(rgbDe('#f00'),[255,0,0]);
 assert.ok(esRojo(rgbDe('red'))&&esRojo(rgbDe('#cc0000')));
 assert.ok(!esRojo(rgbDe('rgb(0, 102, 51)'))&&!esRojo(rgbDe('#ff8800')));
});

test('habilidades al máximo desde el formato pegado de la Plantilla Resumida', ()=>{
 const r=maxDesdeHtml(HTML);
 assert.equal(r.conColor,true);
 assert.equal(r.jugadores.length,2);
 assert.deepEqual(r.jugadores[0],{num:1,name:'Silviu Lung',max:['ve','res','int','at']});
 assert.deepEqual(r.jugadores[1],{num:15,name:'Felipe Verdugo',max:['ve','int','pa','pl']});
 assert.equal(r.rojos,8);
});

test('<font color> también sirve; sin colores no se marca nada', ()=>{
 const f=VERDUGO.replace(/<td style="[^"]*color: rgb\(255, 0, 0\);[^"]*">(\d+)<\/td>/g,'<td><font color="#ff0000">$1</font></td>').replace(/ color: rgb\(0, 0, 0\);/g,'');
 assert.deepEqual(maxDesdeHtml('<table>'+f+'</table>').jugadores[0].max,['ve','int','pa','pl']);
 const sin=maxDesdeHtml('<table><tr><td>15</td><td>Felipe Verdugo</td><td>1 078 528 USD</td><td>14 633 USD</td>'+[24,77,8,9,8,8,5,2,0,9,0,9,1,7,9,59].map(v=>`<td>${v}</td>`).join('')+'</tr></table>');
 assert.equal(sin.conColor,false);assert.equal(sin.rojos,0);assert.deepEqual(sin.jugadores[0].max,[]);
 assert.equal(maxDesdeHtml('').jugadores.length,0);
});

test('3 mejores opciones de Verdugo: con H, L y al máximo, el arquero y los roles de Entradas (L) quedan fuera', ()=>{
 const p={name:'Felipe Verdugo',age:24,exp:7,s:{ve:8,res:9,int:8,pa:8,rem:5,ca:2,at:0,ctrl:9,en:0,pl:9,bp:1},pot:{h:['ctrl','pl'],hs:3,l:['at','en'],ls:2,s:2},max:['ve','int','pa','pl']};
 const r=opcionesRol(p,'sen');
 assert.equal(r.conDatos,true);
 assert.deepEqual(r.roles.slice(0,3).map(x=>x.k),['EXT','DPC','DCA']);
 const ext=r.roles[0];assert.equal(ext.pct,87);assert.equal(ext.alc,87);
 assert.deepEqual(ext.falta.map(f=>f.k+':'+f.tipo),['pl:max','ve:max','int:max']);
 assert.ok(r.roles.slice(3).every(x=>x.alc===0));
 // Sin informe ni habilidades al máximo: orden por afinidad actual.
 const s=opcionesRol({...p,pot:null,max:[]},'sen');assert.equal(s.conDatos,false);assert.equal(s.roles[0].k,'EXT');assert.equal(s.roles[0].alc,null);
});
