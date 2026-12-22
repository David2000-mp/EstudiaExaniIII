import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcula, teclea } from '../src/calc.js';
import { unirSnapshots, cabeDibujo, DIBUJO_MAX } from '../src/sync.js';

test('calculator_respects_precedence_and_rejects_garbage', () => {
  const casos = { '2+3×4': 14, '-2^2': -4, '2^3^2': 512, '(1+2)(3)': 9, '√(16)+5!': 124, 'sin(30)': 0.5, 'log(1000)': 3, '2π': 6.28318530718, '50%': 0.5, '7÷2': 3.5, '0.1+0.2': 0.3 };
  for (const [e, r] of Object.entries(casos)) assert.equal(calcula(e), r, e);
  for (const e of ['', '1/0', '2+', 'alert(1)', '(-1)!', '1)']) assert.throws(() => calcula(e), e);
});

test('notes_merge_by_the_most_recent_change_of_each_screen', () => {
  const nota = (nota, ts) => ({ nota, marcas: [], ts });
  const m = unirSnapshots({ apuntes: { x: nota('', 5), y: nota('local', 1) } }, { apuntes: { x: nota('vieja', 2), y: nota('remota', 3), z: nota('otra', 1) } });
  assert.deepEqual([m.apuntes.x.nota, m.apuntes.y.nota, m.apuntes.z.nota], ['', 'remota', 'otra']);
});

test('drawings_stop_before_they_could_break_the_sync', () => {
  assert.ok(cabeDibujo({ x: { trazos: [['n', 1, 2]] }, y: { nota: 'sin dibujo' } }));
  assert.ok(!cabeDibujo({ x: { trazos: [['n', ...Array(DIBUJO_MAX / 2).fill(1)]] } }));
});

test('calculator_reads_the_comma_as_thousands_separator_and_still_as_decimal', () => {
  for (const [e, r] of Object.entries({ '1,000+1': 1001, '3,060×0.85': 2601, '1,234,567': 1234567, '1,000.50': 1000.5, '2,5+1': 3.5, '0,125': 0.125, '10,00': 10 })) assert.equal(calcula(e), r, e);
});

test('calculator_percent_after_plus_or_minus_takes_that_percent_of_what_came_before', () => {
  for (const [e, r] of Object.entries({ '200+10%': 220, '3,060-15%': 2601, '100×2+10%': 220, '200×10%': 20, '50%': 0.5, '200+10%×3': 200.3 })) assert.equal(calcula(e), r, e);
});

test('calculator_accepts_x_as_times', () => {
  assert.equal(calcula('7x8'), 56);
  assert.equal(calcula('7X8'), 56);
});

test('keys_write_at_the_cursor_and_after_equals_a_number_starts_over_while_an_operator_continues', () => {
  assert.deepEqual(teclea('0.1', 0, 0, '2'), { texto: '20.1', cursor: 1 });
  assert.deepEqual(teclea('12', 0, 2, '7'), { texto: '7', cursor: 1 });
  assert.deepEqual(teclea('7×8', 3, 3, '1', 56), { texto: '1', cursor: 1 });
  assert.deepEqual(teclea('7×8', 3, 3, '+', 56), { texto: '56+', cursor: 3 });
  assert.equal(calcula(teclea('', 0, 0, '^', -4).texto + '2'), 16);
  assert.equal(calcula(teclea('', 0, 0, '×', 1e-7).texto + '10'), 0.000001);
});
