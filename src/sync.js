// Sincronización entre dispositivos. El código de sincronización nunca sale del dispositivo: al servidor solo llega su SHA-256.
// Este archivo es lógica pura (unir datos, códigos); la red y la pantalla están en ui/sync.js.
export const SYNC_URL = 'https://kzcbdjqsmgevmwmbwigd.supabase.co';
export const SYNC_KEY = 'sb_publishable_fwN5NioPzeINu8rtGTvX1Q_nGbmVrDC';   // clave pública por diseño: el acceso lo limitan las dos funciones SQL

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // sin 0/O/1/I para poder dictarlo
export function generaCodigo() {
  const b = crypto.getRandomValues(new Uint8Array(20));
  const c = Array.from(b, (x) => ALFABETO[x % 32]).join('');
  return c.match(/.{4}/g).join('-');   // 100 bits
}
// -> código en mayúsculas sin guiones, o null si no es válido
export function normalizaCodigo(s) {
  const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return c.length === 20 && [...c].every((x) => ALFABETO.includes(x)) ? c : null;
}
export async function claveDe(codigoNormalizado) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('exani-sync:' + codigoNormalizado));
  return Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, '0')).join('');
}

const DAY = 86400000;
const ultimoRepaso = (s) => s.proximo - (s.dias ? s.dias * DAY : 600000);

// Une dos copias del progreso sin perder nada de ninguna. `a` es la local (gana los empates) y `b` la remota.
// Forma: {state:{intentos,log}, leidos, tarjetaSrs, ankiEdits, fechaExamen, hist}
export function unirSnapshots(a, b) {
  a = a || {}; b = b || {};
  const intentos = { ...((b.state || {}).intentos || {}) };
  for (const [id, v] of Object.entries((a.state || {}).intentos || {})) if (!intentos[id] || (v.ultimo || 0) >= (intentos[id].ultimo || 0)) intentos[id] = v;
  const vistos = new Set(), log = [];
  for (const e of [...((a.state || {}).log || []), ...((b.state || {}).log || [])]) { const k = e.id + '|' + e.now; if (!vistos.has(k)) { vistos.add(k); log.push(e); } }
  log.sort((x, y) => x.now - y.now);
  const tarjetaSrs = { ...(b.tarjetaSrs || {}) };
  for (const [id, s] of Object.entries(a.tarjetaSrs || {})) if (!tarjetaSrs[id] || ultimoRepaso(s) >= ultimoRepaso(tarjetaSrs[id])) tarjetaSrs[id] = s;
  const leidos = {};
  for (const [k, v] of Object.entries({ ...(b.leidos || {}), ...(a.leidos || {}) })) if (v) leidos[k] = v;
  return { state: { intentos, log }, leidos, tarjetaSrs, ankiEdits: { ...(b.ankiEdits || {}), ...(a.ankiEdits || {}) },
    fechaExamen: a.fechaExamen || b.fechaExamen || '', hist: { ...(b.hist || {}), ...(a.hist || {}) } };
}
