import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizaRitmo, curvaRitmo } from '../src/ritmo.js';

const DIA = 86400000, now = new Date(2027, 0, 29, 12).getTime();
const temas = [{ id: 't1', subtemas: ['a|1', 'a|2'] }, { id: 't2', subtemas: ['a|3', 'a|4', 'a|5', 'a|6', 'a|7', 'a|8', 'a|9', 'a|10'] }];
const bank = Array.from({ length: 10 }, (_, i) => ({ id: 'q' + i, area: 'a', leccion: String(i + 1) }));
const respuesta = (i, haceDias, extra = {}) => ({ id: 'q' + i, correcta: true, ms: 60000, now: now - haceDias * DIA, ...extra });
const base = { temas, bank, vistos: new Map(), abiertas: {}, log: [], examenes: [], now, fecha: '2027-02-26' };   // faltan 28 días

test('read_and_mastered_are_counted_apart', () => {
  const r = analizaRitmo({ ...base, vistos: new Map([['a|1', now - DIA], ['a|2', now]]), abiertas: { 'a|3': now }, log: [respuesta(3, 0)] });
  assert.deepEqual([r.avance.dominados, r.avance.estudiados, r.avance.pendientes, r.avance.sinEmpezar, r.avance.temasHechos], [2, 2, 8, 6, 1]);
  assert.deepEqual([r.hoy.estudiados, r.hoy.dominados, r.semana.dominados], [2, 1, 2]);
  // Los dos subtemas abiertos son del mismo tema; el otro tema se completó hoy.
  assert.deepEqual([r.hoy.temasEstudiados, r.habitos.temasPorDia, r.ritmoTemas, r.habitos.temasPorSesion], [1, 1, 1 / 7, 1]);
});

test('pace_scenarios_and_indicator_follow_the_recent_rhythm', () => {
  const log = [respuesta(0, 13), respuesta(1, 6), respuesta(2, 1)];
  const domina = (claves) => analizaRitmo({ ...base, log, vistos: new Map(claves.map((k) => [k, now - DIA])) });
  // 7 dominados en 13 días: 0.54 al día; faltan 3 en 28 días (0.11 al día).
  const bien = domina(['a|1', 'a|2', 'a|3', 'a|4', 'a|5', 'a|6', 'a|7']);
  assert.equal(bien.estado, 'en-camino');
  assert.deepEqual(bien.escenarios.map((e) => e.margen), [28 - 8, 28 - 6, 28 - 5]);
  assert.equal(bien.escenarios[1].cubre, 1);
  // 2 dominados: 0.15 al día y faltan 8 en 28 días (0.29): ni subiendo la mitad alcanza.
  assert.equal(domina(['a|1', 'a|2']).estado, 'rezagado');
  // 3 dominados: 0.23 al día contra 0.25: alcanza si sube.
  assert.equal(domina(['a|1', 'a|2', 'a|3']).estado, 'en-riesgo');
  assert.equal(domina(temas.flatMap((t) => t.subtemas)).estado, 'completado');
  assert.equal(analizaRitmo({ ...base, fecha: '', log }).estado, 'sin-fecha');
  assert.equal(analizaRitmo({ ...base, log: [respuesta(0, 0)] }).estado, 'sin-datos');
});

test('habits_come_from_sessions_exams_and_answer_times', () => {
  const hist = [{ id: now - 3 * DIA - 20 * 60000, fecha: now - 3 * DIA, minutos: { a: 30 }, resultado: { global: { aciertos: 9, total: 10 } } },
    { id: now - 2 * DIA - 10 * 60000, fecha: now - 2 * DIA, minutos: { a: 5 }, diag: {}, resultado: { global: { aciertos: 1, total: 10 } } }];
  const corto = [0, 1, 2, 3, 4].map((i) => respuesta(i, 1, { ex: 7, correcta: i < 3 }));
  const h = analizaRitmo({ ...base, log: corto, examenes: hist }).habitos;
  assert.equal(h.examenes, 3);
  assert.equal(h.aprobados, 0.5);   // uno de 9/10 sí, el corto de 3/5 no; el diagnóstico no califica
  assert.equal(h.subtemasPorSesion, 5);
  assert.equal(Math.round(h.minutosDia * 3), 20 + 5 + 5);   // examen 20, diagnóstico topado a 5, cinco respuestas de 1 min
});

test('la_curva_sube_con_tu_ritmo_y_no_pasa_del_total', () => {
  const vistos = new Map([['a|1', now - 6 * DIA], ['a|2', now - 3 * DIA], ['a|3', now - DIA]]);
  const r = analizaRitmo({ ...base, vistos, log: [respuesta(0, 13)] }), c = curvaRitmo(r, base.fecha, now);
  assert.deepEqual(c.real[c.real.length - 1], [now, 3]);
  assert.equal(c.real[0][1], 0, 'empieza antes del primer subtema');
  const medio = c.escenarios[1].puntos, final = medio[medio.length - 1];
  assert.equal(final[0], c.fin);
  assert.equal(final[1], r.escenarios[1].cubre * r.avance.total, 'coincide con la tabla');
  assert.ok(c.escenarios.every((e) => e.puntos.every(([, n]) => n <= r.avance.total)));
  assert.ok(curvaRitmo(r, '', now).fin > now, 'sin fecha también proyecta');
});
