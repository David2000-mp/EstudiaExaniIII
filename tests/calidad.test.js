import { test } from 'node:test';
import assert from 'node:assert/strict';
import { limpiaDatos, resumenDiario } from '../src/calidad.js';
import { abreSesion, latido, cierraSesion } from '../src/actividad.js';

const AHORA = new Date(2026, 11, 30, 18).getTime();
const HOY = new Date(2026, 11, 30, 10).getTime(), AYER = HOY - 86400000, MIN = 60000;
const r = (id, now, correcta = true, ms = 30000, ex) => ({ id, now, correcta, ms, ...(ex ? { ex } : {}) });
const sesion = (id, ini, fin, activoMs, extra = {}) => ({ id, tipo: 'practica', area: null, tema: null, sub: null, ini, fin, activoMs, estado: 'terminada', tz: 360, ...extra });

test('una respuesta repetida cuenta una vez y las fechas imposibles se apartan', () => {
  const d = limpiaDatos({ log: [r('a', HOY), r('a', HOY), r('b', new Date(2025, 5, 1).getTime()), r('c', AHORA + 3 * 86400000), r('d', NaN), { id: 'e', now: HOY }] }, AHORA);
  assert.deepEqual(d.respuestas.map((x) => x.id), ['a']);
  assert.deepEqual(d.descartados, { duplicadas: 1, fechaInvalida: 3, incompletas: 1 });
});

test('una medición que falta o no es creíble queda en null, nunca en cero', () => {
  const d = limpiaDatos({ log: [r('a', HOY, true, null), r('b', HOY + 1, true, 0), r('c', HOY + 2, true, 3600000), r('d', HOY + 3, false, 40000, 'e1')],
    actividad: { 'act-x': sesion('x', HOY, HOY + MIN, 5 * MIN), 'act-y': sesion('y', HOY, HOY + 6 * 3600000, 5 * 3600000), 'act-z': sesion('z', HOY, HOY + 2 * MIN, MIN, { estado: undefined }) } }, AHORA);
  assert.deepEqual(d.respuestas.map((x) => [x.ms, x.examen]), [[null, null], [null, null], [null, null], [40000, 'e1']]);
  assert.deepEqual(d.sesiones.map((s) => [s.id, s.activoMs, s.estado]), [['x', null, 'terminada'], ['y', null, 'terminada'], ['z', MIN, null]]);
});

test('sesiones que terminan antes de empezar y repasos mal formados no pasan', () => {
  const d = limpiaDatos({ actividad: { 'act-x': sesion('x', HOY, HOY - MIN, MIN), 'act-y': sesion('y', HOY, undefined, MIN) },
    repasos: { [`c|1|${HOY}`]: [3, null, 1, 0], [`c2|${HOY}`]: [9, null, 1, 0], 'c3|abc': [3, null, 1, 0] } }, AHORA);
  assert.equal(d.sesiones.length, 0);
  assert.deepEqual(d.repasos, [{ tarjeta: 'c|1', t: HOY, calificacion: 3, antes: null, despues: 1, lapsos: 0 }]);
  assert.deepEqual(d.descartados, { duplicadas: 0, fechaInvalida: 3, incompletas: 1 });
});

test('limpiar no cambia lo guardado', () => {
  const datos = { log: [r('a', HOY, true, 0), r('a', HOY, true, 0)], repasos: { [`c|${HOY}`]: [3, null, 1, 0] }, actividad: { 'act-x': sesion('x', HOY, HOY + MIN, 5 * MIN) } };
  const antes = JSON.stringify(datos);
  limpiaDatos(datos, AHORA);
  assert.equal(JSON.stringify(datos), antes);
});

test('el resumen por día deja en null lo que ese día no se midió', () => {
  const filas = resumenDiario(limpiaDatos({ log: [r('a', HOY, true, 20000), r('b', HOY + MIN, false, 40000), r('c', AYER, false, null)],
    repasos: { [`c|${HOY}`]: [1, 3, 0, 1], [`c|${HOY + MIN}`]: [3, 0, 1, 1] },
    actividad: { 'act-x': sesion('x', HOY, HOY + 10 * MIN, 6 * MIN), 'act-y': sesion('y', AYER - 86400000, AYER - 86400000 + MIN, MIN) } }, AHORA));
  assert.deepEqual(filas.map((f) => [f.respuestas, f.aciertos, f.segundosMedianos, f.repasos, f.recordadas, f.minutosActivos]), [
    [null, null, null, null, null, 1],
    [1, 0, null, null, null, null],
    [2, 1, 30, 2, 1, 6]]);
  assert.equal(filas[2].dia, new Date(HOY).toDateString());
});

test('una sesión tal como la guarda la app pasa completa', () => {
  const s = abreSesion({ id: 'r', tipo: 'tarjetas', area: 'matematico' }, HOY);
  latido(s, HOY + 20000, true);
  const d = limpiaDatos({ actividad: { 'act-r': cierraSesion(s, 'abandonada') } }, AHORA);
  assert.deepEqual([d.sesiones[0].activoMs, d.sesiones[0].estado, d.sesiones[0].area, d.sesiones[0].tema], [20000, 'abandonada', 'matematico', null]);
});
