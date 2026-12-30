import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armaExamenFinal, necesidadSubtemas, velocidad } from '../src/final.js';
import { comparaExamen } from '../src/mastery.js';

const DIA = 86400000;
// Banco de juguete: subtemas 'S1'…, cada uno en su tema 'T1'…, con preguntas de enunciado propio.
const banco = (subtemas, cada, porTema = 1) => Array.from({ length: subtemas }, (_, s) => Array.from({ length: cada }, (_, i) => ({
  id: `s${s + 1}-${i}`, area: 'm', tema: `T${Math.floor(s / porTema) + 1}`, leccion: `S${s + 1}`, enunciado: `Pregunta ${'ABCDEFGH'[s]} letra ${'abcdefghij'[i % 10]}${'abcdefghij'[Math.floor(i / 10)]}`, opciones: { A: 'a', B: 'b' }, clave: 'A' }))).flat();
const arma = (bank, n, extra = {}) => armaExamenFinal({ bank, blueprint: [{ area: 'm', n }], temas: { m: [...new Set(bank.map((q) => q.tema))] },
  subtemas: new Set(bank.map((q) => 'm|' + q.leccion)), ...extra });
const porSub = (ids) => ids.reduce((c, id) => { const k = id.split('-')[0]; c[k] = (c[k] || 0) + 1; return c; }, {});

test('arma el examen completo, sin repetir preguntas y con todos los subtemas cuando caben', () => {
  const r = arma(banco(4, 10), 12);
  assert.equal(r.ids.m.length, 12);
  assert.equal(new Set(r.ids.m).size, 12);
  assert.deepEqual(Object.values(porSub(r.ids.m)).sort(), [3, 3, 3, 3]);
  assert.equal(r.novedad.nuevas, 12);
});

test('no repite preguntas ni el mismo ejercicio con otros numeros mientras haya otros', () => {
  const bank = banco(2, 6);
  bank.push({ ...bank[0], id: 's1-var-a', enunciado: 'Calcula 4' }, { ...bank[0], id: 's1-var-b', enunciado: 'Calcula 9' });
  const r = arma(bank, 4, { usos: [{ t: 1, final: true, ids: ['s1-var-a', 's1-0'] }] });
  assert.ok(!r.ids.m.includes('s1-var-a') && !r.ids.m.includes('s1-0'), 'ya salieron en un final');
  assert.ok(!r.ids.m.includes('s1-var-b'), 'es el mismo ejercicio con otro numero');
});

test('lo que quedo fuera el examen anterior entra en el siguiente', () => {
  const bank = banco(8, 20);
  const uno = arma(bank, 6);
  const fuera = [...Array(8)].map((_, i) => 's' + (i + 1)).filter((k) => !porSub(uno.ids.m)[k]);
  assert.equal(fuera.length, 2);
  const dos = arma(bank, 6, { omitidos: new Set(fuera.map((k) => 'm|' + k.toUpperCase())), seed: 7 });
  for (const k of fuera) assert.ok(porSub(dos.ids.m)[k], `${k} entra`);
});

test('el subtema debil recibe mas preguntas, pero solo mientras le queden ejercicios nuevos', () => {
  const bank = banco(4, 30);
  const necesidad = new Map([['m|S1', { necesidad: 1 }], ['m|S2', { necesidad: 0 }], ['m|S3', { necesidad: 0 }], ['m|S4', { necesidad: 0 }]]);
  assert.equal(porSub(arma(bank, 16, { necesidad }).ids.m).s1, 5, 'todo lo que sobra del mínimo por tema, hasta el tope');
  const usadas = bank.filter((q) => q.leccion === 'S1').slice(0, 29).map((q) => q.id);
  const r = arma(bank, 16, { necesidad, usos: [{ t: 1, final: true, ids: usadas }] });
  assert.equal(porSub(r.ids.m).s1, 1, 'una nueva; sin repetir para reforzar');
  assert.equal(r.novedad.repetidas, 0);
});

test('con el banco agotado completa el examen con lo usado hace mas tiempo', () => {
  const bank = banco(1, 6);
  const r = arma(bank, 4, { usos: [{ t: 1, final: true, ids: ['s1-0', 's1-1', 's1-2'] }, { t: 2, final: true, ids: ['s1-3', 's1-4', 's1-5'] }] });
  assert.equal(r.ids.m.length, 4);
  for (const id of ['s1-0', 's1-1', 's1-2']) assert.ok(r.ids.m.includes(id), `${id} es de las antiguas`);
  assert.equal(r.novedad.repetidas, 4);
});

test('cada tema conserva al menos 3 preguntas, para no aprobarlo con una sola', () => {
  const bank = [...banco(6, 20, 6), ...banco(1, 20).map((q) => ({ ...q, id: 'x-' + q.id, tema: 'Solo', leccion: 'Unico', enunciado: 'Otra ' + q.enunciado }))];
  assert.equal(arma(bank, 9).ids.m.filter((id) => id.startsWith('x-')).length, 3);
});

test('la necesidad pide al menos 5 respuestas y pesa mas lo fallado y repetido', () => {
  const bank = banco(3, 10), now = 100 * DIA;
  const log = [...Array(8)].flatMap((_, i) => [{ id: `s1-${i % 2}`, correcta: false, now: now - DIA }, { id: `s2-${i}`, correcta: i > 0, now: now - DIA }])
    .concat([{ id: 's3-0', correcta: false, now }]);
  const m = necesidadSubtemas({ log, bank, now });
  assert.ok(!m.has('m|S3'), 'sin evidencia no es lo mismo que fallar');
  assert.ok(m.get('m|S1').necesidad > 0.6 && m.get('m|S2').necesidad < 0.3, JSON.stringify([...m]));
  assert.equal(m.get('m|S1').recurrentes, 2);
  assert.equal(m.get('m|S2').aciertos, 7);
});

test('la velocidad se compara con tu propio tiempo tipico y calla si no hay datos', () => {
  const bank = banco(1, 20).map((q) => ({ ...q, dificultad: 'intermedia' }));
  const log = bank.slice(0, 10).map((q) => ({ id: q.id, correcta: true, now: 1, ms: 60000 }));
  const qs = bank.slice(10, 12), resp = { [qs[0].id]: 'A', [qs[1].id]: 'B' }, tiempos = { [qs[0].id]: 120000, [qs[1].id]: 10000 };
  assert.deepEqual(velocidad({ qs, resp, tiempos, log, bank, antes: 5 }), { comparadas: 2, lentasBien: [qs[0].id], rapidasMal: [qs[1].id] });
  assert.equal(velocidad({ qs, resp, tiempos, log: log.slice(0, 3), bank, antes: 5 }).comparadas, 0);
});

test('un subtema pequeño no queda fuera mientras otro grande recibe preguntas repetidas', () => {
  const bank = [...banco(3, 30, 3), ...banco(6, 8, 6).filter((q) => Number(q.id.slice(1, q.id.indexOf('-'))) > 3)];   // S1–S3 grandes, S4–S6 pequeños
  const r = arma(bank, 5);   // 6 subtemas y 5 lugares
  assert.equal(Object.keys(porSub(r.ids.m)).length, 5, JSON.stringify(porSub(r.ids.m)));
});

test('la comparación entre finales cuenta todas las preguntas, también las de un tema sin calificar', () => {
  const final = (fecha, bien) => ({ fecha, final: { m: [] }, ronda: 1, temas: { 'm|A': { aciertos: bien, total: 3 } },   // el otro tema, con 1 pregunta, no se califica
    resultado: { porArea: { m: { aciertos: bien + 1, total: 4 } }, global: { aciertos: bien + 1, total: 4 } } });
  const r = comparaExamen([final(1, 1)], final(2, 2), () => '');
  assert.deepEqual([r.antes.aciertos, r.antes.total, r.ahora.aciertos, r.ahora.total], [2, 4, 3, 4]);
});
