// Meta de ingreso (COLMEX, Sociología): con qué probabilidad caes en cada rango de aciertos.
// Solo calcula lo que sale de tus respuestas. La admisión no se calcula: no hay corte, lugares ni resultados publicados.
import { aciertosEstimados, primerasVeces, MIN_ESTIMA } from './modelos.js';
import { mediana } from './ritmo.js';
import { OFFICIAL_BLUEPRINT } from './engine.js';

// Objetivos internos de preparación (mínimo de aciertos de 120), no cortes oficiales.
export const RANGOS_META = [[0, 'Sin rango'], [60, 'Bajo'], [72, 'Riesgoso'], [78, 'Moderado-bajo'], [84, 'Competitivo'], [90, 'Competitivo alto'], [96, 'Muy competitivo'], [102, 'Excelente'], [108, 'Sobresaliente']];
const DE_META = 120, EXAMEN_GRANDE = 100;

// Probabilidad de 0 a n aciertos cuando tu porcentaje real se conoce con la incertidumbre Beta(a, b).
export function betaBinomial(n, a, b) {
  let p = 1;
  for (let i = 0; i < n; i++) p *= (b + i) / (a + b + i);
  const out = [p];
  for (let k = 0; k < n; k++) out.push(p *= (n - k) / (k + 1) * (a + k) / (b + n - k - 1));
  return out;
}

const juntaAreas = (x, y) => {
  const out = new Array(x.length + y.length - 1).fill(0);
  x.forEach((p, i) => y.forEach((q, j) => { out[i + j] += p * q; }));
  return out;
};
const sumaDe = (dist, desde, hasta) => dist.slice(desde, hasta + 1).reduce((s, p) => s + p, 0);
const percentil = (dist, q) => { let s = 0; return dist.findIndex((p) => (s += p) >= q); };

export function pronosticoMeta({ log, bank, now, examenes }) {
  const estimacion = aciertosEstimados({ log, bank, now, examenes });
  if (estimacion.esperados === null) return { estimacion, esperados: null, rangos: null, actual: null, siguiente: null, bajo: null, alto: null };
  const dist = estimacion.areas.filter((f) => f.area !== 'ingles').map((f) => betaBinomial(f.de, f.p * (f.n + 2), (1 - f.p) * (f.n + 2))).reduce(juntaAreas);
  const rangos = RANGOS_META.map(([desde, nombre], i) => {
    const hasta = i + 1 < RANGOS_META.length ? RANGOS_META[i + 1][0] - 1 : DE_META;
    return { desde, hasta, nombre, caer: sumaDe(dist, desde, hasta), llegar: sumaDe(dist, desde, DE_META) };
  });
  const hoy = Math.round(estimacion.esperados), sig = rangos.find((r) => r.desde > hoy);
  return { estimacion, esperados: estimacion.esperados, rangos, actual: rangos.find((r) => hoy >= r.desde && hoy <= r.hasta),
    siguiente: sig ? { desde: sig.desde, nombre: sig.nombre, faltan: sig.desde - hoy } : null, bajo: percentil(dist, 0.1), alto: percentil(dist, 0.9) };
}

// El pronóstico de cada uno de tus últimos 14 días de estudio, calculado solo con lo contestado hasta ese día.
export function historiaMeta({ log, bank, now, examenes }) {
  const dias = [...new Set(log.filter((e) => e.now <= now).map((e) => new Date(e.now).setHours(23, 59, 59, 999)))].sort((a, b) => a - b).slice(-14);
  return dias.flatMap((fin) => {
    const t = Math.min(fin, now), e = aciertosEstimados({ log: log.filter((x) => x.now <= t), bank, now: t, examenes });
    return e.esperados === null ? [] : [{ t, esperados: e.esperados }];
  });
}

// Qué tan bien habría atinado: lo que se pronosticaba antes de cada examen grande contra lo que sacaste.
// Las respuestas de un examen se guardan al terminarlo, así que se corta un minuto antes de su fecha.
export function pruebaMeta({ examenes, log, bank }) {
  const filas = examenes.flatMap((x) => {
    const g = x.resultado && x.resultado.global;
    if (!g || g.total < EXAMEN_GRANDE || x.dificil) return [];   // uno difícil no es el examen que se pronostica
    const e = aciertosEstimados({ log: log.filter((r) => r.now < x.fecha - 60000), bank, now: x.fecha, examenes: examenes.filter((y) => y.fecha < x.fecha) });
    return e.esperados === null ? [] : [{ fecha: x.fecha, previsto: e.esperados, real: Math.round(g.aciertos / g.total * DE_META) }];
  }).sort((a, b) => a.fecha - b.fecha);
  return { filas, error: filas.length ? filas.reduce((s, f) => s + Math.abs(f.previsto - f.real), 0) / filas.length : null };
}

// Segundos por pregunta nueva contra los que da el examen en cada área.
export function tiemposMeta({ log, bank, now }) {
  const nuevas = primerasVeces(log, bank, now);
  return OFFICIAL_BLUEPRINT.filter((s) => s.area !== 'ingles').flatMap(({ area, n, minutos }) => {
    const ms = nuevas.filter((r) => r.q.area === area && r.ms !== null).map((r) => r.ms);
    if (ms.length < 10) return [];
    const segundos = Math.round(mediana(ms) / 1000), limite = minutos * 60 / n;
    return [{ area, segundos, limite, lento: segundos > limite }];
  });
}

// Nunca «alta»: todavía no hay ningún resultado real. «menos»: preguntas nuevas del área con menos datos.
export function confianzaMeta(menos, { filas, error }) {
  if (menos < 60) return 'muy baja';
  return filas.length >= 2 && error <= 6 ? 'media' : 'baja';   // 6 = el ancho de un rango
}

// Las oficiales y adaptadas salieron de exámenes publicados; si ahí te va peor, el pronóstico está inflado.
// shortcut: son pocas y no se controla la fecha ni la dificultad, así que solo avisa; afinar cuando haya más.
export function comparaOrigen({ log, bank, now }) {
  const nuevas = primerasVeces(log, bank, now), global = OFFICIAL_BLUEPRINT.filter((s) => s.area !== 'ingles');
  let publicadas = 0, n = 0, resto = 0, bien = 0, dif = 0, varianza = 0;
  for (const { area } of global) {
    const grupo = (publicada) => {
      const r = nuevas.filter((x) => x.q.area === area && ['oficial', 'adaptada'].includes(x.q.origen) === publicada);
      const aciertos = r.filter((x) => x.correcta).length, p = (aciertos + 1) / (r.length + 2);
      return { n: r.length, aciertos, v: p * (1 - p) / (r.length || 1) };
    };
    const a = grupo(true), b = grupo(false);
    publicadas += a.n;
    if (!a.n || !b.n) continue;   // sin con qué comparar en esa área
    n += a.n; resto += b.n; bien += a.aciertos;
    dif += a.aciertos - a.n * (b.aciertos / b.n);   // misma mezcla de áreas en los dos lados
    varianza += a.n * a.n * (a.v + b.v);
  }
  if (n < MIN_ESTIMA) return { n: publicadas, faltan: Math.max(0, MIN_ESTIMA - publicadas), oficiales: null, alerta: false, ajuste: 0 };
  dif /= n;
  const alerta = dif <= -0.05 && dif < -1.2816 * Math.sqrt(varianza) / n;   // 5 puntos y más que el azar (80 %)
  return { n, faltan: 0, oficiales: bien / n, resto: bien / n - dif, alerta, ajuste: alerta ? dif * 120 * resto / (n + resto) : 0 };
}
