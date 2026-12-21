/* Código de Google Apps Script que el usuario instala una vez en su cuenta (script.google.com).
   Guarda el respaldo completo (mismo formato que «Exportar .json») en un archivo de su Google Drive.
   Protocolo: info → {ok, rev, updated, device}; get → además {data}; put {base, data, device, force} → {ok, rev, updated}
   o {ok:false, conflict:true, ...} si la nube cambió desde la última sincronización de ese equipo.
   La versión del script (VERSION) permite detectar instalaciones antiguas si algún día cambia. */
const PLANTILLA = `/* SOTOSOLIS F.C – Centro de mando: sincronización entre equipos.
   Pega este código completo en un proyecto nuevo de script.google.com e impleméntalo como «Aplicación web».
   La CLAVE protege tus datos: no compartas este código ni el enlace de conexión. */
const CLAVE = '__CLAVE__';
const VERSION = 1;
const ARCHIVO = 'sotosolis-mando-datos.json';

function doGet(e) { return responder((e && e.parameter) || {}); }
function doPost(e) {
  let p = {};
  try { p = JSON.parse(e.postData.contents); } catch (err) {}
  return responder(p);
}

function responder(p) {
  let r;
  if (p.k !== CLAVE) {
    r = { ok: false, error: 'clave' };
  } else {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const props = PropertiesService.getScriptProperties();
      const meta = JSON.parse(props.getProperty('meta') || '{"rev":0}');
      const base = { ok: true, v: VERSION, rev: meta.rev, updated: meta.updated || null, device: meta.device || null };
      if (p.op === 'info') {
        r = base;
      } else if (p.op === 'get') {
        const f = archivo(false);
        base.data = f ? f.getBlob().getDataAsString() : null;
        r = base;
      } else if (p.op === 'put') {
        if (!p.force && Number(p.base) !== meta.rev) {
          base.ok = false; base.conflict = true; r = base;
        } else {
          archivo(true).setContent(String(p.data || ''));
          const m = { rev: meta.rev + 1, updated: new Date().toISOString(), device: String(p.device || '').slice(0, 40) };
          props.setProperty('meta', JSON.stringify(m));
          r = { ok: true, v: VERSION, rev: m.rev, updated: m.updated, device: m.device };
        }
      } else {
        r = { ok: false, error: 'op' };
      }
    } finally {
      lock.releaseLock();
    }
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function archivo(crear) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('archivo');
  if (id) { try { return DriveApp.getFileById(id); } catch (err) {} }
  if (!crear) return null;
  const f = DriveApp.createFile(ARCHIVO, '{}', 'application/json');
  props.setProperty('archivo', f.getId());
  return f;
}
`;

function codigoScript(clave){
 if(!/^[A-Za-z0-9_-]{16,64}$/.test(clave))throw new Error('Clave inválida');
 return PLANTILLA.replace('__CLAVE__',clave);
}

export {codigoScript};
