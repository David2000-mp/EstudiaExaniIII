// Diagnóstico por temas: armado del examen, clasificación por tema y temas débiles para reforzar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armaDiagnostico } from '../src/engine.js';
import { temasDebiles, resumenDiagnostico, nivelDiagnostico } from '../src/mastery.js';

const mk = (area, tema, n) => Array.from({ length: n }, (_, i) => ({ id: `${area}-${tema}-${i}`, area, tema, clave: 'a' }));
const bank = [...mk('metodologia', 'Variables', 6), ...mk('metodologia', 'Hipótesis', 4), ...mk('matematico', 'Álgebra', 8), ...mk('matematico', 'Poquitas', 1), ...mk('extra', 'PAEP', 9)];
const log = (id, ...ok) => ok.map((correcta, i) => ({ id, correcta, ms: 1, now: i }));

test('diagnostic_takes_n_per_topic_skips_extra_and_topics_with_a_single_question_and_is_repeatable_by_seed', () => {
  const d = armaDiagnostico(bank, {}, 3, 7);
  const ids = Object.values(d.ids).flat();
  assert.deepEqual(Object.keys(d.ids).sort(), ['matematico', 'metodologia'], 'sin práctica extra');
  assert.equal(d.ids.metodologia.length, 6, '3 de Variables + 3 de Hipótesis');
  assert.equal(d.ids.matematico.length, 3, 'Poquitas tiene 1 pregunta: se omite');
  assert.equal(new Set(ids).size, ids.length, 'sin repetidas');
  assert.deepEqual(armaDiagnostico(bank, {}, 3, 7), d, 'misma semilla, mismo examen');
  assert.equal(d.total, 9);
  assert.equal(armaDiagnostico(bank, {}, 10, 1).ids.metodologia.length, 10, 'si hay menos preguntas que n, usa las que hay');
});
test('diagnostic_prefers_questions_the_student_has_not_answered_yet', () => {
  const intentos = Object.fromEntries(mk('metodologia', 'Variables', 6).slice(0, 3).map((q) => [q.id, { aciertos: 1 }]));
  const d = armaDiagnostico(bank, intentos, 3, 3);
  const vars = d.ids.metodologia.filter((id) => id.includes('Variables'));
  assert.equal(vars.length, 3);
  assert.ok(vars.every((id) => !intentos[id]), 'las 3 sin responder van primero');
});
test('topic_level_thresholds_and_summary_sorted_worst_first_counting_blanks_as_wrong', () => {
  assert.equal(nivelDiagnostico(1, 3), 'estudiar'); assert.equal(nivelDiagnostico(2, 3), 'reforzar'); assert.equal(nivelDiagnostico(3, 3), 'bien'); assert.equal(nivelDiagnostico(0, 0), 'sin-datos');
  const qs = [...mk('metodologia', 'Variables', 3), ...mk('matematico', 'Álgebra', 3)];
  const resp = { 'metodologia-Variables-0': 'a', 'metodologia-Variables-1': 'a', 'metodologia-Variables-2': 'a', 'matematico-Álgebra-0': 'a', 'matematico-Álgebra-1': 'b' };   // Álgebra: 1 acierto, 1 error, 1 en blanco
  const r = resumenDiagnostico(qs, resp);
  assert.deepEqual(r.map((x) => [x.tema, x.aciertos, x.total, x.nivel]), [['Álgebra', 1, 3, 'estudiar'], ['Variables', 3, 3, 'bien']]);
});
test('weak_topics_use_the_latest_answers_so_improving_removes_a_topic_and_skip_extra_and_too_few_answers', () => {
  const ids = (area, tema, i) => `${area}-${tema}-${i}`;
  const mal = [].concat(...[0, 1, 2, 3].map((i) => log(ids('metodologia', 'Variables', i), false)));
  const state = { intentos: {}, log: mal.concat(log(ids('extra', 'PAEP', 0), false, false, false), log(ids('matematico', 'Álgebra', 0), false, false)) };
  const d = temasDebiles(state, bank);
  assert.deepEqual(d.map((x) => x.tema), ['Variables'], 'extra y temas con <3 respuestas no cuentan');
  // el alumno mejora: 10 aciertos seguidos → ya no es débil, aunque antes fallara
  const mejora = { intentos: {}, log: mal.concat([...Array(10)].flatMap((_, i) => log(ids('metodologia', 'Variables', i % 6), true).map((e) => ({ ...e, now: 100 + i })))) };
  assert.deepEqual(temasDebiles(mejora, bank), []);
  assert.deepEqual(temasDebiles({ intentos: {}, log: [] }, bank), []);
});

test('el_diagnostico_no_trata_las_practicas_mixtas_como_un_tema', async () => {
  const { readFileSync } = await import('node:fs');
  const { armaDiagnostico } = await import('../src/engine.js');
  const bank = JSON.parse(readFileSync(new URL('../data/preguntas.json', import.meta.url), 'utf8'));
  const { ids } = armaDiagnostico(bank, {}, 3, 1);
  const mixtas = new Set(bank.filter((q) => /^Práctica mixta/.test(q.tema)).map((q) => q.id));
  assert.ok(Object.values(ids).flat().every((id) => !mixtas.has(id)));
});
test('el_banco_no_trae_la_clave_pegada_ni_reactivos_sin_figura_retirados', async () => {
  const { readFileSync } = await import('node:fs');
  const bank = JSON.parse(readFileSync(new URL('../data/preguntas.json', import.meta.url), 'utf8'));
  assert.ok(!bank.some((q) => Object.values(q.opciones).some((o) => /CLAVE DE RESPUESTAS/.test(o))));
  const retiradas = ['sim1-022', 'sim1-024', 'sim2-031', 'sim2-032', 'sim2-037', 'sim3-108', 'bco-red-10', 'bco-red-12', 'bco-red-16', 'bco-red-23', 'bco-red-28', 'bco-mat-05', 'paep-VI-08', 'paep-VI-10', 'paep-VI-19', 'paep-VI-21',
    'sim2-059', 'sim2-085', 'sim2-086', 'bco-mat-10', 'bco-mat-13', 'bco-mat-25', 'bco-mat-28'];
  assert.ok(!bank.some((q) => retiradas.includes(q.id)));
  // restos de otra columna del PDF pegados tras una opción numérica ("5, 2, 6 familia comunal.")
  const pegado = bank.filter((q) => /^paep-VI-/.test(q.id) && Object.values(q.opciones).some((o) => /^\d(, \d)*\s+\S/.test(o)));
  assert.deepEqual(pegado.map((q) => q.id), []);
  // las listas de oraciones numeradas empiezan en 1
  const sin1 = bank.filter((q) => /^(Ordene|Lea) estas /.test(q.enunciado) && /^2\. /m.test(q.enunciado) && !/^1\. /m.test(q.enunciado));
  assert.deepEqual(sin1.map((q) => q.id), []);
});

test('seguimiento_pregunta_mas_solo_donde_hubo_fallos_y_el_riesgo_nunca_es_0_ni_100', async () => {
  const { seguimiento, riesgoFallo } = await import('../src/engine.js');
  const bank = ['a', 'b', 'c'].flatMap((t) => [1, 2, 3, 4, 5].map((n) => ({ id: t + n, area: 'x', tema: t, clave: 'A' })));
  const hechas = bank.filter((q) => /[12]$/.test(q.id));
  const resp = { a1: 'A', a2: 'A', b1: 'B', b2: 'A' };   // «a» perfecto, «b» con un fallo, «c» sin contestar
  const nuevas = seguimiento(bank, hechas, resp, { b3: {} }, (q) => q.tema, 1);
  assert.equal(nuevas.length, 2);
  assert.ok(nuevas.every((q) => q.tema === 'b' && !['b1', 'b2', 'b3'].includes(q.id)), 'solo de «b», sin repetir y primero las no vistas');
  assert.equal(riesgoFallo(2, 2), 0.25);
  assert.equal(riesgoFallo(0, 4), 5 / 6);
});
