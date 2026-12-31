/* Utilidades generales (formato, escape de HTML, normalización de nombres). */

const $=(s,r)=>(r||document).querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const money=s=>+String(s??'').replace(/[^\d]/g,'')||0;
const fmtN=n=>Math.round(+n||0).toLocaleString('es-CL');
const fmtM=n=>n>=1e6?(n/1e6).toLocaleString('es-CL',{maximumFractionDigits:2})+' M':n>=1e3?Math.round(n/1e3)+' k':String(Math.round(n));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sum=a=>a.reduce((x,y)=>x+(+y||0),0);
const hex=(v,d)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:d;
const NORM_MEMO=new Map();
const norm=s=>{const k=String(s||'');let v=NORM_MEMO.get(k);if(v===undefined){v=normCalc(k);if(NORM_MEMO.size>5000)NORM_MEMO.clear();NORM_MEMO.set(k,v)}return v};
const normCalc=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af ]+/g,' ').replace(/\s+/g,' ').trim();
const fmtD=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?m[3]+'-'+m[2]+'-'+m[1]:esc(s||'')};
const pctOf=(a,b)=>b?Math.round(a/b*100):0;

export {$,esc,pad,today,uid,money,fmtN,fmtM,clamp,sum,hex,norm,fmtD,pctOf};
