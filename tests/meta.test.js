import { test } from 'node:test';
import assert from 'node:assert/strict';
import { betaBinomial, pronosticoMeta, historiaMeta, pruebaMeta, tiemposMeta, confianzaMeta, comparaOrigen } from '../src/meta.js';

const DIA = 86400000, AHORA = new Date(2026, 11, 30, 18).getTime();
const AREAS_META = ['metodologia', 'lectora', 'redaccion', 'matematico'];
const banco = AREAS_META.flatMap((area) => Array.from({ length: 200 }, (_, i) => ({ id: area + i, area, leccion: area + (i % 4) })));
const contesta = (area, n, bien, cuando = AHORA - DIA, desde = 0, ms = 30000) => Array.from({ length: n }, (_, i) => ({ id: area + (desde + i), correcta: i < bien, ms, now: cuando + i }));
const todas = (n, bien, cuando, desde) => AREAS_META.flatMap((a) => contesta(a, n, bien, cuando, desde));
const suma = (a) => a.reduce((s, x) => s + x, 0);

test('beta-binomial: sin saber nada todos los resultados son igual de probables', () => {
  const p = betaBinomial(30, 1, 1);
  assert.equal(p.length, 31);
  p.forEach((x) => assert.ok(Math.abs(x - 1 / 31) < 1e-9));
  assert.ok(Math.abs(suma(betaBinomial(30, 31, 11).map((x, k) => x * k)) - 30 * 31 / 42) < 1e-9);
});

test('reparte la probabilidad entre los rangos y dice qué falta para el siguiente', () => {
  const m = pronosticoMeta({ log: todas(40, 30), bank: banco, now: AHORA });
  assert.equal(Math.round(m.esperados), 89);
  assert.equal(m.actual.nombre, 'Competitivo');
  assert.deepEqual([m.siguiente.desde, m.siguiente.nombre, m.siguiente.faltan], [90, 'Competitivo alto', 1]);
  assert.ok(Math.abs(suma(m.rangos.map((r) => r.caer)) - 1) < 1e-9);
  const llegar = m.rangos.map((r) => r.llegar);
  assert.ok(llegar.every((v, i) => !i || v <= llegar[i - 1]));
  assert.ok(m.rangos.find((r) => r.desde === 72).llegar > 0.9 && m.rangos.find((r) => r.desde === 108).llegar < 0.05);
  assert.ok(m.bajo < m.esperados && m.esperados < m.alto);
});

test('con más preguntas nuevas el margen se hace más angosto', () => {
  const poco = pronosticoMeta({ log: todas(20, 15), bank: banco, now: AHORA }), mucho = pronosticoMeta({ log: todas(100, 75), bank: banco, now: AHORA });
  assert.ok(mucho.alto - mucho.bajo < poco.alto - poco.bajo);
});

test('si a un área le faltan datos no hay probabilidades', () => {
  const m = pronosticoMeta({ log: contesta('lectora', 40, 30), bank: banco, now: AHORA });
  assert.equal(m.rangos, null);
  assert.equal(m.estimacion.faltan.length, 3);
});

test('la historia solo usa lo contestado hasta cada día', () => {
  const h = historiaMeta({ log: [...contesta('lectora', 40, 40, AHORA - 3 * DIA), ...todas(25, 10, AHORA - 2 * DIA, 50), ...todas(100, 100, AHORA - DIA, 80)], bank: banco, now: AHORA });
  assert.equal(h.length, 2, 'el primer día no alcanzaba para estimar');
  assert.ok(h[0].esperados < 75 && h[1].esperados > 95);
});

test('compara cada examen grande con lo que se habría pronosticado antes de presentarlo', () => {
  const log = [...todas(40, 30), ...todas(30, 15, AHORA - 5, 100)];   // lo segundo son las respuestas del propio examen
  const examen = { fecha: AHORA, resultado: { global: { aciertos: 60, total: 120 } } };
  const p = pruebaMeta({ examenes: [examen, { fecha: AHORA, resultado: { global: { aciertos: 9, total: 10 } } }], log, bank: banco });
  assert.equal(p.filas.length, 1, 'los exámenes cortos no cuentan');
  assert.deepEqual([Math.round(p.filas[0].previsto), p.filas[0].real, Math.round(p.error)], [89, 60, 29]);
  assert.equal(pruebaMeta({ examenes: [], log, bank: banco }).error, null);
});

test('marca las áreas donde tardas más de lo que da el examen', () => {
  const t = tiemposMeta({ log: [...contesta('matematico', 30, 20, AHORA - DIA, 0, 150000), ...contesta('lectora', 30, 20, AHORA - DIA, 0, 60000)], bank: banco, now: AHORA });
  assert.deepEqual(t.filter((x) => x.lento).map((x) => [x.area, x.segundos, x.limite]), [['matematico', 150, 120]]);
});

test('la confianza baja si los pronósticos anteriores fallaron por más de un rango', () => {
  const prueba = (error, n = 2) => ({ filas: Array(n).fill({}), error });
  assert.equal(confianzaMeta(30, prueba(2)), 'muy baja');
  assert.equal(confianzaMeta(100, prueba(null, 0)), 'baja');
  assert.equal(confianzaMeta(100, prueba(20)), 'baja');
  assert.equal(confianzaMeta(100, prueba(3)), 'media');
});

test('compara tus aciertos en oficiales y adaptadas con el resto, área por área', () => {
  const areas = ['lectora', 'redaccion', 'matematico'];
  const conOrigen = banco.map((q) => ({ ...q, origen: Number(q.id.replace(q.area, '')) < 40 ? 'adaptada' : 'generada' }));
  const log = (bienOficial, bienResto) => areas.flatMap((a) => [...contesta(a, 30, bienOficial), ...contesta(a, 30, bienResto, AHORA - DIA, 40)]);
  const peor = comparaOrigen({ log: log(15, 24), bank: conOrigen, now: AHORA });
  assert.deepEqual([peor.n, Math.round(peor.oficiales * 100), Math.round(peor.resto * 100), peor.alerta], [90, 50, 80, true]);
  assert.equal(Math.round(peor.ajuste), -18, 'solo se corrige la parte del pronóstico que no viene de oficiales');
  const igual = comparaOrigen({ log: log(23, 24), bank: conOrigen, now: AHORA });
  assert.deepEqual([igual.alerta, igual.ajuste], [false, 0]);
  const pocas = comparaOrigen({ log: contesta('lectora', 8, 4), bank: conOrigen, now: AHORA });
  assert.deepEqual([pocas.n, pocas.faltan, pocas.alerta], [8, 12, false]);
  const solas = comparaOrigen({ log: areas.flatMap((a) => contesta(a, 30, 20)), bank: conOrigen, now: AHORA });
  assert.deepEqual([solas.n, solas.faltan, solas.oficiales, solas.alerta], [90, 0, null, false], 'sin respuestas en el resto no hay con qué comparar');
});

// Un examen guardado de 4 × 30 donde en matemático solo se contestaron «mate».
const examen = (fecha, mate = 15, otras = 30) => {
  const porArea = {}, resp = {};
  for (const a of AREAS_META) {
    porArea[a] = { aciertos: 0, total: 30 };
    for (let i = 0; i < (a === 'matematico' ? mate : otras); i++) resp[a + i] = 'A';
  }
  return { fecha, resultado: { porArea, global: { aciertos: 60, total: 120 } }, resp };
};

test('los reactivos en blanco de tus exámenes cuentan como no acertados', () => {
  const log = todas(40, 30), datos = { log, bank: banco, now: AHORA };
  const sin = pronosticoMeta(datos), con = pronosticoMeta({ ...datos, examenes: [examen(AHORA - DIA)] });
  assert.ok(Math.abs(sin.esperados - 30 * 31 / 42 * 4) < 1e-9);
  assert.ok(Math.abs(con.esperados - 30 * 31 / 42 * 3.5) < 1e-9, 'matemático se queda a la mitad');
  assert.deepEqual(con.estimacion.blancos, { blancos: 15, total: 120 });
  assert.ok(con.estimacion.calificacion < sin.estimacion.calificacion);
  assert.ok(Math.abs(suma(con.rangos.map((r) => r.caer)) - 1) < 1e-9);
});

test('no cuentan los exámenes apenas empezados, los de preguntas que ya no existen ni los de después', () => {
  const datos = { log: todas(40, 30), bank: banco, now: AHORA };
  const raro = examen(AHORA - DIA);
  raro.resp['ya-no-existe'] = 'A';
  const e = pronosticoMeta({ ...datos, examenes: [examen(AHORA - DIA, 5, 5), raro, examen(AHORA + DIA), { fecha: AHORA - DIA, resultado: raro.resultado }] });
  assert.deepEqual(e.estimacion.blancos, { blancos: 0, total: 0 });
});

test('el pronóstico previo a un examen no usa los blancos de ese mismo examen', () => {
  const log = todas(40, 30), x = examen(AHORA);
  const p = pruebaMeta({ examenes: [x], log, bank: banco });
  assert.equal(Math.round(p.filas[0].previsto), 89);
  // Una repetición hoy crea el punto de hoy sin cambiar las primeras respuestas.
  const h = historiaMeta({ log: [...log, { id: 'lectora0', correcta: true, ms: 1, now: AHORA }], bank: banco, now: AHORA, examenes: [examen(AHORA)] });
  assert.deepEqual(h.map((d) => Math.round(d.esperados)), [89, 78], 'el examen de hoy no cambia el punto de ayer');
});

test('un examen difícil no sirve para comprobar el pronóstico', () => {
  const p = pruebaMeta({ examenes: [{ ...examen(AHORA), dificil: true }], log: todas(40, 30), bank: banco });
  assert.equal(p.filas.length, 0);
});
