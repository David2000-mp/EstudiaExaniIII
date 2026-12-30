// Sesiones de estudio: cuánto tiempo de verdad duró cada actividad. Nada por pregunta. Lógica pura; lo de pantalla está en ui/actividad.js.
export const TRAMO_MS = 30000;       // lo más que suma un latido: una suspensión del equipo no cuenta
export const INACTIVO_MS = 120000;   // tras este rato sin tocar nada deja de contar

export function abreSesion({ id, tipo, area = null, tema = null, sub = null }, now) {
  return { id, tipo, area, tema, sub, ini: now, visto: now, activoMs: 0, tz: new Date(now).getTimezoneOffset() };
}
// Suma el tramo desde el latido anterior solo si se estaba estudiando.
export function latido(s, now, activo) {
  if (activo) s.activoMs += Math.max(0, Math.min(now - s.visto, TRAMO_MS));
  s.visto = now;
  return s;
}
export const cierraSesion = ({ visto, clave, cerrando, ...s }, estado) => ({ ...s, fin: visto, estado });

// Los historiales solo crecen y la copia en la nube tiene límite de tamaño: suben los más recientes, el equipo conserva todo.
export function masRecientes(mapa, max, hora) {
  const e = Object.entries(mapa || {});
  return e.length <= max ? mapa : Object.fromEntries(e.sort((a, b) => hora(...b) - hora(...a)).slice(0, max));
}
export const horaRepaso = (k) => Number(k.slice(k.lastIndexOf('|') + 1));
export const horaActividad = (k, v) => v.ini;
