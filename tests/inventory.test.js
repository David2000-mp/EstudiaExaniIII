import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateBank } from '../src/schema.js';

const root = new URL('../', import.meta.url);
const bank = JSON.parse(fs.readFileSync(new URL('data/preguntas.json', root), 'utf8'));
const paep = bank.filter((q) => q.origen === 'adaptada');
const get = (parte, etiqueta) => paep.find((q) => q.parte === parte && q.etiqueta === etiqueta);

test('paep_real_questions_per_part_match_annex_1_rows', () => {
  // Anexo 1: 26, 26, 20, 20, 28, 25, 25 filas. Se omiten 3 preguntas inutilizables en texto (IV #21, V #18 y V #25) y 4 de VI sin su oración 1 en el PDF (#9, #11, #20, #22).
  const n = (p) => paep.filter((q) => q.parte === p).length;
  assert.deepEqual(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].map(n), [26, 26, 20, 19, 26, 21, 25]);
  assert.equal(paep.length, 163);
  assert.equal(paep.filter((q) => q.pendiente).length, 0, 'no debe quedar nada pendiente de transcribir');
});

test('keys_agree_with_hand_computed_or_unambiguous_answers', () => {
  // Respuestas calculadas a mano o por sentido, por (parte, número impreso en el PDF). Prueban que la clave n-ésima del Anexo 1
  // corresponde a la n-ésima pregunta CON contenido (los números impresos sin contenido no cuentan).
  const calc = {
    I: { 1: 'A', 2: 'A', 3: 'E', 5: 'C', 6: 'C', 7: 'B' },
    III: { 1: 'C', 2: 'D', 3: 'A', 5: 'B', 6: 'A', 7: 'A', 9: 'B', 10: 'B', 11: 'C', 12: 'B', 13: 'C', 14: 'B', 15: 'C', 16: 'D', 18: 'E' },
    IV: { 1: 'D', 2: 'C', 3: 'B', 5: 'B', 6: 'C', 7: 'A', 9: 'B', 10: 'C', 11: 'C', 12: 'A', 13: 'C', 14: 'C', 15: 'C', 16: 'D', 17: 'B', 18: 'E', 19: 'B', 23: 'B', 24: 'E' },
    V: { 4: 'A', 5: 'C', 11: 'E', 13: 'B', 14: 'B' },
    VI: { 1: 'A', 2: 'D', 3: 'A', 4: 'D', 6: 'A' },
    VII: { 3: 'C', 5: 'A', 6: 'E' },
  };
  let n = 0;
  for (const [p, m] of Object.entries(calc)) for (const [e, k] of Object.entries(m)) {
    assert.equal(get(p, Number(e))?.clave, k, `Parte ${p}, pregunta ${e}`);
    n++;
  }
  assert.equal(n, 53);
});

test('key_letter_counts_match_annex_1_table_per_part', () => {
  // Tabla "Secc1..Secc7" del Anexo 1 (A B C D E). Se descuentan las tres omitidas: IV #21 (clave D), V #18 (clave D) y V #25 (clave A), y las cuatro de VI sin su oración 1 en el PDF (#9 y #11 clave E, #20 clave C, #22 clave A).
  const tabla = { I: [7, 4, 5, 5, 5], II: [4, 6, 6, 4, 6], III: [3, 6, 5, 3, 3], IV: [2, 6, 7, 2, 2], V: [3, 5, 5, 5, 8], VI: [5, 8, 2, 4, 2], VII: [6, 5, 4, 5, 5] };
  for (const [p, esperado] of Object.entries(tabla)) {
    const got = 'ABCDE'.split('').map((l) => paep.filter((q) => q.parte === p && q.clave === l).length);
    assert.deepEqual(got, esperado, 'Parte ' + p);
  }
});

test('every_question_valid', () => {
  assert.deepEqual(validateBank(bank, { imageExists: (p) => fs.existsSync(new URL(p, root)) }), []);
});

test('nothing_depends_on_an_image', () => {
  bank.forEach((q) => {
    assert.ok(!q.imagen, q.id + ' todavía usa imagen');
    assert.ok(!/ver imagen|\(pendiente/i.test(q.enunciado + JSON.stringify(q.opciones)), q.id);
  });
  paep.filter((q) => q.figura).forEach((q) => assert.ok(q.figura.length > 40, q.id + ': descripción de figura muy corta'));
  assert.equal(paep.filter((q) => q.figura).length, 4, "figuras descritas: III-10, III-13, IV-9 y IV-13");
});

test('column_comparison_questions_have_exactly_the_four_official_options', () => {
  const qc = paep.filter((q) => /^Columna A:/m.test(q.enunciado));
  assert.ok(qc.length >= 10, 'hay ' + qc.length);
  qc.forEach((q) => assert.deepEqual(Object.keys(q.opciones), ['A', 'B', 'C', 'D'], q.id));
});

test('adapted_keep_provenance_with_printed_number_and_annex_row', () => {
  paep.forEach((q) => assert.match(q.fuente, /EXAMENEXANNI-III\.pdf, Parte [IVX]+, pregunta \d+ del PDF \(n\.º \d+ del Anexo 1\)/, q.id));
});
