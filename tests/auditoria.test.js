// Regresiones de la auditoría.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dueQuestions } from '../src/srs.js';
import { queHacerHoy, avanceSemanal, comparaExamen, topicMastery, fijaAprobados, subtemasVistos, porRepasar, UN_SOLO_EXAMEN } from '../src/mastery.js';

test('questions_removed_from_the_bank_never_block_today', () => {
  const state = { intentos: { retirada: { errores: 1, proximoRepaso: 1 } }, log: [] };
  assert.deepEqual(dueQuestions(state, 2), ['retirada']);
  assert.deepEqual(dueQuestions(state, 2, [{ id: 'otra' }]), []);
  assert.notEqual(queHacerHoy(state, [], [], 2).tipo, 'repaso');
});

import fs from 'node:fs';
test('no_two_lessons_of_a_topic_share_a_title', () => {
  const L = JSON.parse(fs.readFileSync(new URL('../data/lecciones.json', import.meta.url)));
  for (const [k, v] of Object.entries(L)) { const t = (v.profundizacion || []).map((p) => p.titulo); assert.equal(new Set(t).size, t.length, k); }
});

import { unirSnapshots } from '../src/sync.js';
test('the_latest_exam_date_wins_on_any_device', () => {
  const vieja = { fechaExamen: '2027-05-01', fechaExamenTs: 1 }, nueva = { fechaExamen: '2027-06-15', fechaExamenTs: 2 };
  assert.equal(unirSnapshots(vieja, nueva).fechaExamen, '2027-06-15');
  assert.equal(unirSnapshots(nueva, vieja).fechaExamen, '2027-06-15');
  assert.equal(unirSnapshots(vieja, { fechaExamen: '', fechaExamenTs: 3 }).fechaExamen, '');
});

test('weekly_progress_needs_enough_distinct_questions_and_ignores_repeats', () => {
  const DIA = 86400000, now = 30 * DIA;
  const bank = Array.from({ length: 10 }, (_, i) => ({ id: 'q' + i, area: 'matematico' }));
  const log = bank.flatMap((q, i) => [{ id: q.id, correcta: i < 5, now: now - 8 * DIA }, { id: q.id, correcta: i < 8, now: now - DIA }]);
  assert.deepEqual(avanceSemanal({ log }, bank, now), [{ area: 'matematico', antes: 0.5, ahora: 0.8, nAntes: 10, nAhora: 10 }]);
  const repetida = Array(10).fill({ id: 'q0', correcta: true, now: now - DIA });
  assert.deepEqual(avanceSemanal({ log: [...log.filter((e) => e.now < now - 7 * DIA), ...repetida] }, bank, now), []);
});

test('a_topic_is_mastered_only_when_approved_even_with_old_answers', () => {
  const bank = Array.from({ length: 5 }, (_, i) => ({ id: 'q' + i, area: 'a', tema: 't' }));
  const log = { log: bank.map((q) => ({ id: q.id, correcta: true, now: 1 })) };
  fijaAprobados(new Set());
  assert.equal(topicMastery(log, bank, 'a', 't').estado, 'en-progreso');
  fijaAprobados(new Set(['a|t']));
  assert.equal(topicMastery(log, bank, 'a', 't').estado, 'dominado');
  fijaAprobados(null);
});

test('a_subtopic_is_seen_only_with_4_of_5_answers_from_exams_and_is_not_lost_later', () => {
  const bank = Array.from({ length: 12 }, (_, i) => ({ id: 'q' + i, area: 'a', tema: 't', leccion: i < 6 ? 'uno' : 'dos', clave: 'A' }));
  const examen = (fecha, resp) => ({ fecha, resp });
  const resp = (ids, l) => Object.fromEntries(ids.map((i) => ['q' + i, l]));
  // 4 preguntas de «uno» no bastan; «dos» no salió en el examen.
  assert.deepEqual([...subtemasVistos([examen(1, resp([0, 1, 2, 3], 'A'))], [], bank).keys()], []);
  // Otro examen completa la quinta: 4 bien de 5.
  const hist = [examen(1, resp([0, 1, 2, 3], 'A')), examen(2, resp([4], 'B'))];
  assert.deepEqual([...subtemasVistos(hist, [], bank).keys()], ['a|uno']);
  // Práctica con ayuda no cuenta; un examen sin ayuda («ex») sí.
  const practica = [6, 7, 8, 9, 10].map((i) => ({ id: 'q' + i, correcta: true, now: 3 }));
  assert.equal(subtemasVistos(hist, practica, bank).has('a|dos'), false);
  assert.equal(subtemasVistos(hist, practica.map((e) => ({ ...e, ex: true })), bank).has('a|dos'), true);
  // Fallarlo después no lo quita.
  assert.equal(subtemasVistos([...hist, examen(4, resp([0, 1, 2, 3, 5], 'B'))], [], bank).has('a|uno'), true);
  // La misma pregunta repetida cuenta una vez.
  assert.equal(subtemasVistos([1, 2, 3, 4, 5].map((f) => examen(f, resp([0], 'A'))), [], bank).size, 0);
});

test('an_exam_is_compared_only_with_the_previous_one_of_the_same_kind', () => {
  const tema = (fecha, t, aciertos) => ({ fecha, tema: { area: 'a', tema: t }, resultado: { porArea: { a: { aciertos, total: 20 } }, global: { aciertos, total: 20 } } });
  const c = comparaExamen([tema(1, 't', 10), tema(2, 't', 14), tema(3, 'otro', 20)], tema(4, 't', 17), () => null);
  assert.deepEqual(c.antes, { fecha: 2, aciertos: 14, total: 20 });
  assert.deepEqual(c.ahora, { aciertos: 17, total: 20 });
  const final = (fecha, ronda, temas) => ({ fecha, ronda, final: {}, temas });
  const dos = comparaExamen([final(1, 1, { 'a|x': { aciertos: 1, total: 4 } })], final(2, 2, { 'a|x': { aciertos: 4, total: 4 } }), () => null);
  assert.equal(dos.antes, null);
  assert.equal(dos.temas[0].tema, 'x');
});

test('since_the_single_exam_only_the_topic_exam_marks_and_old_marks_stay', () => {
  const bank = Array.from({ length: 12 }, (_, i) => ({ id: 'q' + i, area: 'ingles', tema: 't', leccion: i < 6 ? 'uno' : 'dos', clave: 'A' }));
  const resp = Object.fromEntries([0, 1, 2, 3, 4].map((i) => ['q' + i, 'A']));
  const luego = UN_SOLO_EXAMEN + 1;
  // Lo demostrado antes del cambio se conserva; después, otros exámenes ya no marcan.
  assert.deepEqual([...subtemasVistos([{ fecha: 1, resp }], [], bank).keys()], ['ingles|uno']);
  assert.deepEqual([...subtemasVistos([{ fecha: luego, resp }], [], bank).keys()], []);
  // El examen del tema aprobado marca las lecciones de ese tema (no otras), también en inglés, que no suma al global.
  const lecciones = { 'ingles|t': { profundizacion: [{ titulo: 'uno' }, { titulo: 'dos' }] } };
  const examen = (aciertos) => ({ fecha: luego, resp: {}, tema: { area: 'ingles', tema: 't' }, resultado: { porArea: { ingles: { aciertos, total: 20 } }, global: { aciertos: 0, total: 0 } } });
  assert.deepEqual([...subtemasVistos([examen(16)], [], bank, lecciones).keys()].sort(), ['ingles|dos', 'ingles|uno']);
  assert.equal(subtemasVistos([examen(15)], [], bank, lecciones).size, 0);
  assert.equal(subtemasVistos([{ ...examen(20), tema: { area: 'ingles', tema: 't', diag: true } }], [], bank, lecciones).size, 0);
});

test('a_topic_diagnostic_marks_a_subtopic_with_3_of_3_or_at_most_one_miss_in_5', () => {
  const bank = Array.from({ length: 12 }, (_, i) => ({ id: 'q' + i, area: 'a', tema: 't', leccion: i < 6 ? 'uno' : 'dos', clave: 'A' }));
  const diag = (n, malas, marca = true) => ({ fecha: UN_SOLO_EXAMEN + 1, tema: { area: 'a', tema: 't', diag: true, marca, ids: bank.slice(0, n).map((q) => q.id) },
    resp: Object.fromEntries(bank.slice(0, n).map((q, i) => [q.id, i < malas ? 'B' : 'A'])) });
  const vistos = (v) => [...subtemasVistos([v], [], bank).keys()];
  assert.deepEqual(vistos(diag(3, 0)), ['a|uno']);
  assert.deepEqual(vistos(diag(2, 0)), [], 'dos preguntas son muy pocas');
  assert.deepEqual(vistos(diag(3, 1)), []);
  assert.deepEqual(vistos(diag(5, 1)), ['a|uno']);
  assert.deepEqual(vistos(diag(6, 2)), []);
  assert.deepEqual(vistos(diag(5, 1, false)), [], 'los diagnósticos anteriores no marcan');
  // Tampoco por la regla vieja de 4 de 5, aunque sea antes del cambio.
  assert.deepEqual(vistos({ ...diag(6, 2), fecha: 1 }), []);
});

test('a_later_subtopic_exam_updates_only_its_own_review_mark', () => {
  const bank = Array.from({ length: 12 }, (_, i) => ({ id: 'q' + i, area: 'a', tema: 't', leccion: i < 6 ? 'uno' : 'dos', clave: 'A' }));
  const lecciones = { 'a|t': { profundizacion: [{ titulo: 'uno' }, { titulo: 'dos' }] } };
  const examen = (fecha, ids, l, leccion) => ({ fecha: UN_SOLO_EXAMEN + fecha, tema: { area: 'a', tema: 't', ids, ...(leccion ? { leccion } : {}) },
    resp: Object.fromEntries(ids.map((id) => [id, l])), resultado: { porArea: { a: { aciertos: l === 'A' ? ids.length : 0, total: ids.length } }, global: { aciertos: 0, total: 0 } } });
  const general = examen(1, bank.map((q) => q.id), 'B'), propio = examen(2, bank.slice(0, 6).map((q) => q.id), 'A', 'uno');
  assert.deepEqual([...porRepasar([general, propio], [], bank, lecciones).keys()], ['a|dos'], 'lo que fallaste en el general sigue ahí');
  assert.deepEqual([...subtemasVistos([general, propio], [], bank, lecciones).keys()], ['a|uno']);
});
