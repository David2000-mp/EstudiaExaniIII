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
