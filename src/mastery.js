import { dueQuestions } from './srs.js';
export const DOMINIO_MIN_RESPUESTAS = 5;
export const DOMINIO_UMBRAL = 0.8;
const MIN_PARA_RECOMENDAR = 5;

function logOf(state, bank, filtro) {
  const byId = new Map(bank.map((q) => [q.id, q]));
  return state.log.filter((e) => byId.has(e.id) && filtro(byId.get(e.id)));
}

// Dominado = las 5 respuestas más recientes a preguntas DISTINTAS del tema, con >= 80 % de aciertos.
export const topicMastery = (state, bank, area, tema) => poolMastery(state, bank, (q) => q.area === area && q.tema === tema);

// Mismo criterio sobre cualquier subconjunto de preguntas (p. ej. las de una lección: q.leccion === título).
export function poolMastery(state, bank, filtro) {
  const log = logOf(state, bank, filtro);
  if (!log.length) return { estado: 'sin-iniciar', respondidas: 0, precision: 0 };
  const vistos = new Set();
  const recientes = [];
  for (let i = log.length - 1; i >= 0 && recientes.length < DOMINIO_MIN_RESPUESTAS; i--) {
    if (vistos.has(log[i].id)) continue;
    vistos.add(log[i].id);
    recientes.push(log[i]);
  }
  const precision = log.filter((e) => e.correcta).length / log.length;
  const okRecientes = recientes.filter((e) => e.correcta).length / DOMINIO_MIN_RESPUESTAS;
  const dominado = recientes.length === DOMINIO_MIN_RESPUESTAS && okRecientes >= DOMINIO_UMBRAL;
  return { estado: dominado ? 'dominado' : 'en-progreso', respondidas: log.length, precision };
}

export function areaStats(state, bank) {
  const out = {};
  for (const q of bank) out[q.area] ||= { respondidas: 0, precision: 0 };
  const areaOf = new Map(bank.map((q) => [q.id, q.area]));
  const aciertos = {};
  for (const e of state.log) {
    const a = areaOf.get(e.id);
    if (!a) continue;
    out[a].respondidas += 1;
    aciertos[a] = (aciertos[a] || 0) + (e.correcta ? 1 : 0);
  }
  for (const a of Object.keys(out)) out[a].precision = out[a].respondidas ? aciertos[a] / out[a].respondidas : 0;
  return out;
}

export function studyRecommendation(state, bank, now) {
  const vencidas = dueQuestions(state, now);
  if (vencidas.length) return { tipo: 'repaso', n: vencidas.length, motivo: `Tienes ${vencidas.length} ${vencidas.length === 1 ? 'pregunta' : 'preguntas'} por repasar en el laboratorio de errores.` };
  const stats = areaStats(state, bank);
  const conDatos = Object.entries(stats).filter(([a, s]) => a !== 'extra' && s.respondidas >= MIN_PARA_RECOMENDAR);
  if (!conDatos.length) return { tipo: 'diagnostico', motivo: 'Aún no hay datos suficientes: haz una práctica corta en cada área.' };
  const [area, s] = conDatos.sort((x, y) => x[1].precision - y[1].precision)[0];
  return { tipo: 'practica', area, motivo: `Tu precisión más baja es en ${area} (${Math.round(s.precision * 100)} %).` };
}

// Una sola regla para «qué toca hoy» (Inicio y Plan la comparten): errores vencidos, línea base, primer tema sin dominar, tema más flojo.
// temas: [[area, tema]] en el orden de la ruta.
export function queHacerHoy(state, bank, temas, now) {
  const vencidas = dueQuestions(state, now);
  if (vencidas.length) return { tipo: 'repaso', n: vencidas.length };
  if (state.log.length < MIN_PARA_RECOMENDAR) return { tipo: 'diagnostico' };
  const filas = temas.map(([area, tema]) => ({ area, tema, ...topicMastery(state, bank, area, tema) }));
  const pendiente = filas.find((f) => f.estado !== 'dominado');
  if (pendiente) return { tipo: 'tema', area: pendiente.area, tema: pendiente.tema };
  const debil = filas.filter((f) => f.respondidas >= MIN_PARA_RECOMENDAR).sort((a, b) => a.precision - b.precision)[0];
  return debil && debil.precision < 1 ? { tipo: 'debil', area: debil.area, tema: debil.tema, precision: debil.precision } : { tipo: 'simulacro' };
}

// Días de estudio: cuántos días distintos (hora local) tienen al menos una respuesta, y cuántos seguidos llevas hasta hoy.
const claveDia = (t) => { const d = new Date(t); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
export const diasEstudiados = (log) => new Set(log.map((e) => claveDia(e.now))).size;
export function rachaDias(log, now) {
  const dias = new Set(log.map((e) => claveDia(e.now)));
  let d = new Date(now);
  if (!dias.has(claveDia(d))) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12);   // hoy aún sin estudiar: la racha de ayer sigue viva
  let n = 0;
  while (dias.has(claveDia(d))) { n++; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12); }
  return n;
}

// Diagnóstico por temas: nivel según los aciertos del tema (los en blanco cuentan como fallo).
export const nivelDiagnostico = (aciertos, total) => !total ? 'sin-datos' : aciertos / total < 0.5 ? 'estudiar' : aciertos / total < 0.8 ? 'reforzar' : 'bien';

// Resultado de un examen por temas: una fila por tema, de peor a mejor. qs: preguntas del examen; resp: { [id]: letra }.
export function resumenDiagnostico(qs, resp) {
  const t = new Map();
  for (const q of qs) {
    const k = q.area + '\u0000' + q.tema, f = t.get(k) || t.set(k, { area: q.area, tema: q.tema, aciertos: 0, total: 0 }).get(k);
    f.total += 1; if (resp[q.id] === q.clave) f.aciertos += 1;
  }
  return [...t.values()].map((f) => ({ ...f, nivel: nivelDiagnostico(f.aciertos, f.total) })).sort((a, b) => a.aciertos / a.total - b.aciertos / b.total || a.tema.localeCompare(b.tema));
}

// Temas a reforzar: con >= 3 respuestas y menos de 60 % de aciertos en las últimas 5. Se actualiza solo conforme practicas (si mejoras, el tema sale).
export function temasDebiles(state, bank) {
  const out = [];
  const temas = new Map(bank.filter((q) => q.area !== 'extra').map((q) => [q.area + '\u0000' + q.tema, [q.area, q.tema]]));
  for (const [area, tema] of temas.values()) {
    const log = logOf(state, bank, (q) => q.area === area && q.tema === tema);
    if (log.length < 3) continue;
    const ult = log.slice(-5), precision = ult.filter((e) => e.correcta).length / ult.length;
    if (precision < 0.6) out.push({ area, tema, precision, respondidas: log.length });
  }
  return out.sort((a, b) => a.precision - b.precision || b.respondidas - a.respondidas);
}

// Mi ruta de estudio: áreas en orden (la primera sin terminar es «actual»), temas que faltan y, con fecha de examen, cuántos por semana.
// areas: [{ area, temas: [{ tema, estado }] }] con estado 'dominado' | 'en-progreso' | 'sin-iniciar'.
export function planRuta(areas, fechaExamen, now) {
  const filas = areas.map(({ area, temas }) => {
    const dominados = temas.filter((t) => t.estado === 'dominado').length, enProgreso = temas.filter((t) => t.estado === 'en-progreso').length;
    return { area, total: temas.length, dominados, enProgreso, pendientes: temas.length - dominados };
  });
  const actual = (filas.find((f) => f.pendientes > 0) || {}).area || null;
  const out = filas.map((f) => ({ ...f, estado: f.pendientes === 0 ? 'completa' : f.area === actual ? 'actual' : 'siguiente' }));
  const temasPendientes = filas.reduce((s, f) => s + f.pendientes, 0);
  const dias = fechaExamen ? Math.ceil((new Date(fechaExamen + 'T00:00:00').getTime() - now) / 86400000) : null;
  const porSemana = dias !== null && dias >= 0 ? Math.ceil(temasPendientes / Math.max(1, Math.ceil(dias / 7))) : null;
  return { areas: out, actual, temasPendientes, dias, porSemana };
}
