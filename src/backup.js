import { STORES } from './store.js';

const BACKUP_VERSION = 1;
const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// Se revisa lo que la app lee sin preguntar: si viene mal, borraría el avance o dejaría la pantalla en blanco.
function revisaRespaldo(d) {
  if (!esObjeto(d)) return 'El respaldo no trae datos.';
  if (!esObjeto(d.intentos) || Object.entries(d).some(([k, v]) => !STORES.includes(k) || !esObjeto(v))) return 'Estructura de datos inválida.';
  const s = d.intentos.state;
  if (s !== undefined && !(esObjeto(s) && esObjeto(s.intentos) && Object.values(s.intentos).every(esObjeto)
    && Array.isArray(s.log) && s.log.every((e) => esObjeto(e) && typeof e.id === 'string'))) return 'El historial de respuestas está dañado.';
  if (Object.entries(d.sesiones || {}).some(([k, v]) => k.startsWith('hist-') && !(esObjeto(v?.resultado?.global) && esObjeto(v.resultado.porArea)))) return 'El historial de exámenes está dañado.';
  return null;
}

export async function exportBackup(store) {
  const data = {};
  for (const name of await store.names()) data[name] = await store.all(name);
  return JSON.stringify({ version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data });
}

// Valida todo antes de escribir; si algo falla, el progreso actual no se toca.
export async function importBackup(store, json) {
  let obj;
  try { obj = JSON.parse(json); } catch (e) { return { ok: false, error: 'El archivo no es un JSON válido.' }; }
  if (!obj || obj.version !== BACKUP_VERSION) return { ok: false, error: 'Versión de respaldo no compatible.' };
  const d = obj.data;
  const error = revisaRespaldo(d);
  if (error) return { ok: false, error };
  if (!Object.values(d).some((v) => Object.keys(v).length)) return { ok: false, error: 'El respaldo está vacío; no se importó para no borrar tu progreso.' };
  await store.replaceAll(d);
  return { ok: true };
}
