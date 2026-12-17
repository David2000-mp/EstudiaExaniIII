// Estudiar en 3 bloques estratégicos, sin una ventana por tema:
//   Plan (qué hacer hoy) · Aprender (lecciones por área, un acordeón por tema) · Practicar (práctica, comprobación y repaso por tema).
const BLOQUES = [['plan', '#/aula', 'Plan'], ['aprender', '#/aula/aprender', 'Aprender'], ['practicar', '#/aula/practicar', 'Practicar'], ['repaso', '#/aula/repaso', 'Repasar'], ['mapa', '#/aula/mapa', 'Mapa']];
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

// Temas donde fallas con constancia (según tus últimas respuestas). Sale solo cuando mejoras; si aún no hay datos, invita al diagnóstico.
function temasAReforzar() {
  const d = temasDebiles(A.state, A.bank).slice(0, 5);
  if (!d.length) return A.state.log.length ? '' : h('p', { class: 'muted' }, 'Para saber en qué temas estudiar más, haz el ', h('a', { href: '#/simulacro' }, 'diagnóstico por temas'), '.');
  return h('section', {}, h('h2', {}, 'Temas a reforzar'),
    h('p', { class: 'muted' }, 'Según tus últimas respuestas. Cuando mejores, el tema sale de aquí.'),
    h('ul', {}, d.map((x) => h('li', {}, h('b', {}, x.tema), ` · ${AREA_NOMBRE[x.area]} · ${Math.round(x.precision * 100)} % en lo reciente `, h('a', { class: 'btn alt', href: enlaceTema(x.area, x.tema) }, 'Estudiar')))));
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
      h('b', {}, 'Tu siguiente paso'), h('div', {}, `${t} · ${AREA_NOMBRE[a]}`), cajaPorQue(a, t),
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
  paginaEstudio('plan', bannerRepaso(null), h('p', { class: 'muted' }, 'Un tema se marca dominado solo al demostrarlo: 5 preguntas distintas recientes con al menos 80 % de aciertos.'),
    tarjeta, h('p', { class: 'aviso-rec' }, rec.motivo, ' ', enlaceRec), temasAReforzar(), h('h2', {}, 'Tu avance por área'), ...filas);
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
      (A.leidosTs = A.leidosTs || {})[k] = Date.now();
      await A.store.put('config', 'leidosTs', A.leidosTs);
      await A.store.put('config', 'leidos', A.leidos);
      refrescar();
    } });
    refrescos.push(() => { chip.textContent = A.leidos[k] ? 'Leído' : 'Por leer'; chip.className = 'chip leido-chip ' + (A.leidos[k] ? 'dominado' : 'sin-iniciar'); boton.textContent = A.leidos[k] ? 'Marcar como no leído' : 'Marcar como leído'; });
    const cuerpo = f.secciones.map((s) => h('div', { class: 'seccion' + (/^(Errores|Cuidado)/.test(s.titulo) ? ' alerta' : '') },
      h('h3', {}, s.titulo), ...parrafosLeccion(s.texto),
      ...(s.ejemplos || []).map((e) => h('div', { class: 'ejemplo' }, h('b', {}, 'Ejemplo: '), e)), s.fuente ? h('div', { class: 'fuente' }, 'Fuente: ' + s.fuente) : null));
    if (f.fuente) cuerpo.push(h('div', { class: 'fuente' }, 'Fuente: ' + f.fuente));
    const nTarj = A.tarjetas.filter((c) => c.area === area && (c.leccion || c.subtema) === f.titulo).length;
    cuerpo.push(h('div', { class: 'row' }, boton,
      nTarj ? h('button', { class: 'btn alt', onclick: () => runRepaso(colaTarjetas({ area, titulos: [f.titulo], nuevas: 10 }), { titulo: 'Tarjetas: ' + f.titulo, volver }) }, `Tarjetas (${nTarj})`) : null,
      pool.length ? h('button', { class: 'btn alt', onclick: () => runPractice(sample(pool, 10), { titulo: 'Práctica: ' + f.titulo, volver }) }, 'Practicar 10') : null,
      pool.length >= 5 ? h('button', { class: 'btn', onclick: () => runPractice(sample(pool, 5), { titulo: 'Comprobar: ' + f.titulo, volver }) }, 'Comprobar 5')
        : h('a', { class: 'btn', href: `#/aula/practicar/${area}` }, pool.length ? `Solo hay ${pool.length} pregunta(s): practicar el tema` : 'Practicar el tema general')));
    const d = h('details', { class: 'tema' }, h('summary', { 'data-tema': t, 'data-fino': f.titulo },
      h('span', { class: 'num' }, String(num)), h('span', { class: 'nm' }, f.titulo), h('span', { class: 'origen' }, f.origen),
      pool.length ? h('span', { class: 'ct' }, `${pool.length} preguntas`) : null, dom ? h('span', { class: 'chip ' + dom.estado }, ESTADO_TXT[dom.estado]) : null, chip), ...cuerpo);
    if (abierta) d.setAttribute('open', '');
    return d;
  };

  // Cada tema es un grupo cerrado salvo el que toca estudiar. Dentro: el resumen del tema y sus subtemas plegados (como en el Mapa).
  const grupo = (t) => {
    const m = estadoTema(area, t), filas = filasDeTema(area, t), claves = filas.map((f) => claveLeido(area, t, f.titulo));
    const base = filas.filter((f) => !f.prof), prof = filas.filter((f) => f.prof);
    const cuenta = h('span', { class: 'ct' });
    refrescos.push(() => { cuenta.textContent = `${cuentaLeidos(claves)} de ${claves.length} leídas`; });
    let n = 0, primera = true;
    const fila1 = (f) => { const abierta = leccion ? (t === tema && f.titulo === leccion) : (primera && t === abrir); primera = false; return fila(t, f, ++n, abierta); };
    const filasBase = base.map(fila1);
    // Mismo árbol que el Mapa: Tema › Subtema › lecciones. Sin subtema definido, cada lección es su propio subtema.
    const delSubtema = (fs) => { const ts = fs.map((f) => f.titulo); return { preg: A.bank.filter((q) => q.area === area && ts.includes(q.leccion)).length, tarj: A.tarjetas.filter((c) => c.area === area && ts.includes(c.leccion || c.subtema)).length }; };
    const subtemas = porGrupo(prof).map(([g, fs], i) => {
      if (!g) return fs.map(fila1);
      const n2 = delSubtema(fs);
      const abierto = (leccion && t === tema && fs.some((f) => f.titulo === leccion)) || (!base.length && t === abrir && i === 0);
      return h('details', { class: 'subtema', open: abierto },
        h('summary', {}, h('span', { class: 'nm' }, g), h('span', { class: 'ct' }, `${fs.length} ${fs.length === 1 ? 'lección' : 'lecciones'} · ${n2.preg} preguntas · ${n2.tarj} tarjetas`)),
        ...fs.map(fila1));
    });
    const sinLeccion = filas.length ? null : [h('p', { class: 'muted' }, 'Este tema aún no tiene lección escrita: estudia la teoría en la Biblioteca y practica.'), h('a', { class: 'btn alt', href: '#/biblioteca' }, 'Abrir Biblioteca')];
    return h('details', { class: 'grupo', open: t === abrir || (leccion && t === tema) },
      h('summary', { 'data-tema': t }, h('span', { class: 'nm' }, t), cuenta, h('span', { class: 'chip ' + m.estado }, ESTADO_TXT[m.estado])),
      nPreguntas(area, t) >= TEMA_MIN ? h('div', { class: 'row' }, h('button', { class: 'btn alt', 'data-examen': t, onclick: () => examenTema(area, t) }, `Examen del tema (${Math.min(TEMA_MAX, nPreguntas(area, t))})`)) : null,
      cajaPorQue(area, t), ...filasBase, prof.length ? aviso() : null, ...subtemas.flat(), ...(sinLeccion || []));
  };

  const resumen = h('div', { class: 'muted' });
  const barra = h('i', {});
  refrescos.push(() => {
    const l = cuentaLeidos(todas);
    resumen.textContent = `${l} de ${todas.length} lecciones leídas · ${dom} de ${ts.length} temas dominados`;
    barra.setAttribute('style', `width:${todas.length ? Math.round(l / todas.length * 100) : 0}%`);
  });
  const etapas = rutaArea(area).map(([nombre, temas], k) => h('div', {}, h('div', { class: 'etapa' }, `Etapa ${k + 1} · ${nombre}`), ...temas.map(grupo)));
  paginaEstudio('aprender', chipsArea('aprender', area), bannerRepaso(area),
    h('div', { class: 'leccionhead area-' + area }, h('span', { class: 'em' }, AREA_ICON[area]),
      h('div', { class: 'grow' }, h('h2', {}, AREA_NOMBRE[area]), resumen, h('div', { class: 'bar' }, barra))),
    ...etapas);
  refrescar();
  popupDiagnostico(area).then(() => popupRutaTema(area, abrir));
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
const cuentaCola = (area) => { const now = Date.now(), srs = A.tarjetaSrs || {}; const t = A.tarjetas.filter((c) => !area || c.area === area);
  return { vencidas: t.filter((c) => srs[c.id] && srs[c.id].proximo <= now).length, nuevas: t.filter((c) => !srs[c.id]).length, total: t.length }; };

function bannerRepaso(area) {
  const c = cuentaCola(area);
  return h('div', { class: 'repasobanner' }, h('div', {}, h('b', {}, 'Repaso espaciado de hoy: '), `${c.vencidas} por repasar · ${c.nuevas} tarjetas nuevas`,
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

function runRepaso(cola, { titulo, volver = '#/aula/repaso' }) {
  const cola0 = cola.slice(), q = cola.slice(); let hechas = 0, again = 0, revelada = false;
  const paint = () => {
    if (!q.length) {
      page('#/aula', h('h1', {}, titulo), h('h2', {}, cola0.length ? `Sesión terminada: ${cola0.length} tarjeta(s)` : 'No hay tarjetas para repasar ahora'),
        h('p', {}, cola0.length ? `Marcaste «Otra vez» ${again} vez/veces. Esas volverán pronto; el resto, cada vez más espaciadas.` : 'Vuelve mañana o estudia lecciones nuevas para desbloquear tarjetas.'),
        h('a', { class: 'btn', href: volver }, 'Volver'));
      return;
    }
    const c = q[0], srs = A.tarjetaSrs, now = Date.now();
    const nueva = !srs[c.id];
    const califica = async (cal) => {
      srs[c.id] = programaTarjeta(srs[c.id], cal, Date.now());
      await A.store.put('config', 'tarjetaSrs', srs);   // se guarda en cada tarjeta, no al final
      q.shift(); hechas += 1;
      if (cal === 1) { again += 1; q.push(c); }
      revelada = false; paint();
    };
    const botones = [[1, 'Otra vez'], [2, 'Difícil'], [3, 'Bien'], [4, 'Fácil']].map(([cal, t]) =>
      h('button', { class: 'btn' + (cal === 3 ? '' : ' alt'), onclick: () => califica(cal) }, h('b', {}, t), h('small', {}, etiquetaIntervalo(programaTarjeta(srs[c.id], cal, now)))));
    page('#/aula', h('h1', {}, titulo), h('p', { class: 'muted' }, `Quedan ${q.length} · ${nueva ? 'Nueva' : 'Repaso'}${c.contexto ? ' · ' + c.contexto : ''}`),
      h('div', { class: 'flash' }, h('div', { class: 'leccion' }, c.frente),
        revelada ? h('div', { class: 'flashback' }, h('hr', {}), h('div', { class: 'leccion' }, c.reverso), c.explicacion ? h('div', { class: 'leccion muted' }, (c.tipo === 'formula' ? 'Significado y condiciones: ' : 'Por qué: ') + c.explicacion) : null) : null),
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
    h('div', { class: 'grid' }, h('div', { class: 'tile' }, h('big', {}, c.vencidas), 'por repasar hoy'), h('div', { class: 'tile' }, h('big', {}, c.nuevas), 'tarjetas nuevas'), h('div', { class: 'tile' }, h('big', {}, c.total - c.nuevas), 'ya vistas')),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => runRepaso(lista(10), { titulo: 'Repaso' + (area ? ': ' + AREA_NOMBRE[area] : '') }) }, 'Empezar (repasos + 10 nuevas)'),
      h('button', { class: 'btn alt', onclick: () => runRepaso(lista(0), { titulo: 'Solo repasos' }) }, 'Solo repasos vencidos')),
    h('p', { class: 'muted' }, 'Las nuevas siguen el orden de la ruta de estudio, para que veas primero teoría y después tips, problemas y fórmulas de cada tema.'));
}
