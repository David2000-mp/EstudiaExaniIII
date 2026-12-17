// Toda pregunta explica por qué la correcta lo es y por qué falla cada incorrecta. Los pendientes viven en tests/explicaciones.pendientes.json
// y solo pueden bajar: una pregunta que ya está completa DEBE salir de la lista, y una completa no puede volver a quedar incompleta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { explicacionCompleta, sinExplicacion } from './explicaciones.js';

const bank = JSON.parse(readFileSync(new URL('../data/preguntas.json', import.meta.url), 'utf8'));
const pendientes = new Set(JSON.parse(readFileSync(new URL('./explicaciones.pendientes.json', import.meta.url), 'utf8')));

test('every_question_with_a_complete_explanation_is_not_on_the_pending_list_and_every_incomplete_one_is', () => {
  const incompletas = bank.filter((q) => !explicacionCompleta(q)).map((q) => q.id);
  const nuevas = incompletas.filter((id) => !pendientes.has(id)), resueltas = [...pendientes].filter((id) => !incompletas.includes(id));
  assert.deepEqual(nuevas, [], 'preguntas con explicación incompleta que no están en pendientes');
  assert.deepEqual(resueltas, [], 'ya están completas: quítalas de tests/explicaciones.pendientes.json');
});
test('no_question_shows_the_generic_no_explanation_notice_once_its_group_is_done', () => {
  const sin = bank.filter(sinExplicacion).map((q) => q.id);
  assert.ok(sin.every((id) => pendientes.has(id)), 'una pregunta sin explicación debe estar en pendientes');
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length, 'ids únicos');
});
