// Ritmo de estudio y proyección hasta el examen. Todo sale de la actividad guardada.
// Unidad: subtema (lección). «Dominado» = demostrado en exámenes. «Estudiado» = abriste la lección o contestaste preguntas suyas.
const DIA = 86400000, PAUSA = 30 * 60000, TOPE_PREGUNTA = 5 * 60000;
export const DATOS_MIN = 3;   // días con actividad para opinar sobre el ritmo
export const ESCENARIOS = [['conservador', 0.7], ['realista', 1], ['optimista', 1.3]];
const diaTexto = (t) => new Date(t).toDateString();
const unicos = (a) => new Set(a).size;
const suma = (a) => a.reduce((s, x) => s + x, 0);
const mediana = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const agrupa = (a, clave) => a.reduce((m, x) => { const k = clave(x); (m.get(k) || m.set(k, []).get(k)).push(x); return m; }, new Map());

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

  // Ritmo reciente: lo dominado en las últimas 2 semanas (mínimo 7 días, para que un solo día bueno no infle la proyección).
  const antiguedad = act.length ? Math.ceil((now - act[0].t) / DIA) : 0, ventana = Math.min(14, Math.max(7, antiguedad));
  const ritmo = dom.filter(([, t]) => t > now - ventana * DIA).length / ventana;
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

  // Tiempo respondiendo: cada pregunta de práctica y la duración de cada examen (sin pasar de su límite).
  const tiempos = log.filter((e) => e.ms > 0).map((e) => ({ t: e.now, ms: Math.min(e.ms, TOPE_PREGUNTA) }))
    .concat(examenes.filter((v) => v.id > 0 && v.minutos).map((v) => ({ t: v.fecha, ms: Math.max(0, Math.min(v.fecha - v.id, suma(Object.values(v.minutos)) * 60000)) })));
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
