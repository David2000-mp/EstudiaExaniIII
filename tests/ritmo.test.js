import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizaRitmo, curvaRitmo, regresion, analizaRendimiento, logistica, probabilidadSubtemas, diaPorDia, resumenDatos } from '../src/ritmo.js';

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
  // Repartidos parejo en los 13 días: la recta mide el ritmo constante.
  const domina = (claves, extra = {}) => analizaRitmo({ ...base, ...extra, log, vistos: new Map(claves.map((k, i) => [k, now - (13 - (i + 0.5) * 13 / claves.length) * DIA])) });
  // 7 dominados parejo en 13 días: la recta da 0.52 al día; faltan 3 en 28 días (0.11 al día).
  const bien = domina(['a|1', 'a|2', 'a|3', 'a|4', 'a|5', 'a|6', 'a|7']);
  assert.equal(bien.estado, 'en-camino');
  assert.deepEqual(bien.escenarios.map((e) => e.margen), [28 - 9, 28 - 6, 28 - 5]);
  assert.equal(bien.escenarios[1].cubre, 1);
  // 2 dominados: 0.15 al día y faltan 8 en 28 días (0.29): ni subiendo la mitad alcanza.
  assert.equal(domina(['a|1', 'a|2']).estado, 'rezagado');
  // 3 dominados: 0.25 al día; faltan 7 en 24 días (0.29): alcanza si sube.
  assert.equal(domina(['a|1', 'a|2', 'a|3'], { fecha: '2027-02-22' }).estado, 'en-riesgo');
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

test('la_regresion_lineal_y_multiple_recuperan_los_coeficientes', () => {
  const redondo = (m) => m.coef.map((v) => Math.round(v * 1000) / 1000);
  assert.deepEqual(redondo(regresion([[0], [1], [2], [3]], [2, 5, 8, 11])), [2, 3]);
  const X = [[1, 0], [2, 1], [3, 5], [4, 2], [5, 7]];
  assert.deepEqual(redondo(regresion(X, X.map(([a, b]) => 1 + 2 * a - 3 * b))), [1, 2, -3]);
  assert.equal(regresion([[1], [1], [1]], [1, 2, 3]), null, 'la variable no cambia');
  assert.equal(regresion([[1, 2]], [1]), null);
});

test('el_rendimiento_predice_solo_con_datos_suficientes', () => {
  // Cada día acierta una más de 10: 30 %, 40 %, ... 80 %.
  const log = [5, 4, 3, 2, 1, 0].flatMap((hace, d) => Array.from({ length: 10 }, (_, i) => respuesta(i, hace, { correcta: i < 3 + d })));
  const m = analizaRendimiento({ log, bank, fecha: '2027-02-26', now });
  assert.equal(Math.round(m.general.porSemana), 70);
  assert.equal(m.general.al, 100, 'la recta no pasa de 100');
  assert.equal(m.areas[0].area, 'a');
  assert.equal(m.general.fiable, false, '28 días por delante con 5 de datos es demasiado');
  assert.equal(analizaRendimiento({ log: log.slice(0, 30), bank, fecha: '', now }).general, null);
});

test('la_logistica_da_la_probabilidad_de_cada_subtema', () => {
  // Sin variables más que la base, la probabilidad es la proporción de aciertos.
  const p = logistica(Array.from({ length: 10 }, (_, i) => ({ x: { base: 1 }, y: i < 7 ? 1 : 0 })));
  assert.equal(Math.round(p({ base: 1 }) * 100), 70);
  // Subtema 1 se acierta casi siempre, el 2 casi nunca, el 3 solo tiene una respuesta (y mala).
  const log = [...Array.from({ length: 20 }, (_, i) => respuesta(0, 1, { correcta: i < 18 })),
    ...Array.from({ length: 20 }, (_, i) => respuesta(1, 1, { correcta: i < 3 })), respuesta(2, 1, { correcta: false })];
  const r = probabilidadSubtemas({ log, bank, now }), de = (k) => r.subtemas.get('a|' + k).p;
  assert.ok(de(1) > 0.7 && de(2) < 0.35, `${de(1)} ${de(2)}`);
  assert.ok(de(3) > de(2), 'una sola respuesta no hunde la probabilidad');
  assert.equal(probabilidadSubtemas({ log: log.slice(0, 5), bank, now }), null);
});

test('la_regresion_multiple_aparece_con_8_dias_variados', () => {
  // Diez días con distinta cantidad de respuestas y de preguntas nuevas.
  const cuantas = [6, 12, 7, 15, 9, 5, 14, 8, 11, 10];
  const banco = Array.from({ length: 100 }, (_, i) => ({ id: 'q' + i, area: 'a', leccion: '1' }));
  let nueva = 0;
  const log = cuantas.flatMap((n, d) => Array.from({ length: n }, (_, i) =>
    respuesta(i % (2 + d % 3) === 0 ? i : nueva++, 9 - d, { correcta: (i + d) % 3 !== 0 })));
  const m = analizaRendimiento({ log, bank: banco, fecha: '2027-02-26', now });
  assert.equal(m.multiple.n, 10);
  assert.ok(Number.isFinite(m.multiple.porSemana));
  assert.ok(!('igual' in m.multiple) && !('doble' in m.multiple), 'sin pronóstico que no se sostiene');
  assert.equal(analizaRendimiento({ log: log.slice(0, 40), bank: banco, fecha: '', now }).multiple, null);
});


test('el_tiempo_de_un_examen_no_se_cuenta_dos_veces', () => {
  const dia = 86400000, now = Date.parse('2027-03-10T12:00:00'), dias = [2, 1, 0].map((n) => now - n * dia);
  const log = dias.map((t, i) => ({ id: 'q' + i, correcta: true, ms: 60000, now: t }));
  const examenes = dias.map((t, i) => ({ id: t - 600000, fecha: t, minutos: { m: 30 }, resultado: { global: { aciertos: 1, total: 2 } },
    resp: { ['q' + i]: 'A' }, tiempos: { ['q' + i]: 60000, ['omitida' + i]: 30000 } }));
  const h = analizaRitmo({ temas: [], vistos: new Map(), abiertas: {}, log, examenes, bank: [], fecha: '', now }).habitos;
  assert.equal(h.minutosDia, 1.5);   // 1 min contestada (del registro) + 0.5 en blanco; no los 10 min de duración
});

// Azar con semilla: la simulación sale igual en cada corrida.
const azarFijo = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const diasDe = (aciertos) => aciertos.flatMap((n, d) => Array.from({ length: 20 }, (_, i) => respuesta(i % 3, aciertos.length - 1 - d, { correcta: i < n })));

test('el_rango_del_pronostico_contiene_el_nivel_real_tantas_veces_como_anuncia', () => {
  // Alumno que no mejora ni empeora: 65 % siempre. El rango dice «8 de cada 10».
  const r = azarFijo(7);
  for (const dias of [6, 12, 20]) {
    let dentro = 0, afirma = 0, anunciadas = 0, anunciadasDentro = 0;
    for (let k = 0; k < 500; k++) {
      const log = diasDe(Array.from({ length: dias }, () => Array.from({ length: 20 }, () => r() < 0.65).filter(Boolean).length));
      const g = analizaRendimiento({ log, bank, fecha: '', now }).general, cae = g.bajo <= 65 && 65 <= g.alto;
      dentro += cae; afirma += g.claro;
      if (g.fiable) { anunciadas++; anunciadasDentro += cae; assert.ok(g.alto - g.bajo <= 30, 'solo se anuncia un rango útil'); }
    }
    // Con pocos días sale algo más ancho de lo anunciado (del lado prudente, y ahí casi nunca se muestra).
    assert.ok(dentro / 500 > 0.74 && dentro / 500 < 0.9, `${dias} días: contiene el 65 % en ${dentro / 5} de cada 100`);
    assert.ok(afirma / 500 < 0.09, `${dias} días: afirma que sube o baja en ${afirma / 5} de cada 100`);
    if (anunciadas > 50) assert.ok(anunciadasDentro / anunciadas > 0.74, `${dias} días, anunciadas: ${anunciadasDentro} de ${anunciadas}`);
  }
});

test('una_mejora_clara_y_sostenida_si_se_anuncia', () => {
  const g = analizaRendimiento({ log: diasDe(Array.from({ length: 20 }, (_, d) => 6 + Math.floor(d * 0.4) + (d % 2))), bank, fecha: '', now }).general;
  assert.ok(g.claro && g.fiable && g.porSemana > 0, JSON.stringify([g.claro, g.fiable, g.porSemana, g.bajo, g.alto]));
});

test('unos_dias_iguales_por_suerte_no_dan_un_margen_engañosamente_angosto', () => {
  // Doce días perfectos: aun así, con 20 preguntas por día no se puede asegurar un 100 % sin margen.
  const g = analizaRendimiento({ log: diasDe(Array(12).fill(20)), bank, fecha: '', now }).general;
  assert.ok(g.bajo < 99.5, 'bajo = ' + g.bajo);
  // Y entre lo que sí se muestra, con días desiguales, el rango debe cumplir lo que anuncia.
  const r = azarFijo(11);
  let anunciadas = 0, dentro = 0;
  for (let k = 0; k < 4000; k++) {
    const log = Array.from({ length: 12 }, (_, d) => Array.from({ length: 5 + Math.floor(r() * 41) }, (_, i) => respuesta(i % 3, 11 - d, { correcta: r() < 0.65 }))).flat();
    const m = analizaRendimiento({ log, bank, fecha: '', now }).general;
    if (m.fiable) { anunciadas++; dentro += m.bajo <= 65 && 65 <= m.alto; }
  }
  assert.ok(!anunciadas || dentro / anunciadas > 0.74, `anunciadas: ${dentro} de ${anunciadas}`);
});

test('dia_por_dia_dice_cuanto_llevabas_y_cuanto_llevaras', () => {
  const vistos = new Map([['a|1', now - 6 * DIA], ['a|2', now - 3 * DIA], ['a|3', now - DIA]]);
  const r = analizaRitmo({ ...base, vistos, log: [respuesta(0, 13)] }), c = curvaRitmo(r, base.fecha, now), d = diaPorDia(r, c, now);
  assert.equal(new Set(d.map((x) => new Date(x.t).toDateString())).size, d.length, 'una fila por día');
  const de = (dias) => d.find((x) => new Date(x.t).toDateString() === new Date(now + dias * DIA).toDateString());
  assert.deepEqual(de(-4).n, [1, 1, 1]);
  assert.deepEqual(de(-3).n, [2, 2, 2]);
  assert.deepEqual(de(0).n, [3, 3, 3]);
  assert.ok(!de(0).futuro && de(1).futuro);
  const ultimo = d[d.length - 1];
  assert.equal(ultimo.t, c.fin);
  assert.deepEqual(ultimo.n, c.escenarios.map((e) => e.puntos[e.puntos.length - 1][1]));
  assert.ok(de(5).n[0] <= de(5).n[1] && de(5).n[1] <= de(5).n[2]);
});

test('resumen_de_datos_cuenta_por_hora_dificultad_y_preguntas_nuevas', () => {
  const b = [{ id: 'x', dificultad: 'basica' }, { id: 'y', dificultad: 'avanzada' }];
  const a = (id, hora, correcta, ms, dia = 20) => ({ id, correcta, ms, now: new Date(2027, 0, dia, hora).getTime() });
  const d = resumenDatos({ bank: b, log: [a('x', 8, false, 40000, 19), a('x', 9, true, 10000), a('y', 22, true, 20000), a('y', 23, true, null), a('borrada', 14, true, 5000)] });
  assert.deepEqual([d.total, d.distintas, d.dias.length, d.horas * 3600], [5, 3, 2, 75]);
  assert.deepEqual(d.franjas.map((f) => [f.nombre, f.ok, f.n]), [['Mañana', 1, 2], ['Tarde', 1, 1], ['Noche', 2, 2]]);
  assert.deepEqual(d.dificultad.map((f) => [f.nombre, f.ok, f.n]), [['Básica', 1, 2], ['Avanzada', 2, 2]]);
  assert.deepEqual(d.vez.map((f) => [f.nombre, f.ok, f.n]), [['Primera vez que la ves', 2, 3], ['Ya la habías visto', 2, 2]]);
  assert.deepEqual([d.segBien, d.segMal], [10, 40]);
  assert.deepEqual(d.dias.map((x) => [x.n, x.ok, Math.round(x.ms / 1000)]), [[1, 0, 40], [4, 4, 35]]);
});
