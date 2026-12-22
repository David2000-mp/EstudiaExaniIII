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
  modal(capa, capa.cierra);
  return capa;
}

// Sin avance (en todo o en el área que abres): ofrece el diagnóstico. Opcional; «No volver a preguntar» lo apaga para siempre.
async function popupDiagnostico(area = null) {
  if (area === 'extra') return;
  const clave = 'exani-diag-' + (area || 'todo');
  if (aviso1(clave) || hayPopup() || tieneAvance(area) || diagPendiente() || await A.store.get('config', 'sinDiagnostico')) return;
  marca1(clave);
  const donde = area ? AREA_NOMBRE[area] : 'tu preparación';
  const capa = ventana('¿Empiezas con un diagnóstico?', 'Diagnóstico por temas',
    h('p', {}, `Aún no tienes avance en ${donde}. El diagnóstico va en partes cortas, con 3 preguntas por tema, y ordena tu ruta según lo que falles. Puedes pausarlo. Es opcional.`),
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
      h('li', {}, nPreg >= 5 ? 'Demuestra cada subtema en exámenes (4 de 5) para marcarlo como visto y dominar el tema.' : 'Vuelve a él cuando haya más práctica.')),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => capa.cierra() }, 'Empezar'), h('button', { class: 'btn alt', onclick: () => capa.cierra() }, 'Ahora no'), h('a', { class: 'btn alt', href: '#/ruta', onclick: () => capa.cierra() }, 'Ver mi ruta completa')));
}

const RUTA_HOY = { completa: 'Completa', actual: 'Estás aquí', siguiente: 'Siguiente' };
// Temario dentro de la ruta: cada tema se despliega con sus lecciones y lleva directo a la primera sin leer.
const enlaceVideo = (v) => h('a', { class: 'video-link', href: 'https://www.youtube.com/watch?v=' + v.id + (v.t ? `&t=${v.t}s` : ''), target: '_blank', rel: 'noopener noreferrer' }, '▶ Video: ' + v.titulo);
// Sección «Videos»: todos los videos de apoyo, por materia y tema (los generales de la materia al final de ella).
function viewVideos() {
  const grupos = ORDEN_AREAS.map((a) => {
    const delArea = (A.videos || []).filter((v) => v.area === a);
    const temas = [...new Set([...rutaPlana(a), ...delArea.map((v) => v.tema)])].filter((t) => t && delArea.some((v) => v.tema === t));
    const generales = delArea.filter((v) => !v.tema);
    return delArea.length ? h('details', { class: 'grupo' }, h('summary', {}, h('span', { class: 'nm' }, AREA_NOMBRE[a]), h('span', { class: 'ct' }, plural(delArea.length, 'video', 'videos'))),
      h('div', { class: 'videos' }, temas.map((t) => [h('h3', {}, t), delArea.filter((v) => v.tema === t).map(enlaceVideo)]),
        generales.length ? [h('h3', {}, 'De toda la materia'), generales.map(enlaceVideo)] : null)) : null;
  });
  page('#/videos', h('h1', {}, 'Videos de apoyo'),
    h('p', { class: 'muted' }, 'Elige materia y tema. Son videos externos de YouTube, no oficiales; necesitan internet y verlos no cambia tu dominio.'), grupos);
}

function temaDeRuta(a, t) {
  const videos = (A.videos || []).filter((v) => v.area === a && v.tema === t);
  const e = estadoVisible(a, t), filas = filasDeTema(a, t), faltan = filas.filter((f) => !visto(a, f.titulo));
  return h('li', {}, h('details', {},
    h('summary', {}, h('span', { class: 'punto ' + e }), h('span', { class: 'nm' }, t), h('small', {}, (filas.length ? `${filas.length - faltan.length}/${filas.length} vistos · ` : '') + ESTADO_TXT[e].trim())),
    faltan.length ? h('a', { class: 'btn chico', href: enlaceLecc(a, t, faltan[0].titulo) }, 'Ir a la lección que falta') : h('a', { class: 'btn alt chico', href: enlaceTema(a, t) }, 'Abrir tema'),
    videos.filter((v) => !v.leccion).map(enlaceVideo),
    filas.map((f) => { const leida = !faltan.includes(f);
      return [h('a', { class: 'lec-link', href: enlaceLecc(a, t, f.titulo) }, h('span', { class: 'ok' }, leida ? '✓' : '○'), h('span', { class: 'nm' }, f.titulo)),
        videos.filter((v) => v.leccion === f.titulo).map(enlaceVideo)]; }),
    videos.length ? h('p', { class: 'muted' }, 'Videos externos · no oficiales. Necesitan internet.') : null));
}

// Cuánto toca por día y por semana, y si el ritmo de los últimos 7 días alcanza. Se ve en Mi ruta y en Progreso.
function cajaMeta(fecha) {
  const temas = temasDeRuta(), filas = temas.flatMap(([a, t]) => filasDeTema(a, t).map((f) => a + '|' + f.titulo));
  const m = metaEstudio({ temas: temas.filter(([a, t]) => estadoTema(a, t).estado !== 'dominado').length, subtemas: filas.filter((k) => !(A.vistos && A.vistos.has(k))).length,
    logrados: filas.map((k) => A.vistos && A.vistos.get(k)).filter(Boolean), fecha, now: Date.now() });
  const uno = (x) => x.toLocaleString('es-MX', { maximumFractionDigits: 1 });
  const veredicto = { listo: '¡Dominaste todos los temas! Mantén el repaso hasta el examen.', 'sin-fecha': 'Pon la fecha de tu examen para calcular tu meta diaria y semanal.',
    pasada: 'La fecha de tu examen ya llegó: elige la siguiente.', 'a-tiempo': 'Vas a tiempo para llegar listo.',
    atrasado: `Vas atrasado: esta semana necesitas ${plural(m.subSemana - m.ritmo, 'subtema más', 'subtemas más')}.` }[m.estado];
  return h('div', { class: 'meta-estudio' }, h('p', {}, h('b', {}, veredicto)),
    m.subDia === undefined ? null : h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Meta'), h('th', {}, 'Por día'), h('th', {}, 'Por semana'), h('th', {}, 'Te faltan')),
      h('tr', {}, h('td', {}, 'Temas'), h('td', {}, uno(m.temasDia)), h('td', {}, String(m.temasSemana)), h('td', {}, String(m.temas))),
      h('tr', {}, h('td', {}, 'Subtemas'), h('td', {}, String(m.subDia)), h('td', {}, String(m.subSemana)), h('td', {}, String(m.subtemas)))),
    h('p', { class: 'muted' }, `En los últimos 7 días demostraste ${plural(m.ritmo, 'subtema', 'subtemas')}.` + (m.terminas && m.estado !== 'listo' ? ` A ese ritmo terminas el ${new Date(m.terminas).toLocaleDateString('es-MX')}.` : '')));
}

async function viewRuta() {
  const fecha = (await A.store.get('config', 'fechaExamen')) || '';
  // Áreas y temas en el orden de la ruta personal; lo ya dominado va al final.
  const orden = miOrden(), puesto = (a, t) => { const i = orden.findIndex((f) => f.area === a && f.tema === t); return i < 0 ? orden.length : i; };
  const temasDe = (a) => [...rutaPlana(a)].sort((x, y) => puesto(a, x) - puesto(a, y));
  const areas = AREAS_RUTA.filter((a) => rutaPlana(a).length).sort((x, y) => puesto(x, temasDe(x)[0]) - puesto(y, temasDe(y)[0]));
  const plan = planRuta(areas.map((a) => ({ area: a, temas: temasDe(a).map((t) => ({ tema: t, estado: estadoTema(a, t).estado })) })), fecha, Date.now());
  const inp = h('input', { type: 'date', value: fecha, onchange: async (e) => { await guardaFecha(e.target.value); viewRuta(); } });
  // Donde vas en la materia: el primer tema sin dominar (en el orden de la tarjeta) y el subtema en el que vas.
  const dondeVoy = (a) => {
    const temas = temasDe(a), t = temas.find((x) => estadoVisible(a, x) !== 'dominado') || temas[0], f = leccionActual(a, t);
    return f ? enlaceLecc(a, t, f.titulo) : enlaceTema(a, t);
  };
  const estacion = (a, i) => {
    const lado = i % 2 ? 'der' : 'izq', pctDom = a.total ? Math.round(a.dominados / a.total * 100) : 0;
    return h('li', { class: `estacion ${lado} st-${a.estado} ar-${a.area}`, 'data-area': a.area },
      h('span', { class: 'nodo' }, a.estado === 'completa' ? '✓' : AREA_ICON[a.area]),
      h('div', { class: 'tarjeta-ruta abre', onclick: (e) => { if (!(e.target.closest && e.target.closest('a,button,summary,details'))) location.hash = dondeVoy(a.area); } },
        h('div', { class: 'ruta-tit' }, h('a', { class: 'ir-area', href: dondeVoy(a.area) }, h('b', {}, AREA_NOMBRE[a.area] + ' →')), h('span', { class: 'chip ' + (a.estado === 'completa' ? 'dominado' : a.estado === 'actual' ? 'en-progreso' : 'sin-iniciar') }, RUTA_HOY[a.estado])),
        h('div', { class: 'bar' }, h('i', { style: `width:${pctDom}%` })),
        h('div', { class: 'muted' }, `${a.dominados} de ${a.total} temas dominados`),
        cajaVideos((A.videos || []).filter((v) => v.area === a.area && !v.tema)),
        h('ul', { class: 'temas-ruta' }, temasDe(a.area).map((t) => temaDeRuta(a.area, t)))));
  };
  page('#/ruta', h('h1', {}, 'Mi ruta de estudio'),
    h('section', { class: 'hero' }, cajaMeta(fecha), h('p', {}, h('label', {}, 'Fecha de tu examen: ', inp)),
      plan.dias !== null && plan.dias >= 0 ? h('p', {}, `Faltan ${plan.dias} ${plan.dias === 1 ? 'día' : 'días'}.`) : null),
    h('p', { class: 'muted' }, (tieneAvance() ? '' : 'Ruta provisional: haz el diagnóstico para ajustarla. ') + 'Ordenada por lo que pesa cada tema en el examen (aproximado) y lo que te falta.'),
    h('ol', { class: 'ruta' },
      h('li', { class: 'estacion inicio' }, h('span', { class: 'nodo' }, '▶'), h('div', { class: 'tarjeta-ruta' }, h('b', {}, 'Hoy'), h('div', { class: 'muted' }, 'Aquí empieza tu ruta'))),
      plan.areas.map(estacion),
      h('li', { class: 'estacion meta' }, h('span', { class: 'nodo' }, '⚑'), h('div', { class: 'tarjeta-ruta' }, h('b', {}, 'Examen EXANI-III'), h('div', { class: 'muted' }, fecha ? new Date(fecha + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sin fecha')))),
    h('p', {}, h('a', { class: 'btn alt', href: '#/' }, 'Ver qué toca hoy')),
    h('p', { class: 'muted' }, 'El avance cuenta temas dominados con tus respuestas; no es una calificación oficial de Ceneval.'));
}
