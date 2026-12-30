import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, recordAttempt, dueQuestions } from '../src/srs.js';

const DAY = 86400000;
const t0 = 1_000_000_000_000;
const miss = (s, id, now) => recordAttempt(s, { preguntaId: id, correcta: false, ms: 5000, now });
const hit = (s, id, now) => recordAttempt(s, { preguntaId: id, correcta: true, ms: 5000, now });

test('first_miss_due_in_1_day', () => {
  const s = miss(emptyState(), 'q', t0);
  assert.equal(s.intentos.q.proximoRepaso, t0 + DAY);
  assert.deepEqual(dueQuestions(s, t0 + DAY - 1), []);
  assert.deepEqual(dueQuestions(s, t0 + DAY), ['q']);
});
test('correct_review_advances_1_3_7_14', () => {
  let s = miss(emptyState(), 'q', t0);
  s = hit(s, 'q', t0 + DAY); assert.equal(s.intentos.q.proximoRepaso, t0 + DAY + 3 * DAY);
  s = hit(s, 'q', t0 + 4 * DAY); assert.equal(s.intentos.q.proximoRepaso, t0 + 4 * DAY + 7 * DAY);
  s = hit(s, 'q', t0 + 11 * DAY); assert.equal(s.intentos.q.proximoRepaso, t0 + 11 * DAY + 14 * DAY);
});
test('fourteen_then_graduated', () => {
  let s = miss(emptyState(), 'q', t0);
  [1, 4, 11, 25].forEach((d) => { s = hit(s, 'q', t0 + d * DAY); });
  assert.equal(s.intentos.q.proximoRepaso, null);
  assert.deepEqual(dueQuestions(s, t0 + 999 * DAY), []);
});
test('miss_resets_to_level_1', () => {
  let s = miss(emptyState(), 'q', t0);
  s = hit(s, 'q', t0 + DAY); s = hit(s, 'q', t0 + 4 * DAY);
  s = miss(s, 'q', t0 + 11 * DAY);
  assert.equal(s.intentos.q.proximoRepaso, t0 + 12 * DAY);
});
test('more_misses_higher_priority', () => {
  let s = miss(emptyState(), 'a', t0);
  s = miss(s, 'b', t0); s = miss(s, 'b', t0 + 1000); s = miss(s, 'b', t0 + 2000);
  assert.deepEqual(dueQuestions(s, t0 + 5 * DAY), ['b', 'a']);
});
test('correct_first_try_not_due', () => {
  const s = hit(emptyState(), 'ok', t0);
  assert.deepEqual(dueQuestions(s, t0 + 100 * DAY), []);
});
test('records_time_and_attempts', () => {
  const s = hit(miss(emptyState(), 'q', t0), 'q', t0 + DAY);
  assert.equal(s.intentos.q.errores, 1); assert.equal(s.intentos.q.aciertos, 1);
  assert.equal(s.log.length, 2); assert.equal(s.log[0].ms, 5000);
});
test('recordAttempt_does_not_mutate_input', () => {
  const s0 = emptyState();
  miss(s0, 'q', t0);
  assert.deepEqual(s0, emptyState());
});

test('con_el_examen_cerca_el_repaso_usa_intervalos_cortos_y_no_pasa_de_la_vispera', () => {
  const dia = 86400000, hoy = new Date('2027-03-01T10:00:00').getTime(), fecha = '2027-03-18';
  let s = emptyState(), now = hoy;
  const responde = (correcta) => { s = recordAttempt(s, { preguntaId: 'q', correcta, now, fecha }); return s.intentos.q.proximoRepaso; };
  assert.equal(responde(false) - now, dia);
  assert.equal(responde(false) - now, dia, 'segundo fallo');
  for (const dias of [2, 3, 4, 5]) { now = s.intentos.q.proximoRepaso; assert.equal(responde(true) - now, dias * dia); }
  now = s.intentos.q.proximoRepaso;
  assert.equal(responde(true), null, 'graduada');
  now = new Date('2027-03-16T10:00:00').getTime();
  s = emptyState(); responde(false); now = s.intentos.q.proximoRepaso - dia + 1000;
  assert.ok(responde(false) <= new Date('2027-03-17T10:00:00').getTime());
  // sin fecha, con el examen lejos o ya pasado: como siempre
  for (const f of [undefined, '', '2027-09-01', '2026-01-01']) {
    let t = recordAttempt(emptyState(), { preguntaId: 'q', correcta: false, now: hoy, fecha: f });
    t = recordAttempt(t, { preguntaId: 'q', correcta: true, now: hoy + dia, fecha: f });
    assert.equal(t.intentos.q.proximoRepaso - (hoy + dia), 3 * dia, String(f));
  }
});

test('sin_medicion_no_se_guarda_cero_y_primero_salen_los_temas_donde_mas_fallas', () => {
  const bank = [{ id: 'a', area: 'm', tema: 'facil' }, { id: 'b', area: 'm', tema: 'dificil' }, { id: 'c', area: 'm', tema: 'dificil' }];
  let s = emptyState();
  for (const [id, ok] of [['a', false], ['b', false], ['c', false], ['c', false]]) s = recordAttempt(s, { preguntaId: id, correcta: ok, ms: 0, now: 1 });
  s = recordAttempt(s, { preguntaId: 'a', correcta: true, now: 2 });
  assert.ok(s.log.every((e) => e.ms === null));
  assert.deepEqual(dueQuestions(s, 1e12, bank), ['c', 'b', 'a']);
});
