// Subtemas repetidos que se unen al abrir la app; los archivos de data/ no cambian. Clave: «área|tema|título que desaparece».
// marca: dónde cuenta lo que ya tenías visto (el primero recibe la lección, los videos y lo que no esté en «mueve»).
// mueve: preguntas y tarjetas que van a otro subtema.
const mats = (s) => s.split(' ').map((n) => 'gen-mat-' + n);
export const UNIDOS = {
  'matematico|Aritmética|Porcentajes: variación porcentual y aumentos sucesivos': { marca: ['Porcentajes y variaciones sucesivas'] },
  'matematico|Aritmética|Fracciones, razones y proporcionalidad': {
    marca: ['Fracciones: simplificar, sumar, restar, multiplicar y dividir', 'Razones, tasas y proporcionalidad'],
    mueve: { 'Razones, tasas y proporcionalidad': mats('002 003 005 105 107 110') },
  },
  'matematico|Aritmética|Exponentes y radicales': {
    marca: ['Potencias y leyes de exponentes', 'Radicales y exponentes fraccionarios'],
    mueve: { 'Radicales y exponentes fraccionarios': mats('015 016 018 125 130') },
  },
  'matematico|Álgebra|Ecuaciones cuadráticas y sistemas con casos especiales': {
    marca: ['Ecuaciones cuadráticas y discriminante'],
    mueve: {
      'Sistemas de ecuaciones lineales 2×2': [...mats('034'), 'card-mat-021', 'card-mat-022', 'cur-12-05', 'form-x19', 'img-044'],
      'Ecuaciones lineales de una incógnita': ['form-F_ECUACION_LINEAL'],
    },
  },
  'matematico|Geometría|Geometría: semejanza, áreas compuestas y sectores': {
    marca: ['Perímetros y áreas de figuras planas', 'Circunferencia, círculo y sector circular'],
    mueve: {
      'Circunferencia, círculo y sector circular': [...mats('039 042 223 226 228'), 'card-mat-032', 'card-mat-033', 'form-x23'],
      'Semejanza de triángulos, escalas y proporciones': mats('038 041'),
    },
  },
  'matematico|Cálculo|Cálculo: derivadas, optimización y razones de cambio': {
    marca: ['Derivadas: tasa de cambio y reglas básicas'],
    mueve: { 'Máximos, mínimos y puntos críticos': mats('055 279 284') },
  },
  'matematico|Probabilidad y estadística|Estadística: desviación estándar, cuartiles y diagrama de cajas': {
    marca: ['Cuartiles, percentiles y posición relativa'],
    mueve: {
      'Varianza y desviación estándar': [...mats('081'), 'anki-127', 'card-mat-090', 'cur-18-05', 'form-F_DESV_POB'],
      'Media, mediana, moda y rango': [...mats('077'), 'card-mat-089', 'card-mat-091', 'cur-18-03', 'form-x33'],
    },
  },
  'matematico|Probabilidad y estadística|Probabilidad condicional: idea y ejemplos': { marca: ['Probabilidad condicional e independencia'] },
  'matematico|Conjuntos y conteo|Conteo: permutaciones y combinaciones': { marca: ['Principio multiplicativo, factoriales, permutaciones y combinaciones'] },
  'lectora|Interpretación|Postura del autor': { marca: ['Propósito, intención y postura del autor'] },
  'lectora|Interpretación|Inferencia y conclusión': { marca: ['Información explícita, inferencias y conclusiones'] },
  'lectora|Identificación de información|Tema e idea central': { marca: ['Idea principal, tema y estructura del texto'] },
  'redaccion|Ortográfica|Puntuación, acentuación y ortografía': {
    marca: ['Acentuación y puntuación', 'Ortografía: b/v, g/j, c/s/z y h'],
    mueve: {
      'Ortografía: b/v, g/j, c/s/z y h': ['of-red-03', 'sim4-011', 'bco-red-25', 'cur-10-07', 'cur-10-08',
        ...'01 02 03 04 05'.split(' ').map((n) => 'paep-VI-' + n), ...'065 068 069 070 072 121 122 123 124 125 161'.split(' ').map((n) => 'gen-red-' + n)],
    },
  },
};

export function unirSubtemas({ lecciones = {}, preguntas = [], tarjetas = [], videos = [] }) {
  let quedan = videos;
  for (const [clave, u] of Object.entries(UNIDOS)) {
    const [area, tema, viejo] = clave.split('|');
    const prof = (lecciones[area + '|' + tema] || {}).profundizacion || [];
    const i = prof.findIndex((p) => p.titulo === viejo);
    if (i < 0) continue;
    const temaDe = (titulo) => Object.keys(lecciones).find((k) => k.startsWith(area + '|') && (lecciones[k].profundizacion || []).some((p) => p.titulo === titulo)).split('|')[1];
    const [principal] = u.marca, temaP = temaDe(principal);
    const [vieja] = prof.splice(i, 1);
    const meta = lecciones[area + '|' + temaP].profundizacion.find((p) => p.titulo === principal);
    // La lección que desaparece se añade entera: no se pierde texto.
    meta.secciones = [...meta.secciones, ...(vieja.secciones || []).map((s) => ({ ...s, titulo: s.titulo + ' (repaso)', fuente: s.fuente || vieja.fuente }))];
    for (const k of Object.keys(lecciones).filter((k) => k.startsWith(area + '|'))) {
      for (const p of lecciones[k].profundizacion || []) if (p.previos === viejo + '.') p.previos = p === meta ? 'Ninguno.' : principal + '.';
    }
    for (const x of [...preguntas, ...tarjetas]) {
      if (x.area !== area || (x.leccion || x.subtema) !== viejo) continue;
      const titulo = Object.entries(u.mueve || {}).find(([, ids]) => ids.includes(x.id))?.[0] || principal;
      x.antes = viejo;
      if (x.tema === tema) x.tema = temaDe(titulo);
      if (x.subtema === viejo) x.subtema = titulo;
      if (x.leccion === viejo) x.leccion = titulo;
    }
    const repetido = (v) => quedan.some((o) => o !== v && o.id === v.id && o.area === area && o.leccion === principal);
    quedan = quedan.filter((v) => !(v.area === area && v.leccion === viejo && repetido(v)))
      .map((v) => (v.area === area && v.leccion === viejo ? { ...v, leccion: principal, tema: temaP } : v));
  }
  return quedan;
}
