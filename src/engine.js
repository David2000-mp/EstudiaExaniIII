// shortcut: los minutos por sección son una propuesta (la guía no los fija); editables en la UI de simulacro.
export const OFFICIAL_BLUEPRINT = [
  { area: 'metodologia', n: 30, minutos: 45 },
  { area: 'lectora', n: 30, minutos: 45 },
  { area: 'redaccion', n: 30, minutos: 30 },
  { area: 'matematico', n: 30, minutos: 60 },
  { area: 'ingles', n: 30, minutos: 30 },
];
const SIN_GLOBAL = ['ingles', 'extra'];

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// vistas: ids que ya salieron; solo se repiten cuando no quedan preguntas nuevas en el área.
// unoPorTipo: solo al crear un examen; los guardados sin ids se reconstruyen como antes.
export function buildExam(bank, blueprint, seed, vistas = new Set(), unoPorTipo = false) {
  const rand = rng(seed);
  const faltantes = {};
  const secciones = blueprint.map(({ area, n, minutos }) => {
    const mezclado = shuffle(bank.filter((q) => q.area === area), rand);
    const nuevas = mezclado.filter((q) => !vistas.has(q.id)), ya = mezclado.filter((q) => vistas.has(q.id));
    const pool = unoPorTipo ? [...variadas(nuevas), ...variadas(ya, nuevas)] : [...nuevas, ...ya];
    const preguntas = pool.slice(0, n);
    if (preguntas.length < n) faltantes[area] = n - preguntas.length;
    return { area, preguntas, minutos };
  });
  const mezcla = {};
  secciones.forEach((s) => s.preguntas.forEach((q) => { mezcla[q.origen] = (mezcla[q.origen] || 0) + 1; }));
  return { seed, secciones, faltantes, mezcla };
}

// Diagnóstico por temas: n preguntas de CADA tema (sin la práctica extra ni temas de una sola pregunta), prefiriendo las que aún no has respondido.
// Devuelve ids por área (misma semilla = mismo examen). intentos: { [preguntaId]: … } del estado del alumno.
// «Molde»: el mismo ejercicio con otros números. Sin números en el enunciado, las opciones distinguen («¿Cuál es correcta?»).
export const molde = (q) => {
  const t = (q.contexto || '') + '|' + q.enunciado;
  return (/\d/.test(q.enunciado) ? t : t + '|' + Object.values(q.opciones || {}).sort().join('|')).toLowerCase().replace(/\d+([.,]\d+)?/g, '#');
};
// Deja al final los que repiten un molde ya puesto (o de «ya»), sin cambiar el orden entre los demás.
export function variadas(lista, ya = []) {
  const n = new Map(), cuenta = (q) => { const k = molde(q), v = n.get(k) || 0; n.set(k, v + 1); return v; };
  ya.forEach(cuenta);
  return lista.map((q) => [cuenta(q), q]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}
export function armaDiagnostico(bank, intentos, n = 3, seed = 1, soloArea = null) {
  const rand = rng(seed), porTema = new Map();
  for (const q of bank) if (q.area !== 'extra' && !/^Práctica mixta/.test(q.tema) && (!soloArea || q.area === soloArea)) { const k = q.area + '\u0000' + q.tema; (porTema.get(k) || porTema.set(k, []).get(k)).push(q); }
  const ids = {}; let total = 0;
  for (const qs of porTema.values()) {
    if (qs.length < 2) continue;   // shortcut: un tema con una sola pregunta no diagnostica nada; se omite
    const mezcla = shuffle(qs, rand), sin = mezcla.filter((q) => !(intentos || {})[q.id]);
    const toma = variadas(sin.concat(mezcla.filter((q) => (intentos || {})[q.id]))).slice(0, n);
    (ids[qs[0].area] ||= []).push(...toma.map((q) => q.id)); total += toma.length;
  }
  return { ids, total };
}

// Segunda ronda del diagnóstico: n preguntas más de cada grupo (tema o subtema) donde contestaste algo y no acertaste todo.
export function seguimiento(bank, hechas, resp, intentos, grupo, seed = 1, n = 2) {
  const rand = rng(seed), ya = new Set(hechas.map((q) => q.id)), clave = (q) => q.area + '\u0000' + grupo(q), grupos = new Map();
  for (const q of hechas) (grupos.get(clave(q)) || grupos.set(clave(q), []).get(clave(q))).push(q);
  return [...grupos].flatMap(([k, qs]) => {
    if (!qs.some((q) => resp[q.id]) || qs.every((q) => resp[q.id] === q.clave)) return [];
    const libres = shuffle(bank.filter((q) => !ya.has(q.id) && clave(q) === k), rand);
    return variadas(libres.filter((q) => !(intentos || {})[q.id]).concat(libres.filter((q) => (intentos || {})[q.id])), qs).slice(0, n);
  });
}
// Riesgo estimado de fallar (regla de sucesión de Laplace): con pocas preguntas nunca da 0 % ni 100 %.
export const riesgoFallo = (aciertos, total) => (total - aciertos + 1) / (total + 2);

// Solo aciertos por área: nunca una escala "oficial" estimada.
export function grade(exam, respuestas) {
  const porArea = {};
  let aciertos = 0;
  let total = 0;
  for (const s of exam.secciones) {
    const ok = s.preguntas.filter((q) => respuestas[q.id] === q.clave).length;
    porArea[s.area] = { aciertos: ok, total: s.preguntas.length };
    if (!SIN_GLOBAL.includes(s.area)) { aciertos += ok; total += s.preguntas.length; }
  }
  return { porArea, global: { aciertos, total } };
}

export function remainingMs(startedAt, durationMs, now) {
  return Math.max(0, startedAt + durationMs - now);
}
