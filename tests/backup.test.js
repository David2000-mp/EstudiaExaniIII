import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from '../src/store.js';
import { exportBackup, importBackup } from '../src/backup.js';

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
