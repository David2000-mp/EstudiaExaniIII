import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildExam, grade, remainingMs, OFFICIAL_BLUEPRINT } from '../src/engine.js';

const mk = (area, n, origen = 'adaptada') => Array.from({ length: n }, (_, i) => ({
  id: `${area}-${i}`, area, origen, clave: 'A', opciones: { A: 'a', B: 'b' } }));
const bank = [...mk('metodologia', 40), ...mk('lectora', 30), ...mk('redaccion', 30), ...mk('matematico', 35), ...mk('ingles', 30)];

test('official_blueprint_has_30_per_area', () => {
  assert.deepEqual(OFFICIAL_BLUEPRINT.map((b) => [b.area, b.n]),
    [['metodologia', 30], ['lectora', 30], ['redaccion', 30], ['matematico', 30], ['ingles', 30]]);
  const ex = buildExam(bank, OFFICIAL_BLUEPRINT, 1);
  ex.secciones.forEach((s) => assert.equal(s.preguntas.length, 30));
  assert.deepEqual(ex.faltantes, {});
});
test('reports_shortfall_when_bank_small', () => {
  const small = bank.filter((q) => !(q.area === 'metodologia' && Number(q.id.split('-')[1]) >= 10));
  const ex = buildExam(small, OFFICIAL_BLUEPRINT, 1);
  assert.deepEqual(ex.faltantes, { metodologia: 20 });
  assert.equal(ex.secciones.find((s) => s.area === 'metodologia').preguntas.length, 10);
});
test('buildExam_same_seed_same_order', () => {
  const ids = (e) => e.secciones.flatMap((s) => s.preguntas.map((q) => q.id));
  assert.deepEqual(ids(buildExam(bank, OFFICIAL_BLUEPRINT, 7)), ids(buildExam(bank, OFFICIAL_BLUEPRINT, 7)));
  assert.notDeepEqual(ids(buildExam(bank, OFFICIAL_BLUEPRINT, 7)), ids(buildExam(bank, OFFICIAL_BLUEPRINT, 8)));
});
test('grade_excludes_english_from_global', () => {
  const ex = buildExam(bank, OFFICIAL_BLUEPRINT, 1);
  const resp = {};
  ex.secciones.forEach((s) => s.preguntas.forEach((q) => { resp[q.id] = 'A'; }));
  const g = grade(ex, resp);
  assert.deepEqual(g.global, { aciertos: 120, total: 120 });
  assert.deepEqual(g.porArea.ingles, { aciertos: 30, total: 30 });
});
test('grade_counts_blank_and_wrong_as_not_correct', () => {
  const ex = buildExam(bank, OFFICIAL_BLUEPRINT, 1);
  const first = ex.secciones[0].preguntas;
  const g = grade(ex, { [first[0].id]: 'B', [first[1].id]: 'A' });
  assert.equal(g.porArea.metodologia.aciertos, 1);
});
test('no_estimated_official_score_field', () => {
  const g = grade(buildExam(bank, OFFICIAL_BLUEPRINT, 1), {});
  assert.ok(!/escala|puntaje|score/i.test(JSON.stringify(Object.keys(g))));
});
test('remaining_uses_timestamps', () => {
  assert.equal(remainingMs(1000, 60000, 31000), 30000);
  assert.equal(remainingMs(1000, 60000, 999999), 0);
});
