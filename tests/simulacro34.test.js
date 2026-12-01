import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bank = JSON.parse(fs.readFileSync(new URL('../data/preguntas.json', import.meta.url), 'utf8'));
const s34 = bank.filter((q) => /^sim[34]-/.test(q.id));
const k = (id) => s34.find((q) => q.id === id)?.clave;

test('practices_3_and_4_are_imported_as_material_with_valid_keys_and_no_project_management', () => {
  assert.ok(s34.length >= 120, 'hay ' + s34.length);
  s34.forEach((q) => { assert.equal(q.origen, 'material'); assert.ok(q.opciones[q.clave], q.id); assert.ok(q.enunciado.length > 10, q.id); });
  assert.equal(s34.filter((q) => /cronograma|PMI|gerente de proyecto|Valor Ganado/i.test(q.enunciado)).length, 0, 'sin gestión de proyectos');
  assert.equal(new Set(s34.map((q) => q.id)).size, s34.length);
  assert.ok(!s34.some((q) => ['sim3-006', 'sim3-022', 'sim3-071'].includes(q.id)), 'las dudosas se excluyen');
});
test('practice_3_and_4_keys_match_hand_calculation', () => {
  // 37/0.5 = 74; 20×40 + 10×20 = 1000; 5050; 12 y 36 (3 veces); 40×(1+3)... ver comentarios: 432 = 12·6·6; 14 950 = 130·115; 18 días de 40 y 12 de 25
  assert.deepEqual(['sim3-002', 'sim3-004', 'sim3-045', 'sim3-039', 'sim3-027', 'sim3-029', 'sim3-060', 'sim3-073'].map(k), ['C', 'B', 'E', 'E', 'D', 'C', 'B', 'E']);
  assert.deepEqual(['sim4-003', 'sim4-004', 'sim4-008', 'sim4-015'].map(k), ['D', 'D', 'A', 'B']);
});
test('practice_4_observation_items_go_to_metodologia_and_grammar_to_redaccion', () => {
  assert.equal(s34.find((q) => q.id === 'sim4-073').area, 'metodologia');
  assert.equal(s34.find((q) => q.id === 'sim4-078').enunciado.startsWith('Qué se entiende'), true);
  assert.equal(s34.find((q) => q.id === 'sim4-003').tema, 'Ortográfica');
  assert.equal(s34.find((q) => q.id === 'sim3-110')?.area, 'extra');
});
