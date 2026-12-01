// Aula de estudio: Aprender -> Comprender -> Practicar -> Comprobar -> Reforzar.
const ESTADO_TXT = { 'sin-iniciar': 'Sin iniciar', 'en-progreso': 'En progreso', dominado: 'Dominado ✔' };

function filaTema(area, t, n) {
  const m = topicMastery(A.state, A.bank, area, t);
  const hay = A.lecciones[area + '|' + t];
  return h('a', { class: 'temarow', href: `#/aula/${area}/${encodeURIComponent(t)}` },
    h('span', { class: 'nm' }, t), hay ? h('span', { class: 'ct' }, '📘') : null,
    h('span', { class: 'ct' }, `${n} preguntas`), h('span', { class: 'chip ' + m.estado }, ESTADO_TXT[m.estado]));
}

function viewAula() {
  // Un tema puede repetirse en varias subáreas del temario (p. ej. los 3 ámbitos de Comprensión lectora): se muestra una sola vez.
  const cajas = A.temario.map((a) => {
    const temas = [...new Set(a.subareas.flatMap((s) => s.temas))];
    const dominados = temas.filter((t) => topicMastery(A.state, A.bank, a.area, t).estado === 'dominado').length;
    return h('section', { class: 'areabox area-' + a.area },
      h('header', {}, h('span', { class: 'em' }, AREA_ICON[a.area]), h('div', {}, h('h2', {}, AREA_NOMBRE[a.area]),
        h('small', {}, `${dominados} de ${temas.length} temas dominados · ${a.reactivos} reactivos en el examen`))),
      h('p', { class: 'sub' }, a.subareas.map((s) => `${s.subarea}: ${s.reactivos}`).join(' · ')),
      temas.map((t) => filaTema(a.area, t, A.bank.filter((q) => q.area === a.area && q.tema === t).length)));
  });
  // Lecciones de tus PDFs que no corresponden a un tema oficial (p. ej. Aritmética, Álgebra).
  const oficiales = new Set(A.temario.flatMap((a) => a.subareas.flatMap((s) => s.temas.map((t) => a.area + '|' + t))));
  const porMateria = {};
  Object.keys(A.lecciones).filter((k) => !oficiales.has(k)).forEach((k) => { const [a, t] = k.split('|'); (porMateria[a] ||= []).push(t); });
  const materias = Object.entries(porMateria).map(([a, temas]) => h('section', { class: 'areabox area-' + a },
    h('header', {}, h('span', { class: 'em' }, AREA_ICON[a]), h('div', {}, h('h2', {}, `${AREA_NOMBRE[a]}: por materia`),
      h('small', {}, 'De tus PDFs'))),
    h('p', { class: 'sub' }, a === 'matematico'
      ? 'Los temas oficiales de esta área son categorías de proceso; aquí estudias por materia y las preguntas se registran por materia.'
      : 'Lecciones de tus PDFs que no corresponden a un tema oficial del examen.'),
    temas.map((t) => filaTema(a, t, A.bank.filter((q) => q.area === a && q.tema === t).length))));
  page('#/aula', h('h1', {}, 'Aula de estudio'),
    h('p', { class: 'muted' }, 'Elige un tema. Un tema se marca dominado solo al demostrarlo: 5 preguntas distintas recientes con al menos 80 % de aciertos.'),
    h('div', { class: 'aulagrid' }, cajas, materias));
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
    tabs, ...cuerpo);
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
