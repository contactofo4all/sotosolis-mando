/* Lectores de datos pegados desde ManagerZone: plantel, estadísticas, ratings, XML de táctica y eventos 2D. */
import {money,norm,sum,uid} from './util.js';
import {SK,total} from './modelo.js';
import {S} from './estado.js';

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
const POS=['Ar','De','Me','At','Su','GK','DF','MF','FW'];
const pcv=s=>parseFloat(String(s).replace('%','').replace(',','.'))||0;
const tmv=s=>{const m=/(\d+):(\d+)/.exec(String(s));return m?(+m[1])*60+(+m[2]):0};
function mkStat(num,name,c){
 return {num:+num,name:String(name).trim(),po:c[0],min:parseInt(c[1])||0,gs:pcv(c[2]),a:pcv(c[3]),dis:pcv(c[4]),gp:pcv(c[5]),dg:pcv(c[6]),dgp:pcv(c[7]),ec:pcv(c[8]),pas:pcv(c[9]),pase:pcv(c[10]),pasf:pcv(c[11]),pasp:pcv(c[12]),distpas:pcv(c[13]),int:pcv(c[14]),ent:pcv(c[15]),ente:pcv(c[16]),entf:pcv(c[17]),entp:pcv(c[18]),pos:tmv(c[19]),posp:pcv(c[20]),dist:pcv(c[21]),distpos:pcv(c[22]),velpos:pcv(c[23]),velcorr:pcv(c[24]),cor:pcv(c[25]),tl:pcv(c[26]),pen:pcv(c[27]),ta:pcv(c[28]),tr:pcv(c[29]),par:pcv(c[30])};
}
function parseStats(txt){
 const lines=String(txt||'').replace(/\u00A0|\u202F/g,' ').split(/\r?\n/);
 const toks=[];
 for(const l of lines){const parts=l.split(/\t|\|/).map(s=>s.trim());if(/^equipo$/i.test(parts[0])||/^equipo$/i.test(parts.find(Boolean)||'')){toks.push({eq:parts});continue}parts.filter(Boolean).forEach(s=>toks.push(s))}
 const teams=[];let cur={name:'',players:[],totalRaw:null};
 const flush=()=>{if(cur.players.length)teams.push(cur);cur={name:'',players:[],totalRaw:null}};
 for(let i=0;i<toks.length;i++){
  const t=toks[i];
  if(typeof t==='object'){cur.totalRaw=t.eq;const nm=t.eq.slice(1).find(Boolean);if(nm&&!/^[\d.,%:']+$/.test(nm))cur.name=nm;flush();continue}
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
function inspectXML(txt){
 if(!txt||!txt.trim())return null;
 try{
  const doc=new DOMParser().parseFromString(txt,'application/xml');
  const err=doc.getElementsByTagName('parsererror')[0];
  if(err)return {ok:false,msg:'El XML no se pudo leer (formato inválido).',tags:[],total:0};
  const all=doc.getElementsByTagName('*'),m={};const players=new Set();
  for(const e of all){const t=m[e.tagName]=m[e.tagName]||{n:e.tagName,c:0,a:new Set()};t.c++;for(const a of e.attributes)t.a.add(a.name);if(/player/i.test(e.tagName)){const nm=e.getAttribute('name')||e.getAttribute('Name')||(e.getElementsByTagName('name')[0]||{}).textContent;if(nm)players.add(nm.trim())}}
  return {ok:true,total:all.length,tags:Object.values(m).sort((a,b)=>b.c-a.c).slice(0,30).map(t=>({n:t.n,c:t.c,a:[...t.a].slice(0,12)})),players:[...players].slice(0,40)};
 }catch(e){return {ok:false,msg:'No fue posible leer el XML.',tags:[],total:0}}
}
/* ========== XML de táctica (vista 2D) y eventos ========== */
function parseTacXML(txt){
 if(!txt||!String(txt).trim())return null;
 let doc;try{doc=new DOMParser().parseFromString(String(txt).trim(),'application/xml')}catch(e){return {ok:false,msg:'No fue posible leer el XML.'}}
 if(doc.getElementsByTagName('parsererror')[0])return {ok:false,msg:'El XML tiene un formato inválido (revisa que esté completo).'};
 const root=doc.documentElement;
 if(!root||root.tagName!=='SoccerTactics'){const g=inspectXML(txt);return {ok:false,msg:'XML recibido, pero no es una táctica «SoccerTactics». Etiquetas: '+((g&&g.tags)||[]).slice(0,8).map(t=>t.n+' ('+t.c+')').join(', ')}}
 const tm=root.getElementsByTagName('Team')[0];
 const at=(e,k)=>{const v=e&&e.getAttribute(k);return v&&v!=='null'?v:null};
 const pos=[...root.getElementsByTagName('Pos')].map(e=>({pos:e.getAttribute('pos')||'',pid:e.getAttribute('pid')||'',x:+e.getAttribute('x')||0,y:+e.getAttribute('y')||0,x1:+e.getAttribute('x1')||0,y1:+e.getAttribute('y1')||0,x2:+e.getAttribute('x2')||0,y2:+e.getAttribute('y2')||0,pt:e.getAttribute('pt'),fk:e.getAttribute('fk')}));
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
 an.tac={home:parseTacXML(an.raw.hx),away:parseTacXML(an.raw.ax)};
 an.ev={home:parseEvents(an.raw.he),away:parseEvents(an.raw.ae)};
}

export {rowToPlayer,parseRoster,POS,pcv,tmv,mkStat,parseStats,validate,parseRatings,ratingOf,matchPlayer,inspectXML,parseTacXML,formationOf,parseEvents,applyRaw};
