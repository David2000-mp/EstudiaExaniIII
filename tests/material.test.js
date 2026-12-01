import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateBank, ORIGENES } from '../src/schema.js';

const root = new URL('../', import.meta.url);
const bank = JSON.parse(fs.readFileSync(new URL('data/preguntas.json', root), 'utf8'));
const temario = JSON.parse(fs.readFileSync(new URL('data/temario.json', root), 'utf8'));
const mi = bank.filter((q) => q.id.startsWith('mi60-'));

test('origen_material_is_allowed', () => assert.ok(ORIGENES.includes('material')));
test('mi60_has_60_questions_with_3_options_key_and_explanation', () => {
  assert.equal(mi.length, 60);
  mi.forEach((q) => {
    assert.deepEqual(Object.keys(q.opciones), ['A', 'B', 'C'], q.id);
    assert.ok(['A', 'B', 'C'].includes(q.clave), q.id);
    assert.ok(q.explicacion.length > 20, q.id);
    assert.equal(q.origen, 'material', q.id);
    assert.match(q.fuente, /Metodos_Investigacion_60_Preguntas\.pdf.*reactivo/, q.id);
  });
});
test('mi60_topics_exist_in_official_temario_and_bank_is_valid', () => {
  const temas = temario.find((a) => a.area === 'metodologia').subareas.flatMap((s) => s.temas);
  mi.forEach((q) => assert.ok(temas.includes(q.tema), q.id + ' ' + q.tema));
  assert.deepEqual(validateBank(bank, { imageExists: (p) => fs.existsSync(new URL(p, root)) }), []);
});
test('mi60_block_counts_match_the_index', () => {
  const n = (a, b) => mi.filter((q) => { const k = Number(q.id.slice(5)); return k >= a && k <= b; }).length;
  assert.deepEqual([n(1, 8), n(9, 18), n(19, 24), n(25, 30), n(31, 38), n(39, 46), n(47, 50), n(51, 54), n(55, 58), n(59, 60)], [8, 10, 6, 6, 8, 8, 4, 4, 4, 2]);
});

test('mi60_correct_answer_is_not_always_the_same_letter', () => {
  // El PDF original tiene la clave en "b" 58 de 60 veces; la app reordena las opciones para no enseñar ese patrón.
  ['A', 'B', 'C'].forEach((l) => assert.ok(mi.filter((q) => q.clave === l).length <= 27, 'letra ' + l));
});
test('mi60_explanations_keep_pointing_at_the_right_options_after_reordering', () => {
  const q = bank.find((x) => x.id === 'mi60-02');
  const letraDe = (txt) => Object.entries(q.opciones).find(([, t]) => t.toLowerCase().includes(txt))[0];
  const m = q.explicacion.match(/opción ([ABC]) corresponde al constructivismo/);
  assert.ok(m, q.explicacion);
  assert.equal(m[1], letraDe('subjetivamente'));
  assert.equal(q.opciones[q.clave].toLowerCase().includes('objetiva'), true);
});
