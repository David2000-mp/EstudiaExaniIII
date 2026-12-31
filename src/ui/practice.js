// Práctica por área/tema + laboratorio de errores. runPractice() es compartido con el Aula (comprobar).
// Reloj que no avanza con la pestaña oculta (main.js le avisa): así no cuenta como tiempo de estudio.
let ocultaDesde = null, tiempoOculto = 0;
const relojVisible = () => (ocultaDesde ?? Date.now()) - tiempoOculto;
function marcaPestana(visible) {
  if (!visible) ocultaDesde ??= Date.now();
  else if (ocultaDesde !== null) { tiempoOculto += Date.now() - ocultaDesde; ocultaDesde = null; }
}

// sinAyuda (mini examen): no hay retroalimentación hasta el final. Cuenta igual para el dominio.
function runPractice(preguntas, { titulo, volver, alTerminar, sinAyuda = false, seccion = '#/practica', texto = null }) {
  let i = 0;
  let sel = null;
  let t0 = relojVisible();
  let pasando = false;   // dos pulsaciones seguidas no deben registrar ni saltar dos veces
  const aciertos = [], elegidas = [], intento = Date.now();
  const registra = async (q) => {
    const elegida = sel, ms = Math.min(relojVisible() - t0, TOPE_PREGUNTA), fecha = await A.store.get('config', 'fechaExamen');
    A.state = recordAttempt(A.state, { preguntaId: q.id, correcta: elegida === q.clave, ms, now: Date.now(), ex: sinAyuda && intento, fecha });
    aciertos.push(elegida === q.clave); elegidas.push(elegida);
    await persist();
    if (sinAyuda) await cargaAprobados();
  };
  const conTexto = (...cuerpo) => texto ? [h('div', { class: 'con-texto' }, texto, h('div', {}, ...cuerpo))] : cuerpo;
  // Si «Volver» apunta a la pantalla donde ya estás no hay cambio de dirección: se vuelve a dibujar.
  const salir = () => h('a', { class: 'btn', href: volver || '#/practica', onclick: () => { if (location.hash === (volver || '#/practica')) render(); } }, 'Volver');
  const paint = () => {
    estudiando({ clave: 'practica|' + intento, tipo: 'practica', ...loComun(preguntas), fin: i >= preguntas.length });
    if (i >= preguntas.length) {
      const ok = aciertos.filter(Boolean).length;
      const extra = alTerminar ? alTerminar(ok) : null;
      page(seccion, h('h1', {}, titulo), h('h2', {}, `Resultado: ${ok} de ${preguntas.length}`), extra || null,
        h('p', {}, 'Las respuestas falladas se guardaron en el laboratorio de errores.'), salir(),
        ...(sinAyuda ? conTexto(preguntas.map((q, k) => questionView(q, { seleccion: elegidas[k], revelar: true, sinTexto: !!texto }))) : []));
      return;
    }
    const q = preguntas[i];
    const caja = texto && texto.children[0], pos = caja ? caja.scrollTop : 0;   // el pasaje no pierde el sitio al redibujar
    page(seccion, h('h1', { class: 'titulo-q' }, titulo), ...conTexto(h('p', { class: 'muted' }, `Pregunta ${i + 1} de ${preguntas.length}`),
      questionView(q, { seleccion: sel, sinTexto: !!texto, revelar: !sinAyuda && sel !== null, onSelect: async (l) => {
        if (!sinAyuda && sel !== null) return;
        sel = l;
        if (!sinAyuda) await registra(q);
        paint();
      } }),
      sel !== null ? h('div', { class: 'pasar' }, h('button', { class: 'btn', 'data-tecla': 'ArrowRight', onclick: async () => {
        if (pasando) return;
        pasando = true;
        if (sinAyuda) await registra(q);
        i += 1; sel = null; t0 = relojVisible(); paint(); pasando = false;
      } }, i + 1 < preguntas.length ? 'Siguiente' : 'Ver resultado')) : null,
      h('p', { class: 'atajos muted' }, 'Teclado: la letra de la opción para contestar y → para seguir.')));
    if (caja) caja.scrollTop = pos;
  };
  paint();
}

// Primero lo que menos veces has contestado; entre iguales, al azar. Así nada se repite hasta agotar el grupo.
function sample(arr, n) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const veces = (q) => { const r = A.state.intentos[q.id]; return r ? r.aciertos + r.errores : 0; };
  return a.sort((x, y) => veces(x) - veces(y)).slice(0, n);
}

// Temas con más preguntas falladas (cuenta la última respuesta de cada una, venga de simulacros, lecciones o práctica):
// al corregirlas, el tema baja o sale. Devuelve hasta 5 temas.
function temasMasFallados() {
  const ultima = new Map(A.state.log.map((e) => [e.id, e.correcta]));
  const temas = new Map();
  for (const q of A.bank) {
    if (!ultima.has(q.id)) continue;
    const k = q.area + '|' + q.tema, t = temas.get(k) || { area: q.area, tema: q.tema, falladas: [], contestadas: 0 };
    t.contestadas++;
    if (!ultima.get(q.id)) t.falladas.push(q);
    temas.set(k, t);
  }
  return [...temas.values()].filter((t) => t.falladas.length)
    .sort((a, b) => b.falladas.length - a.falladas.length || b.falladas.length / b.contestadas - a.falladas.length / a.contestadas).slice(0, 5);
}
// Mazo conjunto: 4 por tema, primero las falladas y luego otras del mismo tema que aún no fallas.
function mazoConjunto(temas) {
  return temas.flatMap((t) => {
    const falladas = new Set(t.falladas);
    return [...sample(t.falladas, 4), ...sample(A.bank.filter((q) => q.area === t.area && q.tema === t.tema && !falladas.has(q)), 4)].slice(0, 4);
  });
}
function bloqueFallados() {
  const temas = temasMasFallados();
  if (!temas.length) return h('section', {}, h('h2', {}, 'Tus temas con más fallos'), h('p', { class: 'muted' }, 'Aún no tienes fallos. Contesta un simulacro o practica y aquí se arma tu mazo.'));
  const mazo = mazoConjunto(temas);
  return h('section', {}, h('h2', {}, 'Tus temas con más fallos'),
    h('p', { class: 'muted' }, 'Se detectan solos con tu última respuesta a cada pregunta: simulacros, lecciones y práctica.'),
    h('ul', {}, temas.map((t) => h('li', {}, `${AREA_NOMBRE[t.area] || t.area} · ${t.tema}: ${t.falladas.length} de ${plural(t.contestadas, 'contestada', 'contestadas')} mal`))),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => runPractice(sample(mazo, mazo.length), { titulo: 'Mazo de tus fallos' }) }, `Practicar el mazo (${mazo.length} preguntas)`),
      h('button', { class: 'btn alt', onclick: () => descargaAnki(toAnkiTxt(mazo.filter((p) => p.figura || !figuraSvg(p.id)).map(tarjetaDePregunta), { incluirExplicacion: true }), 'mazo_de_mis_fallos.txt') }, 'Descargar para Anki')));
}

function viewPractica() {
  const areaSel = h('select', { 'aria-label': 'Área' }, h('option', { value: '' }, 'Todas las áreas (aleatoria)'),
    ORDEN_AREAS.map((a) => h('option', { value: a }, AREA_NOMBRE[a])));
  const temaSel = h('select', { 'aria-label': 'Tema' }, h('option', { value: '' }, 'Todos los temas'));
  const difSel = h('select', { 'aria-label': 'Dificultad' }, h('option', { value: '' }, 'Cualquier dificultad'),
    ['basica', 'intermedia', 'avanzada'].map((d) => h('option', { value: d }, d)));
  const nSel = h('select', { 'aria-label': 'Número de preguntas' }, [10, 20, 30].map((n) => h('option', { value: n }, n + ' preguntas')));
  areaSel.onchange = () => {
    const temas = [...new Set(A.bank.filter((q) => !areaSel.value || q.area === areaSel.value).map((q) => q.tema))].sort();
    temaSel.replaceChildren(h('option', { value: '' }, 'Todos los temas'), ...temas.map((t) => h('option', { value: t }, t)));
  };
  const info = h('p', { class: 'muted' }, '');
  page('#/practica', h('h1', {}, 'Práctica libre'),
    bloqueFallados(), h('h2', {}, 'Elige tú'),
    h('div', { class: 'form' }, areaSel, temaSel, difSel, nSel,
      h('button', { class: 'btn', onclick: () => {
        const pool = A.bank.filter((q) => (!areaSel.value || q.area === areaSel.value) && (!temaSel.value || q.tema === temaSel.value)
          && (!difSel.value || q.dificultad === difSel.value));
        if (!pool.length) { info.textContent = 'No hay preguntas con ese filtro.'; return; }
        runPractice(sample(pool, Number(nSel.value)), { titulo: 'Práctica' });
      } }, 'Empezar')),
    info,
    h('p', { class: 'muted' }, `Banco: ${A.bank.length} preguntas. Cada una muestra su origen (oficial, adaptada, de tus materiales o generada).`));
}

// Palabras de un enunciado sin sus números: dos ejercicios del mismo tipo comparten casi todas.
const palabrasDe = (s) => new Set(String(s).toLowerCase().match(/\p{L}{3,}/gu) || []);
const parecido = (a, b) => { let n = 0; a.forEach((w) => { if (b.has(w)) n++; }); return n / (a.size + b.size - n || 1); };
const numerosDe = (s) => (String(s).match(/\d+(?:[.,]\d+)?/g) || []).join(' ');

// Mazo de los errores para Anki. Por cada uno: 2 ejercicios distintos del mismo subtema (primero los que se redactan igual,
// es decir, mismo tipo con otros números) y 3 tarjetas de explicación. La pregunta fallada no va: se memorizaría su resultado.
function mazoDeErrores(errores) {
  const usadas = new Set(errores.map((q) => q.id)), cartas = [];
  let ejercicios = 0, explicaciones = 0;
  const cerca = (q, x) => q.leccion && x.leccion === q.leccion ? 2 : x.tema === q.tema ? 1 : 0;
  const tipo = (c) => ({ teoria: 2, tip: 1 })[c.tipo] || 0;
  const texto = (p) => (p.contexto || '') + p.enunciado;
  for (const q of errores) {
    const forma = palabrasDe(q.enunciado), numeros = numerosDe(q.enunciado);
    const copia = (p) => texto(p) === texto(q) || (numeros && numerosDe(p.enunciado) === numeros && parecido(forma, palabrasDe(p.enunciado)) > 0.8);
    const otros = sample(A.bank.filter((p) => p.area === q.area && cerca(q, p) && !usadas.has(p.id) && !p.imagen && (p.figura || !figuraSvg(p.id)) && !copia(p)), Infinity)
      .map((p) => ({ p, c: cerca(q, p), nueva: !A.state.intentos[p.id], s: parecido(forma, palabrasDe(p.enunciado)) }))
      .sort((x, y) => y.c - x.c || y.nueva - x.nueva || y.s - x.s).slice(0, 2).map((x) => x.p);
    const teoria = A.tarjetas.filter((c) => c.area === q.area && cerca(q, c) && !usadas.has(c.id) && !c.cloze && !c.imgF && c.tipo !== 'problema')
      .sort((x, y) => cerca(q, y) - cerca(q, x) || tipo(y) - tipo(x)).slice(0, 3).map(conEdiciones);
    otros.concat(teoria).forEach((x) => usadas.add(x.id));
    ejercicios += otros.length; explicaciones += teoria.length;
    cartas.push(...otros.map(tarjetaDePregunta), ...teoria.map((c) => ({ ...c, tags: [...(c.tags || []), 'Repaso_de_fallos', 'Explicacion'],
      frente: [ORIGEN_ETIQUETA[c.origen], c.frente].filter(Boolean).join('\n\n') })));
  }
  return { cartas, ejercicios, explicaciones };
}

function exportaErrores(errores) {
  if (!errores.length) return null;
  const aviso = h('p', { class: 'muted' }, 'Por cada error: 2 ejercicios distintos del mismo subtema (primero los que solo cambian los números) y 3 tarjetas que explican el tema. La pregunta que fallaste no va, para que no memorices el resultado.');
  return h('section', {}, h('button', { class: 'btn alt', onclick: () => {
    const m = mazoDeErrores(errores);
    descargaAnki(toAnkiTxt(m.cartas, { incluirExplicacion: true }), 'mis_errores_para_anki.txt');
    aviso.textContent = `Descargado: ${plural(m.ejercicios, 'ejercicio', 'ejercicios')} y ${plural(m.explicaciones, 'tarjeta', 'tarjetas')} de explicación. En Anki: Archivo → Importar.`;
  } }, `Exportar a Anki (${plural(errores.length, 'error', 'errores')})`), aviso);
}

// Un grupo plegado por tema, el que más errores junta primero.
function erroresPorTema(pend, byId) {
  const grupos = new Map();
  for (const [id, v] of pend) {
    const q = byId.get(id), k = q.area + '|' + q.tema;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push([q, v]);
  }
  const suma = (filas) => filas.reduce((s, [, v]) => s + v.errores, 0);
  return [...grupos.values()].sort((a, b) => suma(b) - suma(a)).map((filas) => {
    const q0 = filas[0][0];
    return h('details', { class: 'temario' }, h('summary', {}, q0.tema, h('small', { class: 'muted' }, `${AREA_NOMBRE[q0.area]} · ${plural(suma(filas), 'error', 'errores')}`)),
      h('table', { class: 'apila' }, h('tr', {}, h('th', {}, 'Pregunta'), h('th', {}, 'Errores'), h('th', {}, 'Próximo repaso')),
        filas.sort((a, b) => b[1].errores - a[1].errores).map(([q, v]) => h('tr', {}, h('td', {}, q.enunciado.slice(0, 70)),
          h('td', { 'data-l': 'Errores' }, v.errores), h('td', { 'data-l': 'Repaso' }, new Date(v.proximoRepaso).toLocaleDateString())))));
  });
}

function viewErrores() {
  const ids = dueQuestions(A.state, Date.now(), A.bank);
  const byId = new Map(A.bank.map((q) => [q.id, q]));
  const pend = Object.entries(A.state.intentos).filter(([id, v]) => v.proximoRepaso !== null && byId.has(id));
  page('#/errores', h('h1', {}, 'Laboratorio de errores'),
    h('p', { class: 'muted' }, 'Aquí corriges las preguntas que fallaste. Las tarjetas (Estudiar › Repasar) son otra cosa: sirven para recordar contenido.'),
    h('p', {}, `Por repasar hoy: ${ids.length}. En seguimiento: ${pend.length}.`),
    ids.length ? h('button', { class: 'btn', onclick: () => runPractice(ids.map((id) => byId.get(id)).filter(Boolean).slice(0, 20),
      { titulo: 'Repaso de errores', volver: '#/errores' }) }, 'Repasar ahora') : h('p', { class: 'muted' }, 'No tienes repasos vencidos.'),
    exportaErrores(pend.sort((a, b) => b[1].errores - a[1].errores).map(([id]) => byId.get(id))),
    h('h2', {}, 'En seguimiento'), erroresPorTema(pend, byId));
}
