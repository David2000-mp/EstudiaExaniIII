import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateBank } from '../src/schema.js';
import { buildExam, OFFICIAL_BLUEPRINT } from '../src/engine.js';

const root = new URL('../', import.meta.url);
const bank = JSON.parse(fs.readFileSync(new URL('data/preguntas.json', root), 'utf8'));
const sim = bank.filter((q) => /^sim[12]-/.test(q.id));

test('simulacro_2026_practices_1_and_2_are_imported_as_unofficial_material_with_provenance', () => {
  assert.ok(sim.length >= 150, 'hay ' + sim.length);
  sim.forEach((q) => {
    assert.equal(q.origen, 'material', q.id);
    assert.deepEqual(Object.keys(q.opciones), ['A', 'B', 'C', 'D'], q.id);
    assert.match(q.fuente, /EXANI-III-2026simuladoryreactivos\.pdf, práctica [12], pregunta \d+/, q.id);
    assert.ok(!/\b(figura|gráfic[ao]|cuadro|tabla|dados?|imagen)\b/i.test(q.enunciado), q.id + ' depende de un recurso visual');
    Object.values(q.opciones).forEach((o) => assert.ok(o.length < 220 && !/\s\d{2,3}$/.test(o.replace(/[$%,.\d]+$/, '')) || /^\$?[\d,. ]+%?$/.test(o), q.id + ' opción con ruido: ' + o.slice(-30)));
  });
  assert.deepEqual(validateBank(bank, { imageExists: () => false }), []);
});
test('keys_of_the_imported_practices_match_hand_checked_answers', () => {
  const k = (id) => bank.find((q) => q.id === id)?.clave;
  assert.equal(k('sim1-001'), 'A'); // 6 es 24 % de 25; 40 % de 25 = 10
  assert.equal(k('sim1-002'), 'B'); // 900 páginas / 150 errores = 6
  assert.equal(k('sim1-003'), 'C'); // promedio 48 con uno de 30: el otro es 66
  assert.equal(k('sim1-039'), 'C'); // 32, 33, 37, 46, 62 → +1, +4, +9, +16 → 87
  assert.equal(k('sim1-111'), 'B'); // «existe relación entre…» es hipótesis correlacional
  assert.equal(k('sim1-112'), 'C');
});
test('language_and_english_blocks_fill_the_gaps_in_the_simulacro', () => {
  const n = (a) => bank.filter((q) => q.area === a).length;
  assert.ok(n('redaccion') >= 58, 'redacción: ' + n('redaccion'));
  assert.ok(n('ingles') >= 85, 'inglés: ' + n('ingles'));
  assert.deepEqual(buildExam(bank, OFFICIAL_BLUEPRINT, 1).faltantes, {}, 'el simulacro oficial debe poder armarse completo');
});
test('imported_questions_have_unique_ids_and_no_alien_project_management_content', () => {
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length);
  sim.forEach((q) => assert.ok(!/cronograma|PMI|project manager|gerente de proyecto/i.test(q.enunciado), q.id));
});

test('questions_that_cite_a_text_always_carry_that_text', () => {
  const cita = /\b(the text|the passage|the author|the writer|según el texto|de acuerdo con el texto|el autor|texto anterior|en el texto)\b/i;
  const sinTexto = sim.filter((q) => cita.test(q.enunciado) && q.enunciado.length < 300 && !(q.contexto && q.contexto.length > 400));
  assert.deepEqual(sinTexto.map((q) => q.id), [], 'preguntas que citan un texto que no está en la app');
  const lecturaIngles = sim.filter((q) => q.area === 'ingles' && q.tema === 'Leer en busca de información y argumento');
  assert.ok(lecturaIngles.length >= 20 && lecturaIngles.every((q) => (q.contexto && q.contexto.length > 400) || q.enunciado.length > 400));
});
