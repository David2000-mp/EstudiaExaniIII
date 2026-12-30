import { test } from 'node:test';
import assert from 'node:assert/strict';
import { muestrasRespuestas, entrenaModelos } from '../src/modelos.js';

const DIA = 86400000, AHORA = new Date(2026, 11, 30, 18).getTime();
const banco = ['facil', 'dificil'].flatMap((s) => Array.from({ length: 600 }, (_, i) => ({ id: s + i, area: 'matematico', leccion: s })));
// azar con semilla: las pruebas no pueden fallar al azar
const dado = (n) => () => (n = (n * 48271) % 2147483647) / 2147483647;
// «dias» de estudio con 40 respuestas cada uno; p(subtema, día) es la probabilidad real de acertar
function historia(dias, p, semilla = 7) {
  const azar = dado(semilla), vistas = { facil: 0, dificil: 0 };
  return Array.from({ length: dias * 40 }, (_, i) => {
    const d = Math.floor(i / 40), s = i % 2 ? 'facil' : 'dificil';
    return { id: s + (vistas[s]++ % 600), correcta: azar() < p(s, d), ms: 30000, now: AHORA - (dias - d) * DIA + (i % 40) * 60000 };
  });
}

test('con un patrón claro el modelo supera al último promedio, se activa y distingue los subtemas', () => {
  const m = entrenaModelos({ log: historia(20, (s) => (s === 'facil' ? 0.9 : 0.2)), bank: banco, repasos: {}, now: AHORA }).respuestas;
  assert.equal(m.activo, true);
  assert.ok(m.perdida < m.base, 'se equivoca menos que el promedio');
  assert.ok(m.subtemas.get('matematico|facil').p > 0.75 && m.subtemas.get('matematico|dificil').p < 0.35);
});

test('si tus respuestas son puro azar no se activa ni se muestra predicción', () => {
  const m = entrenaModelos({ log: historia(20, () => 0.6), bank: banco, repasos: {}, now: AHORA }).respuestas;
  assert.equal(m.activo, false);
  assert.equal(m.subtemas, null);
});

test('con pocos datos sigue aprendiendo y dice cuánto falta', () => {
  const m = entrenaModelos({ log: historia(2, () => 0.6), bank: banco, repasos: {}, now: AHORA }).respuestas;
  assert.deepEqual([m.activo, m.evaluadas, m.faltan > 0], [false, 0, true]);
});

test('se apaga cuando lo aprendido deja de cumplirse, y vuelve cuando aprende lo nuevo', () => {
  const corre = (cambia) => entrenaModelos({ log: historia(20, (s, d) => ((s === 'facil') === d < cambia ? 0.9 : 0.1)), bank: banco, repasos: {}, now: AHORA }).respuestas.activo;
  assert.equal(corre(18), false, 'el patrón se voltea en los últimos dos días');
  assert.equal(corre(12), true, 'con ocho días de datos nuevos vuelve a ganarle al promedio');
});

test('cada respuesta solo conoce lo anterior: las de un mismo examen no se ven entre sí', () => {
  const t = AHORA - DIA;
  const [a, b, c] = muestrasRespuestas([{ id: 'facil1', correcta: true, t }, { id: 'facil2', correcta: true, t }, { id: 'facil1', correcta: false, t: t + DIA }], banco);
  assert.deepEqual(a.x, b.x);
  assert.equal(a.x.acierto, 0);
  assert.ok(c.x.acierto > 0 && c.x.antesBien === 1);
});

test('el modelo de tarjetas aprende que las que llevan más sin verse se olvidan más', () => {
  const azar = dado(3);
  const repasos = Object.fromEntries(Array.from({ length: 900 }, (_, i) => {
    const antes = i % 2 ? 1 : 30;
    return [`c${i}|${AHORA - (30 - Math.floor(i / 30)) * DIA + (i % 30) * 60000}`, [azar() < (antes === 1 ? 0.95 : 0.3) ? 3 : 1, antes, 1, 0]];
  }));
  const m = entrenaModelos({ log: [], bank: banco, repasos, now: AHORA }).tarjetas;
  assert.equal(m.activo, true);
  assert.equal(entrenaModelos({ log: [], bank: banco, repasos: {}, now: AHORA }).tarjetas.activo, false);
});

test('el cálculo sencillo mide el tiempo desde hoy, como la gráfica que ya existía', () => {
  const [a] = muestrasRespuestas([{ id: 'facil1', correcta: true, t: AHORA - 7 * DIA }], banco, AHORA);
  assert.equal(a.simple.semanas, -1);
});
