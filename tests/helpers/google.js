// Imitación mínima de los servicios de Google Apps Script para ejecutar el script real de sincronización en Node.
// fetch() responde como lo haría la aplicación web publicada (/exec).
export function motorGoogle(codigo){
 const props={},files={};let n=0;
 const ContentService={MimeType:{JSON:'json'},createTextOutput:t=>({t,setMimeType(){return this}})};
 const LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
 const PropertiesService={getScriptProperties:()=>({getProperty:k=>k in props?props[k]:null,setProperty:(k,v)=>{props[k]=String(v)}})};
 const DriveApp={
  createFile:(name,content)=>{const id='f'+(++n);files[id]={name,content};return DriveApp.getFileById(id)},
  getFileById:id=>{if(!files[id])throw new Error('no existe');return {getId:()=>id,setContent:c=>{files[id].content=c},getBlob:()=>({getDataAsString:()=>files[id].content})}}
 };
 const g=new Function('ContentService','LockService','PropertiesService','DriveApp',codigo+'\nreturn {doGet,doPost};')(ContentService,LockService,PropertiesService,DriveApp);
 let llamadas=0;
 async function fetch(url,opts={}){
  llamadas++;
  const u=new URL(url);
  const out=opts.method==='POST'?g.doPost({postData:{contents:opts.body}}):g.doGet({parameter:Object.fromEntries(u.searchParams)});
  return {ok:true,status:200,json:async()=>JSON.parse(out.t)};
 }
 return {fetch,props,files,get llamadas(){return llamadas}};
}
