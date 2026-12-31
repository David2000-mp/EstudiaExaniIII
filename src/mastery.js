import { dueQuestions, DAY_MS } from './srs.js';
import { UNIDOS } from './unidos.js';
export const DOMINIO_MIN_RESPUESTAS = 5;
export const DOMINIO_UMBRAL = 0.8;
const MIN_PARA_RECOMENDAR = 5;

function logOf(state, bank, filtro) {
  const byId = new Map(bank.map((q) => [q.id, q]));
  return state.log.filter((e) => byId.has(e.id) && filtro(byId.get(e.id)));
}

// Las respuestas más recientes a preguntas distintas (las que cuentan para el dominio y la prioridad).
function ultimasDistintas(log, n = DOMINIO_MIN_RESPUESTAS) {
  const vistos = new Set(), out = [];
  for (let i = log.length - 1; i >= 0 && out.length < n; i--) {
    if (vistos.has(log[i].id)) continue;
    vistos.add(log[i].id);
    out.push(log[i]);
  }
  return out;
}

// Dominado = las 5 respuestas más recientes a preguntas DISTINTAS del tema, con >= 80 % de aciertos.
// Con exámenes registrados (la app), un tema con examen posible solo queda dominado si además se aprobó su examen.
// aprobados: Set de «área|tema».
let aprobados = null, reprobados = null;
export function fijaAprobados(set, no = null) { aprobados = set; reprobados = no; }
export function topicMastery(state, bank, area, tema) {
  const del = (q) => q.area === area && q.tema === tema;
  const m = poolMastery(state, bank, del);
  if (reprobados && reprobados.has(area + '|' + tema)) return { ...m, estado: 'en-progreso' };
  if (m.estado !== 'dominado' || !aprobados || aprobados.has(area + '|' + tema) || bank.filter(del).length < DOMINIO_MIN_RESPUESTAS) return m;
  return { ...m, estado: 'en-progreso' };
}

// Subtema visto: en algún momento, 4 de sus últimas 5 preguntas distintas contestadas en exámenes estuvieron bien. Ya logrado, no se pierde.
// Evidencia: los exámenes guardados (hist: {fecha, resp}) y las respuestas marcadas «ex» del registro. -> Map «área|lección» -> cuándo se logró.
export const SUBTEMA_MIN = 5, SUBTEMA_BIEN = 4;
// Desde esta fecha solo el examen del tema aprobado y el diagnóstico del tema marcan subtemas como vistos. Lo demostrado antes (4 de 5) se conserva.
export const UN_SOLO_EXAMEN = Date.UTC(2026, 11, 25);
// Se mira el resultado de su área: inglés no suma al global.
const aprobo = (v) => {
  const r = v.tema && !v.tema.diag && !v.diag && v.resultado && ((v.resultado.porArea || {})[v.tema.area] || v.resultado.global);
  return !!(r && r.total && r.aciertos / r.total >= DOMINIO_UMBRAL);
};
// El examen general marca todo el tema; el de un subtema (tema.leccion), solo ese subtema.
export function examenDeTemaAprobado(v) { return aprobo(v) && !v.tema.leccion; }
export function examenDeSubtemaAprobado(v) { return aprobo(v) && !!v.tema.leccion; }
// Diagnóstico del tema: un subtema queda visto con 3 de 3, o con a lo más un fallo cuando ya van 5 preguntas o más.
export const diagnosticoDomina = (aciertos, total) => total >= 3 && (aciertos === total || (total >= 5 && total - aciertos <= 1));
export function subtemasVistos(hist, log, bank, lecciones = {}) {
  const byId = new Map(bank.map((q) => [q.id, q]));
  // «marca»: diagnósticos con la regla nueva; sus respuestas no cuentan además por la de 4 de 5.
  const respuestas = hist.filter((v) => !(v.tema && v.tema.marca)).flatMap((v) => Object.entries(v.resp || {}).map(([id, l]) => ({ id, ok: !!byId.get(id) && byId.get(id).clave === l, now: v.fecha })))
    .concat(log.filter((e) => e.ex).map((e) => ({ id: e.id, ok: e.correcta, now: e.now })));
  const ultimas = new Map(), vistos = new Map();
  for (const r of respuestas.filter((r) => r.now < UN_SOLO_EXAMEN).sort((a, b) => a.now - b.now)) {
    const q = byId.get(r.id);
    if (!q || !q.leccion) continue;
    const k = q.area + '|' + (q.antes || q.leccion), m = ultimas.get(k) || ultimas.set(k, new Map()).get(k);
    m.delete(r.id); m.set(r.id, r.ok);
    if (!vistos.has(k) && m.size >= SUBTEMA_MIN && [...m.values()].slice(-SUBTEMA_MIN).filter(Boolean).length >= SUBTEMA_BIEN) vistos.set(k, r.now);
  }
  for (const v of hist.filter((x) => x.tema && x.tema.marca)) {
    const qs = v.tema.ids.map((id) => byId.get(id)).filter(Boolean).map((q) => ({ ...q, tema: !v.tema.unidos && q.antes || q.leccion }));
    for (const f of resumenDiagnostico(qs, v.resp || {})) {
      const k = f.area + '|' + f.tema;
      if (diagnosticoDomina(f.aciertos, f.total) && !(vistos.get(k) <= v.fecha)) vistos.set(k, v.fecha);
    }
  }
  // Solo las lecciones de ese tema: hay preguntas suyas que apuntan a lecciones de otro.
  for (const v of hist.filter(examenDeTemaAprobado)) {
    const delTema = v.tema.area + '|' + v.tema.tema;
    // «unidos»: hecho ya con los subtemas unidos; los anteriores también contaban para los que desaparecieron.
    const viejos = !v.tema.unidos ? Object.keys(UNIDOS).filter((u) => u.startsWith(delTema + '|')).map((u) => ({ titulo: u.split('|')[2] })) : [];
    for (const p of [...(lecciones[delTema] || {}).profundizacion || [], ...viejos]) {
      const k = v.tema.area + '|' + p.titulo;
      if (!(vistos.get(k) <= v.fecha)) vistos.set(k, v.fecha);
    }
  }
  for (const v of hist.filter(examenDeSubtemaAprobado)) {
    const k = v.tema.area + '|' + v.tema.leccion;
    if (!(vistos.get(k) <= v.fecha)) vistos.set(k, v.fecha);
  }
  for (const [u, { marca: nuevos }] of Object.entries(UNIDOS)) {
    const [area, , viejo] = u.split('|'), fecha = vistos.get(area + '|' + viejo);
    if (fecha === undefined) continue;
    vistos.delete(area + '|' + viejo);
    for (const t of nuevos) if (!(vistos.get(area + '|' + t) <= fecha)) vistos.set(area + '|' + t, fecha);
  }
  return vistos;
}

// Mismo criterio sobre cualquier subconjunto de preguntas (p. ej. las de una lección: q.leccion === título).
export function poolMastery(state, bank, filtro) {
  const log = logOf(state, bank, filtro);
  if (!log.length) return { estado: 'sin-iniciar', respondidas: 0, precision: 0 };
  const recientes = ultimasDistintas(log);
  const precision = log.filter((e) => e.correcta).length / log.length;
  const okRecientes = recientes.filter((e) => e.correcta).length / DOMINIO_MIN_RESPUESTAS;
  const dominado = recientes.length === DOMINIO_MIN_RESPUESTAS && okRecientes >= DOMINIO_UMBRAL;
  return { estado: dominado ? 'dominado' : 'en-progreso', respondidas: log.length, precision };
}

export function areaStats(state, bank) {
  const out = {};
  for (const q of bank) out[q.area] ||= { respondidas: 0, precision: 0 };
  const areaOf = new Map(bank.map((q) => [q.id, q.area]));
  const aciertos = {};
  for (const e of state.log) {
    const a = areaOf.get(e.id);
    if (!a) continue;
    out[a].respondidas += 1;
    aciertos[a] = (aciertos[a] || 0) + (e.correcta ? 1 : 0);
  }
  for (const a of Object.keys(out)) out[a].precision = out[a].respondidas ? aciertos[a] / out[a].respondidas : 0;
  return out;
}

export function studyRecommendation(state, bank, now) {
  const vencidas = dueQuestions(state, now, bank);
  if (vencidas.length) return { tipo: 'repaso', n: vencidas.length, motivo: `Tienes ${vencidas.length} ${vencidas.length === 1 ? 'pregunta' : 'preguntas'} por repasar en el laboratorio de errores.` };
  const stats = areaStats(state, bank);
  const conDatos = Object.entries(stats).filter(([a, s]) => a !== 'extra' && s.respondidas >= MIN_PARA_RECOMENDAR);
  if (!conDatos.length) return { tipo: 'diagnostico', motivo: 'Aún no hay datos suficientes: haz una práctica corta en cada área.' };
  const [area, s] = conDatos.sort((x, y) => x[1].precision - y[1].precision)[0];
  return { tipo: 'practica', area, motivo: `Tu precisión más baja es en ${area} (${Math.round(s.precision * 100)} %).` };
}

// Reactivos del examen que le tocan a un tema (aproximado). Inglés no entra al global.
// shortcut: dentro de cada área se reparte por igual (salvo los dos bloques de Metodología); ajustar si hay un reparto oficial por tema.
const FUNDAMENTOS = ['Paradigmas de la investigación', 'Construcción del conocimiento científico'];
export const pesoTema = (area, tema, temasDelArea) => area === 'ingles' ? 0
  : area === 'metodologia' ? (FUNDAMENTOS.includes(tema) ? 10 / 2 : 20 / 3) : 30 / temasDelArea;

// Orden de estudio de lo que falta dominar: peso × (lo que falta). Sin respuestas, falta = 0.5.
// Las áreas se turnan según esos puntos; dentro de un área manda el orden de la ruta, para no saltarse requisitos.
// temas: [[area, tema]] en el orden de la ruta. enCurso: 'area|tema' que no cede el primer lugar a otra materia hasta dominarlo.
export function ordenEstudio(state, bank, temas, enCurso) {
  const cuantos = {};
  temas.forEach(([a]) => { cuantos[a] = (cuantos[a] || 0) + 1; });
  const filas = temas.map(([area, tema], i) => {
    const log = logOf(state, bank, (q) => q.area === area && q.tema === tema), ult = ultimasDistintas(log);
    const aciertos = ult.filter((e) => e.correcta).length, falta = 1 - (aciertos + 1) / (ult.length + 2);
    return { area, tema, i, aciertos, n: ult.length, falta, puntos: pesoTema(area, tema, cuantos[area]) * falta, ...topicMastery(state, bank, area, tema) };
  }).filter((f) => f.estado !== 'dominado');
  const porRuta = {};
  filas.forEach((f) => (porRuta[f.area] ||= []).push(f));   // filas ya viene en el orden de la ruta
  const orden = [...filas].sort((x, y) => y.puntos - x.puntos || x.i - y.i).map((f) => porRuta[f.area].shift());
  const k = orden.findIndex((f) => f.area + '|' + f.tema === enCurso);
  if (k > 0 && !orden.slice(0, k).some((f) => f.area === orden[k].area)) orden.unshift(...orden.splice(k, 1));   // nunca brinca un tema anterior de su materia
  return orden;
}

// Una sola regla para «qué toca hoy» (Inicio y Plan la comparten): errores vencidos, línea base, primer tema por prioridad, tema más flojo.
// temas: [[area, tema]] en el orden de la ruta.
export function queHacerHoy(state, bank, temas, now, enCurso, diagnosticado) {
  const vencidas = dueQuestions(state, now, bank);
  if (vencidas.length) return { tipo: 'repaso', n: vencidas.length };
  if (!diagnosticado && state.log.length < MIN_PARA_RECOMENDAR) return { tipo: 'diagnostico' };
  const [pendiente] = ordenEstudio(state, bank, temas, enCurso);
  if (pendiente) return { tipo: 'tema', area: pendiente.area, tema: pendiente.tema };
  const filas = temas.map(([area, tema]) => ({ area, tema, ...topicMastery(state, bank, area, tema) }));
  const debil = filas.filter((f) => f.respondidas >= MIN_PARA_RECOMENDAR).sort((a, b) => a.precision - b.precision)[0];
  return debil && debil.precision < 1 ? { tipo: 'debil', area: debil.area, tema: debil.tema, precision: debil.precision } : { tipo: 'simulacro' };
}

// Días de estudio: cuántos días distintos (hora local) tienen al menos una respuesta, y cuántos seguidos llevas hasta hoy.
// Aciertos por área: últimos 7 días contra los 7 anteriores. Cada pregunta cuenta una vez por semana (su última respuesta).
export const AVANCE_MIN = 10;
export function avanceSemanal(state, bank, now) {
  const areaDe = new Map(bank.map((q) => [q.id, q.area]));
  const semanas = [new Map(), new Map()];   // [esta, anterior]: id -> correcta
  for (const e of state.log) {
    const s = Math.floor((now - e.now) / (7 * DAY_MS));
    if ((s === 0 || s === 1) && areaDe.has(e.id)) semanas[s].set(e.id, e.correcta);
  }
  const out = [];
  for (const area of new Set(areaDe.values())) {
    const [a, b] = semanas.map((m) => { const r = [...m].filter(([id]) => areaDe.get(id) === area); return { n: r.length, p: r.filter(([, ok]) => ok).length / r.length }; });
    if (a.n >= AVANCE_MIN && b.n >= AVANCE_MIN) out.push({ area, antes: b.p, ahora: a.p, nAntes: b.n, nAhora: a.n });
  }
  return out;
}

// Compara un examen guardado con el anterior del mismo tipo (mismo tema, sección, parte del diagnóstico, simulacro completo o final).
// En el examen final, además, cada tema contra su último resultado en cualquier vuelta. temaDe: id de pregunta -> tema.
export function comparaExamen(previos, actual, temaDe) {
  const tipo = (v) => v.final ? (v.ronda === 1 ? 'final' : null) : v.tema ? (v.tema.diag ? 'dt:' : 't:') + v.tema.area + '|' + v.tema.tema + (v.tema.leccion ? '|' + v.tema.leccion : '')
    : v.diag ? 'd:' + [...new Set(Object.values(v.diag).flat().map(temaDe))].sort().join() : v.solo ? 's:' + v.solo : 'global';
  const suma = (rs) => rs.reduce((s, r) => ({ aciertos: s.aciertos + r.aciertos, total: s.total + r.total }), { aciertos: 0, total: 0 });
  const marcador = (v) => {
    if (v.base) return v.base;   // diagnóstico adaptable: solo la primera ronda es comparable
    const area = v.solo || (v.tema && v.tema.area);
    // El final cuenta todas sus preguntas, inglés y temas sin calificar incluidos.
    return v.temas ? suma(Object.values(v.resultado?.porArea || v.temas)) : area ? v.resultado.porArea[area] : v.diag ? suma(Object.values(v.resultado.porArea)) : v.resultado.global;
  };
  const viejos = previos.filter((v) => v.fecha < actual.fecha).sort((a, b) => b.fecha - a.fecha);
  const k = tipo(actual), antes = k && viejos.find((v) => tipo(v) === k);
  const temas = Object.entries(actual.temas || {}).map(([t, ahora]) => { const v = viejos.find((x) => x.temas && x.temas[t]); return v ? { tema: t.split('|')[1], antes: v.temas[t], ahora } : null; }).filter(Boolean);
  return { comparable: !!k, antes: antes ? { fecha: antes.fecha, ...marcador(antes) } : null, ahora: marcador(actual), temas };
}

const claveDia = (t) => { const d = new Date(t); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
export const diasEstudiados = (log) => new Set(log.map((e) => claveDia(e.now))).size;
export function rachaDias(log, now) {
  const dias = new Set(log.map((e) => claveDia(e.now)));
  let d = new Date(now);
  if (!dias.has(claveDia(d))) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12);   // hoy aún sin estudiar: la racha de ayer sigue viva
  let n = 0;
  while (dias.has(claveDia(d))) { n++; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12); }
  return n;
}

// Errores que toca repasar en los próximos n días; «hoy» incluye los atrasados.
export function repasosPorDia(state, bank, now, n = 7) {
  const hay = new Set(bank.map((q) => q.id)), hoy = new Date(now);
  const dias = Array.from({ length: n }, (_, i) => ({ fecha: new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i, 12).getTime(), n: 0 }));
  const pos = new Map(dias.map((d, i) => [claveDia(d.fecha), i]));
  for (const [id, v] of Object.entries(state.intentos)) {
    if (!hay.has(id) || !v.proximoRepaso) continue;
    const i = v.proximoRepaso <= now ? 0 : pos.get(claveDia(v.proximoRepaso));
    if (i !== undefined) dias[i].n += 1;
  }
  return dias;
}

// Mediana de segundos por pregunta (las 50 más recientes) en cada área. Los exámenes anteriores a esta medición no tienen tiempo (ms null o 0).
export function segundosPorArea(state, bank, minimo = 10) {
  const areaDe = new Map(bank.map((q) => [q.id, q.area])), tiempos = {};
  for (const e of state.log) if (e.ms > 0 && areaDe.has(e.id)) (tiempos[areaDe.get(e.id)] ||= []).push(e.ms);
  return Object.fromEntries(Object.entries(tiempos).filter(([, v]) => v.length >= minimo).map(([a, v]) => {
    const r = v.slice(-50).sort((x, y) => x - y);
    return [a, Math.round(r[Math.floor(r.length / 2)] / 1000)];
  }));
}

// De las últimas 5 preguntas distintas del tema, cuántas acertaste (la ventana que decide el dominio).
export function aciertosRecientes(state, bank, area, tema) {
  const ult = ultimasDistintas(logOf(state, bank, (q) => q.area === area && q.tema === tema));
  return { aciertos: ult.filter((e) => e.correcta).length, n: ult.length };
}

// Calificación de la app (1 a 10) con las últimas 10 preguntas distintas; null si hay menos de «minimo». No es de Ceneval.
// Se redondea hacia abajo: un 8 siempre es al menos 80 %.
export const NOTA_VENTANA = 10;
export function calificacion(state, bank, filtro, minimo = DOMINIO_MIN_RESPUESTAS) {
  const ult = ultimasDistintas(logOf(state, bank, filtro), NOTA_VENTANA);
  return ult.length < minimo ? null : Math.max(1, Math.floor(ult.filter((e) => e.correcta).length * 10 / ult.length));
}
export const colorNota = (n) => (n >= 8 ? 'bien' : n >= 6 ? 'apenas' : 'mal');

// Qué pasó con lo que has fallado: al cierre de cada semana, cuántas de esas preguntas ya contestas bien (tu última respuesta) y cuántas no.
export function erroresPorSemana(log, now, semanas = 8) {
  const orden = [...log].sort((x, y) => x.now - y.now), ultima = new Map(), falladas = new Set();
  let i = 0;
  return Array.from({ length: semanas }, (_, k) => {
    const fecha = now - (semanas - 1 - k) * 7 * DAY_MS;
    for (; i < orden.length && orden[i].now <= fecha; i++) { ultima.set(orden[i].id, orden[i].correcta); if (!orden[i].correcta) falladas.add(orden[i].id); }
    const corregidas = [...falladas].filter((id) => ultima.get(id)).length;
    return { fecha, corregidas, pendientes: falladas.size - corregidas };
  }).filter((s) => s.corregidas + s.pendientes);   // antes del primer error no hay dato: sin columna
}

// Respuestas por día (hora local) de los últimos n días, del más viejo a hoy.
export function porDia(log, now, n = 14) {
  const hoy = new Date(now);
  const dias = Array.from({ length: n }, (_, i) => ({ fecha: new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - (n - 1 - i), 12).getTime(), n: 0, ok: 0 }));
  const por = new Map(dias.map((d) => [claveDia(d.fecha), d]));
  for (const e of log) { const d = por.get(claveDia(e.now)); if (d) { d.n += 1; if (e.correcta) d.ok += 1; } }
  return dias;
}

// Diagnóstico por temas: nivel según los aciertos del tema (los en blanco cuentan como fallo).
export const nivelDiagnostico = (aciertos, total) => !total ? 'sin-datos' : aciertos / total < 0.5 ? 'estudiar' : aciertos / total < 0.8 ? 'reforzar' : 'bien';

// Resultado de un examen por temas: una fila por tema, de peor a mejor. qs: preguntas del examen; resp: { [id]: letra }.
export function resumenDiagnostico(qs, resp) {
  const t = new Map();
  for (const q of qs) {
    const k = q.area + '\u0000' + q.tema, f = t.get(k) || t.set(k, { area: q.area, tema: q.tema, aciertos: 0, total: 0 }).get(k);
    f.total += 1; if (resp[q.id] === q.clave) f.aciertos += 1;
  }
  return [...t.values()].map((f) => ({ ...f, nivel: nivelDiagnostico(f.aciertos, f.total) })).sort((a, b) => a.aciertos / a.total - b.aciertos / b.total || a.tema.localeCompare(b.tema));
}

// Del último diagnóstico o examen de cada tema: los subtemas donde fallaste y que no has demostrado después. -> Map «área|lección» -> nivel.
export function porRepasar(hist, log, bank, lecciones) {
  const byId = new Map(bank.map((q) => [q.id, q])), ultimo = new Map(), out = new Map();
  for (const v of [...hist].sort((a, b) => a.fecha - b.fecha)) if (v.tema) ultimo.set(v.tema.area + '|' + v.tema.tema + '|' + (v.tema.leccion || ''), v);
  // Del más viejo al más nuevo: lo último que contestaste de un subtema es lo que cuenta.
  for (const v of [...ultimo.values()].sort((a, b) => a.fecha - b.fecha)) {
    // El examen del tema trae preguntas que apuntan a lecciones de otro: esas no dicen nada de sus subtemas.
    const suyas = new Set((((lecciones || {})[v.tema.area + '|' + v.tema.tema] || {}).profundizacion || []).map((p) => p.titulo));
    const qs = (v.tema.ids || []).map((id) => byId.get(id)).filter((q) => q && (v.tema.diag || suyas.has(q.leccion))).map((q) => ({ ...q, tema: q.leccion }));
    const despues = subtemasVistos(hist.filter((x) => x.fecha > v.fecha), log.filter((e) => e.now > v.fecha), bank, lecciones);
    for (const f of resumenDiagnostico(qs, v.resp || {})) {
      const k = f.area + '|' + f.tema;
      if (f.nivel !== 'bien' && !despues.has(k)) out.set(k, f.nivel); else out.delete(k);
    }
  }
  return out;
}

// Temas a reforzar: con >= 3 respuestas y menos de 60 % de aciertos en las últimas 5. Se actualiza solo conforme practicas (si mejoras, el tema sale).
export function temasDebiles(state, bank) {
  const out = [];
  const temas = new Map(bank.filter((q) => q.area !== 'extra').map((q) => [q.area + '\u0000' + q.tema, [q.area, q.tema]]));
  for (const [area, tema] of temas.values()) {
    const log = logOf(state, bank, (q) => q.area === area && q.tema === tema);
    if (log.length < 3) continue;
    const ult = log.slice(-5), precision = ult.filter((e) => e.correcta).length / ult.length;
    if (precision < 0.6) out.push({ area, tema, precision, respondidas: log.length });
  }
  return out.sort((a, b) => a.precision - b.precision || b.respondidas - a.respondidas);
}

// Mi ruta de estudio: áreas en orden (la primera sin terminar es «actual»), temas que faltan y, con fecha de examen, cuántos por semana.
// areas: [{ area, temas: [{ tema, estado }] }] con estado 'dominado' | 'en-progreso' | 'sin-iniciar'.
export function planRuta(areas, fechaExamen, now) {
  const filas = areas.map(({ area, temas }) => {
    const dominados = temas.filter((t) => t.estado === 'dominado').length, enProgreso = temas.filter((t) => t.estado === 'en-progreso').length;
    return { area, total: temas.length, dominados, enProgreso, pendientes: temas.length - dominados };
  });
  const actual = (filas.find((f) => f.pendientes > 0) || {}).area || null;
  const out = filas.map((f) => ({ ...f, estado: f.pendientes === 0 ? 'completa' : f.area === actual ? 'actual' : 'siguiente' }));
  const temasPendientes = filas.reduce((s, f) => s + f.pendientes, 0);
  const dias = fechaExamen ? Math.ceil((new Date(fechaExamen + 'T00:00:00').getTime() - now) / 86400000) : null;
  const porSemana = dias !== null && dias >= 0 ? Math.ceil(temasPendientes / Math.max(1, Math.ceil(dias / 7))) : null;
  return { areas: out, actual, temasPendientes, dias, porSemana };
}
