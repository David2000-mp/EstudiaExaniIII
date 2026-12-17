// Criterio único de «explicación completa»: existe, no es el aviso «Sin explicación…», y dice por qué falla cada opción incorrecta
// (nombrando su letra, o con una frase sobre «las otras/demás opciones»).
const COLECTIVA = /\b(las|los) (otras|demás|restantes)|\botras opciones|\bdemás opciones|distractor|ninguna de las|las dem/i;
export const sinExplicacion = (q) => !q.explicacion || !q.explicacion.trim() || /^Sin explicaci/i.test(q.explicacion);
export function cubreIncorrectas(q) {
  if (COLECTIVA.test(q.explicacion)) return true;
  // Una opción cuenta como explicada si se nombra su letra o, cuando la opción es solo un número (p. ej. «encuentra el error»), ese número.
  const dice = (t) => new RegExp('(^|[^A-Za-zÁ-ú0-9])' + t + '([^A-Za-zÁ-ú0-9]|$)').test(q.explicacion);
  return Object.entries(q.opciones).filter(([l]) => l !== q.clave).every(([l, t]) => dice(l) || (/^\d{1,2}$/.test(String(t).trim()) && dice(String(t).trim())));
}
export const explicacionCompleta = (q) => !sinExplicacion(q) && q.explicacion.length >= 40 && cubreIncorrectas(q);
