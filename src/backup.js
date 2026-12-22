const BACKUP_VERSION = 1;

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
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { ok: false, error: 'El respaldo no trae datos.' };
  for (const v of Object.values(d)) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return { ok: false, error: 'Estructura de datos inválida.' };
  }
  if (!Object.values(d).some((v) => Object.keys(v).length)) return { ok: false, error: 'El respaldo está vacío; no se importó para no borrar tu progreso.' };
  await store.replaceAll(d);
  return { ok: true };
}
