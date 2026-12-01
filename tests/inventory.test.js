import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateBank } from '../src/schema.js';

const root = new URL('../', import.meta.url);
const bank = JSON.parse(fs.readFileSync(new URL('data/preguntas.json', root), 'utf8'));
const paep = bank.filter((q) => q.origen === 'adaptada');
const byId = Object.fromEntries(bank.map((q) => [q.id, q]));

test('paep_has_170_questions_split_by_part', () => {
  const n = (p) => paep.filter((q) => q.parte === p).length;
  assert.deepEqual(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].map(n), [26, 26, 20, 20, 28, 25, 25]);
  assert.equal(paep.length, 170);
});
test('keys_match_annex_1_spot_checks', () => {
  // Fila 1 del Anexo 1: I=A II=B III=C IV=D V=D VI=A VII=D; V tiene 28 filas (la 28 es E)
  const esperado = { 'paep-I-01': 'A', 'paep-II-01': 'B', 'paep-III-01': 'C', 'paep-IV-01': 'D',
    'paep-V-01': 'D', 'paep-VI-01': 'A', 'paep-VII-01': 'D', 'paep-V-28': 'E', 'paep-I-26': 'A' };
  for (const [id, k] of Object.entries(esperado)) assert.equal(byId[id]?.clave, k, id);
  assert.equal(paep.filter((q) => q.sinClave).length, 0);
});
test('every_question_valid', () => {
  const errs = validateBank(bank, { imageExists: (p) => fs.existsSync(new URL(p, root)) });
  assert.deepEqual(errs, []);
});
test('math_figure_questions_have_image', () => {
  const fig = paep.filter((q) => (q.parte === 'III' || q.parte === 'IV') && /Columna|figura|ángulo|gráfic/i.test(q.enunciado + (q.opciones.A || '')));
  assert.ok(fig.length > 0);
  fig.forEach((q) => assert.ok(q.imagen, q.id));
});
test('adapted_keep_provenance', () => {
  paep.forEach((q) => assert.match(q.fuente, /EXAMENEXANNI-III\.pdf.*Parte/));
});

test('key_letter_counts_match_annex_1_table_per_part', () => {
  // Tabla "Secc1..Secc7" del Anexo 1 (A B C D E por parte): validación independiente de la lectura de claves.
  const tabla = { I: [7, 4, 5, 5, 5], II: [4, 6, 6, 4, 6], III: [3, 6, 5, 3, 3], IV: [2, 6, 7, 3, 2],
    V: [4, 5, 5, 6, 8], VI: [6, 8, 3, 4, 4], VII: [6, 5, 4, 5, 5] };
  for (const [p, esperado] of Object.entries(tabla)) {
    const got = 'ABCDE'.split('').map((l) => paep.filter((q) => q.parte === p && q.clave === l).length);
    assert.deepEqual(got, esperado, 'Parte ' + p);
  }
});

test('image_only_questions_say_which_question_of_the_page_they_are', () => {
  const soloImagen = paep.filter((q) => /ver imagen/.test(q.enunciado));
  assert.ok(soloImagen.length >= 10, "hay " + soloImagen.length);
  soloImagen.forEach((q) => assert.match(q.enunciado, /^\(ver imagen: Parte [IVX]+, pregunta \d+\)$/, q.id));
});
