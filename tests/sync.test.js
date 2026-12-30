// Sincronización: unir copias sin perder progreso y códigos/claves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unirSnapshots, generaCodigo, normalizaCodigo, claveDe } from '../src/sync.js';
import { recordAttempt, emptyState } from '../src/srs.js';

const DAY = 86400000;
test('codes_are_20_chars_in_groups_and_normalise_back_and_the_key_is_a_sha256', async () => {
  const c = generaCodigo(); assert.match(c, /^([A-Z2-9]{4}-){4}[A-Z2-9]{4}$/);
  assert.equal(normalizaCodigo(c.toLowerCase()), c.replace(/-/g, ''));
  assert.equal(normalizaCodigo('ABC'), null); assert.equal(normalizaCodigo('0O1I0O1I0O1I0O1I0O1I'), null);
  const k = await claveDe(normalizaCodigo(c)); assert.match(k, /^[0-9a-f]{64}$/); assert.equal(k, await claveDe(normalizaCodigo(c)));
  assert.notEqual(k, await claveDe('A'.repeat(20)));
});
test('merging_keeps_answers_from_both_devices_and_the_most_recent_attempt_per_question', () => {
  const tel = { state: { intentos: { q1: { aciertos: 1, errores: 0, ultimo: 100 }, q2: { aciertos: 0, errores: 1, ultimo: 300 } }, log: [{ id: 'q1', correcta: true, ms: 1, now: 100 }, { id: 'q2', correcta: false, ms: 1, now: 300 }] } };
  const pc = { state: { intentos: { q2: { aciertos: 1, errores: 1, ultimo: 500 }, q3: { aciertos: 1, errores: 0, ultimo: 50 } }, log: [{ id: 'q2', correcta: false, ms: 1, now: 300 }, { id: 'q2', correcta: true, ms: 1, now: 500 }, { id: 'q3', correcta: true, ms: 1, now: 50 }] } };
  const m = unirSnapshots(tel, pc);
  assert.deepEqual(Object.keys(m.state.intentos).sort(), ['q1', 'q2', 'q3']);
  assert.equal(m.state.intentos.q2.ultimo, 500, 'gana el intento más reciente');
  assert.equal(m.state.log.length, 4, 'el registro se une sin duplicar'); assert.deepEqual(m.state.log.map((e) => e.now), [50, 100, 300, 500]);
  assert.deepEqual(unirSnapshots(m, tel).state, m.state, 'unir de nuevo no cambia nada');
});
test('merging_unions_read_lessons_keeps_the_latest_reviewed_card_and_local_edits_and_all_history', () => {
  const T = 1e12;
  const a = { leidos: { 'x|1': true }, tarjetaSrs: { c1: { n: 2, dias: 3, proximo: T + 3 * DAY } }, ankiEdits: { c1: { frente: 'local' } }, fechaExamen: '2027-01-14', hist: { 'hist-1': { fecha: 1 } } };
  const b = { leidos: { 'x|2': true, 'x|1': false }, tarjetaSrs: { c1: { n: 3, dias: 7, proximo: T + 7 * DAY + 5 * DAY }, c2: { n: 1, dias: 1, proximo: T } }, ankiEdits: { c1: { frente: 'remoto' }, c9: { frente: 'otra' } }, fechaExamen: '2028-01-01', hist: { 'hist-2': { fecha: 2 } } };
  const m = unirSnapshots(a, b);
  assert.deepEqual(Object.keys(m.leidos).sort(), ['x|1', 'x|2']);
  assert.equal(m.tarjetaSrs.c1.dias, 7, 'gana el repaso más reciente'); assert.ok(m.tarjetaSrs.c2);
  assert.equal(m.ankiEdits.c1.frente, 'local'); assert.equal(m.ankiEdits.c9.frente, 'otra');
  assert.equal(m.fechaExamen, '2027-01-14'); assert.deepEqual(Object.keys(m.hist).sort(), ['hist-1', 'hist-2']);
  assert.deepEqual(unirSnapshots(null, null).state, { intentos: {}, log: [] });
});

test('answering_the_same_question_on_both_devices_adds_up_instead_of_overwriting', () => {
  const log1 = [{ id: 'q1', correcta: false, ms: 10, now: 100 }], log2 = [{ id: 'q1', correcta: true, ms: 20, now: 200 }];
  const tel = { state: { intentos: { q1: { aciertos: 0, errores: 1, ultimo: 100, tiempoTotal: 10 } }, log: log1 } };
  const pc = { state: { intentos: { q1: { aciertos: 1, errores: 0, ultimo: 200, tiempoTotal: 20 } }, log: log2 } };
  for (const m of [unirSnapshots(tel, pc), unirSnapshots(pc, tel)]) {
    assert.equal(m.state.intentos.q1.aciertos, 1); assert.equal(m.state.intentos.q1.errores, 1); assert.equal(m.state.intentos.q1.tiempoTotal, 30);
  }
  assert.deepEqual(unirSnapshots(tel, pc).state.intentos, unirSnapshots(pc, tel).state.intentos, 'el resultado no depende de qué dispositivo une');
});
test('unmarking_a_lesson_as_read_propagates_when_it_is_the_most_recent_action', () => {
  const tel = { leidos: { L: false }, leidosTs: { L: 200 } }, pc = { leidos: { L: true }, leidosTs: { L: 100 } };
  assert.equal(unirSnapshots(tel, pc).leidos.L, false); assert.equal(unirSnapshots(pc, tel).leidos.L, false);
  const marca = { leidos: { L: true }, leidosTs: { L: 300 } };
  assert.equal(unirSnapshots(tel, marca).leidos.L, true, 'volver a marcarla después gana');
  assert.equal(unirSnapshots({ leidos: { X: true } }, { leidos: {} }).leidos.X, true, 'datos antiguos sin hora: se conserva la lectura');
  assert.equal(unirSnapshots({ leidos: { L: false } }, { leidos: {} }).leidos.L, undefined, 'un «no leído» sin hora no deja rastro');
});

// Datos aleatorios: unir en cualquier orden o repetido nunca pierde ni cambia nada.
function azar(sem) {
  let x = sem; const r = () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const log = [], leidos = {}, leidosTs = {}, tarjetaSrs = {};
  // el mismo (pregunta, hora) siempre es la misma respuesta, como en la vida real (una respuesta ocurre en un solo dispositivo)
  for (let i = 0; i < 25; i++) { const id = 'q' + Math.floor(r() * 8), now = 1000 + Math.floor(r() * 40) * 10; log.push({ id, correcta: (id.charCodeAt(1) + now / 10) % 2 === 0, ms: 1 + ((id.charCodeAt(1) * now) % 90), now }); }
  const u = [...new Map(log.map((e) => [e.id + '|' + e.now, e])).values()];
  for (let i = 0; i < 6; i++) { const k = 'L' + Math.floor(r() * 5); leidosTs[k] = 100 + Math.floor(r() * 50); leidos[k] = r() > 0.5; }
  for (let i = 0; i < 4; i++) tarjetaSrs['c' + Math.floor(r() * 5)] = { n: 1, dias: 1 + Math.floor(r() * 9), proximo: 1e9 + Math.floor(r() * 1e8) };
  return { state: { intentos: {}, log: u }, leidos, leidosTs, tarjetaSrs, ankiEdits: {}, fechaExamen: '', hist: {} };
}
const ord = (o) => Object.fromEntries(Object.entries(o).sort(([x], [y]) => (x < y ? -1 : 1)));
const norm = (m) => JSON.stringify([m.state.log, ord(m.state.intentos), ord(m.leidos), ord(m.leidosTs), ord(m.tarjetaSrs)]);
test('merge_is_order_independent_repeatable_and_never_loses_answers_over_random_data', () => {
  for (let s = 1; s <= 200; s++) {
    const [a, b, c] = [azar(s), azar(s * 7 + 1), azar(s * 13 + 5)];
    assert.equal(norm(unirSnapshots(a, b)), norm(unirSnapshots(b, a)), 'conmutativa, semilla ' + s);
    assert.equal(norm(unirSnapshots(unirSnapshots(a, b), c)), norm(unirSnapshots(a, unirSnapshots(b, c))), 'asociativa, semilla ' + s);
    const ab = unirSnapshots(a, b); assert.equal(norm(unirSnapshots(ab, a)), norm(ab), 'idempotente, semilla ' + s);
    const claves = new Set([...a.state.log, ...b.state.log].map((e) => e.id + '|' + e.now));
    assert.equal(ab.state.log.length, claves.size, 'ninguna respuesta se pierde ni se duplica, semilla ' + s);
  }
});

test('merging_keeps_every_connected_device_with_its_most_recent_sighting', () => {
  const a = { dispositivos: { tel: { nombre: 'Android · Chrome', ultima: 500 }, pc: { nombre: 'Windows · Chrome', ultima: 100 } } };
  const b = { dispositivos: { pc: { nombre: 'Mi PC', ultima: 900 }, ipad: { nombre: 'iPad · Safari', ultima: 300 } } };
  const m = unirSnapshots(a, b), m2 = unirSnapshots(b, a);
  assert.deepEqual(Object.keys(m.dispositivos).sort(), ['ipad', 'pc', 'tel']);
  assert.equal(m.dispositivos.pc.nombre, 'Mi PC', 'gana la vista más reciente (nombre incluido)');
  assert.deepEqual(m.dispositivos, m2.dispositivos);
  assert.deepEqual(unirSnapshots(null, null).dispositivos, {});
});

test('unir_dos_equipos_con_fecha_de_examen_no_toca_el_historial_ni_convierte_null_en_cero', () => {
  const dia = 86400000, t = Date.parse('2027-03-01T12:00:00');
  const copia = (log, fechaExamen) => ({ state: { intentos: {}, log }, fechaExamen, fechaExamenTs: fechaExamen ? 5 : 0 });
  const tel = copia([{ id: 'q', correcta: false, ms: null, now: t }, { id: 'q', correcta: true, ms: 4000, now: t + 2 * dia }], '2027-03-18');
  const pc = copia([{ id: 'q', correcta: false, ms: 0, now: t + dia }], '');
  const ab = unirSnapshots(tel, pc), ba = unirSnapshots(pc, tel);
  assert.deepEqual(ab.state, ba.state, 'da igual qué equipo una');
  assert.deepEqual(ab.state.log.map((e) => e.ms), [null, 0, 4000], 'el registro se conserva tal cual');
  const sinFecha = unirSnapshots(copia(tel.state.log, ''), pc).state;
  assert.deepEqual(ab.state.log, sinFecha.log);
  const cuenta = ({ aciertos, errores, tiempoTotal }) => ({ aciertos, errores, tiempoTotal });
  assert.deepEqual(cuenta(ab.state.intentos.q), cuenta(sinFecha.intentos.q), 'la fecha solo cambia cuándo toca repasar');
  assert.deepEqual(cuenta(ab.state.intentos.q), { aciertos: 1, errores: 2, tiempoTotal: 4000 });
});

// Regresión: unir repetía todo el registro con la fecha de examen de hoy y reabría preguntas ya dominadas.
const contesta = (pasos, fecha) => pasos.reduce((s, [dia, correcta]) => recordAttempt(s, { preguntaId: 'p', correcta, now: Date.parse('2027-03-01T12:00:00') + dia * DAY, fecha }), emptyState());

test('unir_con_fecha_de_examen_no_reactiva_una_pregunta_ya_dominada', () => {
  const vieja = contesta([[-24, false], [-23, true], [-20, true], [-13, true], [1, true]]);   // contestada sin fecha: dominada
  assert.equal(vieja.intentos.p.proximoRepaso, null);
  const unido = unirSnapshots({ state: vieja, fechaExamen: '2027-03-18', fechaExamenTs: 1 }, null).state;
  assert.deepEqual(unido.intentos.p, vieja.intentos.p);
});

test('unir_repite_el_repaso_corto_tal_como_se_calculo_aunque_la_fecha_cambie', () => {
  const vivo = contesta([[0, false], [1, true], [3, true]], '2027-03-18');
  assert.equal(vivo.intentos.p.nivel, 2);
  for (const fechaExamen of ['2027-03-18', '', '2027-09-01']) {
    const unido = unirSnapshots({ state: vivo, fechaExamen, fechaExamenTs: 1 }, null).state;
    assert.deepEqual(unido.intentos.p, vivo.intentos.p, 'fecha ' + fechaExamen);
  }
});
