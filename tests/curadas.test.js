// Mazo curado de Anki: 10 tarjetas por tema (3 teoría, 3 tips, 4 problemas del banco) con contexto y «por qué», más todas las fórmulas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { toAnkiTxt } from '../src/anki.js';

const load = (n) => JSON.parse(fs.readFileSync(new URL(`../data/${n}.json`, import.meta.url), 'utf8'));
const tarjetas = load('tarjetas'), banco = load('preguntas'), lecciones = load('lecciones');
const curadas = tarjetas.filter((c) => c.curada), temas = Object.keys(lecciones);

test('every_topic_has_a_curated_deck_of_10_cards_split_3_theory_3_tips_4_problems', () => {
  assert.equal(temas.length, 23);
  for (const k of temas) {
    const [area, tema] = k.split('|');
    const mazo = curadas.filter((c) => c.area === area && c.tema === tema && c.tipo !== 'formula');
    const n = (t) => mazo.filter((c) => c.tipo === t).length;
    assert.deepEqual([mazo.length, n('teoria'), n('tip'), n('problema')], [10, 3, 3, 4], k);
  }
});

test('curated_cards_have_context_answer_and_a_real_explanation', () => {
  for (const c of curadas) {
    assert.ok(c.contexto && c.contexto.includes(c.tema), c.id + ' sin contexto');
    assert.ok(c.frente.length > 10 && c.reverso.length > 0, c.id);
    assert.ok(c.explicacion && c.explicacion.length >= 20, c.id + ' sin explicación');
    assert.ok(!/Sin explicación/.test(c.explicacion), c.id);
  }
  assert.equal(new Set(tarjetas.map((c) => c.id)).size, tarjetas.length, 'ids únicos');
});

test('problem_cards_come_from_the_bank_with_the_right_key_and_never_repeat_a_question', () => {
  const porId = new Map(banco.map((q) => [q.id, q]));
  const vistos = new Set();
  for (const c of curadas.filter((x) => x.tipo === 'problema')) {
    const q = porId.get(c.pregunta);
    assert.ok(q, c.id + ' apunta a una pregunta que no existe');
    assert.ok(c.reverso.startsWith(`Respuesta: ${q.clave})`), c.id + ' clave distinta a la del banco');
    assert.ok(c.frente.includes(q.enunciado.trim()) && Object.keys(q.opciones).every((l) => c.frente.includes(l + ') ')), c.id);
    assert.ok(!vistos.has(q.id), 'pregunta repetida ' + q.id);
    vistos.add(q.id);
  }
});

test('all_90_verified_formulas_plus_the_complementary_ones_are_cards', () => {
  const f = curadas.filter((c) => c.tipo === 'formula');
  assert.ok(f.filter((c) => c.id.startsWith('form-F_')).length === 90, 'las 90 fórmulas verificadas del Maestro');
  assert.ok(f.length >= 100 && f.every((c) => c.reverso && c.subtema), 'cada fórmula con su expresión');
  for (const t of ['Aritmética', 'Álgebra', 'Geometría', 'Trigonometría', 'Geometría analítica y funciones', 'Cálculo', 'Conjuntos y conteo', 'Probabilidad y estadística'])
    assert.ok(f.some((c) => c.tema === t), 'fórmulas de ' + t);
  assert.ok(f.some((c) => /sen²θ \+ cos²θ = 1/.test(c.reverso)) && f.some((c) => /Teorema de Pitágoras/.test(c.subtema)));
});

test('anki_export_adds_context_line_why_label_and_card_type_tag', () => {
  const c = curadas.find((x) => x.tipo === 'problema');
  const fila = toAnkiTxt([c], { tipo: 'qa', incluirExplicacion: true }).split('\n').filter((l) => l && !l.startsWith('#'))[0].split('\t');
  assert.ok(fila[0].startsWith('<small><i>') && fila[0].includes(c.contexto.split(' › ')[0]), 'línea de contexto al inicio del frente');
  assert.ok(fila[1].includes('<b>Por qué:</b>'), 'etiqueta Por qué');
  assert.ok(fila[2].includes('Tipo_problema'), 'etiqueta de tipo');
  const sin = toAnkiTxt([c], { tipo: 'qa', incluirExplicacion: false });
  assert.ok(!sin.includes('Por qué'), 'sin explicación no hay etiqueta');
});

test('metodo_has_no_duplicate_lessons_and_every_deep_dive_lesson_belongs_to_a_block', () => {
  const prof = lecciones['metodologia|Método'].profundizacion, tit = prof.map((p) => p.titulo);
  assert.equal(new Set(tit).size, tit.length);
  assert.ok(prof.every((p) => ['Diseño y ética', 'Muestra', 'Instrumentos', 'Análisis'].includes(p.grupo)), 'cada lección tiene su bloque');
  for (const viejo of ['Tipos de muestreo', 'Población, muestra y técnicas de muestreo', 'Tipos de validez y confiabilidad', 'Experimental, cuasiexperimental y no experimental']) assert.ok(!tit.includes(viejo), viejo);
  assert.ok(banco.filter((q) => q.leccion).every((q) => Object.values(lecciones).some((l) => (l.profundizacion || []).some((p) => p.titulo === q.leccion))), 'toda etiqueta apunta a una lección existente');
});

test('old_cards_get_a_lesson_of_their_own_tema_and_most_cards_belong_to_one', () => {
  const tit = (c) => new Set((lecciones[c.area + '|' + c.tema]?.profundizacion || []).map((p) => p.titulo));
  const conL = tarjetas.filter((c) => lecciones[c.area + '|' + c.tema]);
  for (const c of conL.filter((x) => x.leccion)) assert.ok(tit(c).has(c.leccion), `${c.id}: «${c.leccion}» no es lección de ${c.tema}`);
  const ubicadas = conL.filter((c) => c.leccion || tit(c).has(c.subtema)).length;
  assert.ok(ubicadas / conL.length > 0.7, `solo ${ubicadas} de ${conL.length} tarjetas tienen lección`);
});

test('every_tema_with_many_lessons_is_organised_in_subtemas_like_the_map', () => {
  for (const [k, v] of Object.entries(lecciones)) if (v.profundizacion.length >= 4) assert.ok(v.profundizacion.every((p) => p.grupo), k + ' sin subtemas');
});
