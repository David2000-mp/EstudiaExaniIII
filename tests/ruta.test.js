// «Mi ruta de estudio»: qué área toca ahora, cuánto falta y a qué ritmo llegar al examen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planRuta } from '../src/mastery.js';

const T = (...e) => e.map((estado, i) => ({ tema: 't' + i, estado }));
const AREAS = [
  { area: 'metodologia', temas: T('dominado', 'dominado') },
  { area: 'lectora', temas: T('dominado', 'en-progreso', 'sin-iniciar') },
  { area: 'matematico', temas: T('sin-iniciar', 'sin-iniciar') },
];
const DIA = 86400000, AHORA = Date.UTC(2026, 0, 1, 12);
const fecha = (dias) => new Date(AHORA + dias * DIA).toISOString().slice(0, 10);

test('plan_marks_finished_areas_the_first_unfinished_one_as_current_and_the_rest_as_next', () => {
  const p = planRuta(AREAS, '', AHORA);
  assert.deepEqual(p.areas.map((a) => [a.area, a.estado]), [['metodologia', 'completa'], ['lectora', 'actual'], ['matematico', 'siguiente']]);
  assert.deepEqual(p.areas[1], { area: 'lectora', total: 3, dominados: 1, enProgreso: 1, pendientes: 2, estado: 'actual' });
  assert.equal(p.actual, 'lectora'); assert.equal(p.temasPendientes, 4);
});
test('plan_has_no_current_area_when_everything_is_mastered', () => {
  const p = planRuta([{ area: 'a', temas: T('dominado') }], '', AHORA);
  assert.equal(p.actual, null); assert.equal(p.temasPendientes, 0); assert.equal(p.areas[0].estado, 'completa');
});
test('plan_computes_days_left_and_topics_per_week_rounding_up_and_never_below_one_week', () => {
  const p = planRuta(AREAS, fecha(30), AHORA);   // 30 días = 5 semanas, 4 temas pendientes → 1 por semana
  assert.equal(p.dias, 30); assert.equal(p.porSemana, 1);
  assert.equal(planRuta(AREAS, fecha(3), AHORA).porSemana, 4, 'con menos de una semana se cuenta como una semana');
  assert.equal(planRuta(AREAS, fecha(14), AHORA).porSemana, 2);
});
test('plan_without_a_date_or_with_a_past_date_gives_no_pace', () => {
  const sin = planRuta(AREAS, '', AHORA); assert.equal(sin.dias, null); assert.equal(sin.porSemana, null);
  const pasada = planRuta(AREAS, fecha(-2), AHORA); assert.equal(pasada.dias, -2); assert.equal(pasada.porSemana, null);
});

import { armaDiagnostico } from '../src/engine.js';
test('diagnostic_can_be_limited_to_one_area', () => {
  const bank = ['a1', 'a2', 'a3', 'b1', 'b2'].map((id) => ({ id, area: id[0] === 'a' ? 'lectora' : 'redaccion', tema: 'T' }));
  const d = armaDiagnostico(bank, {}, 3, 1, 'redaccion');
  assert.deepEqual(Object.keys(d.ids), ['redaccion']); assert.equal(d.total, 2);
  assert.deepEqual(Object.keys(armaDiagnostico(bank, {}, 3, 1).ids).sort(), ['lectora', 'redaccion']);
});
