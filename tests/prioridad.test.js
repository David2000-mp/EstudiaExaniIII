import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ordenEstudio, pesoTema, queHacerHoy } from '../src/mastery.js';

const temas = [['metodologia', 'Paradigmas de la investigación'], ['lectora', 'Interpretación'], ['redaccion', 'Comunicativa'],
  ['matematico', 'Aritmética'], ['matematico', 'Álgebra'], ['ingles', 'Leer']];
const bank = temas.flatMap(([area, tema]) => [1, 2, 3, 4, 5].map((i) => ({ id: `${tema}-${i}`, area, tema })));
const state = (marcas) => ({ intentos: {}, log: Object.entries(marcas).flatMap(([tema, ok]) => [...ok].map((c, i) => ({ id: `${tema}-${i + 1}`, correcta: c === '1', now: 0, ms: 0 }))) });
const nombres = (s, enCurso) => ordenEstudio(s, bank, temas, enCurso).map((f) => f.tema);

test('weak_heavy_topics_go_first_and_english_last', () => {
  const s = state({ 'Paradigmas de la investigación': '111', 'Interpretación': '111', Comunicativa: '000', 'Aritmética': '000', 'Álgebra': '000', Leer: '000' });
  assert.deepEqual(nombres(s), ['Comunicativa', 'Aritmética', 'Álgebra', 'Interpretación', 'Paradigmas de la investigación', 'Leer']);
});

test('inside_an_area_the_weak_prerequisite_keeps_its_place_in_the_route', () => {
  const s = state({ 'Aritmética': '010', 'Álgebra': '000' });
  const o = nombres(s);
  assert.ok(o.indexOf('Aritmética') < o.indexOf('Álgebra'));
});

test('a_half_learned_prerequisite_is_not_pushed_behind_untouched_topics', () => {
  const o = nombres(state({ 'Aritmética': '11100' }));
  assert.ok(o.indexOf('Aritmética') < o.indexOf('Álgebra'), o.join());
});

test('the_topic_in_progress_stays_first_until_mastered', () => {
  assert.equal(nombres(state({ Comunicativa: '000' }), 'matematico|Aritmética')[0], 'Aritmética');
  assert.notEqual(nombres(state({ Comunicativa: '000' }), 'matematico|Álgebra')[0], 'Álgebra', 'no brinca Aritmética, que va antes');
  assert.equal(nombres(state({ 'Aritmética': '11111', Comunicativa: '000' }), 'matematico|Álgebra')[0], 'Álgebra');
  assert.notEqual(nombres(state({ 'Álgebra': '11111', Comunicativa: '000' }), 'matematico|Álgebra')[0], 'Álgebra');
});

test('today_follows_the_priority_and_weights_follow_the_exam', () => {
  const s = state({ 'Paradigmas de la investigación': '111', Comunicativa: '000' });
  assert.equal(queHacerHoy(s, bank, temas, 0).tema, ordenEstudio(s, bank, temas)[0].tema);
  assert.equal(pesoTema('metodologia', 'Paradigmas de la investigación', 5), 5);
  assert.equal(pesoTema('ingles', 'Leer', 2), 0);
});

test('sync_merges_diagnostic_parts_and_current_topic', async () => {
  const { unirSnapshots } = await import('../src/sync.js');
  const a = { diagPartes: { lectora: 10 }, temaEnCurso: { k: 'lectora|Interpretación', t: 5 } };
  const b = { diagPartes: { redaccion: 20 }, temaEnCurso: { k: null, t: 8 } };
  const m = unirSnapshots(a, b);
  assert.deepEqual(m.diagPartes, { lectora: 10, redaccion: 20 });
  assert.deepEqual(m.temaEnCurso, { k: null, t: 8 });
  // «Repetir diagnóstico» en un dispositivo no debe revivir las partes viejas del otro
  assert.deepEqual(unirSnapshots({ diagPartes: { _reinicio: 15 } }, m).diagPartes, { redaccion: 20, _reinicio: 15 });
  // datos de la versión anterior, sin estos campos
  assert.deepEqual(unirSnapshots({}, {}).diagPartes, {});
});
