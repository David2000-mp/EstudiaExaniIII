// Sincronización: unir copias sin perder progreso y códigos/claves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unirSnapshots, generaCodigo, normalizaCodigo, claveDe } from '../src/sync.js';

const DAY = 86400000;
test('codes_are_20_chars_in_groups_and_normalise_back_and_the_key_is_a_sha256', async () => {
  const c = generaCodigo(); assert.match(c, /^([A-Z2-9]{4}-){4}[A-Z2-9]{4}$/);
  assert.equal(normalizaCodigo(c.toLowerCase()), c.replace(/-/g, ''));
  assert.equal(normalizaCodigo('ABC'), null); assert.equal(normalizaCodigo('0O1I0O1I0O1I0O1I0O1I'), null);
  const k = await claveDe(normalizaCodigo(c)); assert.match(k, /^[0-9a-f]{64}$/); assert.equal(k, await claveDe(normalizaCodigo(c)));
  assert.notEqual(k, await claveDe('A'.repeat(20)));
});
test('merging_keeps_answers_from_both_devices_and_the_most_recent_attempt_per_question', () => {
  const tel = { state: { intentos: { q1: { aciertos: 1, errores: 0, ultimo: 100 }, q2: { aciertos: 0, errores: 1, ultimo: 300 } }, log: [{ id: 'q1', correcta: true, ms: 1, now: 100 }, { id: 'q2', correcta: false, ms: 1, now: 300 }] } };
  const pc = { state: { intentos: { q2: { aciertos: 1, errores: 1, ultimo: 500 }, q3: { aciertos: 1, errores: 0, ultimo: 50 } }, log: [{ id: 'q2', correcta: false, ms: 1, now: 300 }, { id: 'q2', correcta: true, ms: 1, now: 500 }, { id: 'q3', correcta: true, ms: 1, now: 50 }] } };
  const m = unirSnapshots(tel, pc);
  assert.deepEqual(Object.keys(m.state.intentos).sort(), ['q1', 'q2', 'q3']);
  assert.equal(m.state.intentos.q2.ultimo, 500, 'gana el intento más reciente');
  assert.equal(m.state.log.length, 4, 'el registro se une sin duplicar'); assert.deepEqual(m.state.log.map((e) => e.now), [50, 100, 300, 500]);
  assert.deepEqual(unirSnapshots(m, tel).state, m.state, 'unir de nuevo no cambia nada');
});
test('merging_unions_read_lessons_keeps_the_latest_reviewed_card_and_local_edits_and_all_history', () => {
  const T = 1e12;
  const a = { leidos: { 'x|1': true }, tarjetaSrs: { c1: { n: 2, dias: 3, proximo: T + 3 * DAY } }, ankiEdits: { c1: { frente: 'local' } }, fechaExamen: '2027-01-14', hist: { 'hist-1': { fecha: 1 } } };
  const b = { leidos: { 'x|2': true, 'x|1': false }, tarjetaSrs: { c1: { n: 3, dias: 7, proximo: T + 7 * DAY + 5 * DAY }, c2: { n: 1, dias: 1, proximo: T } }, ankiEdits: { c1: { frente: 'remoto' }, c9: { frente: 'otra' } }, fechaExamen: '2028-01-01', hist: { 'hist-2': { fecha: 2 } } };
  const m = unirSnapshots(a, b);
  assert.deepEqual(Object.keys(m.leidos).sort(), ['x|1', 'x|2']);
  assert.equal(m.tarjetaSrs.c1.dias, 7, 'gana el repaso más reciente'); assert.ok(m.tarjetaSrs.c2);
  assert.equal(m.ankiEdits.c1.frente, 'local'); assert.equal(m.ankiEdits.c9.frente, 'otra');
  assert.equal(m.fechaExamen, '2027-01-14'); assert.deepEqual(Object.keys(m.hist).sort(), ['hist-1', 'hist-2']);
  assert.deepEqual(unirSnapshots(null, null).state, { intentos: {}, log: [] });
});
