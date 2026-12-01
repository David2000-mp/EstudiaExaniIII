export const AREAS = ['metodologia', 'lectora', 'redaccion', 'matematico', 'ingles', 'extra'];
export const AREAS_PUNTUAN = ['metodologia', 'lectora', 'redaccion', 'matematico'];
export const ORIGENES = ['oficial', 'adaptada', 'material', 'generada'];
export const DIFICULTADES = ['basica', 'intermedia', 'avanzada'];
const LETRAS = ['A', 'B', 'C', 'D', 'E'];

// Devuelve la lista de errores (vacía si la pregunta es válida).
export function validateQuestion(q, { imageExists } = {}) {
  const e = [];
  const id = q && q.id ? q.id : '(sin id)';
  const err = (m) => e.push(`${id}: ${m}`);
  if (!q || typeof q !== 'object') return ['pregunta no es objeto'];
  for (const k of ['id', 'subarea', 'tema', 'enunciado', 'explicacion', 'fuente']) {
    if (typeof q[k] !== 'string' || !q[k].trim()) err(`falta ${k}`);
  }
  if (!AREAS.includes(q.area)) err(`area desconocida: ${q.area}`);
  if (!ORIGENES.includes(q.origen)) err(`origen inválido: ${q.origen}`);
  if (!DIFICULTADES.includes(q.dificultad)) err(`dificultad inválida: ${q.dificultad}`);
  const ops = q.opciones && typeof q.opciones === 'object' ? q.opciones : {};
  const letras = Object.keys(ops);
  if (letras.length < 2 || letras.some((l) => !LETRAS.includes(l))) err('opciones inválidas');
  const textos = letras.map((l) => String(ops[l]).trim());
  if (new Set(textos).size !== textos.length) err('opciones duplicadas');
  if (!letras.includes(q.clave)) err(`clave ${q.clave} no está entre las opciones`);
  if (q.imagen && imageExists && !imageExists(q.imagen)) err(`imagen no existe: ${q.imagen}`);
  return e;
}

export function validateBank(bank, opts = {}) {
  const e = [];
  const seen = new Set();
  for (const q of bank) {
    if (q && seen.has(q.id)) e.push(`${q.id}: id repetido`);
    if (q) seen.add(q.id);
    e.push(...validateQuestion(q, opts));
  }
  return e;
}
