/* Punto de entrada: eventos de la interfaz y arranque. */
import {cambioCompeticion,leerCompeticion} from './vistas/competicion.js';
import {estiloHistorial,identificar,lista} from './tacticas-lib.js';
import {$,clamp,hex,money,sum,today,uid} from './util.js';
import {SK,isSen,rank,setOf} from './modelo.js';
import {S,U} from './estado.js';
import {applyRaw,maxDesdeHtml,parseRoster} from './parsers.js';
import {parsePotencial} from './entrenamiento.js';
import {seedAnalysis,seedPlayers} from './datos.js';
import {backup,cargar,csv,save} from './almacen.js';
import {agg} from './analisis.js';
import {RENDER,TABS,cerrarHoja,closeSheet,go,marcarCambio,render,renderIfTab,toast} from './ui.js';
import {asignarTactica,reasignarTactica,renombrarTactica,unirTacticas} from './auto-historial.js';
import {applyImport,applyPot,editForm,leerPotForm,openImport,openPot,renderPotPreview,openPlayer,procPhoto,renderImpPreview,renderPlantel,renderPlist,wearBlock} from './vistas/plantel.js';
import {renderPos,resBlock} from './vistas/posiciones.js';
import {abrirMercado,inputMercado} from './vistas/mercado.js';
import {agregarTactica,borrarTactica,renderTac} from './vistas/tacticas.js';
import {cambioTacticaHist,leerTacticaHist,renderHist} from './vistas/historial.js';
import {MAX_CMP,confirmarDesdePartido,detectarEquipos,guardarDesdePartido,openNewAna,openRaw,procAna,readRaw,renderAna} from './vistas/partidos.js';
import {importBackup,offerFile,openSettings} from './vistas/ajustes.js';
import {cambioFiltro,cambioSeleccion} from './vistas/filtros.js';
import {cargarVista,guardarVista} from './seleccion.js';
import {accionSync,cambioSync,iniciarSync} from './vistas/sincronizacion.js';

Object.assign(RENDER,{plantel:renderPlantel,posiciones:renderPos,tacticas:renderTac,historial:renderHist,partidos:renderAna});

{let y0=null;const top=$('#shTop');top.addEventListener('touchstart',e=>{y0=e.touches[0].clientY},{passive:true});top.addEventListener('touchmove',e=>{if(y0!=null&&e.touches[0].clientY-y0>70){y0=null;cerrarHoja()}},{passive:true});top.addEventListener('touchend',()=>{y0=null})}
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.includes(h)&&h!==U.tab){U.tab=h;render()}});

/* ========== Eventos ========== */
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,v=b.dataset.v,id=b.dataset.id;
 if(a.startsWith('sync-')){await accionSync(a,b);return}
 switch(a){
  case 'tab':go(b.dataset.t);break;
  case 'close':cerrarHoja();break;
  case 'player':openPlayer(id);break;
  case 'cat':U.cat=v;renderPlantel();break;
  case 'import':openImport();break;
  case 'pot-open':openPot();break;
  case 'pot-parse':U.pot=parsePotencial($('#potTxt').value);renderPotPreview();break;
  case 'pot-save':applyPot();break;
  case 'newp':editForm(null);break;
  case 'settings':openSettings();break;
  case 'pmode':U.pMode=v;{const s=$('.sh').scrollTop;openPlayer(U.pid);$('.sh').scrollTop=s}break;
  case 'edit-p':editForm(S.players.find(p=>p.id===U.pid));break;
  case 'photo-del':{const p=S.players.find(p=>p.id===U.pid);if(p){p.photo=null;save('players');openPlayer(p.id);render()}}break;
  case 'del-p':if(b.dataset.armed){S.players=S.players.filter(p=>p.id!==U.pid);save('players');closeSheet();toast('Jugador eliminado');render()}else{b.dataset.armed='1';b.textContent='Toca de nuevo para confirmar la eliminación'}break;
  case 'imp-parse':U.imp=parseRoster($('#impTxt').value);U.imp.maxInfo=maxDesdeHtml(U.impHtml);renderImpPreview();break;
  case 'imp-html':offerFile('formato-pegado.html',U.impHtml||'','text/html');break;
  case 'imp-save':applyImport();break;
  case 'mk-open':abrirMercado();break;
  case 'posmode':U.posMode=v;renderPos();break;
  case 'poscat':U.posCat=v;renderPos();break;
  case 'ct-kind':U.ctKind=v;U.ctSel=1;renderTac();break;
  case 'ct-sel':U.ctSel=+v;renderTac();break;
  case 'h-open':U.hOpen[id]=!U.hOpen[id];renderHist();break;
  case 'h-goto':U.hOpen[id]=true;go('historial');setTimeout(()=>{const x=document.querySelector(`[data-act=h-open][data-id="${id}"]`);if(x)x.closest('.mp').scrollIntoView({block:'start'})},50);break;
  case 'ana-open':U.ana=id;U.anaModo='partido';go('partidos');break;
  case 'go-rend':U.anaModo='jugador';go('partidos');break;
  case 'fil-clear':U.fil={comp:'',tier:'',rival:'',tac:'',desde:'',hasta:''};guardarVista();render();break;
  case 'sel-auto':U.sel=[];guardarVista();render();break;
  case 'h-edit':U.hEdit=id;U.hPrefill=null;renderHist();$('#hForm').scrollIntoView({behavior:'smooth'});break;
  case 'h-cancel':U.hEdit=null;U.hPrefill=null;renderHist();break;
  case 'h-del':if(b.dataset.armed){S.matches=S.matches.filter(m=>m.id!==id);save('matches');renderHist();toast('Partido eliminado')}else{b.dataset.armed='1';b.textContent='Confirmar'}break;
  case 'ana-new':openNewAna();break;
  case 'ana-raw':{const an=S.analyses.find(x=>x.id===U.ana);if(an)openRaw(an)}break;
  case 'raw-save':{const an=S.analyses.find(x=>x.id===U.ana);if(an){applyRaw(an,readRaw('xa'));save('analyses');closeSheet();renderAna();toast('XML y eventos guardados')}}break;
  case 'na-swap':U.naSwap=!U.naSwap;detectarEquipos();break;
  case 'tac-add':agregarTactica();break;
  case 'tac-save-xml':guardarDesdePartido(b.dataset.s);break;
  case 'tac-save-ok':confirmarDesdePartido();break;
  case 'tac-unir':{const h=$('#tu_'+b.dataset.s);if(!h||!h.value){toast('Elija la táctica');break}const n=(lista().find(t=>t.id===h.value)||{}).name;if(unirTacticas(id,h.value)){save('set');save('matches');renderAna();toast('Unida con '+n+': los partidos cuentan para '+n)}}break;
  case 'tac-asig':{const h=$('#tu_'+b.dataset.s),an=S.analyses.find(x=>x.id===U.ana);if(!h||!h.value){toast('Elija la táctica');break}const n=(lista().find(t=>t.id===h.value)||{}).name;if(asignarTactica(an,b.dataset.s,h.value)){save('set');save('matches');renderAna();toast('Táctica asignada: '+n)}}break;
  case 'tac-reasig':{const h=$('#tu_'+b.dataset.s),an=S.analyses.find(x=>x.id===U.ana);if(!h||!h.value){toast('Elija la táctica');break}const t=reasignarTactica(an,b.dataset.s,h.value==='nueva'?null:h.value);if(t){save('set');save('matches');renderAna();toast(h.value==='nueva'?'Guardada como «'+t.name+'»: puede cambiarle el nombre':'Este partido ahora cuenta para '+t.name)}}break;
  case 'tac-ren':try{renombrarTactica(id,$('#tr_'+b.dataset.s).value);save('set');save('matches');renderAna();toast('Nombre cambiado')}catch(err){toast(err.message)}break;
  case 'tac-del':borrarTactica(id,b);break;
  case 'ana-proc':procAna();break;
  case 'ana-sel':U.ana=id;renderAna();break;
  case 'ana-modo':U.anaModo=v;renderAna();break;
  case 'hj-sort':U.hjSort=v;renderAna();break;
  case 'cmp-pos':U.cmpPos=v;U.cmpSel=[];renderAna();break;
  case 'cmp-tog':{const s=U.cmpSel||[];if(s.includes(id))U.cmpSel=s.filter(x=>x!==id);else if(s.length>=MAX_CMP)toast('Máximo '+MAX_CMP+' jugadores');else U.cmpSel=[...s,id];renderAna()}break;
  case 'cmp-from':{U.anaModo='jugador';U.cmpPos=b.dataset.v||'';U.cmpSel=[id];closeSheet();go('partidos');setTimeout(()=>{const c=$('#cmpCard');if(c)c.scrollIntoView({block:'start'})},50)}break;
  case 'ana-toggle':U.open[b.dataset.k]=!U.open[b.dataset.k];renderAna();break;
  case 'ana-del':if(b.dataset.armed){S.analyses=S.analyses.filter(x=>x.id!==U.ana);U.ana=null;save('analyses');renderAna();toast('Análisis eliminado')}else{b.dataset.armed='1';b.textContent='Confirmar'}break;
  case 'ana-hist':{const an=S.analyses.find(x=>x.id===U.ana);if(!an)break;const me=an.teams[an.mine],op=an.teams[1-an.mine];const A=agg(me),B=op?agg(op):{gs:0};
   const sm=an.mine===0?'home':'away',so2=sm==='home'?'away':'home',tf=x=>an.tac&&an.tac[x]&&an.tac[x].ok?an.tac[x].formation:'',idf=x=>{const m=an.tac&&an.tac[x]&&an.tac[x].ok?identificar(an.tac[x]):null;return m&&m.ok?m.t:null},mT=idf(sm),rT=idf(so2),eH=estiloHistorial(mT);U.hPrefill={anaId:an.id,date:an.date,tourn:an.comp||'Liga',rival:op?op.name:'',tier:'m',tid:mT?mT.id:'',tname:mT?mT.name:tf(sm),form:mT?mT.formation:tf(sm),rtid:rT?rT.id:'',rtac:rT?rT.name:tf(so2),mval:me.sum&&+me.sum.value||'',rval:op&&op.sum&&+op.sum.value||'',atk:eH.atk||'Pases cortos',sty:eH.sty||'N',agg:eH.agg||'N',gf:A.gs,gc:B.gs,pos:me.sum&&me.sum.poss!=null?me.sum.poss:'',shots:A.dg,notes:''};U.hEdit=null;go('historial');toast('Revisa las tácticas y el valor de los equipos');break}
  case 'set-save':S.set={...S.set,club:$('#s_club').value.trim()||'SOTOSOLIS F.C',kit1:hex($('#s_k1').value,'#10B981'),kit2:hex($('#s_k2').value,'#0f2a3a'),kitN:hex($('#s_kn').value,'#ffffff'),league:clamp(+$('#s_league').value||12,4,40)};save('set');closeSheet();toast('Ajustes guardados');render();break;
  case 'exp-json':offerFile('sotosolis-respaldo-'+today()+'.json',backup(),'application/json');break;
  case 'exp-csv':offerFile('sotosolis-plantel-'+today()+'.csv',csv(),'text/csv');break;
  case 'imp-json-paste':importBackup($('#jsonTxt').value);break;
  case 'copy':{const t=$('#copyTxt');try{await navigator.clipboard.writeText(t.value);toast('Copiado')}catch(err){t.focus();t.select();toast('Selecciona y copia manualmente')}}break;
  case 'restore':if(b.dataset.armed){S.players=seedPlayers();S.analyses=[seedAnalysis()];U.ana=null;save('players');save('analyses');closeSheet();toast('Datos iniciales restaurados');render()}else{b.dataset.armed='1';b.textContent='Toca de nuevo para confirmar'}break;
 }
});
/* Al pegar la Plantilla Resumida se guarda también el formato (HTML) para leer los números en rojo (habilidades al máximo). */
document.addEventListener('paste',e=>{if(e.target&&e.target.id==='impTxt'&&e.clipboardData)U.impHtml=e.clipboardData.getData('text/html')||''});
document.addEventListener('input',e=>{
 const t=e.target;
 marcarCambio(t);
 if(inputMercado(t))return;
 if(t.id==='q'){U.q=t.value;renderPlist()}
 else if(t.id==='na_txt'){U.naSwap=false;detectarEquipos()}
 else if(t.id==='wm'){U.wm=+t.value;$('#wmv').textContent=U.wm+"'";$('#resOut').innerHTML=resBlock(S.players.filter(isSen).sort((a,b)=>a.s.res-b.s.res||a.name.localeCompare(b.name)))}
 else if(t.id==='wm2'){U.wm=+t.value;$('#wm2v').textContent=U.wm+"'";const p=S.players.find(x=>x.id===U.pid);if(p)$('#wearOut').innerHTML=wearBlock(p,rank(p,setOf(p,U.pMode))[0])}
 else if(t.id==='pnotes'){const p=S.players.find(x=>x.id===U.pid);if(p){p.notes=t.value;save('players')}}
});
document.addEventListener('change',async e=>{
 const t=e.target;
 marcarCambio(t);
 if(t.id==='anaSel'){U.ana=t.value;renderAna();return}
 if(cambioSync(t))return;
 if(cambioCompeticion(t))return;
 if(cambioTacticaHist(t))return;
 if(cambioFiltro(t))return;
 if(cambioSeleccion(t))return;
 if(t.id==='ffam'){U.fam=t.value;renderPlist()}
 else if(t.id==='fsort'){U.sort=t.value;renderPlist()}
 else if(t.id==='rivalPos'){U.rivalPos=t.value;U.tier='';renderTac()}
 else if(t.id==='league'){S.set.league=clamp(+t.value||12,4,40);save('set');renderTac()}
 else if(t.id==='tierSel'){U.tier=t.value;renderTac()}
 else if(t.id==='xiCat'){U.xiCat=t.value;renderTac()}
 else if(t.id==='xiForm'){U.xiForm=t.value;renderTac()}
 else if(t.id==='xiStyle'){U.xiStyle=t.value;renderTac()}
 else if(t.id==='photoIn'&&t.files[0]){
  const p=S.players.find(x=>x.id===U.pid);if(!p)return;
  try{p.photo=await procPhoto(t.files[0]);save('players');openPlayer(p.id);renderIfTab('plantel');toast('Foto guardada')}catch(err){toast('No se pudo leer la imagen')}
 }
 else if(t.classList&&t.classList.contains('pidmap')){const pid=t.dataset.pid;S.players.forEach(q=>{if(q.pid===pid)q.pid=''});const p=S.players.find(q=>q.id===t.value);if(p)p.pid=pid;U.pidOpen=true;save('players');renderAna()}
 else if(t.id==='jsonFile'&&t.files[0]){const r=new FileReader();r.onload=()=>importBackup(String(r.result));r.readAsText(t.files[0])}
 else if(t.id==='na_xmlf'&&t.files[0]){const r=new FileReader();r.onload=()=>{$('#na_xml').value=String(r.result)};r.readAsText(t.files[0])}
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 const f=e.target;
 if(f.id==='pform'){
  const g=k=>$('#e_'+k).value;
  const s={};SK.forEach(k=>s[k]=clamp(parseInt(g(k))||0,0,10));
  const data={num:parseInt(g('num'))||0,name:g('name').trim(),value:money(g('value')),salary:money(g('salary')),age:parseInt(g('age'))||0,temp:g('temp').trim(),exp:parseInt(g('exp'))||0,ef:clamp(parseInt(g('ef'))||0,0,9),s,pid:g('pid').trim(),...leerPotForm()};
  if(!data.name){toast('Falta el nombre');return}
  data.t=sum(SK.map(k=>s[k]));
  let p=S.players.find(x=>x.id===f.dataset.id);
  if(p)Object.assign(p,data);else{p={id:uid(),photo:null,notes:'',...data};S.players.push(p)}
  save('players');openPlayer(p.id);render();toast('Jugador guardado');
 }
 else if(f.id==='hf'){
  const g=k=>$('#h_'+k).value;
  if(!g('rival').trim()){toast('Indica el rival');return}
  const prev=(U.hEdit?S.matches.find(q=>q.id===U.hEdit):U.hPrefill)||{};
  let mt,rt;
  try{mt=leerTacticaHist('h_tid','mia');rt=leerTacticaHist('h_rtid','rival')}catch(err){toast(err.message);return}
  const val=k=>{const v=parseFloat(String(g(k)).replace(',','.'));return v>0?Math.round(v*1e6):''};
  const m={anaId:prev.anaId||'',date:g('date')||today(),tourn:leerCompeticion('h_tourn'),tier:g('tier'),rival:g('rival').trim(),
   tid:mt?mt.id:'',tname:mt?mt.name:(prev.tname||''),form:mt?mt.formation:(prev.form||''),atk:g('atk'),sty:g('sty'),agg:g('agg'),
   rtid:rt?rt.id:'',rtac:rt?rt.name:(prev.rtac||''),mval:val('mval'),rval:val('rval'),
   gf:+g('gf')||0,gc:+g('gc')||0,pos:g('pos')===''?'':+g('pos'),shots:g('shots')===''?'':+g('shots'),notes:g('notes').trim()};
  if(U.hEdit){const x=S.matches.find(q=>q.id===U.hEdit);if(x)Object.assign(x,m)}else S.matches.push({id:uid(),...m});
  U.hEdit=null;U.hPrefill=null;save('matches');renderHist();toast('Partido guardado');
 }
});
/* ========== Arranque ========== */
async function boot(){
 await cargar();
 cargarVista();
 $('#loading').remove();
 const h=location.hash.slice(1);U.tab=TABS.includes(h)?h:'plantel';
 render();
 iniciarSync();
}
boot();

export {boot};
