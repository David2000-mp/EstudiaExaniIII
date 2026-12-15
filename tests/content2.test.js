import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateBank } from '../src/schema.js';

const root = new URL('../', import.meta.url);
const rd = (f) => JSON.parse(fs.readFileSync(new URL(f, root), 'utf8'));
const bank = rd('data/preguntas.json');
const L = rd('data/lecciones.json');
const cards = rd('data/tarjetas.json');

const RED = ['Comunicativa', 'Gramatical y semántica', 'Ortográfica'];
const MAT = ['Aritmética', 'Álgebra', 'Geometría', 'Trigonometría', 'Geometría analítica y funciones', 'Cálculo', 'Conjuntos y conteo', 'Probabilidad y estadística'];

test('redaccion_and_matematicas_have_lessons_with_sources', () => {
  for (const [area, temas] of [['redaccion', RED], ['matematico', MAT]]) for (const t of temas) {
    const l = L[`${area}|${t}`];
    assert.ok(l && l.secciones.length >= 1, `${area}|${t}`);
    l.secciones.forEach((s) => { assert.ok(s.titulo && s.texto.length > 80 && s.fuente, `${t} / ${s.titulo}`); });
  }
  assert.ok(RED.every((t) => L[`redaccion|${t}`].secciones.length >= 3 || t === 'Ortográfica'));
});
test('lessons_never_overwrite_metodologia', () => {
  assert.ok(Object.keys(L).filter((k) => k.startsWith('metodologia|')).length >= 5);
  assert.ok(cards.filter((c) => c.area === 'metodologia').length >= 90);
});
test('at_least_10_well_formed_cards_per_new_lesson', () => {
  for (const [area, temas] of [['redaccion', RED], ['matematico', MAT]]) for (const t of temas) {
    const c = cards.filter((x) => x.area === area && x.tema === t);
    assert.ok(c.length >= 10, `${t}: ${c.length}`);
    c.forEach((x) => { assert.ok(x.frente && x.reverso, x.id); if (!x.curada) assert.equal(x.origen, 'generada'); /* las curadas de problema conservan el origen de su pregunta */ if (x.cloze) assert.match(x.cloze, /\{\{c\d::.+\}\}/, x.id); });
  }
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length, 'ids de tarjeta repetidos');
});
test('redaccion_questions_are_split_across_the_three_official_temas', () => {
  for (const t of RED) assert.ok(bank.filter((q) => q.area === 'redaccion' && q.tema === t).length >= 4, t);
});
test('every_math_lesson_has_at_least_5_questions_to_check_it', () => {
  for (const t of MAT) assert.ok(bank.filter((q) => q.area === 'matematico' && q.tema === t).length >= 5, t);
});
test('natural_sciences_are_not_counted_as_pensamiento_matematico', () => {
  const ciencias = bank.filter((q) => q.tema === 'Ciencias naturales (PAEP)');
  assert.ok(ciencias.length >= 8);
  ciencias.forEach((q) => assert.equal(q.area, 'extra', q.id));
});
test('generated_math_questions_are_valid_and_balanced', () => {
  const g = bank.filter((q) => q.id.startsWith('mat-'));
  assert.ok(g.length >= 25);
  g.forEach((q) => assert.equal(q.origen, 'generada'));
  ['A', 'B', 'C', 'D'].forEach((l) => assert.ok(g.filter((q) => q.clave === l).length / g.length < 0.35, l));
  assert.deepEqual(validateBank(bank, { imageExists: (p) => fs.existsSync(new URL(p, root)) }), []);
});
