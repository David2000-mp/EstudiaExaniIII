// Ruta de estudio (orden temático) y exportación a Anki. Las pantallas de Estudiar están en estudio.js.
const ESTADO_TXT = { 'sin-iniciar': 'Sin iniciar', 'en-progreso': 'En progreso', dominado: 'Dominado ✔' };

// Ruta de estudio: orden temático por área, en etapas. Los temas que no aparecen aquí se añaden al final de su área.
const ORDEN_AREAS = ['metodologia', 'lectora', 'redaccion', 'matematico', 'ingles', 'extra'];
const ORDEN_ESTUDIO = {
  metodologia: [['Fundamentos de la investigación', ['Paradigmas de la investigación', 'Construcción del conocimiento científico']],
    ['El proceso de investigación', ['Planteamiento del problema', 'Método', 'Resultados']]],
  lectora: [['Localizar', ['Identificación de información']], ['Comprender', ['Interpretación']], ['Valorar', ['Evaluación de la forma y el contenido']]],
  redaccion: [['Escribir con sentido', ['Comunicativa']], ['Escribir correctamente', ['Gramatical y semántica', 'Ortográfica']]],
  matematico: [['Números', ['Aritmética']], ['Álgebra', ['Álgebra']], ['Geometría y trigonometría', ['Geometría', 'Trigonometría', 'Geometría analítica y funciones']],
    ['Datos y probabilidad', ['Conjuntos y conteo', 'Probabilidad y estadística']], ['Ampliación', ['Cálculo']]],
  ingles: [['Gramática en contexto', ['Redacción de reportes y ensayos']], ['Lectura', ['Leer en busca de información y argumento', 'Leer para orientarse']],
    ['Escritura', ['Escritura creativa']]],
  extra: [['Vocabulario', ['Vocabulario']], ['Razonamiento', ['Pensamiento analítico']]],
};

// Temas de un área que existen de verdad: con lección o con preguntas suficientes (las categorías de proceso vacías se omiten).
function temasDisponibles(area) {
  const oficiales = A.temario.filter((a) => a.area === area).flatMap((a) => a.subareas.flatMap((s) => s.temas));
  const conLeccion = Object.keys(A.lecciones).filter((k) => k.startsWith(area + '|')).map((k) => k.split('|')[1]);
  return [...new Set([...oficiales, ...conLeccion])].filter((t) => A.lecciones[area + '|' + t]
    || A.bank.filter((q) => q.area === area && q.tema === t).length >= 5);
}

// -> [[nombre de etapa, [temas]], ...] en orden de estudio
function rutaArea(area) {
  const hay = new Set(temasDisponibles(area));
  const usados = new Set();
  const etapas = (ORDEN_ESTUDIO[area] || []).map(([nombre, temas]) => {
    const ts = temas.filter((t) => hay.has(t));
    ts.forEach((t) => usados.add(t));
    return [nombre, ts];
  }).filter(([, ts]) => ts.length);
  const resto = [...hay].filter((t) => !usados.has(t));
  if (resto.length) etapas.push(['Otros temas', resto]);
  return etapas;
}
const rutaPlana = (area) => rutaArea(area).flatMap(([, ts]) => ts);
function siguienteTema(area, tema) {
  const r = rutaPlana(area);
  const i = r.indexOf(tema);
  return i >= 0 && i + 1 < r.length ? r[i + 1] : null;
}
function siguientePaso() {
  for (const a of ORDEN_AREAS) for (const t of rutaPlana(a)) {
    if (topicMastery(A.state, A.bank, a, t).estado !== 'dominado') return [a, t];
  }
  return null;
}

// Exportar a Anki
function viewAnki() {
  const temas = [...new Set(A.tarjetas.map((c) => c.area + '||' + c.tema))].sort();
  const sel = h('select', {}, temas.map((k) => { const [a, t] = k.split('||'); return h('option', { value: k }, `${AREA_NOMBRE[a]} — ${t}`); }));
  const cant = h('select', {}, [10, 20, 30, 50].map((n) => h('option', { value: n }, n + ' tarjetas')));
  const tipo = h('select', {}, [['qa', 'Pregunta y respuesta'], ['cloze', 'Completar espacios (Cloze)'], ['mixto', 'Combinadas']].map(([v, t]) => h('option', { value: v }, t)));
  const dif = h('select', {}, [['', 'Todas'], ['basica', 'Básica'], ['avanzada', 'Avanzada'], ['progresiva', 'Progresiva']].map(([v, t]) => h('option', { value: v }, t)));
  const expl = h('input', { type: 'checkbox', checked: true });
  const lista = h('div', {});
  let cartas = [];
  const opts = () => ({ tipo: tipo.value, cantidad: Number(cant.value), dificultad: dif.value || undefined, incluirExplicacion: expl.checked });
  const pinta = () => {
    const [a, t] = sel.value.split('||');
    cartas = A.tarjetas.filter((c) => c.area === a && c.tema === t).map((c) => ({ ...c }));
    const vista = toAnkiTxt(cartas, opts()).split('\n').filter((l) => l && !l.startsWith('#'));
    lista.replaceChildren(h('p', { class: 'muted' }, `${vista.length} tarjeta(s) con esta configuración. Revisa y edita antes de exportar.`),
      ...cartas.slice(0, 50).map((c) => h('div', { class: 'card' },
        h('input', { value: c.cloze || c.frente, onchange: (e) => { if (c.cloze) c.cloze = e.target.value; else c.frente = e.target.value; } }),
        h('input', { value: c.reverso, onchange: (e) => { c.reverso = e.target.value; } }),
        h('span', { class: 'badge ' + c.origen }, ORIGEN_ETIQUETA[c.origen]))));
  };
  [sel, cant, tipo, dif, expl].forEach((el) => el.addEventListener('change', pinta));
  page('#/anki', h('h1', {}, 'Exportar a Anki'),
    temas.length ? h('div', { class: 'form' }, sel, cant, tipo, dif, h('label', {}, expl, ' Incluir explicaciones'),
      h('button', { class: 'btn', onclick: () => {
        const txt = toAnkiTxt(cartas, opts());
        const nombre = sel.value.split('||')[1].toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, '_') + '.txt';
        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        h('a', { href: URL.createObjectURL(blob), download: nombre }).click();
      } }, 'Descargar .txt')) : h('p', { class: 'aviso' }, 'Aún no hay tarjetas cargadas.'),
    lista, h('p', { class: 'muted' }, 'Las tarjetas están escritas desde tus apuntes y la guía (no son oficiales). Importa el .txt en Anki con Archivo → Importar.'));
  if (temas.length) pinta();
}
