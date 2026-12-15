// Repaso espaciado de tarjetas: intervalos tipo Anki y datos de «por qué este tema».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programaTarjeta, etiquetaIntervalo, tarjetasVencidas, DAY_MS } from '../src/srs.js';

const T0 = 1_000_000_000_000;
test('new_card_good_then_good_grows_1_3_then_by_ease', () => {
  const a = programaTarjeta(undefined, 3, T0); assert.equal(a.dias, 1); assert.equal(a.proximo, T0 + DAY_MS);
  const b = programaTarjeta(a, 3, T0); assert.equal(b.dias, 3);
  const c = programaTarjeta(b, 3, T0); assert.equal(c.dias, Math.round(3 * 2.5));
});
test('again_comes_back_in_10_minutes_and_lowers_ease_and_resets_the_streak', () => {
  const a = programaTarjeta(programaTarjeta(programaTarjeta(undefined, 3, T0), 3, T0), 1, T0);
  assert.equal(a.proximo, T0 + 600000); assert.equal(a.n, 0); assert.equal(a.lapsos, 1); assert.ok(a.ef < 2.5 && a.ef >= 1.3);
  assert.equal(etiquetaIntervalo(a), '10 min');
});
test('easy_jumps_further_than_good_and_hard_less', () => {
  const nueva = programaTarjeta(undefined, 3, T0), dur = (c) => programaTarjeta(nueva, c, T0).dias;
  assert.ok(dur(4) > dur(3) && dur(3) >= dur(2));
  assert.equal(etiquetaIntervalo({ dias: 45 }), '2 mes');
});
test('due_cards_are_the_ones_whose_time_has_come_most_overdue_first', () => {
  const srs = { a: { proximo: T0 + 5 }, b: { proximo: T0 - 100 }, c: { proximo: T0 - 5 } };
  assert.deepEqual(tarjetasVencidas(srs, T0), ['b', 'c']);
});
