// Estudiar en 3 bloques estratégicos, sin una ventana por tema:
//   Plan (qué hacer hoy) · Aprender (lecciones por área, un acordeón por tema) · Practicar (práctica, comprobación y repaso por tema).
const BLOQUES = [['plan', '#/aula', 'Plan'], ['aprender', '#/aula/aprender', 'Aprender'], ['practicar', '#/aula/practicar', 'Practicar'], ['mapa', '#/aula/mapa', 'Mapa']];
const areasConRuta = () => ORDEN_AREAS.filter((a) => rutaPlana(a).length);
const nPreguntas = (a, t) => A.bank.filter((q) => q.area === a && q.tema === t).length;
const enlaceTema = (a, t) => `#/aula/aprender/${a}/${encodeURIComponent(t)}`;
const parrafosLeccion = (texto) => texto.split('\n\n').map((p) => h('p', { class: 'leccion' }, p));
const estadoTema = (a, t) => topicMastery(A.state, A.bank, a, t);
const primerPendiente = (a) => rutaPlana(a).find((t) => estadoTema(a, t).estado !== 'dominado') || rutaPlana(a)[0];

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

// Bloque 1: Plan. Un siguiente paso concreto (aprende → practica → comprueba) y el avance por área.
function viewPlan() {
  const paso = siguientePaso(), now = Date.now();
  const rec = studyRecommendation(A.state, A.bank, now);
  const volver = '#/aula';
  let tarjeta;
  if (paso) {
    const [a, t] = paso, pool = A.bank.filter((q) => q.area === a && q.tema === t);
    tarjeta = h('section', { class: 'siguiente plan' }, h('span', { class: 'em' }, 'Hoy'), h('div', {},
      h('b', {}, 'Tu siguiente paso'), h('div', {}, `${t} · ${AREA_NOMBRE[a]}`),
      h('ol', { class: 'pasos' },
        h('li', {}, h('b', {}, 'Aprende: '), h('a', { href: enlaceTema(a, t) }, 'lee la lección de este tema')),
        h('li', {}, h('b', {}, 'Practica: '), pool.length ? h('button', { class: 'btn alt', onclick: () => runPractice(sample(pool, 10), { titulo: 'Práctica: ' + t, volver }) }, '10 preguntas') : 'este tema aún no tiene preguntas'),
        h('li', {}, h('b', {}, 'Comprueba: '), pool.length >= 5 ? h('button', { class: 'btn', onclick: () => runPractice(sample(pool, 5), { titulo: 'Comprobar: ' + t, volver }) }, '5 preguntas para dominar el tema') : `se necesitan 5 preguntas y hay ${pool.length}`))));
  } else {
    tarjeta = h('section', { class: 'siguiente' }, h('span', { class: 'em' }, 'OK'), h('b', {}, 'Dominaste todos los temas con lección. ¡Sigue con los simulacros!'));
  }
  const enlaceRec = rec.tipo === 'repaso' ? h('a', { class: 'btn alt', href: '#/errores' }, 'Ir al laboratorio de errores')
    : rec.tipo === 'practica' ? h('a', { class: 'btn alt', href: `#/aula/practicar/${rec.area}` }, 'Practicar esta área') : h('a', { class: 'btn alt', href: '#/aula/practicar' }, 'Hacer una práctica corta');
  const filas = areasConRuta().map((a) => {
    const ts = rutaPlana(a), dom = ts.filter((t) => estadoTema(a, t).estado === 'dominado').length;
    const of = A.temario.find((x) => x.area === a);
    return h('div', { class: 'arearow area-' + a }, h('span', { class: 'em' }, AREA_ICON[a]),
      h('div', { class: 'nm' }, h('b', {}, AREA_NOMBRE[a]), h('small', {}, `${dom} de ${ts.length} temas dominados` + (of ? ` · ${of.reactivos} reactivos en el examen` : ''))),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(dom / ts.length * 100)}%` })),
      h('a', { class: 'btn alt', href: `#/aula/aprender/${a}` }, 'Aprender'), h('a', { class: 'btn alt', href: `#/aula/practicar/${a}` }, 'Practicar'));
  });
  paginaEstudio('plan', h('p', { class: 'muted' }, 'Un tema se marca dominado solo al demostrarlo: 5 preguntas distintas recientes con al menos 80 % de aciertos.'),
    tarjeta, h('p', { class: 'aviso-rec' }, rec.motivo, ' ', enlaceRec), h('h2', {}, 'Tu avance por área'), ...filas);
}

// Bloque 2: Aprender. Un área por pantalla con TODOS sus temas en lista: cada tema oficial es un grupo y cada lección dentro de él
// (resumen, guía didáctica, Maestro) es una fila con su casilla «leído». Así se ve el avance tema por tema.
const claveLeido = (area, tema, titulo) => `${area}|${tema}|${titulo}`;
const origenLeccion = (fuente) => (/MAESTRO/.test(fuente) ? 'Maestro' : /explicaciones_didacticas/.test(fuente) ? 'Guía didáctica' : 'Material');

function filasDeTema(area, t) {
  const lec = A.lecciones[area + '|' + t] || {};
  const filas = [];
  if ((lec.secciones || []).length) filas.push({ titulo: 'Resumen del tema', origen: 'Resumen', secciones: lec.secciones, fuente: null, prof: false });
  (lec.profundizacion || []).forEach((p) => filas.push({ titulo: p.titulo, origen: origenLeccion(p.fuente), secciones: p.secciones, fuente: p.fuente, grupo: p.grupo, prof: true }));
  return filas;
}

// Agrupa las lecciones de profundización por su campo «grupo» (si lo tienen), respetando el orden.
const porGrupo = (fs) => fs.reduce((r, f) => { const g = f.grupo || ''; const u = r[r.length - 1]; (u && u[0] === g ? u[1] : (r.push([g, []]), r[r.length - 1][1])).push(f); return r; }, []);

function viewAprender(areaPedida, tema, leccion) {
  const paso = siguientePaso();
  const area = areaValida(areaPedida, paso && paso[0]);
  const abrir = tema || primerPendiente(area);
  A.leidos = A.leidos || {};
  const ts = rutaPlana(area);
  const todas = ts.flatMap((t) => filasDeTema(area, t).map((f) => claveLeido(area, t, f.titulo)));
  const dom = ts.filter((t) => estadoTema(area, t).estado === 'dominado').length;
  const cuentaLeidos = (claves) => claves.filter((k) => A.leidos[k]).length;
  const refrescos = [];
  const refrescar = () => refrescos.forEach((f) => f());
  const aviso = () => h('p', { class: 'aviso-compl' }, 'Material complementario (Guía didáctica y Maestro): no es oficial de Ceneval y algunos contenidos amplían el temario.');

  const fila = (t, f, num, abierta) => {
    const k = claveLeido(area, t, f.titulo);
    const pool = /MAESTRO/.test(f.fuente || '') ? A.bank.filter((q) => q.area === area && q.leccion === f.titulo) : [];  // preguntas etiquetadas con esta lección
    const dom = pool.length ? poolMastery(A.state, A.bank, (q) => q.area === area && q.leccion === f.titulo) : null;
    const volver = enlaceTema(area, t);
    const chip = h('span', { class: 'chip leido-chip' });
    const boton = h('button', { class: 'btn alt', onclick: async () => {
      A.leidos[k] = !A.leidos[k];
      await A.store.put('config', 'leidos', A.leidos);
      refrescar();
    } });
    refrescos.push(() => { chip.textContent = A.leidos[k] ? 'Leído' : 'Por leer'; chip.className = 'chip leido-chip ' + (A.leidos[k] ? 'dominado' : 'sin-iniciar'); boton.textContent = A.leidos[k] ? 'Marcar como no leído' : 'Marcar como leído'; });
    const cuerpo = f.secciones.map((s) => h('div', { class: 'seccion' + (/^(Errores|Cuidado)/.test(s.titulo) ? ' alerta' : '') },
      h('h3', {}, s.titulo), ...parrafosLeccion(s.texto),
      ...(s.ejemplos || []).map((e) => h('div', { class: 'ejemplo' }, h('b', {}, 'Ejemplo: '), e)), s.fuente ? h('div', { class: 'fuente' }, 'Fuente: ' + s.fuente) : null));
    if (f.fuente) cuerpo.push(h('div', { class: 'fuente' }, 'Fuente: ' + f.fuente));
    cuerpo.push(h('div', { class: 'row' }, boton,
      pool.length ? h('button', { class: 'btn alt', onclick: () => runPractice(sample(pool, 10), { titulo: 'Práctica: ' + f.titulo, volver }) }, 'Practicar 10') : null,
      pool.length >= 5 ? h('button', { class: 'btn', onclick: () => runPractice(sample(pool, 5), { titulo: 'Comprobar: ' + f.titulo, volver }) }, 'Comprobar 5')
        : h('a', { class: 'btn', href: `#/aula/practicar/${area}` }, pool.length ? `Solo hay ${pool.length} pregunta(s): practicar el tema` : 'Practicar el tema general')));
    const d = h('details', { class: 'tema' }, h('summary', { 'data-tema': t, 'data-fino': f.titulo },
      h('span', { class: 'num' }, String(num)), h('span', { class: 'nm' }, f.titulo), h('span', { class: 'origen' }, f.origen),
      pool.length ? h('span', { class: 'ct' }, `${pool.length} preguntas`) : null, dom ? h('span', { class: 'chip ' + dom.estado }, ESTADO_TXT[dom.estado]) : null, chip), ...cuerpo);
    if (abierta) d.setAttribute('open', '');
    return d;
  };

  // Cada tema es un grupo cerrado salvo el que toca estudiar. Dentro: primero el resumen del tema y, plegado aparte, «Profundizar».
  const grupo = (t) => {
    const m = estadoTema(area, t), filas = filasDeTema(area, t), claves = filas.map((f) => claveLeido(area, t, f.titulo));
    const base = filas.filter((f) => !f.prof), prof = filas.filter((f) => f.prof);
    const cuenta = h('span', { class: 'ct' });
    refrescos.push(() => { cuenta.textContent = `${cuentaLeidos(claves)} de ${claves.length} leídas`; });
    let n = 0, primera = true;
    const fila1 = (f) => { const abierta = leccion ? (t === tema && f.titulo === leccion) : (primera && t === abrir); primera = false; return fila(t, f, ++n, abierta); };
    const filasBase = base.map(fila1);
    const profAbierta = (leccion && t === tema && prof.some((f) => f.titulo === leccion)) || (!base.length && t === abrir);
    const bloqueProf = prof.length ? h('details', { class: 'profundizar', open: profAbierta },
      h('summary', {}, `Profundizar · ${prof.length} lecciones`), aviso(), ...porGrupo(prof).flatMap(([g, fs]) => [g ? h('h4', { class: 'grupo-prof' }, g) : null, ...fs.map(fila1)])) : null;
    const sinLeccion = filas.length ? null : [h('p', { class: 'muted' }, 'Este tema aún no tiene lección escrita: estudia la teoría en la Biblioteca y practica.'), h('a', { class: 'btn alt', href: '#/biblioteca' }, 'Abrir Biblioteca')];
    return h('details', { class: 'grupo', open: t === abrir || (leccion && t === tema) },
      h('summary', { 'data-tema': t }, h('span', { class: 'nm' }, t), cuenta, h('span', { class: 'chip ' + m.estado }, ESTADO_TXT[m.estado])),
      nPreguntas(area, t) >= TEMA_MIN ? h('div', { class: 'row' }, h('button', { class: 'btn alt', 'data-examen': t, onclick: () => examenTema(area, t) }, `Examen del tema (${Math.min(TEMA_MAX, nPreguntas(area, t))})`)) : null,
      ...filasBase, bloqueProf, ...(sinLeccion || []));
  };

  const resumen = h('div', { class: 'muted' });
  const barra = h('i', {});
  refrescos.push(() => {
    const l = cuentaLeidos(todas);
    resumen.textContent = `${l} de ${todas.length} lecciones leídas · ${dom} de ${ts.length} temas dominados`;
    barra.setAttribute('style', `width:${todas.length ? Math.round(l / todas.length * 100) : 0}%`);
  });
  const etapas = rutaArea(area).map(([nombre, temas], k) => h('div', {}, h('div', { class: 'etapa' }, `Etapa ${k + 1} · ${nombre}`), ...temas.map(grupo)));
  paginaEstudio('aprender', chipsArea('aprender', area),
    h('div', { class: 'leccionhead area-' + area }, h('span', { class: 'em' }, AREA_ICON[area]),
      h('div', { class: 'grow' }, h('h2', {}, AREA_NOMBRE[area]), resumen, h('div', { class: 'bar' }, barra))),
    ...etapas);
  refrescar();
  if (tema && document.querySelector) setTimeout(() => { const el = document.querySelector('details.tema[open]'); if (el && el.scrollIntoView) el.scrollIntoView(); }, 0);
}

// Bloque 3: Practicar. Por tema: practicar 10, comprobar 5 (cuenta para el dominio) y repasar errores vencidos.
function viewPracticarTemas(areaPedida) {
  const rec = studyRecommendation(A.state, A.bank, Date.now());
  const area = areaValida(areaPedida, rec.area || (siguientePaso() || [])[0]);
  const due = dueQuestions(A.state, Date.now());
  const volver = `#/aula/practicar/${area}`;
  const filas = rutaPlana(area).map((t) => {
    const pool = A.bank.filter((q) => q.area === area && q.tema === t), m = estadoTema(area, t);
    const dueT = due.filter((id) => pool.some((q) => q.id === id));
    return h('div', { class: 'prow' },
      h('div', { class: 'nm' }, h('b', {}, t), h('small', {}, `${pool.length} preguntas · ${m.respondidas} respondidas`)),
      h('span', { class: 'chip ' + m.estado }, ESTADO_TXT[m.estado]),
      h('div', { class: 'row' },
        pool.length ? h('button', { class: 'btn alt', onclick: () => runPractice(sample(pool, 10), { titulo: 'Práctica: ' + t, volver }) }, 'Practicar 10') : null,
        pool.length >= 5 ? h('button', { class: 'btn', onclick: () => runPractice(sample(pool, 5), { titulo: 'Comprobar: ' + t, volver }) }, 'Comprobar 5') : h('span', { class: 'muted' }, 'faltan preguntas para comprobar'),
        pool.length >= TEMA_MIN ? h('button', { class: 'btn alt', 'data-examen': t, onclick: () => examenTema(area, t) }, `Examen (${Math.min(TEMA_MAX, pool.length)})`) : null,
        dueT.length ? h('button', { class: 'btn alt', onclick: () => runPractice(dueT.map((id) => pool.find((q) => q.id === id)), { titulo: 'Reforzar: ' + t, volver }) }, `Repasar ${dueT.length} error(es)`) : null));
  });
  paginaEstudio('practicar', chipsArea('practicar', area),
    due.length ? h('p', { class: 'aviso-rec' }, `Tienes ${due.length} pregunta(s) por repasar. `, h('a', { class: 'btn alt', href: '#/errores' }, 'Ir al laboratorio de errores')) : null,
    h('p', { class: 'muted' }, 'Practicar sirve para aprender; Comprobar (5 preguntas sin ayuda) es lo que hace que un tema cuente como dominado.'), ...filas);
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
      return h('details', { class: 'mnodo' }, h('summary', {}, fila(2, t, { lec: (lec.secciones || []).length ? 1 + prof.length : prof.length, preg, tarj, enlace: enlaceTema(a, t), accion: practicar(preg, t) })), filaSueltas, ...hojas);
    });
    const titArea = new Set(temas.flatMap((t) => ((A.lecciones[a + '|' + t] || {}).profundizacion || []).map((p) => p.titulo)));
    const mixtas = A.bank.filter((q) => q.area === a && !temas.includes(q.tema) && !titArea.has(q.leccion));
    const filaMixta = mixtas.length ? fila(2, 'Práctica mixta o sin lección', { preg: mixtas, accion: practicar(mixtas, 'mixta') }) : null;
    return h('details', { class: 'mnodo', open: a === (areasConRuta()[0]) },
      h('summary', {}, fila(1, AREA_NOMBRE[a], { lec: temas.reduce((n, t) => { const l = A.lecciones[a + '|' + t] || {}; return n + ((l.secciones || []).length ? 1 : 0) + (l.profundizacion || []).length; }, 0), preg: pa, tarj: ta.length, enlace: `#/aula/aprender/${a}` })), ...ramas, filaMixta);
  });
  paginaEstudio('mapa', h('p', { class: 'muted' }, 'Todo el temario en un árbol. Columnas: lecciones · preguntas · tarjetas de Anki · preguntas ya contestadas. Toca un nombre para abrir su lección; Practicar toma 10 preguntas de esa rama.'),
    h('div', { class: 'mhead' }, h('span', {}), h('span', {}, 'Lec.'), h('span', {}, 'Preg.'), h('span', {}, 'Tarj.'), h('span', {}, 'Hechas'), h('span', {})), h('div', { class: 'mapa' }, arbol));
}
