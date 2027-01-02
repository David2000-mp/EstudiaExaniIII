// Ritmo de estudio y proyección hasta el examen. Todo sale de la actividad guardada.
// Unidad: subtema (lección). «Dominado» = demostrado en exámenes. «Estudiado» = abriste la lección o contestaste preguntas suyas.
const DIA = 86400000, PAUSA = 30 * 60000;
export const TOPE_PREGUNTA = 5 * 60000;
export const DATOS_MIN = 3;   // días con actividad para opinar sobre el ritmo
export const ESCENARIOS = [['conservador', 0.7], ['realista', 1], ['optimista', 1.3]];
const diaTexto = (t) => new Date(t).toDateString();
const unicos = (a) => new Set(a).size;
const suma = (a) => a.reduce((s, x) => s + x, 0);
export const mediana = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const agrupa = (a, clave) => a.reduce((m, x) => { const k = clave(x); (m.get(k) || m.set(k, []).get(k)).push(x); return m; }, new Map());

// Mínimos cuadrados con intercepto: una variable (regresión lineal) o varias (múltiple). X: una fila de variables por dato.
// null si no alcanzan los datos o las variables no varían lo suficiente para separarlas.
export function regresion(X, y) {
  const n = y.length, k = n ? X[0].length : 0;
  if (n < k + 2) return null;
  const F = X.map((f) => [1, ...f]);
  const M = F[0].map((_, i) => [...F[0].map((__, j) => suma(F.map((f) => f[i] * f[j]))), suma(F.map((f, r) => f[i] * y[r]))]);
  for (let c = 0; c <= k; c++) {   // Gauss-Jordan con pivote
    let p = c;
    for (let r = c + 1; r <= k; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-8) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r <= k; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let j = c; j <= k + 1; j++) M[r][j] -= f * M[c][j];
    }
  }
  const coef = M.map((f, i) => f[k + 1] / f[i]);
  const predice = (x) => coef[0] + suma(x.map((v, i) => v * coef[i + 1]));
  const media = suma(y) / n, resto = suma(y.map((v, i) => (v - predice(X[i])) ** 2)), total = suma(y.map((v) => (v - media) ** 2));
  return { coef, predice, n, r2: total ? Math.max(0, 1 - resto / total) : 0, error: Math.sqrt(resto / (n - k - 1)) };
}

export const DIAS_MODELO = 5, DIAS_MULTIPLE = 8;
const MARGEN_MAX = 15;   // con un margen mayor (±) el pronóstico no dice nada útil y no se muestra
// t de Student (aproximación de Cornish-Fisher) para «gl» grados de libertad: con pocos días el margen es más ancho.
const tStudent = (z, gl) => z + (z ** 3 + z) / (4 * gl) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * gl ** 2);
const acota = (v) => Math.max(0, Math.min(100, v));
// Días de calendario desde hoy: 0 = hoy, -1 = ayer.
const diaRelativo = (t, now) => Math.round((new Date(t).setHours(12, 0, 0, 0) - new Date(now).setHours(12, 0, 0, 0)) / DIA);

// Modelos sobre tu rendimiento: aciertos (general y por área), qué los mueve y tiempo por pregunta. Todo por día de estudio.
export function analizaRendimiento({ log, bank, fecha, now }) {
  const areaDe = new Map(bank.map((q) => [q.id, q.area])), vistas = new Set();
  const filas = log.filter((e) => areaDe.has(e.id)).sort((a, b) => a.now - b.now)
    .map((e) => { const nueva = !vistas.has(e.id); vistas.add(e.id); return { ...e, nueva, area: areaDe.get(e.id) }; });
  const faltan = fecha ? Math.ceil((new Date(fecha + 'T00:00:00').getTime() - now) / DIA) : 0, hasta = faltan > 0 ? faltan : 14;
  const porArea = agrupa(filas, (e) => e.area);
  const serie = (lista, minimo) => [...agrupa(lista, (e) => diaTexto(e.now)).values()].filter((es) => es.length >= minimo).map((es) => ({
    x: diaRelativo(es[0].now, now), n: es.length, pct: es.filter((e) => e.correcta).length / es.length * 100,
    nuevas: es.filter((e) => e.nueva).length / es.length * 100 }));
  const tendencia = (dias, minimo) => {
    const recta = dias.length >= minimo && regresion(dias.map((d) => [d.x]), dias.map((d) => d.pct));
    if (!recta) return null;
    const n = dias.length, media = suma(dias.map((d) => d.x)) / n, sxx = suma(dias.map((d) => (d.x - media) ** 2));
    // Contestar pocas preguntas al día ya trae azar. Si tus días salen parecidos por suerte, se promedia con ese azar y el margen no se encoge.
    const p = (suma(dias.map((d) => d.pct * d.n / 100)) + 1) / (suma(dias.map((d) => d.n)) + 2);
    const azar = 1e4 * p * (1 - p) * suma(dias.map((d) => 1 / d.n)) / n;
    const ruido = Math.sqrt(Math.max(recta.error ** 2, (recta.error ** 2 + azar) / 2));
    // Margen de la recta en el día x: en 8 de cada 10 casos el nivel real queda dentro, si el ritmo se mantiene.
    const margen = (x) => tStudent(1.2816, n - 2) * ruido * Math.sqrt(1 / n + (x - media) ** 2 / sxx);
    const al = recta.predice([hasta]);
    return { recta, margen, porSemana: recta.coef[1] * 7, al: acota(al), bajo: acota(al - margen(hasta)), alto: acota(al + margen(hasta)),
      // Claro: la pendiente supera el azar (95 %). Si no, no se dice que sube ni que baja.
      claro: Math.abs(recta.coef[1]) > tStudent(1.96, n - 2) * ruido / Math.sqrt(sxx),
      // Fiable: margen útil, dentro de 0 a 100 y sin prolongar más del doble de lo ya visto.
      fiable: margen(hasta) <= MARGEN_MAX && hasta <= -2 * dias[0].x && acota(al) === al };
  };

  const dias = serie(filas, 5);
  let multiple = null;
  const modelo = dias.length >= DIAS_MULTIPLE && regresion(dias.map((d) => [d.x, d.n / 10, d.nuevas / 10]), dias.map((d) => d.pct));
  if (modelo) {
    const [, porDia, porDiez, porNuevas] = modelo.coef;
    // Sin pronóstico con estos tres factores: en simulaciones fallaba por 15 puntos o más la mayoría de las veces.
    multiple = { r2: modelo.r2, n: modelo.n, porSemana: porDia * 7, porDiez, porNuevas };
  }
  const areas = [...porArea].map(([area, lista]) => ({ area, ...tendencia(serie(lista, 3), DIAS_MODELO) }));
  const tiempos = {};
  for (const [area, lista] of porArea) {
    const d = [...agrupa(lista.filter((e) => e.ms > 0), (e) => diaTexto(e.now)).values()].filter((es) => es.length >= 3);
    const recta = d.length >= 4 && regresion(d.map((es) => [diaRelativo(es[0].now, now)]), d.map((es) => mediana(es.map((e) => Math.min(e.ms, TOPE_PREGUNTA))) / 1000));
    if (recta) tiempos[area] = { porSemana: recta.coef[1] * 7, al: Math.max(1, recta.predice([hasta])) };
  }
  return { dias, hasta, hayExamen: faltan > 0, general: tendencia(dias, DIAS_MODELO), multiple, areas, tiempos };
}

// Regresión logística con penalización: probabilidad de un sí o no. muestras: [{ x: { variable: valor }, y: 0 | 1 }].
// La penalización (todo menos «base») acerca al promedio lo que tiene pocos datos. El paso por variable garantiza que converge.
export function logistica(muestras, castigo = 2, vueltas = 600) {
  const w = {}, paso = {};
  for (const { x } of muestras) {
    const largo = suma(Object.values(x).map(Math.abs));
    for (const k in x) { w[k] = 0; paso[k] = (paso[k] ?? (k === 'base' ? 0 : castigo)) + 0.25 * Math.abs(x[k]) * largo; }
  }
  const predice = (x) => { let z = 0; for (const k in x) z += (w[k] || 0) * x[k]; return 1 / (1 + Math.exp(-z)); };
  for (let v = 0; v < vueltas; v++) {
    const g = {};
    for (const k in w) g[k] = k === 'base' ? 0 : -castigo * w[k];
    for (const { x, y } of muestras) { const falta = y - predice(x); for (const k in x) g[k] += falta * x[k]; }
    for (const k in w) if (paso[k]) w[k] += g[k] / paso[k];
  }
  return predice;
}

export const RESPUESTAS_PROB = 20;
// Probabilidad de acertar hoy una pregunta nueva de cada subtema. Variables: área, subtema, semanas transcurridas y si la pregunta se repite.
export function probabilidadSubtemas({ log, bank, now }) {
  const preg = new Map(bank.map((q) => [q.id, q])), vistas = new Set(), cuenta = new Map();
  const muestras = log.filter((e) => preg.has(e.id)).sort((a, b) => a.now - b.now).map((e) => {
    const q = preg.get(e.id), k = q.area + '|' + q.leccion, repetida = vistas.has(e.id) ? 1 : 0;
    vistas.add(e.id);
    cuenta.set(k, (cuenta.get(k) || 0) + 1);
    return { x: { base: 1, semanas: diaRelativo(e.now, now) / 7, repetida, ['a:' + q.area]: 1, ['s:' + k]: 1 }, y: e.correcta ? 1 : 0 };
  });
  if (muestras.length < RESPUESTAS_PROB) return null;
  const predice = logistica(muestras);
  return { n: muestras.length, subtemas: new Map([...cuenta].map(([k, n]) => [k,
    { n, p: predice({ base: 1, ['a:' + k.slice(0, k.indexOf('|'))]: 1, ['s:' + k]: 1 }) }])) };
}

// temas: [{ id, subtemas: ['área|lección'] }] · vistos: Map subtema -> cuándo se dominó · abiertas: { subtema: cuándo se abrió }
// log: respuestas guardadas · examenes: registros del historial con su «id» (hora de inicio) · fecha: 'AAAA-MM-DD' o ''.
export function analizaRitmo({ temas, vistos, abiertas, log, examenes, bank, fecha, now }) {
  const todos = new Set(temas.flatMap((t) => t.subtemas));
  const temaDe = new Map(temas.flatMap((t) => t.subtemas.map((k) => [k, t.id])));
  const temasDe = (lista) => unicos(lista.map((a) => temaDe.get(a.k)).filter(Boolean));
  const subDe = new Map(bank.map((q) => [q.id, q.area + '|' + q.leccion]));
  const act = log.map((e) => ({ t: e.now, k: todos.has(subDe.get(e.id)) ? subDe.get(e.id) : null }))
    .concat(Object.entries(abiertas).filter(([k]) => todos.has(k)).map(([k, t]) => ({ t, k })))
    .sort((a, b) => a.t - b.t);
  const dom = [...vistos].filter(([k]) => todos.has(k));
  const claves = (lista) => lista.map((a) => a.k).filter(Boolean);

  // Avance
  const tocados = new Set(claves(act));
  const temasHechos = temas.filter((t) => t.subtemas.length && t.subtemas.every((k) => vistos.has(k)))
    .map((t) => ({ id: t.id, cuando: Math.max(...t.subtemas.map((k) => vistos.get(k))) }));
  const total = todos.size, dominados = dom.length, pendientes = total - dominados, temasPendientes = temas.length - temasHechos.length;
  const avance = { total, dominados, estudiados: [...tocados].filter((k) => !vistos.has(k)).length, pendientes,
    sinEmpezar: [...todos].filter((k) => !tocados.has(k) && !vistos.has(k)).length, pct: total ? dominados / total : 0,
    temas: temas.length, temasHechos: temasHechos.length, temasPendientes };

  // Hoy, esta semana y la anterior (días de calendario)
  const d = new Date(now), ini = (atras) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - atras).getTime();
  const periodo = (desde, hasta) => {
    const a = act.filter((x) => x.t >= desde && x.t < hasta);
    return { estudiados: unicos(claves(a)), temasEstudiados: temasDe(a), dominados: dom.filter(([, t]) => t >= desde && t < hasta).length,
      temas: temasHechos.filter((t) => t.cuando >= desde && t.cuando < hasta).length };
  };
  const hoy = periodo(ini(0), Infinity), semana = periodo(ini(6), Infinity), anterior = periodo(ini(13), ini(6));

  // Ritmo reciente: pendiente de la regresión lineal de lo dominado, día a día, en las últimas 2 semanas (mínimo 7 días).
  const antiguedad = act.length ? Math.ceil((now - act[0].t) / DIA) : 0, ventana = Math.min(14, Math.max(7, antiguedad));
  const cierres = Array.from({ length: ventana + 1 }, (_, i) => dom.filter(([, t]) => t <= now - (ventana - i) * DIA).length);
  const ritmo = Math.max(0, regresion(cierres.map((_, i) => [i]), cierres).coef[1]);
  const porDia = agrupa(act, (x) => diaTexto(x.t)), diasActivos = porDia.size;

  // Meta y proyección
  const dias = fecha ? Math.ceil((new Date(fecha + 'T00:00:00').getTime() - now) / DIA) : null;
  const semanas = dias > 0 ? Math.max(1, dias / 7) : null;
  const meta = dias > 0 ? { subDia: pendientes / dias, subSemana: Math.ceil(pendientes / semanas), temasDia: temasPendientes / dias, temasSemana: Math.ceil(temasPendientes / semanas) } : null;
  const escenarios = ESCENARIOS.map(([nombre, factor]) => {
    const r = ritmo * factor, faltan = !pendientes ? 0 : r ? Math.ceil(pendientes / r - 1e-9) : null;
    return { nombre, porSemana: r * 7, termina: faltan === null ? null : now + faltan * DIA,
      margen: faltan === null || dias === null ? null : dias - faltan,
      cubre: dias === null || !total ? null : Math.min(1, (dominados + r * Math.max(0, dias)) / total) };
  });
  const estado = !pendientes ? 'completado' : dias === null ? 'sin-fecha' : dias <= 0 ? 'pasada' : diasActivos < DATOS_MIN ? 'sin-datos'
    : ritmo >= meta.subDia ? 'en-camino' : ritmo * 1.5 >= meta.subDia ? 'en-riesgo' : 'rezagado';

  // Hábitos
  const sesiones = [];
  act.forEach((x, i) => { if (!i || x.t - act[i - 1].t > PAUSA) sesiones.push([]); sesiones[sesiones.length - 1].push(x); });
  const porSesion = sesiones.map((s) => unicos(claves(s))).filter(Boolean);
  const porSemanaDia = agrupa(act, (x) => new Date(x.t).getDay());
  const primero = agrupa(act.filter((x) => x.k), (x) => x.k);
  const tardanzas = dom.filter(([k]) => primero.has(k)).map(([k, t]) => Math.max(0, t - primero.get(k)[0].t) / DIA);
  const tardanzaTema = temasHechos.map((h) => {
    const ts = temas.find((t) => t.id === h.id).subtemas.flatMap((k) => (primero.get(k) || []).map((x) => x.t));
    return ts.length ? Math.max(0, h.cuando - Math.min(...ts)) / DIA : null;
  }).filter((x) => x !== null);

  // Evaluaciones: las del historial y los exámenes cortos (respuestas sin ayuda con el mismo número de intento).
  const evaluaciones = examenes.map((v) => ({ t: v.fecha, ok: v.resultado.global.aciertos, n: v.resultado.global.total, diag: !!v.diag }))
    .concat([...agrupa(log.filter((e) => typeof e.ex === 'number'), (e) => e.ex).values()].map((es) => ({ t: es[0].now, ok: es.filter((e) => e.correcta).length, n: es.length })));
  const calificables = evaluaciones.filter((e) => !e.diag && e.n);
  const alcance = Math.min(28, Math.max(7, antiguedad));

  // Tiempo respondiendo: cada pregunta del registro y, de cada examen, lo que no esté ya ahí.
  // Con «tiempos» las contestadas ya cuentan en el registro y solo falta lo gastado en blanco; sin él, la duración del examen (sin pasar de su límite).
  const delExamen = (v) => v.tiempos ? suma(Object.entries(v.tiempos).filter(([id]) => !(v.resp || {})[id]).map(([, ms]) => Math.min(ms, TOPE_PREGUNTA)))
    : Math.max(0, Math.min(v.fecha - v.id, suma(Object.values(v.minutos)) * 60000));
  const tiempos = log.filter((e) => e.ms > 0).map((e) => ({ t: e.now, ms: Math.min(e.ms, TOPE_PREGUNTA) }))
    .concat(examenes.filter((v) => v.id > 0 && v.minutos).map((v) => ({ t: v.fecha, ms: delExamen(v) })));
  const diasConTiempo = unicos(tiempos.map((x) => diaTexto(x.t)));

  const habitos = {
    diasActivos,
    temasPorDia: diasActivos ? suma([...porDia.values()].map(temasDe)) / diasActivos : 0,
    temasPorSesion: sesiones.length ? temasHechos.length / sesiones.length : 0,
    subtemasPorDia: diasActivos ? suma([...porDia.values()].map((a) => unicos(claves(a)))) / diasActivos : 0,
    subtemasPorSesion: porSesion.length ? suma(porSesion) / porSesion.length : 0,
    diaFuerte: diasActivos >= DATOS_MIN ? [...porSemanaDia].sort((a, b) => b[1].length - a[1].length)[0][0] : null,
    diasSubtema: tardanzas.length >= DATOS_MIN ? mediana(tardanzas) : null,
    diasTema: tardanzaTema.length ? mediana(tardanzaTema) : null,
    examenesPorSemana: evaluaciones.filter((e) => e.t > now - alcance * DIA).length / (alcance / 7),
    examenes: evaluaciones.length,
    aprobados: calificables.length ? calificables.filter((e) => e.ok / e.n >= 0.8).length / calificables.length : null,
    minutosDia: diasConTiempo >= DATOS_MIN ? suma(tiempos.map((x) => x.ms)) / 60000 / diasConTiempo : null,
    tendencia: semana.estudiados > anterior.estudiados ? 'sube' : semana.estudiados < anterior.estudiados ? 'baja' : 'igual',
  };
  const ritmoTemas = temasHechos.filter((t) => t.cuando > now - ventana * DIA).length / ventana;
  const logrados = dom.map(([, t]) => t).sort((a, b) => a - b);
  return { avance, hoy, semana, anterior, ritmo, ritmoTemas, ventana, dias, meta, escenarios, estado, habitos, logrados };
}

// Puntos de la gráfica: lo dominado hasta hoy y, desde hoy, cada escenario hasta el examen (sin fecha: hasta terminar, máximo 120 días).
export function curvaRitmo(r, fecha, now) {
  const { total, dominados } = r.avance, examen = fecha ? new Date(fecha + 'T00:00:00').getTime() : 0, hayExamen = examen > now;
  const termina = r.escenarios[1].termina;
  const fin = hayExamen ? examen : Math.max(now + 7 * DIA, Math.min(termina || now + 30 * DIA, now + 120 * DIA));
  const ini = Math.min(r.logrados.length ? r.logrados[0] - DIA : now, now - 7 * DIA);
  const real = [];
  for (let t = ini; t < now; t += DIA) real.push([t, r.logrados.filter((x) => x <= t).length]);
  real.push([now, dominados]);
  const escenarios = r.escenarios.map((e) => {
    const porDia = e.porSemana / 7, lleno = porDia ? now + (total - dominados) / porDia * DIA : Infinity;
    // Con fecha, el último punto es el mismo «Temario al examen» de la tabla.
    const alFinal = hayExamen ? e.cubre * total : Math.min(total, dominados + porDia * (fin - now) / DIA);
    return { nombre: e.nombre, puntos: lleno < fin ? [[now, dominados], [lleno, total], [fin, total]] : [[now, dominados], [fin, alFinal]] };
  });
  return { ini, fin, hayExamen, real, escenarios };
}

// Lo dominado día por día: lo que llevabas al terminar cada día y, desde hoy, lo que llevarías en cada escenario de la curva.
export function diaPorDia(r, c, now) {
  const mediodia = (t) => new Date(t).setHours(12, 0, 0, 0), filas = [];
  for (let t = mediodia(c.ini); t < mediodia(now); t += DIA) {
    const n = r.logrados.filter((x) => x < new Date(t).setHours(24, 0, 0, 0)).length;
    filas.push({ t, n: [n, n, n], futuro: false });
  }
  const en = (puntos, t) => {
    const i = puntos.findIndex(([x]) => x >= t);
    if (i <= 0) return puntos[i ? puntos.length - 1 : 0][1];
    const [x0, y0] = puntos[i - 1], [x1, y1] = puntos[i];
    return y0 + (y1 - y0) * (t - x0) / (x1 - x0);
  };
  for (let i = 0; i <= Math.ceil((c.fin - now) / DIA); i++) {
    const t = Math.min(c.fin, now + i * DIA);
    filas.push({ t, n: c.escenarios.map((e) => en(e.puntos, t)), futuro: i > 0 });
  }
  return filas;
}

const HORAS = [['Madrugada', 6], ['Mañana', 12], ['Tarde', 19], ['Noche', 24]];
const NIVELES = [['basica', 'Básica'], ['intermedia', 'Intermedia'], ['avanzada', 'Avanzada']];
// Cuentas sobre lo que ya está guardado de cada respuesta: cuándo, cuánto tardaste y si la acertaste.
export function resumenDatos({ log, bank }) {
  const preg = new Map(bank.map((q) => [q.id, q])), vistas = new Set();
  const filas = [...log].sort((a, b) => a.now - b.now).map((e) => { const nueva = !vistas.has(e.id); vistas.add(e.id); return { ...e, nueva }; });
  const cuenta = (nombre, es) => ({ nombre, n: es.length, ok: es.filter((e) => e.correcta).length });
  const grupos = (nombres, de) => nombres.map(([k, nombre]) => cuenta(nombre, filas.filter((e) => de(e) === k))).filter((g) => g.n);
  const tiempo = (e) => Math.min(e.ms || 0, TOPE_PREGUNTA);
  const segundos = (ok) => { const t = filas.filter((e) => e.correcta === ok && e.ms > 0).map(tiempo); return t.length ? Math.round(mediana(t) / 1000) : null; };
  return { total: filas.length, distintas: vistas.size, horas: suma(filas.map(tiempo)) / 3600000,
    dias: [...agrupa(filas, (e) => diaTexto(e.now)).values()].map((es) => ({ t: es[0].now, ...cuenta('', es), ms: suma(es.map(tiempo)) })),
    franjas: grupos(HORAS.map(([n]) => [n, n]), (e) => HORAS.find(([, h]) => new Date(e.now).getHours() < h)[0]),
    dificultad: grupos(NIVELES, (e) => (preg.get(e.id) || {}).dificultad),
    vez: grupos([[true, 'Primera vez que la ves'], [false, 'Ya la habías visto']], (e) => e.nueva),
    segBien: segundos(true), segMal: segundos(false) };
}
