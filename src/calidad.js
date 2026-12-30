// Revisión de calidad de lo registrado, para los modelos que vengan. Solo lee: nunca cambia ni borra lo guardado. Lo no medido queda en null.
import { TOPE_PREGUNTA, mediana } from './ritmo.js';
import { horaRepaso } from './actividad.js';

const DESDE_VALIDO = new Date(2026, 0, 1).getTime(), MARGEN_RELOJ = 86400000, SESION_MAX = 4 * 3600000;
const ESTADOS_SESION = ['terminada', 'abandonada', 'interrumpida'];

export function limpiaDatos({ log = [], repasos = {}, actividad = {} }, now) {
  const fechaValida = (t) => Number.isFinite(t) && t >= DESDE_VALIDO && t <= now + MARGEN_RELOJ;
  const descartados = { duplicadas: 0, fechaInvalida: 0, incompletas: 0 };
  const aparta = (motivo) => { descartados[motivo]++; return []; };
  const vistas = new Set();
  const respuestas = log.flatMap((e) => {
    if (!e.id || typeof e.correcta !== 'boolean') return aparta('incompletas');
    if (!fechaValida(e.now)) return aparta('fechaInvalida');
    const k = e.id + '|' + e.now;
    if (vistas.has(k)) return aparta('duplicadas');
    vistas.add(k);
    return [{ id: e.id, correcta: e.correcta, t: e.now, ms: e.ms > 0 && e.ms <= TOPE_PREGUNTA ? e.ms : null, examen: e.ex ?? null }];
  });
  const tarjetas = Object.entries(repasos).flatMap(([k, v]) => {
    const t = horaRepaso(k);
    if (!fechaValida(t)) return aparta('fechaInvalida');
    if (!Array.isArray(v) || ![1, 2, 3, 4].includes(v[0])) return aparta('incompletas');
    return [{ tarjeta: k.slice(0, k.lastIndexOf('|')), t, calificacion: v[0], antes: v[1] ?? null, despues: v[2] ?? null, lapsos: v[3] ?? null }];
  });
  const sesiones = Object.values(actividad).flatMap((s) => {
    if (!fechaValida(s.ini) || !fechaValida(s.fin) || s.fin < s.ini) return aparta('fechaInvalida');
    const medido = s.activoMs > 0 && s.activoMs <= Math.min(s.fin - s.ini, SESION_MAX);
    return [{ id: s.id, tipo: s.tipo, area: s.area ?? null, tema: s.tema ?? null, sub: s.sub ?? null, ini: s.ini, fin: s.fin,
      activoMs: medido ? s.activoMs : null, estado: ESTADOS_SESION.includes(s.estado) ? s.estado : null, tz: s.tz ?? null }];
  });
  return { respuestas, repasos: tarjetas, sesiones, descartados };
}

// Una fila por día con algo registrado, del más antiguo al más nuevo. null = ese día no hay registro de ese tipo (no es cero).
export function resumenDiario({ respuestas, repasos, sesiones }) {
  const dias = new Map();
  const del = (t) => { const k = new Date(t).toDateString();
    if (!dias.has(k)) dias.set(k, { t, dia: k, resp: [], rep: [], ses: [] });
    return dias.get(k); };
  respuestas.forEach((x) => del(x.t).resp.push(x));
  repasos.forEach((x) => del(x.t).rep.push(x));
  sesiones.forEach((x) => del(x.ini).ses.push(x));
  return [...dias.values()].sort((a, b) => a.t - b.t).map(({ dia, resp, rep, ses }) => {
    const ms = resp.map((x) => x.ms).filter((v) => v !== null), activo = ses.map((s) => s.activoMs).filter((v) => v !== null);
    return { dia, respuestas: resp.length || null, aciertos: resp.length ? resp.filter((x) => x.correcta).length : null,
      segundosMedianos: ms.length ? mediana(ms) / 1000 : null,
      repasos: rep.length || null, recordadas: rep.length ? rep.filter((x) => x.calificacion > 1).length : null,
      minutosActivos: activo.length ? activo.reduce((a, b) => a + b, 0) / 60000 : null };
  });
}
