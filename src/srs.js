export const DAY_MS = 86400000;
export const INTERVALOS_DIAS = [1, 3, 7, 14];

export function emptyState() { return { intentos: {}, log: [] }; }

// Fallar -> nivel 0 (repaso en 1 día). Acertar una pregunta cuyo repaso ya venció -> sube 1 -> 3 -> 7 -> 14 -> graduada.
// ex: número del examen sin ayuda en que se contestó (cuenta como evidencia del subtema).
export function recordAttempt(state, { preguntaId, correcta, ms, now, ex }) {
  const prev = state.intentos[preguntaId] || { aciertos: 0, errores: 0, nivel: null, proximoRepaso: null, tiempoTotal: 0 };
  const cur = { ...prev, tiempoTotal: prev.tiempoTotal + (ms || 0), ultimo: now };
  if (correcta) cur.aciertos += 1; else cur.errores += 1;
  if (!correcta) {
    cur.nivel = 0;
    cur.proximoRepaso = now + INTERVALOS_DIAS[0] * DAY_MS;
  } else if (prev.nivel !== null && prev.proximoRepaso !== null && now >= prev.proximoRepaso) {   // antes de su fecha no avanza
    const next = prev.nivel + 1;
    if (next < INTERVALOS_DIAS.length) {
      cur.nivel = next;
      cur.proximoRepaso = now + INTERVALOS_DIAS[next] * DAY_MS;
    } else {
      cur.nivel = null;
      cur.proximoRepaso = null; // graduada
    }
  }
  return {
    intentos: { ...state.intentos, [preguntaId]: cur },
    log: [...state.log, { id: preguntaId, correcta, ms: ms || 0, now, ...(ex ? { ex } : {}) }],
  };
}

// bank: los ids que ya no están en el banco no se ofrecen (su progreso se conserva).
export function dueQuestions(state, now, bank) {
  const hay = bank && new Set(bank.map((q) => q.id));
  return Object.entries(state.intentos)
    .filter(([id, v]) => v.proximoRepaso !== null && v.proximoRepaso <= now && (!hay || hay.has(id)))
    .sort(([, a], [, b]) => (b.errores - a.errores) || (a.proximoRepaso - b.proximoRepaso))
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
export function etiquetaIntervalo(est) {
  if (est.dias === 0) return '10 min';
  return est.dias < 30 ? est.dias + ' d' : est.dias < 365 ? Math.round(est.dias / 30) + ' mes' : '1 año+';
}
// Tarjetas vencidas (ya vistas y con repaso pendiente), de la más atrasada a la menos.
export function tarjetasVencidas(srs, now) {
  return Object.entries(srs).filter(([, s]) => s.proximo <= now).sort((a, b) => a[1].proximo - b[1].proximo).map(([id]) => id);
}
