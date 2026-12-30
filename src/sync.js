// Sincronización entre dispositivos. El código de sincronización nunca sale del dispositivo: al servidor solo llega su SHA-256.
// Este archivo es lógica pura (unir datos, códigos); la red y la pantalla están en ui/sync.js.
import { recordAttempt } from './srs.js';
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
// Forma: {state:{intentos,log}, leidos, leidosTs, tarjetaSrs, ankiEdits, fechaExamen, hist}
export function unirSnapshots(a, b) {
  a = a || {}; b = b || {};
  // 1) El registro de respuestas se une sin duplicar; 2) los intentos de cada pregunta se recalculan repitiendo ese registro,
  //    así lo contestado en dos dispositivos suma en vez de pisarse.
  const vistos = new Set(), log = [];
  for (const e of [...((a.state || {}).log || []), ...((b.state || {}).log || [])]) { const k = e.id + '|' + e.now; if (!vistos.has(k)) { vistos.add(k); log.push(e); } }
  log.sort((x, y) => x.now - y.now || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));   // empates por hora: orden fijo para que el resultado no dependa de qué dispositivo une
  const intentos = { ...((b.state || {}).intentos || {}) };   // preguntas sin registro (datos antiguos): gana el intento más reciente
  for (const [id, v] of Object.entries((a.state || {}).intentos || {})) if (!intentos[id] || (v.ultimo || 0) >= (intentos[id].ultimo || 0)) intentos[id] = v;
  const porId = {};
  for (const e of log) (porId[e.id] ||= []).push(e);
  for (const [id, es] of Object.entries(porId)) {
    let st = { intentos: {}, log: [] };
    for (const e of es) st = recordAttempt(st, { preguntaId: id, correcta: e.correcta, ms: e.ms, now: e.now, ex: e.ex, fecha: e.fx });
    intentos[id] = st.intentos[id];
  }
  const tarjetaSrs = { ...(b.tarjetaSrs || {}) };
  for (const [id, s] of Object.entries(a.tarjetaSrs || {})) if (!tarjetaSrs[id] || ultimoRepaso(s) >= ultimoRepaso(tarjetaSrs[id])) tarjetaSrs[id] = s;
  // Lecciones leídas: cada marca lleva su hora; gana la más reciente, así desmarcar una lección también se propaga. Sin hora (datos antiguos): leída si lo está en alguno.
  const leidos = {}, leidosTs = {};
  for (const k of new Set([...Object.keys(a.leidos || {}), ...Object.keys(b.leidos || {})])) {
    const ta = (a.leidosTs || {})[k] || 0, tb = (b.leidosTs || {})[k] || 0, va = !!(a.leidos || {})[k], vb = !!(b.leidos || {})[k];
    const [v, t] = ta > tb ? [va, ta] : tb > ta ? [vb, tb] : [va || vb, ta];
    if (v || t) leidos[k] = v;
    if (t) leidosTs[k] = t;
  }
  const dispositivos = { ...(b.dispositivos || {}) };
  for (const [id, d] of Object.entries(a.dispositivos || {})) if (!dispositivos[id] || d.ultima >= dispositivos[id].ultima) dispositivos[id] = d;
  // Partes del diagnóstico: la hora más reciente de cada una; «Repetir» (_reinicio) borra las anteriores en todos los dispositivos.
  const diagPartes = { ...(b.diagPartes || {}) };
  for (const [k, t] of Object.entries(a.diagPartes || {})) diagPartes[k] = Math.max(t, diagPartes[k] || 0);
  for (const [k, t] of Object.entries(diagPartes)) if (k !== '_reinicio' && t <= (diagPartes._reinicio || 0)) delete diagPartes[k];
  const temaEnCurso = [a.temaEnCurso, b.temaEnCurso].filter(Boolean).sort((x, y) => y.t - x.t)[0] || null;   // gana el cambio más reciente
  // Fecha del examen: gana el cambio más reciente (también si se borró); sin hora, como antes: la local.
  const ta = a.fechaExamenTs || 0, tb = b.fechaExamenTs || 0;
  const fechaExamen = (ta > tb ? a.fechaExamen : tb > ta ? b.fechaExamen : a.fechaExamen || b.fechaExamen) || '';
  // Apuntes (notas y subrayados): por pantalla gana el cambio más reciente, así borrar también se propaga.
  const apuntes = { ...(b.apuntes || {}) };
  for (const [k, v] of Object.entries(a.apuntes || {})) if (!apuntes[k] || v.ts >= apuntes[k].ts) apuntes[k] = v;
  // Preguntas vistas en exámenes sin terminar: se suman; las de un examen terminado ya están en el historial.
  const hist = { ...(b.hist || {}), ...(a.hist || {}) }, expuestas = { ...(b.expuestas || {}) };
  for (const [k, v] of Object.entries(a.expuestas || {})) expuestas[k] = { ...expuestas[k], ...v, ids: [...new Set([...((expuestas[k] || {}).ids || []), ...v.ids])] };
  for (const k of Object.keys(expuestas)) if (hist['hist-' + k]) delete expuestas[k];
  // Historiales que solo crecen: repasos de tarjetas (clave «id|hora») y sesiones de estudio («act-id»); de una sesión gana la que llegó más lejos.
  const repasos = { ...(b.repasos || {}), ...(a.repasos || {}) }, actividad = { ...(b.actividad || {}) };
  for (const [k, v] of Object.entries(a.actividad || {})) if (!actividad[k] || v.fin >= actividad[k].fin) actividad[k] = v;
  // ...b y ...a primero: lo que guarde una versión más nueva de la app no se pierde al unir desde esta.
  return { ...b, ...a, repasos, actividad, expuestas, ...(Object.keys(apuntes).length ? { apuntes } : {}), ...(ta || tb ? { fechaExamenTs: Math.max(ta, tb) } : {}), diagPartes, temaEnCurso, dispositivos, state: { intentos, log }, leidos, leidosTs, tarjetaSrs, ankiEdits: { ...(b.ankiEdits || {}), ...(a.ankiEdits || {}) },
    fechaExamen, hist };
}

// shortcut: los dibujos viajan dentro del progreso sincronizado (el servidor rechaza más de 1 MB); si hacen falta más, guardarlos aparte.
export const DIBUJO_MAX = 300000;
export const cabeDibujo = (apuntes) => Object.values(apuntes || {}).reduce((s, v) => s + (v.trazos ? JSON.stringify(v.trazos).length : 0), 0) < DIBUJO_MAX;

// Nombre legible de este dispositivo a partir del navegador, p. ej. "Android · Chrome". El usuario puede cambiarlo.
export function nombreDispositivo(ua) {
  ua = String(ua || '');
  const so = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Dispositivo';
  const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  return nav ? `${so} · ${nav}` : so;
}
