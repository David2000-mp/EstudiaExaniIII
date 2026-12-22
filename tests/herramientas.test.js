import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcula } from '../src/calc.js';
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
