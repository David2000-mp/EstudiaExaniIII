import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateBank } from '../src/schema.js';

const root = new URL('../', import.meta.url);
const rd = (f) => JSON.parse(fs.readFileSync(new URL(f, root), 'utf8'));
const bank = rd('data/preguntas.json');
const L = rd('data/lecciones.json');
const cards = rd('data/tarjetas.json');
const lec = bank.filter((q) => q.id.startsWith('lec-'));
const TEMAS = ['Identificación de información', 'Interpretación', 'Evaluación de la forma y el contenido'];

test('transversal_pdf_questions_are_imported_as_generated_with_passages_and_no_official_claim', () => {
  assert.ok(lec.length >= 20, 'hay ' + lec.length);
  lec.forEach((q) => {
    assert.equal(q.origen, 'generada', q.id);
    assert.equal(q.area, 'lectora', q.id);
    assert.ok(q.contexto && q.contexto.length > 1500, q.id + ' sin texto de lectura');
    assert.deepEqual(Object.keys(q.opciones), ['A', 'B', 'C'], q.id);
    assert.match(q.fuente, /Sección Transversal\.pdf.*clave propuesta/, q.id);
  });
  assert.equal(new Set(lec.map((q) => q.contexto.slice(0, 60))).size, 6, 'deben ser los 6 textos del PDF');
});
test('ambiguous_questions_are_left_out_not_guessed', () => {
  const nums = lec.map((q) => Number(q.id.slice(4)));
  [2, 3, 4, 7, 8, 12, 27, 29, 30, 31].forEach((n) => assert.ok(!nums.includes(n), 'pregunta ' + n + ' es ambigua o depende de figuras'));
});
test('each_official_lectora_tema_has_a_lesson_with_sources_and_enough_questions', () => {
  for (const t of TEMAS) {
    const l = L['lectora|' + t];
    assert.ok(l && l.secciones.length >= 3, t);
    l.secciones.forEach((s) => assert.ok(s.titulo && s.texto.length > 100 && s.fuente, t + ' / ' + s.titulo));
    assert.ok(bank.filter((q) => q.area === 'lectora' && q.tema === t).length >= 5, 'preguntas de ' + t);
  }
});
test('vocabulary_lesson_exists_for_the_paep_vocabulary_questions', () => {
  const l = L['extra|Vocabulario'];
  assert.ok(l && l.secciones.length >= 3);
  assert.ok(bank.filter((q) => q.area === 'extra' && q.tema === 'Vocabulario').length >= 10);
});
test('at_least_10_cards_per_lectora_tema_and_vocabulary', () => {
  for (const [a, t] of [...TEMAS.map((x) => ['lectora', x]), ['extra', 'Vocabulario']]) {
    const c = cards.filter((x) => x.area === a && x.tema === t);
    assert.ok(c.length >= 10, `${t}: ${c.length}`);
    c.forEach((x) => { assert.ok(x.frente && x.reverso, x.id); if (x.cloze) assert.match(x.cloze, /\{\{c\d::.+\}\}/, x.id); });
  }
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
});
test('earlier_areas_are_untouched_and_bank_is_valid', () => {
  assert.ok(Object.keys(L).filter((k) => k.startsWith('metodologia|')).length >= 5);
  assert.ok(Object.keys(L).filter((k) => k.startsWith('matematico|')).length >= 8);
  assert.deepEqual(validateBank(bank, { imageExists: (p) => fs.existsSync(new URL(p, root)) }), []);
});

test('reading_passages_do_not_start_with_the_pdf_page_header', () => {
  lec.forEach((q) => assert.ok(!/^COMPRENSIÓN LECTORA/.test(q.contexto), q.id));
});

test('official_story_questions_carry_the_full_story_text_not_a_pointer_to_a_pdf', () => {
  const of = bank.filter((q) => ['of-lec-01', 'of-lec-02', 'of-lec-03'].includes(q.id));
  assert.equal(of.length, 3);
  of.forEach((q) => {
    assert.ok(q.contexto.length > 3000, q.id + ': el relato debe ir completo');
    assert.ok(q.contexto.includes('Su entusiasmo por el circo') && q.contexto.includes('pobre diablo'), q.id);
    assert.ok(!/Ábrelo en|documents\/referencias/.test(q.contexto), q.id + ' aún remite al PDF');
  });
});
test('no_question_context_tells_the_student_to_open_a_file', () => {
  bank.filter((q) => q.contexto).forEach((q) => assert.ok(!/Ábrelo en|documents\/referencias/.test(q.contexto), q.id));
});
