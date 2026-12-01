import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toAnkiTxt } from '../src/anki.js';

const card = (o) => ({ id: 'c', area: 'metodologia', tema: 'Hipótesis', frente: '¿Qué es?', reverso: 'Algo',
  dificultad: 'basica', tags: [], origen: 'generada', ...o });
const lines = (t) => t.split('\n');
const rows = (t) => lines(t).filter((l) => l && !l.startsWith('#'));

test('header_has_separator_html_tags_lines', () => {
  const h = lines(toAnkiTxt([card({})], { tipo: 'qa' })).filter((l) => l.startsWith('#'));
  assert.ok(h.includes('#separator:tab'));
  assert.ok(h.includes('#html:true'));
  assert.ok(h.includes('#tags column:3'));
  assert.ok(h.includes('#notetype:Basic'));
});
test('escapes_tab_newline_and_html', () => {
  const t = toAnkiTxt([card({ frente: 'a\tb <i>x</i> & "é"', reverso: 'l1\nl2' })], { tipo: 'qa' });
  const row = rows(t)[0];
  assert.equal(row.split('\t').length, 3);
  assert.ok(row.includes('&lt;i&gt;x&lt;/i&gt; &amp; "é"'));
  assert.ok(row.includes('l1<br>l2'));
});
test('respects_cantidad', () => {
  const cs = Array.from({ length: 12 }, (_, i) => card({ id: 'c' + i }));
  assert.equal(rows(toAnkiTxt(cs, { tipo: 'qa', cantidad: 10 })).length, 10);
});
test('cloze_format_uses_double_braces', () => {
  const t = toAnkiTxt([card({ cloze: 'La {{c1::hipótesis}} es tentativa' })], { tipo: 'cloze' });
  assert.ok(t.includes('#notetype:Cloze'));
  assert.ok(t.includes('La {{c1::hipótesis}} es tentativa'));
});
test('mixto_has_notetype_column', () => {
  const t = toAnkiTxt([card({}), card({ id: 'd', cloze: 'x {{c1::y}}' })], { tipo: 'mixto' });
  assert.ok(t.includes('#notetype column:1'));
  assert.ok(t.includes('#tags column:4'));
  assert.deepEqual(rows(t).map((r) => r.split('\t')[0]), ['Basic', 'Cloze']);
});
test('progressive_orders_basic_to_advanced', () => {
  const cs = ['avanzada', 'basica', 'intermedia'].map((d) => card({ id: d, frente: d, dificultad: d }));
  const r = rows(toAnkiTxt(cs, { tipo: 'qa', dificultad: 'progresiva' }));
  assert.deepEqual(r.map((x) => x.split('\t')[0]), ['basica', 'intermedia', 'avanzada']);
});
test('tags_distinguish_official_vs_notes', () => {
  const t = toAnkiTxt([card({ origen: 'oficial' }), card({ id: 'z' })], { tipo: 'qa' });
  const tags = rows(t).map((l) => l.split('\t')[2]);
  assert.match(tags[0], /Fuente_guia_oficial/); assert.match(tags[1], /Fuente_apuntes/);
  assert.match(tags[0], /EXANI-III/); assert.match(tags[0], /Nivel_basica/); assert.match(tags[0], /Hipótesis/);
  const spaced = toAnkiTxt([card({ tema: 'Variables independientes' })], { tipo: 'qa' });
  assert.match(rows(spaced)[0].split('\t')[2], /Variables_independientes/); // un tag nunca lleva espacios
});
test('includes_explanation_only_when_asked', () => {
  const c = card({ explicacion: 'por esto' });
  assert.ok(!toAnkiTxt([c], { tipo: 'qa' }).includes('por esto'));
  assert.ok(toAnkiTxt([c], { tipo: 'qa', incluirExplicacion: true }).includes('por esto'));
});
