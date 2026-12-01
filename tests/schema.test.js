import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateQuestion, validateBank } from '../src/schema.js';

const ok = () => ({ id: 'q1', area: 'metodologia', subarea: 'Proceso de la investigación', tema: 'Método',
  enunciado: '¿Qué es una variable?', opciones: { A: 'x', B: 'y', C: 'z', D: 'w' }, clave: 'B',
  explicacion: 'porque sí', fuente: 'apuntes p.1', origen: 'generada', dificultad: 'basica' });

test('accepts_valid_question', () => assert.deepEqual(validateQuestion(ok()), []));
test('rejects_key_not_in_options', () => {
  const q = ok(); q.clave = 'E';
  assert.ok(validateQuestion(q).some((e) => /clave/.test(e)));
});
test('rejects_duplicate_options', () => {
  const q = ok(); q.opciones.C = 'x';
  assert.ok(validateQuestion(q).some((e) => /duplicad/.test(e)));
});
test('rejects_unknown_origen', () => {
  const q = ok(); q.origen = 'oficialish';
  assert.ok(validateQuestion(q).some((e) => /origen/.test(e)));
});
test('rejects_missing_image_file', () => {
  const q = ok(); q.imagen = 'assets/images/nope.png';
  assert.ok(validateQuestion(q, { imageExists: () => false }).some((e) => /imagen/.test(e)));
  assert.deepEqual(validateQuestion(q, { imageExists: () => true }), []);
});
test('bank_rejects_duplicate_ids', () => {
  assert.ok(validateBank([ok(), ok()]).some((e) => /id repetido/.test(e)));
});
test('temario_areas_sum_to_120_plus_30', () => {
  const t = JSON.parse(fs.readFileSync(new URL('../data/temario.json', import.meta.url), 'utf8'));
  const sum = (a) => a.subareas.reduce((s, x) => s + x.reactivos, 0);
  t.forEach((a) => assert.equal(sum(a), a.reactivos, a.area));
  const puntuan = t.filter((a) => !a.diagnostico);
  assert.equal(puntuan.length, 4);
  assert.equal(puntuan.reduce((s, a) => s + a.reactivos, 0), 120);
  assert.equal(t.find((a) => a.area === 'ingles').reactivos, 30);
});
