import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const rd = (f) => JSON.parse(fs.readFileSync(new URL(f, root), 'utf8'));
const L = rd('data/lecciones.json');
const bank = rd('data/preguntas.json');
const esGuia = (p) => p.fuente.includes('explicaciones_didacticas'); // el resto viene del Maestro (SQLite)
const prof = Object.entries(L).flatMap(([k, l]) => (l.profundizacion || []).filter(esGuia).map((p) => ({ k, ...p })));

test('all_36_topics_of_the_didactic_guide_are_imported_with_their_sections', () => {
  assert.deepEqual(prof.map((p) => p.n).sort((a, b) => a - b), Array.from({ length: 36 }, (_, i) => i + 1));
  const secs = prof.reduce((s, p) => s + p.secciones.length, 0);
  assert.ok(secs >= 174, 'hay ' + secs + ' secciones');
  prof.forEach((p) => p.secciones.forEach((s) => assert.ok(s.titulo && s.texto.length > 30, `${p.n} / ${s.titulo}`)));
});
test('each_topic_lands_in_the_right_lesson', () => {
  const ns = (k) => (L[k]?.profundizacion || []).filter(esGuia).map((p) => p.n).sort((a, b) => a - b);  // el orden de la lista sigue los subtemas
  assert.deepEqual(ns('matematico|Aritmética'), [1, 2, 3]);
  assert.deepEqual(ns('matematico|Álgebra'), [4, 5]);
  assert.deepEqual(ns('matematico|Geometría'), [6]);
  assert.deepEqual(ns('matematico|Trigonometría'), [7]);
  assert.deepEqual(ns('matematico|Cálculo'), [8]);
  assert.deepEqual(ns('matematico|Conjuntos y conteo'), [9, 10]);
  assert.deepEqual(ns('matematico|Probabilidad y estadística'), [11, 12]);
  assert.deepEqual(ns('metodologia|Método'), [13, 14, 15, 16, 17, 18, 19]);  // el orden de la lista ahora sigue los bloques de Profundizar
  assert.deepEqual(ns('redaccion|Gramatical y semántica'), [20, 21, 22, 25]);
  assert.deepEqual(ns('redaccion|Ortográfica'), [23, 24]);
  assert.deepEqual(ns('lectora|Interpretación'), [26, 29]);
  assert.deepEqual(ns('lectora|Identificación de información'), [27, 30]);
  assert.deepEqual(ns('lectora|Evaluación de la forma y el contenido'), [28]);
  assert.deepEqual(ns('ingles|Redacción de reportes y ensayos'), [31, 32, 33, 34, 35]);
  assert.deepEqual(ns('ingles|Leer en busca de información y argumento'), [36]);
});
test('content_is_faithful_to_the_source_and_keeps_the_worked_steps', () => {
  const t1 = prof.find((p) => p.n === 1);
  assert.ok(t1.secciones.some((s) => /Fracciones equivalentes/.test(s.titulo)));
  assert.ok(t1.secciones.some((s) => /Errores frecuentes/.test(s.titulo)), 'falta el bloque Errores frecuentes');
  const txt = t1.secciones.map((s) => s.texto).join('\n');
  assert.ok(/Paso 1\. Busca un divisor común/.test(txt) && txt.includes('18/24 = 3/4'));
  assert.ok(prof.find((p) => p.n === 2).secciones.some((s) => /sucesivos/i.test(s.titulo)));
});
test('provenance_is_labeled_complementary_and_not_official', () => {
  prof.forEach((p) => {
    assert.match(p.fuente, /explicaciones_didacticas/, p.n);
    assert.match(p.fuente, /complementario/i, p.n);
  });
  assert.ok(fs.existsSync(new URL('documents/referencias/CENEVAL_LAB_explicaciones_didacticas.txt', root)));
});
test('english_lessons_have_paep_questions_to_check_them', () => {
  const n = (t) => bank.filter((q) => q.area === 'ingles' && q.tema === t).length;
  assert.ok(n('Redacción de reportes y ensayos') >= 5, 'gramática: ' + n('Redacción de reportes y ensayos'));
  assert.ok(n('Leer en busca de información y argumento') >= 5);
});
test('library_has_the_guide_provenance_and_references_document', () => {
  const bib = rd('data/biblioteca.json');
  const d = bib.find((x) => /explicaciones didácticas/i.test(x.titulo));
  assert.ok(d && d.secciones.length >= 3);
  assert.ok(d.secciones.some((s) => /Aviso final/i.test(s.titulo)));
});

test('auditoría: cada lección de profundización tiene objetivo, previos y «Lo que debes dominar»', () => {
  const lecciones = JSON.parse(fs.readFileSync(new URL('../data/lecciones.json', import.meta.url), 'utf8'));
  const malas = Object.values(lecciones).flatMap((v) => v.profundizacion || [])
    .filter((p) => !p.objetivo || !p.previos || p.secciones.at(-1).titulo !== 'Lo que debes dominar')
    .map((p) => p.titulo);
  assert.deepEqual(malas, []);
});
