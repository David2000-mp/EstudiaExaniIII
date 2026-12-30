import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

test('ningun_texto_mide_menos_de_14_px', () => {
  const chicas = [...css.matchAll(/font(?:-size)?:[^;{}]*?([\d.]+)(rem|px)\b[^;{}]*/g)]
    .filter((m) => Number(m[1]) * (m[2] === 'rem' ? 16 : 1) < 14).map((m) => m[0]);
  assert.deepEqual(chicas, []);
  assert.match(css, /--chico:\.875rem/);
  assert.match(css, /small\{font-size:max\(var\(--chico\),\.85em\)\}/, '<small> hereda 83 % y bajaba a 13 px');
});

test('los_campos_de_correo_y_codigo_usan_el_estilo_de_la_app', () => {
  for (const tipo of ['text', 'email']) assert.match(css, new RegExp(`input\\[type=${tipo}\\][^{}]*\\{[^}]*border-radius`), tipo);
});
