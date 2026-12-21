// «Mi ruta de estudio» (mapa visual hasta el examen) y las ventanas que ofrecen el diagnóstico y la ruta de un tema nuevo.
const AREAS_RUTA = ORDEN_AREAS.filter((a) => a !== 'extra');
const tieneAvance = (area) => area ? A.bank.some((q) => q.area === area && A.state.intentos[q.id]) : Object.keys(A.state.intentos).length > 0;
const aviso1 = (k) => { try { return !!sessionStorage.getItem(k); } catch (e) { return true; } };   // sin sessionStorage no se muestra nada
const marca1 = (k) => { try { sessionStorage.setItem(k, '1'); } catch (e) { /* nada */ } };

const hayPopup = () => !document.body || !document.querySelector || !!document.querySelector('.popup-fondo');   // sin DOM completo (pruebas) no se muestran ventanas
function ventana(titulo, etiqueta, ...cuerpo) {
  const capa = h('div', { class: 'popup-fondo popup-ruta', role: 'dialog', 'aria-modal': 'true', 'aria-label': etiqueta }, h('div', { class: 'popup' }, h('h2', {}, titulo), ...cuerpo));
  capa.cierra = () => capa.remove();
  document.body.appendChild(capa);
  return capa;
}

// Sin avance (en todo o en el área que abres): ofrece el diagnóstico. Opcional; «No volver a preguntar» lo apaga para siempre.
async function popupDiagnostico(area = null) {
  const clave = 'exani-diag-' + (area || 'todo');
  if (aviso1(clave) || hayPopup() || tieneAvance(area) || await A.store.get('config', 'sinDiagnostico')) return;
  marca1(clave);
  const donde = area ? AREA_NOMBRE[area] : 'tu preparación';
  const capa = ventana('¿Empiezas con un diagnóstico?', 'Diagnóstico por temas',
    h('p', {}, `Aún no tienes avance en ${donde}. Un diagnóstico corto (3 preguntas por tema) me dice en qué temas estás flojo y arma tu ruta desde ahí. Es opcional.`),
    h('div', { class: 'row' },
      h('button', { class: 'btn', 'data-diag': 'si', onclick: () => { capa.cierra(); diagnosticoTemas(area); } }, 'Hacer el diagnóstico'),
      h('button', { class: 'btn alt', onclick: () => capa.cierra() }, 'Ahora no'),
      h('button', { class: 'btn alt', onclick: async () => { await A.store.put('config', 'sinDiagnostico', true); capa.cierra(); } }, 'No volver a preguntar')));
}

// La ruta de un tema (leer → practicar → mini examen). Sola, solo la primera vez que abres un tema sin empezar; o al pulsar «Ver ruta del tema».
async function popupRutaTema(area, tema, pedida = false) {
  if (hayPopup()) return;
  if (!pedida) {
    if (estadoTema(area, tema).estado !== 'sin-iniciar') return;
    const vistos = (await A.store.get('config', 'rutaVista')) || {}, k = area + '|' + tema;
    if (vistos[k]) return;
    vistos[k] = Date.now(); await A.store.put('config', 'rutaVista', vistos);
  }
  const nLec = filasDeTema(area, tema).length, nPreg = nPreguntas(area, tema);
  const capa = ventana('Ruta del tema: ' + tema, 'Ruta de estudio del tema',
    h('button', { class: 'cerrar', 'aria-label': 'Cerrar', onclick: () => capa.cierra() }, '×'),
    h('p', {}, 'Te propongo este camino:'),
    h('ol', { class: 'ruta-pasos' },
      h('li', {}, nLec ? `Lee las lecciones de una en una (hay ${nLec}).` : 'Repasa la teoría en la Biblioteca (aún no tiene lección escrita).'),
      h('li', {}, nPreg ? 'Practica después de cada lección y revisa por qué fallaste.' : 'Este tema aún no tiene preguntas; pasa al siguiente.'),
      h('li', {}, nPreg >= 5 ? 'El tema queda dominado con 4 de tus últimas 5 preguntas distintas correctas, practicando o en mini examen.' : 'Vuelve a él cuando haya más práctica.')),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => capa.cierra() }, 'Empezar'), h('button', { class: 'btn alt', onclick: () => capa.cierra() }, 'Ahora no'), h('a', { class: 'btn alt', href: '#/ruta', onclick: () => capa.cierra() }, 'Ver mi ruta completa')));
}

const RUTA_HOY = { completa: 'Completa', actual: 'Estás aquí', siguiente: 'Siguiente' };
async function viewRuta() {
  const fecha = (await A.store.get('config', 'fechaExamen')) || '';
  const plan = planRuta(AREAS_RUTA.filter((a) => rutaPlana(a).length).map((a) => ({ area: a, temas: rutaPlana(a).map((t) => ({ tema: t, estado: estadoTema(a, t).estado })) })), fecha, Date.now());
  const inp = h('input', { type: 'date', value: fecha, onchange: async (e) => { await A.store.put('config', 'fechaExamen', e.target.value); viewRuta(); } });
  const ritmo = plan.dias === null ? 'Pon la fecha de tu examen y calculo cuántos temas te tocan por semana.'
    : plan.dias < 0 ? 'La fecha de tu examen ya pasó: elige la siguiente.'
    : plan.temasPendientes === 0 ? '¡Dominaste todos los temas! Mantén el repaso hasta el examen.'
    : `Te faltan ${plan.temasPendientes} temas: unos ${plan.porSemana} por semana para llegar listo.`;
  const estacion = (a, i) => {
    const lado = i % 2 ? 'der' : 'izq', pctDom = a.total ? Math.round(a.dominados / a.total * 100) : 0;
    return h('li', { class: `estacion ${lado} st-${a.estado} ar-${a.area}`, 'data-area': a.area },
      h('span', { class: 'nodo' }, a.estado === 'completa' ? '✓' : AREA_ICON[a.area]),
      h('div', { class: 'tarjeta-ruta' },
        h('div', { class: 'ruta-tit' }, h('b', {}, AREA_NOMBRE[a.area]), h('span', { class: 'chip ' + (a.estado === 'completa' ? 'dominado' : a.estado === 'actual' ? 'en-progreso' : 'sin-iniciar') }, RUTA_HOY[a.estado])),
        h('div', { class: 'bar' }, h('i', { style: `width:${pctDom}%` })),
        h('div', { class: 'muted' }, `${a.dominados} de ${a.total} temas dominados`),
        h('div', { class: 'puntos' }, rutaPlana(a.area).map((t) => { const e = estadoTema(a.area, t).estado; return h('a', { class: 'punto ' + e, href: enlaceTema(a.area, t), title: `${t} · ${ESTADO_TXT[e].trim()}` }); }))));
  };
  page('#/ruta', h('h1', {}, 'Mi ruta de estudio'),
    h('section', { class: 'hero' }, h('p', {}, ritmo), h('p', {}, h('label', {}, 'Fecha de tu examen: ', inp)),
      plan.dias !== null && plan.dias >= 0 ? h('p', {}, `Faltan ${plan.dias} ${plan.dias === 1 ? 'día' : 'días'}.`) : null),
    h('ol', { class: 'ruta' },
      h('li', { class: 'estacion inicio' }, h('span', { class: 'nodo' }, '▶'), h('div', { class: 'tarjeta-ruta' }, h('b', {}, 'Hoy'), h('div', { class: 'muted' }, 'Aquí empieza tu ruta'))),
      plan.areas.map(estacion),
      h('li', { class: 'estacion meta' }, h('span', { class: 'nodo' }, '⚑'), h('div', { class: 'tarjeta-ruta' }, h('b', {}, 'Examen EXANI-III'), h('div', { class: 'muted' }, fecha ? new Date(fecha + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sin fecha')))),
    h('p', {}, h('a', { class: 'btn alt', href: '#/' }, 'Ver qué toca hoy')),
    h('p', { class: 'muted' }, 'El avance cuenta temas dominados con tus respuestas; no es una calificación oficial de Ceneval.'));
}
