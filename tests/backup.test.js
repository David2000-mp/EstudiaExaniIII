import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from '../src/store.js';
import { exportBackup, importBackup } from '../src/backup.js';
import { emptyState, recordAttempt } from '../src/srs.js';
import { grade } from '../src/engine.js';

async function seeded() {
  const s = createMemoryStore();
  await s.put('intentos', 'q1', { errores: 2 });
  await s.put('config', 'minutos', { lectora: 45 });
  return s;
}
test('roundtrip_restores_all_data', async () => {
  const json = await exportBackup(await seeded());
  const s2 = createMemoryStore();
  assert.deepEqual(await importBackup(s2, json), { ok: true });
  assert.deepEqual(await s2.get('intentos', 'q1'), { errores: 2 });
  assert.deepEqual(await s2.get('config', 'minutos'), { lectora: 45 });
});
for (const [name, bad] of [['corrupt_json', '{no es json'], ['wrong_version', JSON.stringify({ version: 99, data: {} })],
  ['empty_string', ''], ['missing_data', JSON.stringify({ version: 1 })],
  ['bad_shape', JSON.stringify({ version: 1, data: { intentos: 5 } })]]) {
  test(`import_rejects_${name}_without_changes`, async () => {
    const s = await seeded();
    const r = await importBackup(s, bad);
    assert.equal(r.ok, false);
    assert.ok(r.error);
    assert.deepEqual(await s.get('intentos', 'q1'), { errores: 2 });
  });
}
test('import_rejects_an_empty_backup_without_wiping_progress', async () => {
  const s = await seeded();
  for (const bad of [JSON.stringify({ version: 1, data: {} }), JSON.stringify({ version: 1, data: { intentos: {}, sesiones: {} } })]) {
    const r = await importBackup(s, bad);
    assert.equal(r.ok, false);
    assert.deepEqual(await s.get('intentos', 'q1'), { errores: 2 });
  }
});

// Archivos que antes se aceptaban y borraban el progreso o dejaban la app en blanco.
for (const [name, data] of [
  ['an_unknown_store', { otraCosa: { a: 1 } }],
  ['a_file_without_the_answers_store', { config: { leidos: {} } }],
  ['a_state_without_log', { intentos: { state: { intentos: {} } }, config: { leidos: {} } }],
  ['an_unreadable_answer', { intentos: { state: { intentos: {}, log: [null] } } }],
  ['an_unreadable_question', { intentos: { state: { intentos: { q1: null }, log: [] } } }],
  ['an_unreadable_exam', { intentos: {}, sesiones: { 'hist-1': {} } }],
]) {
  test(`import_rejects_${name}_without_changes`, async () => {
    const s = await seeded();
    const r = await importBackup(s, JSON.stringify({ version: 1, data }));
    assert.equal(r.ok, false);
    assert.ok(r.error);
    assert.deepEqual(await s.get('intentos', 'q1'), { errores: 2 });
  });
}

test('import_still_accepts_real_answers_and_exam_history', async () => {
  const s = createMemoryStore();
  const state = recordAttempt(emptyState(), { preguntaId: 'q1', correcta: false, ms: 5, now: 1 });
  const resultado = grade({ secciones: [{ area: 'lectora', preguntas: [{ id: 'q1', clave: 'A' }] }] }, {});
  await s.put('intentos', 'state', state);
  await s.put('sesiones', 'hist-1', { fecha: 1, resultado });
  await s.put('sesiones', 'actual', { id: 1, fin: true });
  await s.put('config', 'temaEnCurso', null);
  const s2 = createMemoryStore();
  assert.deepEqual(await importBackup(s2, await exportBackup(s)), { ok: true });
  assert.deepEqual(await s2.get('intentos', 'state'), state);
});
