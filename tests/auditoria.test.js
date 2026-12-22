// Regresiones de la auditoría.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dueQuestions } from '../src/srs.js';
import { queHacerHoy } from '../src/mastery.js';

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
