import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, recordAttempt } from '../src/srs.js';
import { topicMastery, areaStats, studyRecommendation } from '../src/mastery.js';

const bank = [];
for (const [area, tema] of [['metodologia', 'Método'], ['matematico', 'Sentido numérico']]) {
  for (let i = 0; i < 8; i++) bank.push({ id: `${area}-${i}`, area, tema });
}
const ans = (s, id, ok, now) => recordAttempt(s, { preguntaId: id, correcta: ok, ms: 1000, now });

test('reading_alone_never_masters', () => {
  assert.equal(topicMastery(emptyState(), bank, 'metodologia', 'Método').estado, 'sin-iniciar');
});
test('same_question_repeated_never_masters', () => {
  let s = emptyState();
  for (let i = 0; i < 6; i++) s = ans(s, 'metodologia-0', true, i);
  assert.equal(topicMastery(s, bank, 'metodologia', 'Método').estado, 'en-progreso');
});
test('mastered_needs_5_recent_distinct_and_80_percent', () => {
  let s = emptyState();
  for (let i = 0; i < 5; i++) s = ans(s, `metodologia-${i}`, i !== 4, i); // 4/5 = 80 %
  assert.equal(topicMastery(s, bank, 'metodologia', 'Método').estado, 'dominado');
  s = ans(s, 'metodologia-5', false, 10); // ventana reciente: 5,4,3,2,1 -> 3/5
  assert.equal(topicMastery(s, bank, 'metodologia', 'Método').estado, 'en-progreso');
});
test('recommendation_picks_weakest_with_enough_data', () => {
  let s = emptyState();
  for (let i = 0; i < 5; i++) { s = ans(s, `metodologia-${i}`, true, i); s = ans(s, `matematico-${i}`, i < 2, i); }
  assert.equal(studyRecommendation(s, bank, 99).area, 'matematico');
});
test('recommendation_when_no_data_returns_diagnostic', () => {
  assert.equal(studyRecommendation(emptyState(), bank, 0).tipo, 'diagnostico');
});
test('recommendation_prioritizes_due_reviews', () => {
  const s = ans(emptyState(), 'metodologia-0', false, 0);
  assert.equal(studyRecommendation(s, bank, 2 * 86400000).tipo, 'repaso');
});
test('areaStats_counts_answers_and_precision', () => {
  let s = ans(emptyState(), 'metodologia-0', true, 1); s = ans(s, 'metodologia-1', false, 2);
  assert.deepEqual(areaStats(s, bank).metodologia, { respondidas: 2, precision: 0.5 });
});
