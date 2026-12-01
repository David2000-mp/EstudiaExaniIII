// Aula de estudio: Aprender -> Comprender -> Practicar -> Comprobar -> Reforzar.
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

function filaTema(area, t, n, num) {
  const m = topicMastery(A.state, A.bank, area, t);
  return h('a', { class: 'temarow', href: `#/aula/${area}/${encodeURIComponent(t)}` },
    h('span', { class: 'num' + (m.estado === 'dominado' ? ' ok' : '') }, m.estado === 'dominado' ? '✓' : String(num)),
    h('span', { class: 'nm' }, t), A.lecciones[area + '|' + t] ? h('span', { class: 'ct' }, '📘') : null,
    h('span', { class: 'ct' }, `${n} preguntas`), h('span', { class: 'chip ' + m.estado }, ESTADO_TXT[m.estado]));
}

function viewAula() {
  const paso = siguientePaso();
  const banner = paso ? h('a', { class: 'siguiente', href: `#/aula/${paso[0]}/${encodeURIComponent(paso[1])}` },
    h('span', { class: 'em' }, '🧭'), h('div', {}, h('b', {}, 'Tu siguiente paso'), h('div', {}, `${paso[1]} · ${AREA_NOMBRE[paso[0]]}`)),
    h('span', { class: 'btn' }, 'Estudiar este tema')) : h('div', { class: 'siguiente' }, h('span', { class: 'em' }, '🎉'), h('b', {}, 'Dominaste todos los temas con lección. ¡Sigue con los simulacros!'));
  const cajas = ORDEN_AREAS.map((area) => {
    const etapas = rutaArea(area);
    if (!etapas.length) return null;
    const planos = rutaPlana(area);
    const dominados = planos.filter((t) => topicMastery(A.state, A.bank, area, t).estado === 'dominado').length;
    const of = A.temario.find((a) => a.area === area);
    let n = 0;
    return h('section', { class: 'areabox area-' + area },
      h('header', {}, h('span', { class: 'em' }, AREA_ICON[area]), h('div', {}, h('h2', {}, AREA_NOMBRE[area]),
        h('small', {}, `${dominados} de ${planos.length} temas dominados` + (of ? ` · ${of.reactivos} reactivos en el examen` : ''))),
      ),
      of ? h('p', { class: 'sub' }, of.subareas.map((s) => `${s.subarea}: ${s.reactivos}`).join(' · ')) : null,
      etapas.map(([nombre, temas], k) => h('div', {}, h('div', { class: 'etapa' }, `Etapa ${k + 1} · ${nombre}`),
        temas.map((t) => filaTema(area, t, A.bank.filter((q) => q.area === area && q.tema === t).length, ++n)))));
  }).filter(Boolean);
  page('#/aula', h('h1', {}, 'Aula de estudio'),
    h('p', { class: 'muted' }, 'Sigue la ruta de cada área en orden. Un tema se marca dominado solo al demostrarlo: 5 preguntas distintas recientes con al menos 80 % de aciertos.'),
    banner, h('div', { class: 'aulagrid' }, cajas));
}

function viewLeccion(area, tema, paso = 'aprender') {
  const lec = A.lecciones[area + '|' + tema];
  const m = topicMastery(A.state, A.bank, area, tema);
  const pool = A.bank.filter((q) => q.area === area && q.tema === tema);
  const prof = (lec && lec.profundizacion) || [];
  const pasos = [['aprender', '1 Aprender'], ...(prof.length ? [['profundizar', '＋ Profundizar']] : []),
    ['comprender', '2 Comprender'], ['practicar', '3 Practicar'], ['comprobar', '4 Comprobar'], ['reforzar', '5 Reforzar']];
  const tabs = h('div', { class: 'tabs' }, pasos.map(([k, t]) => h('button', { class: 'btn ' + (k === paso ? '' : 'alt'), onclick: () => viewLeccion(area, tema, k) }, t)));
  const parrafos = (texto) => texto.split('\n\n').map((p) => h('p', { class: 'leccion' }, p));
  const cuerpo = [];
  if (paso === 'aprender') {
    if (lec && lec.secciones.length) lec.secciones.forEach((s) => cuerpo.push(h('div', { class: 'seccion' }, h('h3', {}, s.titulo), ...parrafos(s.texto),
      s.fuente ? h('div', { class: 'fuente' }, 'Fuente: ' + s.fuente) : null)));
    else if (prof.length) cuerpo.push(h('p', {}, 'Este tema se estudia en la pestaña «Profundizar», con ejemplos paso a paso.'),
      h('button', { class: 'btn', onclick: () => viewLeccion(area, tema, 'profundizar') }, 'Ir a Profundizar'));
    else cuerpo.push(h('p', {}, 'Este tema aún no tiene lección escrita. Estudia la teoría en la Biblioteca y practica abajo.'), h('a', { class: 'btn', href: '#/biblioteca' }, 'Abrir Biblioteca'));
  } else if (paso === 'profundizar') {
    cuerpo.push(h('p', { class: 'aviso-compl' }, 'Material didáctico complementario, con ejemplos paso a paso. No es material oficial de Ceneval ni son reactivos oficiales; '
      + 'algunos contenidos amplían el temario y no están garantizados en el EXANI-III vigente.'));
    prof.forEach((p) => {
      cuerpo.push(h('h2', {}, p.titulo));
      p.secciones.forEach((s) => cuerpo.push(h('div', { class: 'seccion' + (/^(Errores|Cuidado)/.test(s.titulo) ? ' alerta' : '') }, h('h3', {}, (/^Errores/.test(s.titulo) ? '⚠️ ' : '') + s.titulo), ...parrafos(s.texto))));
      cuerpo.push(h('div', { class: 'fuente' }, 'Fuente: ' + p.fuente));
    });
  } else if (paso === 'comprender') {
    const ej = lec ? lec.secciones.flatMap((s) => (s.ejemplos || []).map((e) => [s.titulo, e])) : [];
    if (ej.length) ej.forEach(([t, e]) => cuerpo.push(h('div', { class: 'ejemplo' }, h('b', {}, t + ': '), e)));
    else cuerpo.push(h('p', { class: 'muted' }, 'Sin ejemplos escritos para este tema.'));
  } else if (paso === 'practicar') {
    cuerpo.push(h('p', {}, `Hay ${pool.length} preguntas de este tema.`),
      pool.length ? h('button', { class: 'btn', onclick: () => runPractice(sample(pool, 10), { titulo: 'Práctica: ' + tema, volver: `#/aula/${area}/${encodeURIComponent(tema)}` }) }, 'Practicar 10') : null);
  } else if (paso === 'comprobar') {
    cuerpo.push(h('p', {}, 'Contesta 5 preguntas sin consultar la teoría. Cuenta para el dominio del tema.'),
      pool.length >= 5 ? h('button', { class: 'btn', onclick: () => runPractice(sample(pool, 5), { titulo: 'Comprobar: ' + tema, volver: `#/aula/${area}/${encodeURIComponent(tema)}` }) }, 'Comenzar comprobación')
        : h('p', { class: 'aviso' }, `Este tema tiene solo ${pool.length} pregunta(s); se necesitan al menos 5 para poder dominarlo.`));
  } else {
    const due = dueQuestions(A.state, Date.now()).filter((id) => pool.some((q) => q.id === id));
    cuerpo.push(h('p', {}, m.estado === 'dominado' ? 'Tema dominado. Se repasarán solo los errores que vuelvan a vencer.' : 'Aún no dominas este tema: repite Practicar y Comprobar.'),
      due.length ? h('button', { class: 'btn', onclick: () => runPractice(due.map((id) => pool.find((q) => q.id === id)), { titulo: 'Reforzar: ' + tema }) }, `Repasar ${due.length} error(es)`) : h('p', { class: 'muted' }, 'No hay errores vencidos de este tema.'));
  }
  page('#/aula', h('a', { class: 'volver', href: '#/aula' }, '← Todos los temas'),
    h('div', { class: 'leccionhead area-' + area }, h('span', { class: 'em' }, AREA_ICON[area]),
      h('div', {}, h('h1', {}, tema), h('div', { class: 'muted' }, AREA_NOMBRE[area], ' · ',
        h('span', { class: 'chip ' + m.estado }, ESTADO_TXT[m.estado]), ` · ${m.respondidas} respondidas`))),
    tabs, ...cuerpo, (() => {
      const sig = siguienteTema(area, tema);
      return sig ? h('div', { class: 'row', style: 'margin-top:18px' }, h('a', { class: 'btn', href: `#/aula/${area}/${encodeURIComponent(sig)}` }, `Siguiente tema: ${sig} →`)) : null;
    })());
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
