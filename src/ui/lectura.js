// Sección «Lectura»: cada texto se lee una vez y se contestan juntas todas sus preguntas.
const TITULOS_TEXTO = {
  'of-lec-01': 'Esa boca', 'bco-lec-01': 'Los costos de la inacción ante el cambio climático', 'bco-lec-06': 'El estudio del polen antiguo',
  'bco-lec-12': 'El mal fotógrafo (Juan Villoro)', 'bco-lec-16': 'Renacimiento y retorno (Ortega y Gasset)', 'bco-lec-21': 'Convocatoria: Patios culturales',
  'bco-lec-24': 'La vejez no es una enfermedad', 'lec-01': 'Musicofilia: el significado de la música (Oliver Sacks)', 'lec-09': 'Resiliencia en pacientes con cáncer de mama',
  'lec-15': 'La Biblioteca y el Museo de Alejandría', 'lec-22': 'La mancha de humedad', 'lec-32': 'La vacunación contra la covid-19 en México',
  'lec-33': 'Convocatoria: programa «Morelos Contigo»', 'sim1-086': 'Notas sobre poesía', 'paep-I-10': 'El español frente a otras lenguas',
  'paep-I-14': 'Dos pasajes: los problemas de Hilbert y el fallo del Pentium', 'paep-II-10': 'Un coloquio sobre comunicación',
  'paep-II-14': 'Dos pasajes: integración y cultura latinoamericana',
};
const ORDEN_ORIGEN = ['oficial', 'material', 'adaptada', 'generada'];
const TEXTO_MIN = 600;   // un contexto más corto es un fragmento, no una lectura

function textosLectura(bank) {
  const grupos = new Map(), fragmentos = [];
  for (const q of bank.filter((x) => x.area === 'lectora')) {
    const t = (q.contexto || '').replace(/\s+/g, ' ').trim();
    if (t.length < TEXTO_MIN) { fragmentos.push(q); continue; }
    const k = t.length + '|' + t.slice(0, 150);   // el mismo texto con una errata cuenta una vez
    const g = grupos.get(k) || grupos.set(k, { id: q.id, contexto: q.contexto, origen: q.origen, minutos: Math.ceil(t.split(' ').length / 200), preguntas: [] }).get(k);
    const firma = (p) => p.enunciado.slice(-25) + '|' + Object.values(p.opciones).join('|');   // una copia puede llevar el título delante
    if (!g.preguntas.some((p) => firma(p) === firma(q))) g.preguntas.push(q);
  }
  const textos = [...grupos.values()].map((g) => ({ ...g, titulo: TITULOS_TEXTO[g.id] || g.contexto.trim().slice(0, 60) + '…' }))
    .sort((a, b) => ORDEN_ORIGEN.indexOf(a.origen) - ORDEN_ORIGEN.indexOf(b.origen));
  return { textos, fragmentos };
}

// Cómo va un grupo de preguntas según la última respuesta de cada una.
function avanceDe(preguntas) {
  const ultima = new Map(A.state.log.map((e) => [e.id, e.correcta]));
  const hechas = preguntas.filter((q) => ultima.has(q.id));
  return { hechas: hechas.length, bien: hechas.filter((q) => ultima.get(q.id)).length };
}

const pasajeFijo = (contexto) => h('div', { class: 'texto-fijo', 'data-marca': 'txt|' + contexto.slice(0, 80), 'data-titulo': 'Lectura: ' + contexto.slice(0, 40) + '…' }, h('pre', { class: 'ctx' }, contexto));
const insignia = (origen) => h('span', { class: 'badge ' + origen }, ORIGEN_ETIQUETA[origen]);

function viewLectura() {
  const { textos, fragmentos } = textosLectura(A.bank);
  const todas = [...textos.flatMap((t) => t.preguntas), ...fragmentos];   // sin las copias repetidas
  const siguiente = textos.find((t) => avanceDe(t.preguntas).hechas < t.preguntas.length)
    || textos.slice().sort((a, b) => avanceDe(a.preguntas).bien / a.preguntas.length - avanceDe(b.preguntas).bien / b.preguntas.length)[0];
  const terminados = textos.filter((t) => avanceDe(t.preguntas).hechas === t.preguntas.length).length;
  const g = avanceDe(todas);
  const habilidades = rutaPlana('lectora').map((tema) => {
    const pool = todas.filter((q) => q.tema === tema), v = avanceDe(pool);
    return h('div', { class: 'habilidad' }, h('b', {}, tema),
      h('small', {}, v.hechas ? `${v.bien} de ${plural(v.hechas, 'contestada', 'contestadas')} bien` : 'sin respuestas'),
      h('div', { class: 'row' }, h('button', { class: 'btn alt chico', onclick: () => runPractice(sample(pool, 10), { titulo: 'Lectura: ' + tema, volver: '#/lectura', seccion: '#/lectura' }) }, 'Practicar 10'),
        h('a', { class: 'btn alt chico', href: enlaceTema('lectora', tema) }, 'Ver lección')));
  });
  page('#/lectura', h('h1', {}, 'Comprensión lectora'),
    h('p', {}, `Terminaste ${terminados} de ${textos.length} textos · ${g.hechas} de ${todas.length} preguntas contestadas${g.hechas ? ` · ${pct(g.bien / g.hechas)} de aciertos` : ''}`),
    siguiente ? h('a', { class: 'btn', href: '#/lectura/' + siguiente.id }, 'Leer ahora: ' + siguiente.titulo) : null,
    h('h2', {}, 'Las tres habilidades'), h('div', { class: 'habilidades' }, habilidades),
    h('h2', {}, 'Textos'),
    h('div', { class: 'textos' }, textos.map((t) => {
      const v = avanceDe(t.preguntas);
      return h('a', { class: 'texto-card', href: '#/lectura/' + t.id }, h('b', {}, t.titulo),
        h('small', {}, `${plural(t.preguntas.length, 'pregunta', 'preguntas')} · ${t.minutos} min de lectura`),
        h('small', { class: 'estado' }, !v.hechas ? 'Sin leer' : `${v.hechas} de ${t.preguntas.length} contestadas · ${v.bien} bien`),
        insignia(t.origen));
    })),
    h('h2', {}, 'Fragmentos cortos'),
    h('p', { class: 'muted' }, `${fragmentos.length} preguntas de un párrafo o menos, para practicar cuando tengas poco tiempo.`),
    h('button', { class: 'btn alt', onclick: () => runPractice(sample(fragmentos, 10), { titulo: 'Fragmentos cortos', volver: '#/lectura', seccion: '#/lectura' }) }, 'Practicar 10 fragmentos'));
}

function viewTexto(id) {
  const t = textosLectura(A.bank).textos.find((x) => x.id === id);
  if (!t) return viewLectura();
  const n = t.preguntas.length;
  const contestar = (sinAyuda) => runPractice(t.preguntas, { titulo: t.titulo, volver: '#/lectura/' + id, seccion: '#/lectura', sinAyuda, texto: pasajeFijo(t.contexto) });
  page('#/lectura', h('a', { href: '#/lectura' }, '← Todos los textos'), h('h1', {}, t.titulo),
    h('p', { class: 'muted' }, insignia(t.origen), ` ${plural(n, 'pregunta', 'preguntas')} · ${t.minutos} min de lectura`),
    h('div', { class: 'lectura-texto' }, pasajeFijo(t.contexto)),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => contestar(false) }, `Contestar las ${plural(n, 'pregunta', 'preguntas')}`),
      h('button', { class: 'btn alt', onclick: () => contestar(true) }, 'Sin ayuda, como en el examen')));
}
