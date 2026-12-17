// Estadísticas de la pantalla «Mi cuenta»: días de estudio y racha.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diasEstudiados, rachaDias } from '../src/mastery.js';

const D = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
const log = (...ts) => ts.map((now) => ({ id: 'q', correcta: true, ms: 1, now }));

test('study_days_count_each_calendar_day_once', () => {
  assert.equal(diasEstudiados(log(D(2026, 12, 1, 9), D(2026, 12, 1, 22), D(2026, 12, 3))), 2);
  assert.equal(diasEstudiados([]), 0);
});
test('streak_counts_consecutive_days_ending_today_or_yesterday_and_resets_after_a_gap', () => {
  const hoy = D(2026, 12, 17, 18);
  assert.equal(rachaDias(log(D(2026, 12, 17), D(2026, 12, 16), D(2026, 12, 15)), hoy), 3);
  assert.equal(rachaDias(log(D(2026, 12, 16), D(2026, 12, 15)), hoy), 2, 'si hoy aún no estudias, la racha de ayer sigue viva');
  assert.equal(rachaDias(log(D(2026, 12, 17), D(2026, 12, 15)), hoy), 1, 'un día sin estudiar la corta');
  assert.equal(rachaDias(log(D(2026, 12, 14)), hoy), 0, 'si ya pasaron dos días, vuelve a 0');
  assert.equal(rachaDias([], hoy), 0);
});
