// Estudiar en 3 bloques estratégicos, sin una ventana por tema:
//   Plan (qué hacer hoy) · Aprender (lecciones por área, un acordeón por tema) · Practicar (práctica, comprobación y repaso por tema).
const BLOQUES = [['plan', '#/aula', 'Plan'], ['aprender', '#/aula/aprender', 'Aprender'], ['practicar', '#/aula/practicar', 'Por tema'], ['repaso', '#/aula/repaso', 'Repasar'], ['mapa', '#/aula/mapa', 'Mapa']];
const areasConRuta = () => ORDEN_AREAS.filter((a) => rutaPlana(a).length);
const nPreguntas = (a, t) => A.bank.filter((q) => q.area === a && q.tema === t).length;
const enlaceTema = (a, t) => `#/aula/aprender/${a}/${encodeURIComponent(t)}`;
const estadoTema = (a, t) => topicMastery(A.state, A.bank, a, t);
// Lo que se muestra: con errores vencidos, o menos de 60 % en lo reciente, el tema está «Por reforzar». No cambia la regla de dominio.
function estadoVisible(a, t) {
  const pool = new Set(A.bank.filter((q) => q.area === a && q.tema === t).map((q) => q.id));
  const flojo = dueQuestions(A.state, Date.now(), A.bank).some((id) => pool.has(id)) || temasDebiles(A.state, A.bank).some((x) => x.area === a && x.tema === t);
  if (A.reprobados && A.reprobados.has(a + '|' + t)) return 'no-aprobado';
  return flojo ? 'por-reforzar' : estadoTema(a, t).estado;
}
const primerPendiente = (a) => (miOrden().find((f) => f.area === a) || {}).tema || rutaPlana(a)[0];

function paginaEstudio(bloque, ...cuerpo) {
  page('#/aula', h('h1', {}, 'Aula de estudio'),
    h('div', { class: 'tabs' }, BLOQUES.map(([k, href, txt]) => h('a', { class: 'btn' + (k === bloque ? '' : ' alt'), href }, txt))), ...cuerpo);
}

function chipsArea(bloque, area) {
  return h('div', { class: 'row chips' }, areasConRuta().map((a) => h('a', { class: 'btn' + (a === area ? '' : ' alt'), href: `#/aula/${bloque}/${a}` }, AREA_NOMBRE[a])));
}

function areaValida(area, preferida) {
  return areasConRuta().includes(area) ? area : (preferida && areasConRuta().includes(preferida) ? preferida : areasConRuta()[0]);
}

// Temas donde fallas con constancia (según tus últimas respuestas). Sale solo cuando mejoras; si aún no hay datos, invita al diagnóstico.
function temasAReforzar() {
  const orden = miOrden().map((f) => f.area + '|' + f.tema), pos = (x) => orden.indexOf(x.area + '|' + x.tema);
  const d = temasDebiles(A.state, A.bank).sort((x, y) => pos(x) - pos(y)).slice(0, 5);
  if (!d.length) return A.state.log.length ? '' : h('p', { class: 'muted' }, 'Para saber en qué temas estudiar más, haz el ', h('a', { href: '#/simulacro' }, 'diagnóstico por temas'), '.');
  return h('section', {}, h('h2', {}, 'Temas a reforzar'),
    h('p', { class: 'muted' }, 'Según tus últimas respuestas. Cuando mejores, el tema sale de aquí.'),
    h('ul', {}, d.map((x) => h('li', {}, h('b', {}, x.tema), ` · ${AREA_NOMBRE[x.area]} · ${Math.round(x.precision * 100)} % en lo reciente `, h('a', { class: 'btn alt', href: enlaceTema(x.area, x.tema) }, 'Estudiar')))));
}

function porPrioridad({ area, tema }) {
  const f = miOrden().find((x) => x.area === area && x.tema === tema);
  const peso = area === 'ingles' ? 'No entra al global del examen' : `Pesa cerca de ${Math.round(pesoTema(area, tema, rutaPlana(area).length))} reactivos del examen`;
  return `${peso} y ${f.n ? `acertaste ${f.aciertos} de tus últimas ${f.n}` : 'aún no lo has medido'}.`;
}

// Mientras falten partes (y ya se empezó), se ofrece completar el diagnóstico sin quitarle el lugar al siguiente paso.
function completarDiagnostico() {
  const n = partesHechas(), total = partesObligatorias().length;
  return n && n < total && !diagPendiente() ? h('p', {}, h('button', { class: 'btn alt', onclick: () => diagnosticoTemas() }, `Completar diagnóstico (${n} de ${total})`)) : null;
}

// Aunque toque repasar o diagnosticar, se puede entrar a estudiar el primer tema de la ruta.
function estudiarIgual(hoy) {
  const p = (hoy.tipo === 'repaso' || hoy.tipo === 'diagnostico') && siguientePaso();
  return p ? h('p', {}, h('a', { href: enlaceTema(...p) }, 'Estudiar ' + p[1])) : null;
}

// «Qué toca hoy»: una sola regla (queHacerHoy) para Inicio y Plan.
function accionHoy(now) {
  const r = queHacerHoy(A.state, A.bank, temasDeRuta(), now, temaActual(), partesHechas() > 0);
  if (r.tipo === 'tema' && temaActual() !== r.area + '|' + r.tema) fijaTema(r.area + '|' + r.tema);
  const enlace = (href, txt) => () => h('a', { class: 'btn', href }, txt);
  if (r.tipo === 'repaso') return { ...r, titulo: `Corrige ${plural(r.n, 'pregunta fallada', 'preguntas falladas')}`, motivo: 'Ya vencieron: corregirlas primero evita que se te olviden.', boton: enlace('#/errores', 'Corregir errores') };
  const diag = (txt) => () => h('button', { class: 'btn', onclick: () => diagnosticoTemas() }, txt);
  if (diagPendiente()) return { tipo: 'diagnostico', titulo: 'Termina la parte del diagnóstico que empezaste', motivo: `Llevas ${plural(Object.keys(A.sesion.resp).length, 'respuesta', 'respuestas')} guardadas.`, boton: diag('Continuar diagnóstico') };
  if (r.tipo === 'diagnostico') { const p = siguienteParte() || PARTES[0]; return { ...r, titulo: 'Haz el diagnóstico', motivo: `Primera parte: ${p.nombre}, ${preguntasDeParte(p)} preguntas. Puedes pausar cuando quieras.`, boton: diag('Empezar diagnóstico') }; }
  if (r.tipo === 'simulacro') return { ...r, titulo: 'Haz un simulacro', motivo: 'Dominaste los temas de la ruta.', boton: enlace('#/simulacro', 'Ir a simulacros') };
  return { ...r, titulo: `${r.tema} · ${AREA_NOMBRE[r.area]}`, motivo: r.tipo === 'debil' ? `Es tu tema con menos aciertos (${Math.round(r.precision * 100)} %).` : porPrioridad(r), boton: enlace(enlaceTema(r.area, r.tema), 'Estudiar este tema') };
}

// Bloque 1: Plan. Un siguiente paso concreto (aprende → practica → comprueba) y el avance por área.
function viewPlan() {
  const now = Date.now(), hoy = accionHoy(now);
  const volver = '#/aula';
  let pasos = null;
  if (hoy.tema) {
    const [a, t] = [hoy.area, hoy.tema], pool = A.bank.filter((q) => q.area === a && q.tema === t);
    pasos = [cajaPorQue(a, t), h('ol', { class: 'pasos' },
      h('li', {}, h('b', {}, 'Aprende: '), h('a', { href: enlaceTema(a, t) }, 'lee la siguiente lección de este tema')),
      h('li', {}, h('b', {}, 'Practica: '), pool.length ? h('button', { class: 'btn alt', onclick: () => runPractice(sample(pool, 10), { titulo: 'Práctica: ' + t, volver }) }, `${Math.min(10, pool.length)} preguntas`) : 'este tema aún no tiene preguntas'),
      h('li', {}, h('b', {}, 'Mini examen: '), pool.length >= 5 ? h('button', { class: 'btn', onclick: () => runPractice(sample(pool, 5), { titulo: 'Mini examen sin ayuda: ' + t, volver, sinAyuda: true }) }, '5 preguntas sin ayuda') : `se necesitan 5 preguntas y hay ${pool.length}`))];
  }
  const tarjeta = h('section', { class: 'siguiente plan' }, h('span', { class: 'em' }, 'Hoy'), h('div', {},
    h('b', {}, 'Tu siguiente paso'), h('div', {}, hoy.titulo), h('p', { class: 'muted' }, hoy.motivo), pasos || hoy.boton(), completarDiagnostico(), estudiarIgual(hoy)));
  const filas = areasConRuta().map((a) => {
    const ts = rutaPlana(a), dom = ts.filter((t) => estadoTema(a, t).estado === 'dominado').length;
    const of = A.temario.find((x) => x.area === a);
    return h('div', { class: 'arearow area-' + a }, h('span', { class: 'em' }, AREA_ICON[a]),
      h('div', { class: 'nm' }, h('b', {}, AREA_NOMBRE[a]), h('small', {}, `${dom} de ${ts.length} temas dominados` + (of ? ` · ${of.reactivos} reactivos en el examen` : ''))),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(dom / ts.length * 100)}%` })),
      h('a', { class: 'btn alt', href: `#/aula/aprender/${a}` }, 'Aprender'), h('a', { class: 'btn alt', href: `#/aula/practicar/${a}` }, 'Por tema'));
  });
  paginaEstudio('plan', bannerRepaso(null), h('p', { class: 'muted' }, 'Un tema se marca dominado solo al demostrarlo: examen del tema aprobado (80 %) y 4 de las últimas 5 preguntas distintas correctas.'),
    tarjeta, temasAReforzar(), h('h2', {}, 'Tu avance por área'), ...filas);
}

// Bloque 2: Aprender como recorrido: Área › Tema › Lección actual › practicar › siguiente. El temario completo queda plegado.
const claveLeido = (area, tema, titulo) => `${area}|${tema}|${titulo}`;
const origenLeccion = (fuente) => (/MAESTRO/.test(fuente) ? 'Maestro' : /explicaciones_didacticas/.test(fuente) ? 'Guía didáctica' : 'Material');
const enlaceLecc = (area, tema, titulo) => enlaceTema(area, tema) + '/' + encodeURIComponent(titulo);

// Para pasar al siguiente tema desde la lección: examen corto del tema que dejas. Vale también tener ya aprobado el examen completo.
// Se guarda junto a las lecciones leídas (así se sincroniza igual); temas sin preguntas suficientes pasan libres.
const PASO_MAX = 10;
const clavePaso = (area, t) => claveLeido(area, t, '@paso');
const puedePasar = (area, t) => temaListo(area, t) || !!(A.leidos || {})[clavePaso(area, t)];
// Examen de un subtema: 5 preguntas sin ayuda; con 4 bien queda visto.
function examenSubtema(area, t, f, volver) {
  runPractice(sample(poolLeccion(area, t, f), SUBTEMA_MIN), { titulo: 'Examen del subtema: ' + f.titulo, volver, sinAyuda: true, seccion: '#/aula', alTerminar: (ok) =>
    h('p', { class: 'aviso' }, ok >= SUBTEMA_BIEN ? 'Aprobado: el subtema queda como visto.' : `Aún no: necesitas ${SUBTEMA_BIEN} de ${SUBTEMA_MIN}. Repasa y vuelve a intentarlo.`) });
}
function cajaPendientes(area, t) {
  const faltan = filasDeTema(area, t).filter((f) => !visto(area, f.titulo));
  if (!faltan.length) return '';
  return h('details', { class: 'mas pendientes' }, h('summary', {}, `Para aprobar «${t}» te ${faltan.length === 1 ? 'falta 1 subtema' : `faltan ${faltan.length} subtemas`}`),
    h('p', { class: 'muted' }, `Un subtema cuenta cuando aciertas ${SUBTEMA_BIEN} de ${SUBTEMA_MIN} preguntas suyas en exámenes. Tus exámenes anteriores ya están contados.`),
    h('div', {}, faltan.map((f) => h('button', { class: 'btn alt chico', 'data-pendiente': f.titulo, onclick: () => examenSubtema(area, t, f, enlaceLecc(area, t, f.titulo)) }, f.titulo))));
}
function examenCorto(area, t, siguiente) {
  const pool = A.bank.filter((q) => q.area === area && q.tema === t), n = Math.min(PASO_MAX, pool.length), minimo = Math.ceil(n * DOMINIO_UMBRAL);
  const regreso = enlaceTema(area, t);
  runPractice(sample(pool, n), { titulo: 'Examen corto: ' + t, volver: regreso, sinAyuda: true, seccion: '#/aula', alTerminar: (ok) => {
    if (ok < minimo) return h('div', { class: 'aviso' }, `No pasaste: necesitas ${minimo} de ${n}. Regresa a «${t}», repasa y vuelve a intentarlo.`);
    const k = clavePaso(area, t);
    A.leidos[k] = true;
    (A.leidosTs = A.leidosTs || {})[k] = Date.now();
    A.store.put('config', 'leidosTs', A.leidosTs).then(() => A.store.put('config', 'leidos', A.leidos));
    return h('div', {}, h('p', { class: 'aviso' }, 'Aprobado. Ya puedes pasar a «' + siguiente[0] + '».'), h('a', { class: 'btn', href: enlaceLecc(area, siguiente[0], siguiente[1].titulo) }, 'Ir a ' + siguiente[0] + ' →'));
  } });
}

function filasDeTema(area, t) {
  const lec = A.lecciones[area + '|' + t] || {};
  const filas = [];
  (lec.profundizacion || []).forEach((p) => filas.push({ titulo: p.titulo, origen: origenLeccion(p.fuente), secciones: p.secciones, fuente: p.fuente, grupo: p.grupo, objetivo: p.objetivo, previos: p.previos, prof: true }));
  return filas;
}

// En qué subtema vas: el último que abriste; si no has abierto ninguno, el primero sin leer.
function leccionActual(area, t) {
  const filas = filasDeTema(area, t), ultima = (A.ultima || {})[area + '|' + t];
  return filas.find((f) => f.titulo === ultima) || filas.find((f) => !visto(area, f.titulo)) || filas[0];
}
function subtemas(area, t) {
  const filas = filasDeTema(area, t), aqui = leccionActual(area, t);
  return filas.length ? h('details', { class: 'mas subtemas' }, h('summary', {}, `Subtemas (${filas.length}) · vas en: ${aqui.titulo}`),
    h('div', {}, filas.map((f) => h('a', { class: 'lec-link' + (f === aqui || f.titulo === aqui.titulo ? ' actual' : ''), href: enlaceLecc(area, t, f.titulo) },
      h('span', { class: 'ok' }, visto(area, f.titulo) ? '✓' : '○'), h('span', { class: 'nm' }, f.titulo),
      f.titulo === aqui.titulo ? h('span', { class: 'chip en-progreso' }, 'Vas aquí') : null)))) : null;
}

// Agrupa las lecciones de profundización por su campo «grupo» (si lo tienen), respetando el orden.
const porGrupo = (fs) => fs.reduce((r, f) => { const g = f.grupo || ''; const u = r[r.length - 1]; (u && u[0] === g ? u[1] : (r.push([g, []]), r[r.length - 1][1])).push(f); return r; }, []);

const poolLeccion = (area, t, f) => A.bank.filter((q) => q.area === area && (f.prof ? q.leccion === f.titulo : q.tema === t));
// Diagnóstico de un tema: primera ronda de 2 preguntas por subtema, primero las que no has contestado.
const idsDiagTema = (area, t) => armaDiagnostico(filasDeTema(area, t).flatMap((f) => poolLeccion(area, t, f)).map((q) => ({ ...q, tema: q.leccion })), A.state.intentos, 2, Date.now() % 1000003, area).ids[area] || [];
function botonDiagTema(area, t) {
  const n = idsDiagTema(area, t).length;
  return n ? h('button', { class: 'btn alt chico', 'data-diagtema': t, onclick: () => examenTema(area, t, 0, true) }, `Diagnóstico del tema · desde ${n} preguntas`) : null;
}
const tarjetasLeccion = (area, t, f) => A.tarjetas.filter((c) => c.area === area && (f.prof ? (c.leccion || c.subtema) === f.titulo : c.tema === t));
const etiquetaLeccion = (f) => !f.prof ? 'Esencial' : /Ceneval|Guía EXANI/i.test(f.fuente || '') ? 'Oficial Ceneval' : /MAESTRO|explicaciones_didacticas/.test(f.fuente || '') ? 'Complementaria' : 'Refuerzo';
const minutosDe = (secciones) => Math.max(1, Math.ceil(secciones.reduce((n, s) => n + [s.texto, ...(s.ejemplos || [])].join(' ').split(/\s+/).length, 0) / 150));

function viewAprender(areaPedida, tema, leccion) {
  const paso = siguientePaso();
  const area = areaValida(areaPedida, paso && paso[0]);
  const ruta = rutaPlana(area);
  const t = ruta.includes(tema) ? tema : primerPendiente(area);
  A.leidos = A.leidos || {};
  const filas = filasDeTema(area, t);
  const leida = (tm, f) => visto(area, f.titulo);
  const f = filas.find((x) => x.titulo === leccion) || filas.find((x) => !leida(t, x)) || filas[0];
  const volver = f ? enlaceLecc(area, t, f.titulo) : enlaceTema(area, t);
  if (f && (A.ultima || (A.ultima = {}))[area + '|' + t] !== f.titulo) { A.ultima[area + '|' + t] = f.titulo; A.store.put('config', 'ultima', A.ultima); }
  // Abrir la lección cuenta como «leída» (no como dominada); sirve para el ritmo de estudio.
  const leidaK = f && claveLeido(area, t, f.titulo);
  if (f && A.leidos[leidaK] !== false && !((A.leidosTs || (A.leidosTs = {}))[leidaK] > 1)) {
    A.leidos[leidaK] = true; A.leidosTs[leidaK] = Date.now();
    A.store.put('config', 'leidosTs', A.leidosTs).then(() => A.store.put('config', 'leidos', A.leidos));
  }
  const m = estadoTema(area, t);
  const temario = h('details', { class: 'temario' }, h('summary', {}, 'Ver temario'),
    rutaArea(area).map(([nombre, temas], k) => h('div', {}, h('div', { class: 'etapa' }, `Etapa ${k + 1} · ${nombre}`),
      temas.map((tm) => {
        const fs = filasDeTema(area, tm), n = fs.filter((x) => leida(tm, x)).length;
        const enlace = (x) => {
          const q = poolLeccion(area, tm, x).length;
          return h('a', { class: 'lec-link' + (tm === t && f && x.titulo === f.titulo ? ' actual' : ''), href: enlaceLecc(area, tm, x.titulo), 'data-tema': tm, 'data-fino': x.titulo },
            h('span', { class: 'ok' }, leida(tm, x) ? '✓' : '○'), h('span', { class: 'nm' }, x.titulo),
            h('small', {}, q ? plural(q, 'pregunta', 'preguntas') : 'sin reactivos propios'));
        };
        return h('details', { class: 'grupo', open: tm === t }, h('summary', { 'data-tema': tm }, h('span', { class: 'nm' }, tm), h('span', { class: 'ct' }, `${n}/${fs.length} vistas`)),
          fs.filter((x) => !x.prof).map(enlace),
          porGrupo(fs.filter((x) => x.prof)).map(([g, ls]) => [g ? h('h4', { class: 'grupo-prof' }, g) : null, ...ls.map(enlace)]),
          fs.length ? null : h('a', { class: 'lec-link', href: enlaceTema(area, tm) }, h('span', { class: 'nm' }, 'Sin lección escrita: estudia en la Biblioteca y practica')));
      }))));

  const practica = !m.respondidas ? 'sin intentos' : `${plural(m.respondidas, 'intento', 'intentos')} · ${m.estado === 'dominado' ? 'dominado' : 'aún sin dominio'}`;
  const vistas = filas.filter((x) => leida(t, x)).length;
  const nTema = nPreguntas(area, t);
  const examenBoton = (cls) => nTema >= TEMA_MIN ? h('button', { class: cls, 'data-examen': t, onclick: () => examenTema(area, t) }, `Examen del tema (${Math.min(TEMA_MAX, nTema)})`) : null;
  const examen = examenBoton('btn grande');

  let articulo;
  if (!f) {
    articulo = h('article', { class: 'leccion-actual' }, h('p', { class: 'muted' }, 'Este tema aún no tiene lección escrita: estudia la teoría en la Biblioteca y practica.'),
      h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/biblioteca' }, 'Abrir Biblioteca'),
        nTema ? h('button', { class: 'btn alt', onclick: () => runPractice(sample(A.bank.filter((q) => q.area === area && q.tema === t), 10), { titulo: 'Práctica: ' + t, volver }) }, `Practicar ${Math.min(10, nTema)}`) : null, examen));
  } else {
    const pool = poolLeccion(area, t, f), tarj = tarjetasLeccion(area, t, f);
    const i = filas.indexOf(f);
    const tSig = ruta[ruta.indexOf(t) + 1];
    const sig = filas[i + 1] ? [t, filas[i + 1]] : tSig && filasDeTema(area, tSig)[0] ? [tSig, filasDeTema(area, tSig)[0]] : null;
    const bloques = f.secciones.map((s, k) => {
      const cuerpo = [...s.texto.split('\n\n').map((p) => h('p', { class: 'leccion' }, mate(p, area))),
        ...(s.ejemplos || []).map((e) => h('div', { class: 'ejemplo' }, h('b', {}, 'Ejemplo: '), mate(e, area)))];
      const cls = 'seccion' + (/^(Errores|Cuidado)/.test(s.titulo) ? ' alerta' : '');
      return f.secciones.length > 1
        ? h('details', { class: cls, open: k === 0 }, h('summary', {}, h('span', { class: 'nm' }, `${k + 1}. ${s.titulo}`), h('small', {}, `${minutosDe([s])} min`)), cuerpo)
        : h('div', { class: cls }, h('h3', {}, s.titulo), cuerpo);
    });
    const fuentes = [...new Map(f.secciones.map((s) => [s.fuente || f.fuente, s])).keys()].filter(Boolean);
    articulo = h('article', { class: 'leccion-actual', 'data-fino': f.titulo, 'data-marca': 'lec|' + claveLeido(area, t, f.titulo), 'data-titulo': f.titulo },
      h('span', { class: 'chip etiqueta' }, etiquetaLeccion(f)),
      h('h3', { class: 'tit' }, f.titulo),
      h('p', { class: 'muted' }, `Lección ${i + 1} de ${filas.length} · ${minutosDe(f.secciones)} min`),
      f.objetivo ? h('p', {}, h('b', {}, 'Objetivo: '), f.objetivo) : null,
      f.previos ? h('p', { class: 'muted' }, h('b', {}, 'Antes necesitas: '), f.previos) : null,
      f.prof && /MAESTRO|explicaciones_didacticas/.test(f.fuente || '') ? h('p', { class: 'aviso-compl' }, 'Material complementario: no es oficial de Ceneval y algunos contenidos amplían el temario.') : null,
      cajaVideos(videosDe(area, t, f), true),
      bloques,
      h('details', { class: 'fuentes' }, h('summary', {}, 'Fuentes y origen'),
        h('p', {}, `Tipo: ${f.prof ? f.origen : 'resumen del tema'} · respalda: ${f.titulo}`),
        fuentes.map((x) => h('div', { class: 'fuente' }, 'Fuente: ' + x)), h('a', { href: '#/biblioteca' }, 'Abrir Biblioteca')),
      h('div', { class: 'row' }, leida(t, f) ? h('span', { class: 'chip dominado' }, '✓ Subtema visto')
        : pool.length >= SUBTEMA_MIN ? h('button', { class: 'btn', 'data-subtema': f.titulo, onclick: () => examenSubtema(area, t, f, volver) }, `Examen del subtema · ${SUBTEMA_MIN}`) : null,
        h('small', { class: 'muted' }, leida(t, f) ? 'Lo demostraste en exámenes.' : `Se marca como visto al acertar ${SUBTEMA_BIEN} de ${SUBTEMA_MIN} en exámenes.`)),
      h('h3', {}, '¿Y ahora?'),
      examen,
      h('div', { class: 'row acciones' },
        pool.length ? h('button', { class: 'btn', onclick: () => runPractice(sample(pool, 10), { titulo: 'Práctica: ' + (f.prof ? f.titulo : t), volver }) }, `Practicar ${Math.min(10, pool.length)} de lo que acabas de ver`)
          : h('p', { class: 'muted' }, `Sin reactivos propios: se evalúa dentro del examen de ${t}.`),
        tarj.length ? h('button', { class: 'btn alt', onclick: () => runRepaso(colaTarjetas({ area, titulos: [...new Set(tarj.map(lecDe))], nuevas: 5 }), { titulo: 'Tarjetas: ' + f.titulo, volver }) }, tarj.length > 5 ? `Ver 5 tarjetas (hay ${tarj.length})` : `Ver ${plural(tarj.length, 'tarjeta', 'tarjetas')}`) : null,
        !sig ? null : sig[0] !== t && !puedePasar(area, t)
          ? h('button', { class: 'btn', onclick: () => examenCorto(area, t, sig) }, `Examen corto para pasar a «${sig[0]}»`)
          : h('a', { class: 'btn alt mini-sig', href: enlaceLecc(area, sig[0], sig[1].titulo) }, 'Siguiente lección →')),
      null);
  }

  const restantes = ruta.flatMap((tm) => filasDeTema(area, tm).filter((x) => !leida(tm, x))).length;
  paginaEstudio('aprender', chipsArea('aprender', area),
    h('div', { class: 'leccionhead area-' + area }, h('span', { class: 'em' }, AREA_ICON[area]),
      h('div', { class: 'grow' }, h('small', { class: 'miga' }, AREA_NOMBRE[area] + ' ›'), h('h2', {}, t),
        h('div', { class: 'indicadores' }, h('span', {}, `Subtemas vistos: ${vistas}/${filas.length}`), h('span', {}, `Práctica: ${practica}`)),
        f ? h('p', { class: 'muted' }, `Hoy: 1 lección · ${minutosDe(f.secciones)} min · ${plural(Math.min(5, tarjetasLeccion(area, t, f).length), 'tarjeta', 'tarjetas')}`, h('small', {}, ` · quedan ${plural(restantes, 'lección', 'lecciones')} en el área`)) : null,
        h('button', { class: 'btn alt chico', onclick: () => popupRutaTema(area, t, true) }, 'Ver ruta del tema'), ' ', botonDiagTema(area, t))),
    cajaPendientes(area, t), temario, articulo, h('details', { class: 'fuentes' }, h('summary', {}, '¿Por qué este tema?'), cajaPorQue(area, t)));
  popupDiagnostico(area).then(() => popupRutaTema(area, t));
}

// Bloque 3: Practicar. Por tema: practicar 10, comprobar 5 (cuenta para el dominio) y repasar errores vencidos.
function viewPracticarTemas(areaPedida) {
  const rec = studyRecommendation(A.state, A.bank, Date.now());
  const area = areaValida(areaPedida, rec.area || (siguientePaso() || [])[0]);
  const due = dueQuestions(A.state, Date.now(), A.bank);
  const volver = `#/aula/practicar/${area}`;
  const filas = rutaPlana(area).map((t) => {
    const pool = A.bank.filter((q) => q.area === area && q.tema === t), m = estadoTema(area, t);
    const dueT = due.filter((id) => pool.some((q) => q.id === id));
    // Una sola acción principal según el estado del tema; las demás quedan en «Más opciones».
    const lecs = filasDeTema(area, t), porLeer = m.estado !== 'dominado' && lecs.some((x) => !visto(area, x.titulo));
    const tipo = dueT.length ? 'corregir' : m.estado === 'en-progreso' && !temaListo(area, t) ? 'examen' : lecs.length && (porLeer || !pool.length) ? 'aprender' : 'practicar';
    const examen = (cls) => h('button', { class: cls, 'data-examen': t, 'data-principal': cls === 'btn' ? t : null, onclick: () => examenTema(area, t) }, `Examen del tema (${Math.min(TEMA_MAX, pool.length)})`);
    const practicar = (cls, txt) => h('button', { class: cls, onclick: () => runPractice(sample(pool, 10), { titulo: 'Práctica: ' + t, volver }) }, txt);
    const principal = tipo === 'corregir' ? h('button', { class: 'btn', 'data-principal': t, onclick: () => runPractice(dueT.map((id) => pool.find((q) => q.id === id)), { titulo: 'Reforzar: ' + t, volver }) }, `Corregir ${plural(dueT.length, 'error', 'errores')}`)
      : tipo === 'examen' ? examen('btn') : tipo === 'aprender' ? h('a', { class: 'btn', 'data-principal': t, href: enlaceTema(area, t) }, m.estado === 'sin-iniciar' ? 'Aprender tema' : 'Continuar lección')
        : pool.length ? practicar('btn', m.estado === 'dominado' ? 'Repasar: 10 preguntas' : 'Practicar 10') : null;
    const otras = [
      pool.length && tipo !== 'practicar' ? practicar('btn alt', 'Practicar 10') : null,
      pool.length >= 5 ? h('button', { class: 'btn alt', onclick: () => runPractice(sample(pool, 5), { titulo: 'Mini examen sin ayuda: ' + t, volver, sinAyuda: true }) }, 'Mini examen sin ayuda · 5') : h('span', { class: 'muted' }, 'faltan preguntas para un mini examen'),
      tipo === 'examen' ? h('a', { class: 'btn alt', href: enlaceTema(area, t) }, 'Continuar lección') : pool.length >= TEMA_MIN ? examen('btn alt') : null];
    return h('div', { class: 'prow' },
      h('div', { class: 'nm' }, h('b', {}, t), h('small', {}, `${plural(pool.length, 'pregunta disponible', 'preguntas disponibles')} · ${plural(m.respondidas, 'intento', 'intentos')}`)),
      h('span', { class: 'chip ' + estadoVisible(area, t) }, ESTADO_TXT[estadoVisible(area, t)]),
      h('div', { class: 'row' }, principal, h('details', { class: 'mas' }, h('summary', {}, 'Más opciones'), h('div', { class: 'row' }, otras))),
      subtemas(area, t));
  });
  paginaEstudio('practicar', chipsArea('practicar', area),
    due.length ? h('p', { class: 'aviso-rec' }, `Tienes ${plural(due.length, 'pregunta fallada', 'preguntas falladas')} por corregir. `, h('a', { class: 'btn alt', href: '#/errores' }, 'Ir al laboratorio de errores')) : null,
    h('p', { class: 'muted' }, 'Practicar te corrige en cada pregunta; el mini examen no te ayuda hasta el final. Para dominar un tema demuestra todos sus subtemas en exámenes (4 de 5) y acierta 4 de las últimas 5 preguntas distintas.'), ...filas);
}

// Mapa: el temario como árbol Área › Tema › Subtema/lección, con lecciones, preguntas, tarjetas y aciertos en cada rama.
// Para «Método» el subtema es su bloque de Profundizar (Diseño y ética, Muestra, Instrumentos, Análisis); en los demás, cada lección.
function viewMapa() {
  const num = (n, cls) => h('span', { class: 'cnt ' + cls }, n || '0');
  const aciertos = (preg) => preg.filter((q) => { const i = A.state.intentos[q.id]; return i && i.aciertos + i.errores > 0; }).length;
  const fila = (nivel, titulo, { lec = 0, preg = [], tarj = 0, accion, enlace }) => {
    const hechas = aciertos(preg);
    return h('div', { class: 'mrow n' + nivel },
      enlace ? h('a', { class: 'nm', href: enlace }, titulo) : h('span', { class: 'nm' }, titulo),
      num(lec, 'c1'), num(preg.length, 'c2'), num(tarj, 'c3'), h('span', { class: 'cnt c4' }, preg.length ? `${hechas}/${preg.length}` : '0'),
      accion || h('span', {}));
  };
  const practicar = (preg, titulo) => preg.length ? h('button', { class: 'btn alt', onclick: () => runPractice(sample(preg, 10), { titulo: 'Práctica: ' + titulo, volver: '#/aula/mapa' }) }, 'Practicar') : null;
  const arbol = areasConRuta().map((a) => {
    const temas = rutaPlana(a);
    const pa = A.bank.filter((q) => q.area === a), ta = A.tarjetas.filter((c) => c.area === a);
    const ramas = temas.map((t) => {
      const lec = A.lecciones[a + '|' + t] || {}, prof = lec.profundizacion || [];
      const titulos = prof.map((p) => p.titulo);
      // Las preguntas y tarjetas se agrupan por la lección con que están etiquetadas, aunque vengan de una práctica mixta.
      const preg = A.bank.filter((q) => q.area === a && (q.tema === t || titulos.includes(q.leccion))), tarj = A.tarjetas.filter((c) => c.area === a && c.tema === t).length;
      const delTitulo = (ts) => A.bank.filter((q) => q.area === a && ts.includes(q.leccion));
      const tarjDe = (ts) => A.tarjetas.filter((c) => c.area === a && ts.includes(c.leccion || c.subtema)).length;
      const grupos = prof.some((p) => p.grupo) ? [...new Set(prof.map((p) => p.grupo).filter(Boolean))] : [];
      const hojas = grupos.length
        ? grupos.map((g) => { const ls = prof.filter((p) => p.grupo === g), pg = delTitulo(ls.map((p) => p.titulo));
          return h('details', { class: 'mnodo' }, h('summary', {}, fila(3, g, { lec: ls.length, preg: pg, tarj: tarjDe(ls.map((p) => p.titulo)), accion: practicar(pg, g) })),
            ...ls.map((p) => fila(4, p.titulo, { lec: 1, preg: delTitulo([p.titulo]), tarj: tarjDe([p.titulo]), enlace: `#/aula/aprender/${a}/${encodeURIComponent(t)}/${encodeURIComponent(p.titulo)}` }))); })
        : prof.map((p) => fila(3, p.titulo, { lec: 1, preg: delTitulo([p.titulo]), tarj: tarjDe([p.titulo]), accion: practicar(delTitulo([p.titulo]), p.titulo), enlace: `#/aula/aprender/${a}/${encodeURIComponent(t)}/${encodeURIComponent(p.titulo)}` }));
      const mazo = A.tarjetas.filter((c) => c.area === a && c.tema === t && c.curada && c.tipo !== 'problema').length;   // teoría, tips y fórmulas del tema
      const sueltasQ = A.bank.filter((q) => q.area === a && q.tema === t && !titulos.includes(q.leccion));   // sin lección asignada
      const sueltasC = A.tarjetas.filter((c) => c.area === a && c.tema === t && c.tipo !== 'problema' && !titulos.includes(c.leccion || c.subtema)).length;
      const filaSueltas = sueltasQ.length || sueltasC ? fila(3, 'Sin lección asignada', { preg: sueltasQ, tarj: sueltasC, accion: practicar(sueltasQ, t + ' (sin lección)') }) : null;
      const filaMazo = mazo ? fila(3, 'Mazo del tema: teoría, tips y fórmulas', { tarj: mazo, enlace: '#/anki' }) : null;
      return h('details', { class: 'mnodo' }, h('summary', {}, fila(2, t, { lec: prof.length, preg, tarj, enlace: enlaceTema(a, t), accion: practicar(preg, t) })), filaSueltas, ...hojas);
    });
    const titArea = new Set(temas.flatMap((t) => ((A.lecciones[a + '|' + t] || {}).profundizacion || []).map((p) => p.titulo)));
    const mixtas = A.bank.filter((q) => q.area === a && !temas.includes(q.tema) && !titArea.has(q.leccion));
    const filaMixta = mixtas.length ? fila(2, 'Práctica mixta o sin lección', { preg: mixtas, accion: practicar(mixtas, 'mixta') }) : null;
    return h('details', { class: 'mnodo', open: a === (areasConRuta()[0]) },
      h('summary', {}, fila(1, AREA_NOMBRE[a], { lec: temas.reduce((n, t) => { const l = A.lecciones[a + '|' + t] || {}; return n + (l.profundizacion || []).length; }, 0), preg: pa, tarj: ta.length, enlace: `#/aula/aprender/${a}` })), ...ramas, filaMixta);
  });
  paginaEstudio('mapa', h('p', { class: 'muted' }, 'Todo el temario en un árbol. Columnas: lecciones · preguntas · tarjetas de Anki · preguntas ya contestadas. Toca un nombre para abrir su lección; Practicar toma 10 preguntas de esa rama.'),
    h('div', { class: 'mhead' }, h('span', {}), h('span', {}, 'Lec.'), h('span', {}, 'Preg.'), h('span', {}, 'Tarj.'), h('span', {}, 'Hechas'), h('span', {})), h('div', { class: 'mapa' }, arbol));
}


// ---- Repaso espaciado de tarjetas (como Anki) ----
const lecDe = (c) => c.leccion || c.subtema;
const ordenTema = (c) => { const i = rutaPlana(c.area).indexOf(c.tema); return (i < 0 ? 99 : i) * 10 + (c.tipo === 'teoria' ? 0 : c.tipo === 'tip' ? 1 : c.tipo === 'formula' ? 2 : 3); };

// Cola de una sesión: primero las vencidas (la más atrasada primero) y luego tarjetas nuevas en el orden de la ruta. `nuevas` limita las nuevas por sesión.
function colaTarjetas({ area = null, titulos = null, nuevas = 10 } = {}) {
  const now = Date.now(), srs = A.tarjetaSrs || {};
  const todas = A.tarjetas.filter((c) => (!area || c.area === area) && (!titulos || titulos.includes(lecDe(c)))).map(conEdiciones);
  const vistas = todas.filter((c) => srs[c.id]), venc = vistas.filter((c) => srs[c.id].proximo <= now).sort((x, y) => srs[x.id].proximo - srs[y.id].proximo);
  const nuevasC = todas.filter((c) => !srs[c.id]).sort((x, y) => ordenTema(x) - ordenTema(y)).slice(0, nuevas);
  return [...venc, ...nuevasC];
}
// Todas las de imagen: primero las que no has visto y luego las más atrasadas.
const colaImagen = (area) => { const toca = (c) => ((A.tarjetaSrs || {})[c.id] || {}).proximo || 0;
  return A.tarjetas.filter((c) => c.imgF && (!area || c.area === area)).map(conEdiciones).sort((x, y) => toca(x) - toca(y)); };
const cuentaCola = (area) => { const now = Date.now(), srs = A.tarjetaSrs || {}; const t = A.tarjetas.filter((c) => !area || c.area === area);
  return { vencidas: t.filter((c) => srs[c.id] && srs[c.id].proximo <= now).length, nuevas: t.filter((c) => !srs[c.id]).length, total: t.length }; };

function bannerRepaso(area) {
  const c = cuentaCola(area);
  return h('div', { class: 'repasobanner' }, h('div', {}, h('b', {}, 'Tarjetas de hoy (recordar contenido): '), `${c.vencidas} vencidas · ${Math.min(10, c.nuevas)} nuevas para hoy · ${c.nuevas} disponibles`,
    h('small', {}, ' Lees una lección, estudias sus tarjetas y la app te las vuelve a mostrar justo antes de que las olvides.')),
    h('a', { class: 'btn', href: '#/aula/repaso' + (area ? '/' + area : '') }, c.vencidas + c.nuevas ? 'Repasar ahora' : 'Ver repaso'));
}

// Por qué este tema va aquí en la ruta, y de cuál viene.
function cajaPorQue(area, t) {
  const txt = porQueTema(area, t); if (!txt) return null;
  const ruta = rutaPlana(area), i = ruta.indexOf(t), antes = i > 0 ? ruta[i - 1] : null, despues = i >= 0 && i < ruta.length - 1 ? ruta[i + 1] : null;
  return h('div', { class: 'porque' }, h('b', {}, 'Por qué este tema: '), txt,
    h('small', {}, antes ? ` Viene después de «${antes}»` : ' Es el primero de la ruta', despues ? ` y te lleva a «${despues}».` : ' y cierra la ruta de esta área.'));
}

// Imágenes de tu mazo. Con «tapas» (porcentajes), cada recuadro se destapa al tocarlo; al mostrar la respuesta ya no hay ninguno.
function imagenes(rutas, tapas, etiqueta) {
  return (rutas || []).map((src) => h('div', { class: 'tapada' }, h('img', { src, alt: etiqueta, loading: 'lazy' }),
    (tapas || []).map(([x, y, w, alto], i) => h('button', { 'aria-label': 'Destapar recuadro ' + (i + 1), style: `left:${x}%;top:${y}%;width:${w}%;height:${alto}%`, onclick: (e) => e.target.remove() }, '?'))));
}

function runRepaso(cola, { titulo, volver = '#/aula/repaso' }) {
  const cola0 = cola.slice(), q = cola.slice(); let hechas = 0, again = 0, revelada = false;
  const paint = () => {
    if (!q.length) {
      page('#/aula', h('h1', {}, titulo), h('h2', {}, cola0.length ? `Sesión terminada: ${plural(cola0.length, 'tarjeta', 'tarjetas')}` : 'No hay tarjetas para repasar ahora'),
        h('p', {}, cola0.length ? `Marcaste «Otra vez» ${again} vez/veces. Esas volverán pronto; el resto, cada vez más espaciadas.` : 'Vuelve mañana o estudia lecciones nuevas para desbloquear tarjetas.'),
        h('a', { class: 'btn', href: volver }, 'Volver'));
      return;
    }
    const c = q[0], srs = A.tarjetaSrs, now = Date.now();
    const nueva = !srs[c.id];
    const califica = async (cal) => {
      const act = A.tarjetaSrs;   // una sincronización pudo reemplazarlo mientras pensabas
      act[c.id] = programaTarjeta(act[c.id], cal, Date.now());
      await A.store.put('config', 'tarjetaSrs', act);   // se guarda en cada tarjeta, no al final
      q.shift(); hechas += 1;
      if (cal === 1) { again += 1; q.push(c); }
      revelada = false; paint();
    };
    const botones = [[1, 'Otra vez'], [2, 'Difícil'], [3, 'Bien'], [4, 'Fácil']].map(([cal, t]) =>
      h('button', { class: 'btn' + (cal === 3 ? '' : ' alt'), onclick: () => califica(cal) }, h('b', {}, t), h('small', {}, etiquetaIntervalo(programaTarjeta(srs[c.id], cal, now)))));
    page('#/aula', h('h1', {}, titulo), h('p', { class: 'muted' }, `Quedan ${q.length} · ${nueva ? 'Nueva' : 'Repaso'}${c.contexto ? ' · ' + c.contexto : ''}`),
      h('div', { class: 'flash' }, h('div', { class: 'leccion' }, c.frente), imagenes(c.imgF, revelada ? null : c.tapas, 'Imagen de la pregunta'),
        revelada ? h('div', { class: 'flashback' }, h('hr', {}), h('div', { class: 'leccion' }, c.reverso), imagenes(c.imgB, null, 'Imagen de la respuesta'), c.explicacion ? h('div', { class: 'leccion muted' }, (c.tipo === 'formula' ? 'Significado y condiciones: ' : 'Por qué: ') + c.explicacion) : null) : null),
      revelada ? h('div', { class: 'row califica' }, botones) : h('button', { class: 'btn', onclick: () => { revelada = true; paint(); } }, 'Mostrar respuesta'),
      h('p', { class: 'muted' }, ORIGEN_ETIQUETA[c.origen] || ''));
  };
  paint();
}

function viewRepaso(areaPedida) {
  const area = areasConRuta().includes(areaPedida) ? areaPedida : null;
  const c = cuentaCola(area), lista = (n) => colaTarjetas({ area, nuevas: n });
  const chips = h('div', { class: 'row chips' }, h('a', { class: 'btn' + (area ? ' alt' : ''), href: '#/aula/repaso' }, 'Todas'),
    areasConRuta().map((a) => h('a', { class: 'btn' + (a === area ? '' : ' alt'), href: '#/aula/repaso/' + a }, AREA_NOMBRE[a])));
  paginaEstudio('repaso', chips,
    h('p', {}, 'Repaso espaciado, como en Anki: ves la pregunta, intentas recordar, muestras la respuesta y dices qué tan bien la sabías. Lo que fallas vuelve en minutos; lo que dominas, en días y luego semanas.'),
    h('div', { class: 'grid' }, h('div', { class: 'tile' }, h('big', {}, c.vencidas), 'por repasar hoy'), h('div', { class: 'tile' }, h('big', {}, Math.min(10, c.nuevas)), `nuevas para hoy · ${c.nuevas} disponibles`), h('div', { class: 'tile' }, h('big', {}, c.total - c.nuevas), 'ya vistas')),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => runRepaso(lista(10), { titulo: 'Repaso' + (area ? ': ' + AREA_NOMBRE[area] : '') }) }, 'Empezar (repasos + 10 nuevas)'),
      h('button', { class: 'btn alt', onclick: () => runRepaso(lista(0), { titulo: 'Solo repasos' }) }, 'Solo repasos vencidos'),
      h('button', { class: 'btn alt', onclick: () => runRepaso(colaImagen(area), { titulo: 'Tarjetas con imagen' }) }, 'Tarjetas con imagen')),
    h('p', { class: 'muted' }, 'Las nuevas siguen el orden de la ruta de estudio, para que veas primero teoría y después tips, problemas y fórmulas de cada tema.'));
}
