// Recorrido de estudio: una sola regla para «qué toca hoy», errores que no se gradúan antes de tiempo y notación matemática.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, recordAttempt, DAY_MS } from '../src/srs.js';
import { queHacerHoy } from '../src/mastery.js';
import { partesMate } from '../src/mate.js';

const T0 = 1_700_000_000_000;
const q = (id, tema) => ({ id, area: 'metodologia', tema, clave: 'A' });
const bank = [...'abcdef'].map((x) => q(x, 'Uno')).concat([...'ghijkl'].map((x) => q(x, 'Dos')));
const temas = [['metodologia', 'Uno'], ['metodologia', 'Dos']];
const responde = (s, ids, ok, now = T0) => [...ids].reduce((st, id) => recordAttempt(st, { preguntaId: id, correcta: ok, ms: 1, now }), s);

test('today_is_due_errors_first_then_diagnostic_then_first_unmastered_topic_then_weakest', () => {
  assert.equal(queHacerHoy(emptyState(), bank, temas, T0).tipo, 'diagnostico');
  const conError = responde(emptyState(), 'a', false);
  assert.equal(queHacerHoy(conError, bank, temas, T0 + DAY_MS).tipo, 'repaso');
  const dominaUno = responde(emptyState(), 'abcde', true);
  assert.deepEqual(queHacerHoy(dominaUno, bank, temas, T0), { tipo: 'tema', area: 'metodologia', tema: 'Dos' });
  assert.equal(queHacerHoy(responde(dominaUno, 'ghijk', true), bank, temas, T0).tipo, 'simulacro', 'sin fallos no hay tema flojo');
  const conTropiezo = responde(responde(responde(emptyState(), 'f', false), 'abcde', true), 'ghijk', true);
  assert.deepEqual([queHacerHoy(conTropiezo, bank, temas, T0).tipo, queHacerHoy(conTropiezo, bank, temas, T0).tema], ['debil', 'Uno']);
});

test('an_error_does_not_advance_its_review_step_before_it_is_due', () => {
  let s = responde(emptyState(), 'a', false);
  s = responde(s, 'aaaa', true, T0 + 1000);
  assert.equal(s.intentos.a.proximoRepaso, T0 + DAY_MS, 'acertar el mismo día no lo adelanta ni lo gradúa');
  s = responde(s, 'a', true, T0 + DAY_MS);
  assert.equal(s.intentos.a.proximoRepaso, T0 + DAY_MS + 3 * DAY_MS);
});

test('math_text_splits_into_fractions_and_exponents_without_touching_units_or_words', () => {
  assert.deepEqual(partesMate('a/b + x^(2n)'), [{ num: 'a', den: 'b' }, ' + x', { sup: '2n' }]);
  assert.deepEqual(partesMate('(x+1)/2 = y^3'), [{ num: 'x+1', den: '2' }, ' = y', { sup: '3' }]);
  for (const t of ['y/o', '72 km/h', 'm/s', 'lb/in²', 'entrada/salida', '10/12/2026']) assert.deepEqual(partesMate(t), [t], t);
});
