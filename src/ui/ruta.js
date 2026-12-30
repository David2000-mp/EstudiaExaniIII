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
    h('p', {}, `Aún no tienes avance en ${donde}. El diagnóstico va en partes cortas, con 2 preguntas por tema y 2 más donde falles, y ordena tu ruta según lo que falles. Puedes pausarlo. Es opcional.`),
    h('div', { class: 'row' },
      h('button', { class: 'btn', 'data-diag': 'si', onclick: () => { capa.cierra(); diagnosticoTemas(area); } }, 'Hacer el diagnóstico'),
      h('button', { class: 'btn alt', onclick: () => capa.cierra() }, 'Ahora no'),
      h('button', { class: 'btn alt', onclick: async () => { await A.store.put('config', 'sinDiagnostico', true); capa.cierra(); } }, 'No volver a preguntar')));
}

// La ruta de un tema (leer → practicar → examen del tema). Sola, solo la primera vez que abres un tema sin empezar; o al pulsar «Ver ruta del tema».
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
      h('li', {}, nPreg >= 5 ? 'Aprueba el examen del tema (80 %) para marcarlo como visto. Si ya lo sabes, su diagnóstico marca lo que domines.' : 'Vuelve a él cuando haya más práctica.')),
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

// Un solo estado por tema (Mi ruta y «Por tema»): qué le falta y el botón que lo resuelve. Sin botón = listo.
// Los errores vencidos y los temas flojos se calculan una vez para toda la pantalla.
function pasosDeTema(volver = '#/ruta') {
  const vencidas = new Set(dueQuestions(A.state, Date.now(), A.bank));
  const debiles = new Set(temasDebiles(A.state, A.bank).map((x) => x.area + '|' + x.tema));
  return (a, t) => {
    const filas = filasDeTema(a, t), faltan = filas.filter((f) => !visto(a, f.titulo)), estado = estadoTema(a, t).estado;
    const pool = A.bank.filter((q) => q.area === a && q.tema === t), errores = pool.filter((q) => vencidas.has(q.id));
    const flojo = faltan.find((f) => A.porRepasar && A.porRepasar.get(a + '|' + f.titulo)) || faltan[0];
    const href = flojo ? enlaceLecc(a, t, flojo.titulo) : enlaceTema(a, t);
    const practica = (titulo, qs) => () => runPractice(qs, { titulo, volver, alTerminar: () => finDeTema(a, t) });
    const n = errores.length, porCorregir = n ? `${plural(n, 'error', 'errores')} por corregir` : '';
    const extra = { errores: n, corregir: n ? practica('Reforzar: ' + t, errores) : null };
    const conErrores = (texto) => texto + (porCorregir ? ' · ' + porCorregir : '');
    if (A.reprobados && A.reprobados.has(a + '|' + t)) return { ...extra, color: 'no-aprobado', texto: conErrores('No aprobado en el examen final'), boton: 'Estudiar', href };
    const nuevo = estado === 'sin-iniciar' && faltan.length === filas.length;
    if (faltan.length || nuevo) return { ...extra, color: nuevo ? 'sin-iniciar' : 'en-progreso', boton: 'Estudiar', href,
      texto: conErrores(filas.length ? `Te ${faltan.length === 1 ? 'falta' : 'faltan'} ${faltan.length} de ${plural(filas.length, 'subtema', 'subtemas')}` : 'Aún no lo empiezas') };
    if (n) return { ...extra, color: 'en-progreso', texto: 'Tienes ' + porCorregir, boton: 'Corregir', onclick: extra.corregir };
    if (!temaListo(a, t)) return { ...extra, color: 'en-progreso', texto: 'Aprueba su examen con 80 %', boton: 'Hacer examen', onclick: () => examenTema(a, t) };
    if (debiles.has(a + '|' + t) || (pool.length >= DOMINIO_MIN_RESPUESTAS && estado !== 'dominado')) {
      const r = aciertosRecientes(A.state, A.bank, a, t);
      return { ...extra, color: 'en-progreso', texto: `Llevas ${r.aciertos} de ${r.n}; necesitas 4 de 5`, boton: BOTON_PRACTICA, onclick: practica('Práctica: ' + t, sample(pool, 10)) };
    }
    return { ...extra, color: 'dominado', texto: filas.length ? 'Todos sus subtemas vistos' : 'Examen aprobado', listo: true };
  };
}
const BOTON_PRACTICA = 'Practicar para completarlo';
// Al terminar una práctica de tema: si ya quedó listo o cuánto le falta.
function finDeTema(a, t) {
  const p = pasosDeTema()(a, t), r = aciertosRecientes(A.state, A.bank, a, t), llevas = `${r.aciertos} de ${r.n}`;
  return h('p', { class: 'aviso ' + (p.listo ? 'listo' : 'falta'), role: 'status' }, p.listo ? '✓ Tema listo. Si fallaste alguna, mañana te pedirá corregirla.'
    : r.n === DOMINIO_MIN_RESPUESTAS && r.aciertos >= 4 ? `Ya llevas ${llevas}. Para quedar listo: ${p.texto}.` : `Aún no: llevas ${llevas}; necesitas 4 de 5.`);
}
const NOTA_TXT = { bien: 'bien', apenas: 'pasando apenas', mal: 'reprobado' };
const notaChip = (n) => h('span', { class: 'nota ' + colorNota(n), title: `Calificación: ${n} de 10, ${NOTA_TXT[colorNota(n)]}`, 'aria-label': `Calificación ${n} de 10, ${NOTA_TXT[colorNota(n)]}` }, n);
// «Listo» es la única medida de avance por tema en toda la app.
const LISTO_TXT = 'Un tema está listo cuando viste todos sus subtemas, aprobaste su examen (80 %), acertaste 4 de tus últimas 5 preguntas distintas y no tienes errores pendientes.';
function temasListos(temas) { const paso = pasosDeTema(); return temas.filter(([a, t]) => paso(a, t).listo); }
const botonPaso = (p, t, cls) => p.href ? h('a', { class: cls, href: p.href, 'data-paso': t }, p.boton) : h('button', { class: cls, 'data-paso': t, onclick: p.onclick }, p.boton);
// Cuando lo principal es otra cosa, los errores pendientes quedan a un toque.
const botonCorregir = (p, cls) => p.corregir && p.boton !== 'Corregir' ? h('button', { class: cls, onclick: p.corregir }, `Corregir ${plural(p.errores, 'error', 'errores')}`) : null;

// Qué está abierto en Mi ruta: se recuerda en este dispositivo. Claves: «área» (sus temas) y «área|tema» (sus subtemas).
const PLEGADO_LS = 'rutaPlegado';
function plegado() {
  if (!A.plegado) { try { A.plegado = JSON.parse(localStorage.getItem(PLEGADO_LS)) || {}; } catch (e) { A.plegado = {}; } }
  return A.plegado;
}
function anotaPlegado(clave, abierto) {
  plegado()[clave] = abierto;
  try { localStorage.setItem(PLEGADO_LS, JSON.stringify(A.plegado)); } catch (e) { /* sin almacenamiento: dura hasta recargar */ }
}
function plegable(clave, porDefecto, clase, ...kids) {
  const d = h('details', { class: clase, 'data-plegar': clave, open: plegado()[clave] ?? porDefecto, ontoggle: () => anotaPlegado(clave, !!d.open) }, ...kids);
  return d;
}
// Los tres niveles de vista: [nombre, ¿temas a la vista?, ¿subtemas a la vista?]
const NIVELES = [['Materias', false, false], ['Temas', true, false], ['Subtemas', true, true]];

function temaDeRuta(a, t, p) {
  const videos = (A.videos || []).filter((v) => v.area === a && v.tema === t), filas = filasDeTema(a, t);
  const nivel = (f) => A.porRepasar && A.porRepasar.get(a + '|' + f.titulo);
  const nota = calificacion(A.state, A.bank, (q) => q.area === a && q.tema === t);
  return h('li', {},
    h('div', { class: 'fila-tema' }, nota === null ? h('span', { class: 'punto ' + p.color }) : notaChip(nota), h('span', { class: 'nm' }, h('b', {}, t), h('small', {}, p.texto)),
      p.listo ? h('span', { class: 'chip dominado' }, '✓ Listo') : botonPaso(p, t, 'btn chico')),
    plegable(a + '|' + t, false, 'subs',
      h('summary', {}, filas.length ? `Ver ${plural(filas.length, 'subtema', 'subtemas')}` : 'Más opciones'),
      h('a', { class: 'btn alt chico', href: enlaceTema(a, t) }, 'Abrir tema'), ' ', botonCorregir(p, 'btn alt chico'), ' ', botonDiagTema(a, t),
      videos.filter((v) => !v.leccion).map(enlaceVideo),
      filas.map((f) => { const leida = visto(a, f.titulo), suya = calificacion(A.state, A.bank, (q) => q.area === a && q.leccion === f.titulo, 3);
        return [h('a', { class: 'lec-link', href: enlaceLecc(a, t, f.titulo) }, suya === null ? h('span', { class: 'ok' }, leida ? '✓' : '○') : notaChip(suya), h('span', { class: 'nm' }, f.titulo),
          nivel(f) ? h('span', { class: 'chip ' + (nivel(f) === 'reforzar' ? 'en-progreso' : 'por-reforzar') }, NIVEL_TXT[nivel(f)]) : null),
          botonSubtema(a, t, f, 'btn alt chico sub-examen'),
          videos.filter((v) => v.leccion === f.titulo).map(enlaceVideo)]; }),
      videos.length ? h('p', { class: 'muted' }, 'Videos externos · no oficiales. Necesitan internet.') : null));
}

// El ritmo de estudio, calculado al momento con lo guardado. Se ve en Inicio, Mi ruta y Progreso.
async function miRitmo(fecha) {
  const temas = temasDeRuta().map(([a, t]) => ({ id: a + '|' + t, subtemas: filasDeTema(a, t).map((f) => a + '|' + f.titulo) })).filter((t) => t.subtemas.length);
  const abiertas = {};
  for (const [k, ts] of Object.entries(A.leidosTs || {})) { const [a, , titulo] = k.split('|'); if (ts > 1 && titulo !== '@paso' && A.leidos[k]) abiertas[a + '|' + titulo] = ts; }
  const examenes = Object.entries(await A.store.all('sesiones')).filter(([k]) => k.startsWith('hist-')).map(([k, v]) => ({ ...v, id: Number(k.slice(5)) }));
  return analizaRitmo({ temas, vistos: A.vistos || new Map(), abiertas, log: A.state.log, examenes, bank: A.bank, fecha, now: Date.now() });
}
const RITMO_TXT = { completado: ['Temario completado', 'dominado', 'Concéntrate en repasar y hacer simulacros.'],
  'en-camino': ['En camino', 'dominado', 'Mantienes el ritmo necesario.'], 'en-riesgo': ['En riesgo', 'en-progreso', 'Necesitas subir tu ritmo.'],
  rezagado: ['Rezagado', 'por-reforzar', 'Con tu ritmo actual difícilmente terminarás a tiempo.'],
  'sin-datos': ['Aún sin datos', 'sin-iniciar', `Estudia al menos ${DATOS_MIN} días distintos para saber si vas a tiempo.`],
  'sin-fecha': ['Sin fecha', 'sin-iniciar', 'Pon la fecha de tu examen para calcular tu meta.'], pasada: ['Fecha vencida', 'sin-iniciar', 'La fecha de tu examen ya llegó: elige la siguiente.'] };
const uno = (x) => x.toLocaleString('es-MX', { maximumFractionDigits: 1 });
function indicadorRitmo(r) {
  const [nombre, color, texto] = RITMO_TXT[r.estado];
  return h('p', { class: 'indicador-ritmo' }, h('span', { class: 'chip ' + color }, nombre), ' ', texto);
}
function cajaMeta(r) {
  return h('div', { class: 'meta-estudio' }, indicadorRitmo(r),
    !r.meta || r.estado === 'completado' ? null : h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Meta'), h('th', {}, 'Por día'), h('th', {}, 'Por semana'), h('th', {}, 'Te faltan')),
      h('tr', {}, h('td', {}, 'Subtemas'), h('td', {}, uno(r.meta.subDia)), h('td', {}, String(r.meta.subSemana)), h('td', {}, String(r.avance.pendientes))),
      h('tr', {}, h('td', {}, 'Temas'), h('td', {}, uno(r.meta.temasDia)), h('td', {}, String(r.meta.temasSemana)), h('td', {}, String(r.avance.temasPendientes)))));
}

async function viewRuta() {
  const fecha = (await A.store.get('config', 'fechaExamen')) || '';
  const ritmo = await miRitmo(fecha);
  // Áreas y temas en el orden de la ruta personal; lo ya dominado va al final.
  const orden = miOrden(), puesto = (a, t) => { const i = orden.findIndex((f) => f.area === a && f.tema === t); return i < 0 ? orden.length : i; };
  const calcula1 = pasosDeTema(), pasos = new Map(AREAS_RUTA.flatMap((a) => rutaPlana(a).map((t) => [a + '|' + t, calcula1(a, t)])));
  const paso = (a, t) => pasos.get(a + '|' + t);
  const hoy = accionHoy(Date.now());   // lo mismo que Inicio y Plan
  // Dentro de cada materia, siempre el orden de estudio (lo básico primero); lo listo, al final.
  const temasDe = (a) => [...rutaPlana(a)].sort((x, y) => !!paso(a, x).listo - !!paso(a, y).listo);
  // Las materias: la de hoy, luego por prioridad; las completas al final.
  const primero = (a) => Math.min(...rutaPlana(a).map((t) => puesto(a, t))), completa = (a) => !!paso(a, temasDe(a)[0]).listo;
  const areas = AREAS_RUTA.filter((a) => rutaPlana(a).length).sort((x, y) => (y === hoy.area) - (x === hoy.area) || completa(x) - completa(y) || primero(x) - primero(y));
  const plan = planRuta(areas.map((a) => ({ area: a, temas: temasDe(a).map((t) => ({ tema: t, estado: paso(a, t).listo ? 'dominado' : 'en-progreso' })) })), fecha, Date.now());
  const inp = campoFecha(fecha, viewRuta);
  // Donde vas en la materia: el primer tema pendiente (en el orden de la tarjeta) y el subtema en el que vas.
  const dondeVoy = (a) => {
    const t = temasDe(a)[0], f = leccionActual(a, t);
    return f ? enlaceLecc(a, t, f.titulo) : enlaceTema(a, t);
  };
  const plegables = [];
  const nivelVista = (temas, subtemas) => plegables.forEach((d) => {
    const clave = d.getAttribute('data-plegar');
    d.open = clave.includes('|') ? subtemas : temas;
    anotaPlegado(clave, d.open);
  });
  const estacion = (a, i) => {
    const lado = i % 2 ? 'der' : 'izq', pctDom = a.total ? Math.round(a.dominados / a.total * 100) : 0;
    return h('li', { class: `estacion ${lado} st-${a.estado} ar-${a.area}`, 'data-area': a.area },
      h('span', { class: 'nodo' }, a.estado === 'completa' ? '✓' : AREA_ICON[a.area]),
      h('div', { class: 'tarjeta-ruta abre', onclick: (e) => { if (!(e.target.closest && e.target.closest('a,button,.temas-ruta,details'))) location.hash = dondeVoy(a.area); } },
        h('div', { class: 'ruta-tit' }, h('a', { class: 'ir-area', href: dondeVoy(a.area) }, h('b', {}, AREA_NOMBRE[a.area] + ' →')), h('span', { class: 'chip ' + (a.estado === 'completa' ? 'dominado' : a.estado === 'actual' ? 'en-progreso' : 'sin-iniciar') }, RUTA_HOY[a.estado])),
        h('div', { class: 'bar' }, h('i', { style: `width:${pctDom}%` })),
        h('div', { class: 'muted' }, `${a.dominados} de ${a.total} temas listos`),
        cajaVideos((A.videos || []).filter((v) => v.area === a.area && !v.tema)),
        plegable(a.area, true, 'materia', h('summary', {}, plural(a.total, 'tema', 'temas')),
          h('ul', { class: 'temas-ruta' }, temasDe(a.area).map((t) => temaDeRuta(a.area, t, paso(a.area, t)))))));
  };
  const estaciones = plan.areas.map(estacion);
  // Los botones de arriba actúan sobre estos mismos elementos, sin volver a armar la página.
  const junta = (n) => { if (n.nodeType !== 1) return; if (n.getAttribute('data-plegar')) plegables.push(n); [...n.children].forEach(junta); };
  estaciones.forEach(junta);
  page('#/ruta', h('h1', {}, 'Mi ruta de estudio'),
    // En pantalla ancha: la ruta a la izquierda y lo de hoy al lado. En las demás, uno bajo el otro.
    h('div', { class: 'ruta-dos' }, h('div', { class: 'ruta-lado' },
    h('section', { class: 'siguiente plan' }, h('div', {},
      h('div', { class: 'muted' }, 'Hoy te toca'), h('b', {}, hoy.titulo), h('p', { class: 'muted' }, hoy.motivo), hoy.boton(), completarDiagnostico(), estudiarIgual(hoy))),
    h('section', { class: 'hero' }, cajaMeta(ritmo), h('p', {}, h('a', { href: '#/estadisticas/ritmo' }, 'Ver mi ritmo y proyección')), h('div', {}, 'Fecha de tu examen: ', inp),
      plan.dias !== null && plan.dias >= 0 ? h('p', {}, `Faltan ${plan.dias} ${plan.dias === 1 ? 'día' : 'días'}.`) : null),
    tieneAvance() ? null : h('p', { class: 'muted' }, 'Ruta provisional: haz el diagnóstico para ajustarla.'),
    ayuda('Cómo leer tu ruta',
    h('p', { class: 'muted' }, `En cada tema, el botón te lleva a lo que le falta. ${LISTO_TXT} En cada materia, los temas van en el orden en que conviene estudiarlos (lo básico primero; lo listo, al final). Las materias van por lo que más te conviene según su peso en el examen (aproximado).`),
    h('p', { class: 'muted' }, 'Calificación de la app (1 a 10) con tus últimas 5 preguntas: ',
      h('span', { class: 'clave mal' }, 'Rojo, menos de 6: reprobado'), ' ', h('span', { class: 'clave apenas' }, 'Amarillo, 6 o 7: pasando apenas'), ' ', h('span', { class: 'clave bien' }, 'Verde, 8 o más: bien'), ' Sin número: aún faltan preguntas.'))),
    h('div', { class: 'ruta-col' },
    h('div', { class: 'row ruta-niveles', role: 'group', 'aria-label': 'Cuánto ver de la ruta' }, h('span', { class: 'muted' }, 'Ver:'),
      NIVELES.map(([nombre, temas, subtemas]) => h('button', { class: 'btn alt chico', 'data-nivel': nombre, onclick: () => nivelVista(temas, subtemas) }, nombre))),
    h('ol', { class: 'ruta' },
      estaciones,
      h('li', { class: 'estacion meta' }, h('span', { class: 'nodo' }, '⚑'), h('div', { class: 'tarjeta-ruta' }, h('b', {}, 'Examen EXANI-III'), h('div', { class: 'muted' }, fecha ? new Date(fecha + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sin fecha')))),
    h('p', {}, h('a', { class: 'btn alt', href: '#/' }, 'Ver qué toca hoy')),
    h('p', { class: 'muted' }, 'El avance sale de tus respuestas; no es una calificación oficial de Ceneval.'))));
}
