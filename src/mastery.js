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
  if (vencidas.length) return { tipo: 'repaso', n: vencidas.length, motivo: `Tienes ${vencidas.length} pregunta(s) por repasar en el laboratorio de errores.` };
  const stats = areaStats(state, bank);
  const conDatos = Object.entries(stats).filter(([a, s]) => a !== 'extra' && s.respondidas >= MIN_PARA_RECOMENDAR);
  if (!conDatos.length) return { tipo: 'diagnostico', motivo: 'Aún no hay datos suficientes: haz una práctica corta en cada área.' };
  const [area, s] = conDatos.sort((x, y) => x[1].precision - y[1].precision)[0];
  return { tipo: 'practica', area, motivo: `Tu precisión más baja es en ${area} (${Math.round(s.precision * 100)} %).` };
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
