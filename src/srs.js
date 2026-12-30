export const DAY_MS = 86400000;
export const INTERVALOS_DIAS = [1, 3, 7, 14];
export const INTERVALOS_EXAMEN = [1, 2, 3, 4, 5];   // cuando los de arriba (25 días) ya no caben antes del examen

const inicioExamen = (fecha) => (fecha ? new Date(fecha + 'T00:00:00').getTime() : 0);
// ¿Los intervalos normales ya no caben antes del examen?
const examenCerca = (now, fecha) => inicioExamen(fecha) > now && inicioExamen(fecha) - now < INTERVALOS_DIAS.reduce((a, b) => a + b) * DAY_MS;

// Cuándo toca repasar: con el examen cerca se usa la tabla corta y nada queda para después de la víspera.
// fecha: 'AAAA-MM-DD' o vacía. Devuelve null si con este nivel la pregunta ya está dominada.
function fechaRepaso(nivel, now, fecha) {
  const examen = inicioExamen(fecha), cerca = examenCerca(now, fecha);
  const tabla = cerca ? INTERVALOS_EXAMEN : INTERVALOS_DIAS;
  if (nivel >= tabla.length) return null;
  const toca = now + tabla[nivel] * DAY_MS, vispera = examen - DAY_MS;
  return cerca && vispera > now ? Math.min(toca, vispera) : toca;
}

export function emptyState() { return { intentos: {}, log: [] }; }

// Fallar -> nivel 0 (repaso en 1 día). Acertar una pregunta cuyo repaso ya venció -> sube de nivel; al terminar la tabla queda graduada.
// ex: número del examen sin ayuda en que se contestó (cuenta como evidencia del subtema).
// fx (en el registro): fecha de examen con la que se usó la tabla corta; unir copias repite con ella y no recalcula lo ya contestado.
export function recordAttempt(state, { preguntaId, correcta, ms, now, ex, fecha }) {
  const prev = state.intentos[preguntaId] || { aciertos: 0, errores: 0, nivel: null, proximoRepaso: null, tiempoTotal: 0 };
  const cur = { ...prev, tiempoTotal: prev.tiempoTotal + (ms || 0), ultimo: now };
  if (correcta) cur.aciertos += 1; else cur.errores += 1;
  if (!correcta) {
    cur.nivel = 0;
    cur.proximoRepaso = fechaRepaso(0, now, fecha);
  } else if (prev.nivel !== null && prev.proximoRepaso !== null && now >= prev.proximoRepaso) {   // antes de su fecha no avanza
    cur.proximoRepaso = fechaRepaso(prev.nivel + 1, now, fecha);   // null = graduada
    cur.nivel = cur.proximoRepaso === null ? null : prev.nivel + 1;
  }
  return {
    intentos: { ...state.intentos, [preguntaId]: cur },
    log: [...state.log, { id: preguntaId, correcta, ms: ms > 0 ? ms : null, now, ...(ex ? { ex } : {}), ...(examenCerca(now, fecha) ? { fx: fecha } : {}) }],   // null = no se midió
  };
}

// bank: los ids que ya no están en el banco no se ofrecen (su progreso se conserva).
// Primero las que más has fallado; a igual número, las del tema donde más fallas; después la más atrasada.
export function dueQuestions(state, now, bank) {
  const porId = bank && new Map(bank.map((q) => [q.id, q.area + '|' + q.tema])), temas = {};
  for (const [id, v] of Object.entries(state.intentos)) {
    const t = porId && porId.get(id);
    if (t) { temas[t] = temas[t] || [0, 0]; temas[t][0] += v.errores; temas[t][1] += v.errores + v.aciertos; }
  }
  const fallo = (id) => { const t = porId && temas[porId.get(id)]; return t && t[1] ? t[0] / t[1] : 0; };
  return Object.entries(state.intentos)
    .filter(([id, v]) => v.proximoRepaso !== null && v.proximoRepaso <= now && (!porId || porId.has(id)))
    .sort(([i, a], [j, b]) => (b.errores - a.errores) || (fallo(j) - fallo(i)) || (a.proximoRepaso - b.proximoRepaso))
    .map(([id]) => id);
}

// ---- Repaso espaciado de tarjetas (como Anki, simplificado) ----
// Estado por tarjeta: {n: repasos acertados seguidos, ef: facilidad, dias: intervalo actual, lapsos, proximo: ms}. Sin estado = tarjeta nueva.
// Calificación: 1 Otra vez · 2 Difícil · 3 Bien · 4 Fácil.
export function programaTarjeta(prev, cal, now) {
  const p = prev || { n: 0, ef: 2.5, dias: 0, lapsos: 0 };
  let { n, ef, dias, lapsos } = p;
  if (cal === 1) { n = 0; dias = 0; ef = Math.max(1.3, ef - 0.2); lapsos += 1; return { n, ef, dias, lapsos, proximo: now + 10 * 60000 }; }
  if (cal === 2) { dias = Math.max(1, Math.round(Math.max(dias, 1) * 1.2)); ef = Math.max(1.3, ef - 0.15); }
  else if (cal === 3) dias = n === 0 ? 1 : n === 1 ? 3 : Math.round(dias * ef);
  else dias = n === 0 ? 4 : Math.round(Math.max(dias, 3) * ef * 1.3);
  return { n: n + 1, ef, dias, lapsos, proximo: now + dias * DAY_MS };
}
// Un repaso en el historial: [calificación, intervalo anterior en días (null si era nueva), intervalo nuevo, lapsos].
export const registroRepaso = (cal, antes, despues) => [cal, antes ? antes.dias : null, despues.dias, despues.lapsos];
export function etiquetaIntervalo(est) {
  if (est.dias === 0) return '10 min';
  return est.dias < 30 ? est.dias + ' d' : est.dias < 365 ? Math.round(est.dias / 30) + ' mes' : '1 año+';
}
// Tarjetas vencidas (ya vistas y con repaso pendiente), de la más atrasada a la menos.
export function tarjetasVencidas(srs, now) {
  return Object.entries(srs).filter(([, s]) => s.proximo <= now).sort((a, b) => a[1].proximo - b[1].proximo).map(([id]) => id);
}
