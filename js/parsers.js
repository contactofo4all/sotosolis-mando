/* Lectores de datos pegados desde ManagerZone: plantel, estadísticas, ratings, XML de táctica y eventos 2D. */
import {money,norm,sum,uid} from './util.js';
import {SK,total} from './modelo.js';
import {S} from './estado.js';
import {orientar} from './tacticas-lib.js';

function rowToPlayer(num,name,val,sal,nums){
 const p={id:uid(),num:+num||0,name:String(name).trim(),value:money(val),salary:money(sal),age:nums[0],temp:nums[1],s:{},exp:nums[13],ef:nums[14],t:nums[15],photo:null,notes:''};
 SK.forEach((k,i)=>p.s[k]=nums[2+i]);
 return p;
}
/* ========== Parsers ========== */
function parseRoster(txt){
 const toks=String(txt||'').replace(/\u00A0|\u202F/g,' ').split(/\r?\n/).flatMap(l=>l.split(/\t|\||;/)).map(s=>s.trim()).filter(Boolean);
 const isInt=s=>/^\d{1,3}$/.test(s);
 const isMoney=s=>/^[\d\s.,]+\s*(USD|US\$|EUR|\$)?$/i.test(s||'')&&/\d/.test(s||'');
 const out=[],errs=[];let i=0;
 while(i<toks.length){
  if(isInt(toks[i])&&toks[i+1]&&!isMoney(toks[i+1])&&isMoney(toks[i+2])&&isMoney(toks[i+3])){
   const num=toks[i],name=toks[i+1];let j=i+4;const nums=[];
   while(nums.length<16&&j<toks.length){const parts=toks[j].split(/\s+/);if(!parts.every(x=>/^-?\d+$/.test(x)))break;nums.push(...parts.map(Number));j++}
   if(nums.length>=16){const p=rowToPlayer(num,name,toks[i+2],toks[i+3],nums.slice(0,16));out.push(p);if(total(p)!==p.t)errs.push(`N° ${p.num} ${p.name}: suma de habilidades ${total(p)} ≠ T ${p.t}`)}
   else errs.push(`N° ${num} ${name}: se esperaban 16 números (Edad…T) y se leyeron ${nums.length}`);
   i=Math.max(j,i+1);continue;
  }
  i++;
 }
 return {out,errs};
}
/* Habilidades al máximo desde el formato (HTML) que el navegador guarda al copiar la Plantilla Resumida:
   la extensión MZY pinta de rojo las habilidades que llegaron a su tope. Sin DOM: recorre filas <tr> y celdas <td>/<th>.
   Devuelve {jugadores:[{num,name,max:[k]}], conColor (el pegado traía colores de texto), rojos (celdas rojas)}. */
const HENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
const textoHtml=h=>String(h).replace(/<[^>]*>/g,'').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):+e.slice(1)):(HENT[e.toLowerCase()]??m)).replace(/\u00A0|\u202F/g,' ').replace(/\s+/g,' ').trim();
const NOMCOL={red:[255,0,0],darkred:[139,0,0],crimson:[220,20,60],firebrick:[178,34,34]};
function rgbDe(v){
 v=String(v).trim().toLowerCase();let m;
 if((m=/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(v)))return [+m[1],+m[2],+m[3]];
 if((m=/^#([0-9a-f]{6})\b/.exec(v)))return [0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16));
 if((m=/^#([0-9a-f]{3})\b/.exec(v)))return [...m[1]].map(c=>parseInt(c+c,16));
 return NOMCOL[v]||null;
}
const esRojo=c=>!!c&&c[0]>=150&&c[1]<=110&&c[2]<=110&&c[0]-Math.max(c[1],c[2])>=80;
/* Colores de texto de un trozo de HTML (no el de fondo): style="color:…" y <font color="…">. */
function coloresTexto(h){
 const out=[];let m;
 const re1=/(?:^|[^-\w])color\s*:\s*([^;"'>]+)/gi;while((m=re1.exec(h)))out.push(rgbDe(m[1]));
 const re2=/<font[^>]*\scolor\s*=\s*["']?([^"'\s>]+)/gi;while((m=re2.exec(h)))out.push(rgbDe(m[1]));
 return out.filter(Boolean);
}
function maxDesdeHtml(html){
 const res={jugadores:[],conColor:false,rojos:0};if(!html)return res;
 const isInt=s=>/^\d{1,3}$/.test(s),isMoney=s=>/\d/.test(s||'')&&/^[\d\s.,]+\s*(USD|US\$|EUR|\$)?$/i.test(s||'');
 for(const tr of String(html).split(/<tr(?=[\s>])/i).slice(1)){
  const cel=tr.split(/<\/tr>/i)[0].split(/<t[dh](?=[\s>])/i).slice(1).map(c=>{const h=c.split(/<\/t[dh]>/i)[0];return {h,t:textoHtml(h.slice(h.indexOf('>')+1))}});
  const i=cel.findIndex((c,j)=>isInt(c.t)&&cel[j+1]&&cel[j+1].t&&!isMoney(cel[j+1].t)&&isMoney((cel[j+2]||{}).t)&&isMoney((cel[j+3]||{}).t));
  if(i<0||cel.length<i+20)continue;
  const sk=cel.slice(i+6,i+17);if(!sk.every(c=>/^\d{1,2}$/.test(c.t)))continue;
  const max=[];
  sk.forEach((c,j)=>{const cs=coloresTexto(c.h);if(cs.length)res.conColor=true;if(cs.some(esRojo)){max.push(SK[j]);res.rojos++}});
  res.jugadores.push({num:+cel[i].t,name:cel[i+1].t,max});
 }
 return res;
}
const POS=['Ar','De','Me','At','Su','GK','DF','MF','FW'];
const pcv=s=>parseFloat(String(s).replace('%','').replace(',','.'))||0;
const tmv=s=>{const m=/(\d+):(\d+)/.exec(String(s));return m?(+m[1])*60+(+m[2]):0};
function mkStat(num,name,c){
 return {num:+num,name:String(name).trim(),po:c[0],min:parseInt(c[1])||0,gs:pcv(c[2]),a:pcv(c[3]),dis:pcv(c[4]),gp:pcv(c[5]),dg:pcv(c[6]),dgp:pcv(c[7]),ec:pcv(c[8]),pas:pcv(c[9]),pase:pcv(c[10]),pasf:pcv(c[11]),pasp:pcv(c[12]),distpas:pcv(c[13]),int:pcv(c[14]),ent:pcv(c[15]),ente:pcv(c[16]),entf:pcv(c[17]),entp:pcv(c[18]),pos:tmv(c[19]),posp:pcv(c[20]),dist:pcv(c[21]),distpos:pcv(c[22]),velpos:pcv(c[23]),velcorr:pcv(c[24]),cor:pcv(c[25]),tl:pcv(c[26]),pen:pcv(c[27]),ta:pcv(c[28]),tr:pcv(c[29]),par:pcv(c[30])};
}
function parseStats(txt){
 const lines=String(txt||'').replace(/\u00A0|\u202F/g,' ').split(/\r?\n/);
 const toks=[];
 let prev='';
 for(const l of lines){
  const parts=l.split(/\t|\|/).map(s=>s.trim());
  if(/^equipo$/i.test(parts[0])||/^equipo$/i.test(parts.find(Boolean)||'')){toks.push({eq:parts});prev='';continue}
  // Encabezado «Po Min Gs…»: la línea anterior es el nombre del equipo (así lo copia ManagerZone).
  if(/(^|[\s|])Po[\s|]+Min[\s|]+Gs([\s|]|$)/.test(l)){if(prev&&!/^[\d\s.,%:'|-]*$/.test(prev))toks.push({nombre:prev.replace(/[\t|]+/g,' ').trim()});prev='';continue}
  if(l.trim())prev=l.trim();
  parts.filter(Boolean).forEach(s=>toks.push(s));
 }
 const teams=[];let cur={name:'',players:[],totalRaw:null};
 const flush=()=>{if(cur.players.length)teams.push(cur);cur={name:'',players:[],totalRaw:null}};
 for(let i=0;i<toks.length;i++){
  const t=toks[i];
  if(typeof t==='object'&&t.nombre){if(cur.players.length)flush();cur.name=t.nombre;continue}
  if(typeof t==='object'){cur.totalRaw=t.eq;const nm=t.eq.slice(1).find(Boolean);if(nm&&!/^[\d.,%:']+$/.test(nm)&&!cur.name)cur.name=nm;flush();continue}
  if(/^\d{1,3}$/.test(t)&&typeof toks[i+1]==='string'&&typeof toks[i+2]==='string'&&POS.includes(toks[i+2])&&/^\d+'?$/.test(typeof toks[i+3]==='string'?toks[i+3]:'')){
   const cols=toks.slice(i+2,i+33);
   if(cols.length===31&&cols.every(c=>typeof c==='string')){cur.players.push(mkStat(t,toks[i+1],cols));i+=32;continue}
  }
 }
 flush();
 teams.forEach(tm=>{tm.check=validate(tm);tm.sum=tm.sum||{}});
 return teams;
}
function validate(tm){
 const eq=tm.totalRaw;if(!eq)return {ok:null,msg:'Sin fila «Equipo» para validar.'};
 const P=tm.players,S2=k=>sum(P.map(p=>p[k]));
 for(let o=1;o<=6;o++){
  if(+eq[o+2]===S2('gs')&&+eq[o+9]===S2('pas')){
   const chk=[['Dis',4,'dis'],['DG',6,'dg'],['Int',14,'int'],['Ent',15,'ent'],['Par',30,'par']];
   const bad=chk.filter(([l,c,k])=>eq[o+c]!==''&&eq[o+c]!=null&&+eq[o+c]!==S2(k)).map(([l,c,k])=>`${l}: fila ${eq[o+c]} vs suma ${S2(k)}`);
   return bad.length?{ok:false,msg:'Diferencias con la fila Equipo: '+bad.join(' · ')}:{ok:true,msg:'Totales cuadran con la fila Equipo (Gs, Pas, Dis, DG, Int, Ent, Par).'};
  }
 }
 return {ok:false,msg:'La fila «Equipo» no coincide con la suma de jugadores (puede faltar algún jugador en el pegado).'};
}
function parseRatings(txt){
 const r={};
 String(txt||'').split(/\r?\n/).forEach(l=>{const m=/^\s*(.+?)[\s|:;\t]+(\d+(?:[.,]\d+)?)\s*$/.exec(l);if(m)r[norm(m[1])]=parseFloat(m[2].replace(',','.'))});
 return r;
}
function ratingOf(an,st){
 const r=an.ratings||{};const n=norm(st.name);if(n in r)return r[n];
 const last=n.split(' ').pop();const ks=Object.keys(r).filter(k=>k.split(' ').pop()===last);
 return ks.length===1?r[ks[0]]:null;
}
function matchPlayer(st){
 const nm=norm(st.name);if(!nm)return null;
 const toks=nm.split(' ');const hasIni=toks.length>1&&toks[0].length===1;const ini=toks[0][0];const rest=hasIni?toks.slice(1).join(' '):nm;
 let c=S.players.filter(p=>norm(p.name)===nm);if(c.length===1)return c[0];
 c=S.players.filter(p=>{const n=norm(p.name);return n===rest||n.endsWith(' '+rest)});
 if(c.length>1&&hasIni){const f=c.filter(p=>norm(p.name)[0]===ini);if(f.length)c=f}
 if(c.length>1){const f=c.find(p=>p.num===st.num);if(f)return f}
 return c[0]||null;
}
/* Lector de XML propio (sin DOMParser): funciona igual en el navegador y en los tests de Node.
   Devuelve {root, all} con los elementos en orden de documento, o null si el XML no está bien formado. */
const XENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
function xmlText(s){
 let bad=false;
 const out=s.replace(/&(#x[0-9a-f]+|#\d+|[A-Za-z_][\w.\-]*)?(;)?/gi,(m,e,sc)=>{
  if(!e||!sc){bad=true;return m}
  if(e[0]==='#'){const n=e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):parseInt(e.slice(1),10);if(!(n>0&&n<=0x10FFFF)){bad=true;return m}return String.fromCodePoint(n)}
  if(!(e in XENT)){bad=true;return m}return XENT[e];
 });
 return bad?null:out;
}
function readXML(txt){
 const s=String(txt??'').replace(/^\uFEFF/,'').trim();
 if(!s)return null;
 const all=[],stack=[];let root=null,i=0;
 const NAME=/^[A-Za-z_:][\w:.\-]*/;
 while(i<s.length){
  const lt=s.indexOf('<',i);
  const text=s.slice(i,lt<0?s.length:lt);
  if(text){if(xmlText(text)===null)return null;if(!stack.length){if(text.trim())return null}else stack[stack.length-1].kids.push(xmlText(text))}
  if(lt<0)break;
  if(s.startsWith('<?',lt)){const e=s.indexOf('?>',lt);if(e<0)return null;if(/^<\?xml[\s?]/i.test(s.slice(lt,lt+6))&&(lt>0||all.length))return null;i=e+2;continue}
  if(s.startsWith('<!--',lt)){const e=s.indexOf('-->',lt+4);if(e<0)return null;i=e+3;continue}
  if(s.startsWith('<![CDATA[',lt)){if(!stack.length)return null;const e=s.indexOf(']]>',lt);if(e<0)return null;stack[stack.length-1].kids.push(s.slice(lt+9,e));i=e+3;continue}
  if(s.startsWith('<!DOCTYPE',lt)){if(root)return null;const e=s.indexOf('>',lt);if(e<0)return null;i=e+1;continue}
  if(s[lt+1]==='/'){
   const m=/^<\/([A-Za-z_:][\w:.\-]*)\s*>/.exec(s.slice(lt));
   if(!m||!stack.length||stack[stack.length-1].tag!==m[1])return null;
   stack.pop();i=lt+m[0].length;continue;
  }
  const nm=NAME.exec(s.slice(lt+1));if(!nm)return null;
  const el={tag:nm[0],attrs:[],kids:[]};
  let j=lt+1+nm[0].length;
  const AT=/^\s+([A-Za-z_:][\w:.\-]*)\s*=\s*(?:"([^"<]*)"|'([^'<]*)')/;
  for(;;){
   const m=AT.exec(s.slice(j));if(!m)break;
   const v=xmlText(m[2]??m[3]);if(v===null||el.attrs.some(([k])=>k===m[1]))return null;
   el.attrs.push([m[1],v]);j+=m[0].length;
  }
  const end=/^\s*(\/?)>/.exec(s.slice(j));if(!end)return null;
  if(stack.length)stack[stack.length-1].kids.push(el);else{if(root)return null;root=el}
  all.push(el);
  if(!end[1])stack.push(el);
  i=j+end[0].length;
 }
 if(stack.length||!root)return null;
 /* Un prefijo (x:y) exige su declaración xmlns:x, como en el navegador. */
 const ns=new Set(['xml','xmlns']);all.forEach(e=>e.attrs.forEach(([k])=>{if(k.startsWith('xmlns:'))ns.add(k.slice(6))}));
 const okName=n=>!n.includes(':')||ns.has(n.split(':')[0]);
 if(!all.every(e=>okName(e.tag)&&e.attrs.every(([k])=>okName(k))))return null;
 return {root,all};
}
const xAttr=(e,k)=>{const a=e&&e.attrs.find(x=>x[0]===k);return a?a[1]:null};
const xText=e=>typeof e==='string'?e:e.kids.map(xText).join('');
const xFind=(e,tag)=>{for(const k of e.kids){if(typeof k==='string')continue;if(k.tag===tag)return k;const r=xFind(k,tag);if(r)return r}return null};
function inspectXML(txt){
 if(!txt||!txt.trim())return null;
 const doc=readXML(txt);
 if(!doc)return {ok:false,msg:'El XML no se pudo leer (formato inválido).',tags:[],total:0};
 const m={};const players=new Set();
 for(const e of doc.all){const t=m[e.tag]=m[e.tag]||{n:e.tag,c:0,a:new Set()};t.c++;for(const [a] of e.attrs)t.a.add(a);if(/player/i.test(e.tag)){const ch=xFind(e,'name');const nm=xAttr(e,'name')||xAttr(e,'Name')||(ch?xText(ch):undefined);if(nm)players.add(nm.trim())}}
 return {ok:true,total:doc.all.length,tags:Object.values(m).sort((a,b)=>b.c-a.c).slice(0,30).map(t=>({n:t.n,c:t.c,a:[...t.a].slice(0,12)})),players:[...players].slice(0,40)};
}
/* ========== XML de táctica (vista 2D) y eventos ========== */
function parseTacXML(txt){
 if(!txt||!String(txt).trim())return null;
 const doc=readXML(txt);
 if(!doc)return {ok:false,msg:'El XML tiene un formato inválido (revisa que esté completo).'};
 const root=doc.root;
 if(root.tag!=='SoccerTactics'){const g=inspectXML(txt);return {ok:false,msg:'XML recibido, pero no es una táctica «SoccerTactics». Etiquetas: '+((g&&g.tags)||[]).slice(0,8).map(t=>t.n+' ('+t.c+')').join(', ')}}
 const inner=doc.all.slice(1);
 const tm=inner.find(e=>e.tag==='Team');
 const at=(e,k)=>{const v=xAttr(e,k);return v&&v!=='null'?v:null};
 const pos=inner.filter(e=>e.tag==='Pos').map(e=>({pos:xAttr(e,'pos')||'',pid:xAttr(e,'pid')||'',x:+xAttr(e,'x')||0,y:+xAttr(e,'y')||0,x1:+xAttr(e,'x1')||0,y1:+xAttr(e,'y1')||0,x2:+xAttr(e,'x2')||0,y2:+xAttr(e,'y2')||0,pt:xAttr(e,'pt'),fk:xAttr(e,'fk')}));
 return {ok:true,tactics:at(tm,'tactics'),playstyle:at(tm,'playstyle'),aggression:at(tm,'aggression'),pos,formation:formationOf(pos),alt:pos.some(p=>p.x1!==p.x||p.y1!==p.y||p.x2!==p.x||p.y2!==p.y)};
}
function formationOf(pos){
 const ys=pos.filter(p=>p.pos!=='goalie').map(p=>p.y).sort((a,b)=>b-a);
 if(!ys.length)return '';
 const g=[1];for(let i=1;i<ys.length;i++){if(ys[i-1]-ys[i]<30)g[g.length-1]++;else g.push(1)}
 return g.join('-');
}
function parseEvents(txt){
 const out=[];
 String(txt||'').replace(/\u00A0/g,' ').split(/\r?\n/).forEach(l=>{
  const m=/^(\d+)\s*['’]\s*(.+)$/.exec(l.trim());if(!m)return;
  const min=+m[1],rest=m[2].trim();
  const sub=/^(.+?)\((\d+)\)\s*↑\s*(.+?)\((\d+)\)/.exec(rest);
  if(sub){out.push({min,type:'Sub',name:sub[1].trim(),num:+sub[2],out:{name:sub[3].trim(),num:+sub[4]}});return}
  const ev=/^(.+?)\((\d+)\)\s*([A-Za-z]+)?/.exec(rest);
  if(ev)out.push({min,type:ev[3]||'Evento',name:ev[1].trim(),num:+ev[2]});
 });
 return out.sort((a,b)=>a.min-b.min);
}
function applyRaw(an,raw){
 an.raw={hx:raw.hx||'',ax:raw.ax||'',he:raw.he||'',ae:raw.ae||''};
 an.tac={home:orientar(parseTacXML(an.raw.hx)),away:orientar(parseTacXML(an.raw.ax))};
 an.ev={home:parseEvents(an.raw.he),away:parseEvents(an.raw.ae)};
}

export {maxDesdeHtml,esRojo,rgbDe,readXML,rowToPlayer,parseRoster,POS,pcv,tmv,mkStat,parseStats,validate,parseRatings,ratingOf,matchPlayer,inspectXML,parseTacXML,formationOf,parseEvents,applyRaw};
