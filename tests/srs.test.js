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
