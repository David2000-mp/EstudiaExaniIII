export const DAY_MS = 86400000;
export const INTERVALOS_DIAS = [1, 3, 7, 14];

export function emptyState() { return { intentos: {}, log: [] }; }

// Fallar -> nivel 0 (repaso en 1 día). Acertar una pregunta en repaso -> sube 1 -> 3 -> 7 -> 14 -> graduada.
export function recordAttempt(state, { preguntaId, correcta, ms, now }) {
  const prev = state.intentos[preguntaId] || { aciertos: 0, errores: 0, nivel: null, proximoRepaso: null, tiempoTotal: 0 };
  const cur = { ...prev, tiempoTotal: prev.tiempoTotal + (ms || 0), ultimo: now };
  if (correcta) cur.aciertos += 1; else cur.errores += 1;
  if (!correcta) {
    cur.nivel = 0;
    cur.proximoRepaso = now + INTERVALOS_DIAS[0] * DAY_MS;
  } else if (prev.nivel !== null && prev.proximoRepaso !== null) {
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
    log: [...state.log, { id: preguntaId, correcta, ms: ms || 0, now }],
  };
}

export function dueQuestions(state, now) {
  return Object.entries(state.intentos)
    .filter(([, v]) => v.proximoRepaso !== null && v.proximoRepaso <= now)
    .sort(([, a], [, b]) => (b.errores - a.errores) || (a.proximoRepaso - b.proximoRepaso))
    .map(([id]) => id);
}
