// Regresiones de la auditoría.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dueQuestions } from '../src/srs.js';
import { queHacerHoy, avanceSemanal, comparaExamen, topicMastery, fijaAprobados, REGLA_EXAMEN_DESDE } from '../src/mastery.js';

test('questions_removed_from_the_bank_never_block_today', () => {
  const state = { intentos: { retirada: { errores: 1, proximoRepaso: 1 } }, log: [] };
  assert.deepEqual(dueQuestions(state, 2), ['retirada']);
  assert.deepEqual(dueQuestions(state, 2, [{ id: 'otra' }]), []);
  assert.notEqual(queHacerHoy(state, [], [], 2).tipo, 'repaso');
});

import fs from 'node:fs';
test('no_two_lessons_of_a_topic_share_a_title', () => {
  const L = JSON.parse(fs.readFileSync(new URL('../data/lecciones.json', import.meta.url)));
  for (const [k, v] of Object.entries(L)) { const t = (v.profundizacion || []).map((p) => p.titulo); assert.equal(new Set(t).size, t.length, k); }
});

import { unirSnapshots } from '../src/sync.js';
test('the_latest_exam_date_wins_on_any_device', () => {
  const vieja = { fechaExamen: '2027-05-01', fechaExamenTs: 1 }, nueva = { fechaExamen: '2027-06-15', fechaExamenTs: 2 };
  assert.equal(unirSnapshots(vieja, nueva).fechaExamen, '2027-06-15');
  assert.equal(unirSnapshots(nueva, vieja).fechaExamen, '2027-06-15');
  assert.equal(unirSnapshots(vieja, { fechaExamen: '', fechaExamenTs: 3 }).fechaExamen, '');
});

test('weekly_progress_needs_enough_distinct_questions_and_ignores_repeats', () => {
  const DIA = 86400000, now = 30 * DIA;
  const bank = Array.from({ length: 10 }, (_, i) => ({ id: 'q' + i, area: 'matematico' }));
  const log = bank.flatMap((q, i) => [{ id: q.id, correcta: i < 5, now: now - 8 * DIA }, { id: q.id, correcta: i < 8, now: now - DIA }]);
  assert.deepEqual(avanceSemanal({ log }, bank, now), [{ area: 'matematico', antes: 0.5, ahora: 0.8, nAntes: 10, nAhora: 10 }]);
  const repetida = Array(10).fill({ id: 'q0', correcta: true, now: now - DIA });
  assert.deepEqual(avanceSemanal({ log: [...log.filter((e) => e.now < now - 7 * DIA), ...repetida] }, bank, now), []);
});

test('a_topic_needs_its_exam_passed_to_be_mastered_but_old_mastery_stays', () => {
  const bank = Array.from({ length: 5 }, (_, i) => ({ id: 'q' + i, area: 'a', tema: 't' }));
  const log = (now) => ({ log: bank.map((q) => ({ id: q.id, correcta: true, now })) });
  fijaAprobados(new Set());
  assert.equal(topicMastery(log(REGLA_EXAMEN_DESDE + 1), bank, 'a', 't').estado, 'en-progreso');
  assert.equal(topicMastery(log(REGLA_EXAMEN_DESDE - 1), bank, 'a', 't').estado, 'dominado');
  fijaAprobados(new Set(['a|t']));
  assert.equal(topicMastery(log(REGLA_EXAMEN_DESDE + 1), bank, 'a', 't').estado, 'dominado');
  fijaAprobados(null);
});

test('an_exam_is_compared_only_with_the_previous_one_of_the_same_kind', () => {
  const tema = (fecha, t, aciertos) => ({ fecha, tema: { area: 'a', tema: t }, resultado: { porArea: { a: { aciertos, total: 20 } }, global: { aciertos, total: 20 } } });
  const c = comparaExamen([tema(1, 't', 10), tema(2, 't', 14), tema(3, 'otro', 20)], tema(4, 't', 17), () => null);
  assert.deepEqual(c.antes, { fecha: 2, aciertos: 14, total: 20 });
  assert.deepEqual(c.ahora, { aciertos: 17, total: 20 });
  const final = (fecha, ronda, temas) => ({ fecha, ronda, final: {}, temas });
  const dos = comparaExamen([final(1, 1, { 'a|x': { aciertos: 1, total: 4 } })], final(2, 2, { 'a|x': { aciertos: 4, total: 4 } }), () => null);
  assert.equal(dos.antes, null);
  assert.equal(dos.temas[0].tema, 'x');
});
