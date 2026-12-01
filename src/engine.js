// shortcut: los minutos por sección son una propuesta (la guía no los fija); editables en la UI de simulacro.
export const OFFICIAL_BLUEPRINT = [
  { area: 'metodologia', n: 30, minutos: 45 },
  { area: 'lectora', n: 30, minutos: 45 },
  { area: 'redaccion', n: 30, minutos: 30 },
  { area: 'matematico', n: 30, minutos: 60 },
  { area: 'ingles', n: 30, minutos: 30 },
];
const SIN_GLOBAL = ['ingles', 'extra'];

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildExam(bank, blueprint, seed) {
  const rand = rng(seed);
  const faltantes = {};
  const secciones = blueprint.map(({ area, n, minutos }) => {
    const pool = shuffle(bank.filter((q) => q.area === area), rand);
    const preguntas = pool.slice(0, n);
    if (preguntas.length < n) faltantes[area] = n - preguntas.length;
    return { area, preguntas, minutos };
  });
  const mezcla = {};
  secciones.forEach((s) => s.preguntas.forEach((q) => { mezcla[q.origen] = (mezcla[q.origen] || 0) + 1; }));
  return { seed, secciones, faltantes, mezcla };
}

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
