import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateBank } from '../src/schema.js';

const root = new URL('../', import.meta.url);
const rd = (f) => JSON.parse(fs.readFileSync(new URL(f, root), 'utf8'));
const bank = rd('data/preguntas.json');
const met = bank.filter((q) => q.area === 'metodologia');
const temario = rd('data/temario.json').find((a) => a.area === 'metodologia');
const temas = temario.subareas.flatMap((s) => s.temas);

test('metodologia_has_at_least_60_generated_questions_all_valid', () => {
  assert.ok(met.length >= 60, 'hay ' + met.length);
  met.forEach((q) => assert.equal(q.origen, 'generada', q.id));
  assert.deepEqual(validateBank(bank, { imageExists: (p) => fs.existsSync(new URL(p, root)) }), []);
});
test('every_metodologia_tema_has_at_least_6_questions', () => {
  temas.forEach((t) => assert.ok(met.filter((q) => q.tema === t).length >= 6, t));
});
test('metodologia_keys_are_balanced', () => {
  const n = (l) => met.filter((q) => q.clave === l).length;
  ['A', 'B', 'C', 'D'].forEach((l) => assert.ok(n(l) / met.length < 0.35, `letra ${l}: ${n(l)}/${met.length}`));
});
test('tarjetas_at_least_15_per_tema_and_cloze_well_formed', () => {
  const cards = rd('data/tarjetas.json');
  temas.forEach((t) => assert.ok(cards.filter((c) => c.tema === t).length >= 15, t));
  cards.forEach((c) => { assert.ok(c.frente && c.reverso, c.id); if (c.cloze) assert.match(c.cloze, /\{\{c1::.+\}\}/, c.id); });
  assert.ok(cards.some((c) => c.cloze));
});
test('lecciones_exist_for_every_metodologia_tema', () => {
  const L = rd('data/lecciones.json');
  temas.forEach((t) => assert.ok(L['metodologia|' + t]?.secciones.length > 0, t));
});
