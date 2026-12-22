// Práctica por área/tema + laboratorio de errores. runPractice() es compartido con el Aula (comprobar).
// sinAyuda (mini examen): no hay retroalimentación hasta el final. Cuenta igual para el dominio.
function runPractice(preguntas, { titulo, volver, alTerminar, sinAyuda = false, seccion = '#/practica', texto = null }) {
  let i = 0;
  let sel = null;
  let t0 = Date.now();
  const aciertos = [], elegidas = [], intento = t0;
  const registra = async (q) => {
    A.state = recordAttempt(A.state, { preguntaId: q.id, correcta: sel === q.clave, ms: Date.now() - t0, now: Date.now(), ex: sinAyuda && intento });
    aciertos.push(sel === q.clave); elegidas.push(sel);
    await persist();
    if (sinAyuda) await cargaAprobados();
  };
  const conTexto = (...cuerpo) => texto ? [h('div', { class: 'con-texto' }, texto, h('div', {}, ...cuerpo))] : cuerpo;
  // Si «Volver» apunta a la pantalla donde ya estás no hay cambio de dirección: se vuelve a dibujar.
  const salir = () => h('a', { class: 'btn', href: volver || '#/practica', onclick: () => { if (location.hash === (volver || '#/practica')) render(); } }, 'Volver');
  const paint = () => {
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
    page(seccion, h('h1', {}, titulo), ...conTexto(h('p', { class: 'muted' }, `Pregunta ${i + 1} de ${preguntas.length}`),
      questionView(q, { seleccion: sel, sinTexto: !!texto, revelar: !sinAyuda && sel !== null, onSelect: async (l) => {
        sel = l;
        if (!sinAyuda) await registra(q);
        paint();
      } }),
      sel !== null ? h('button', { class: 'btn', onclick: async () => { if (sinAyuda) await registra(q); i += 1; sel = null; t0 = Date.now(); paint(); } },
        i + 1 < preguntas.length ? 'Siguiente' : 'Ver resultado') : null));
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
    Object.entries(AREA_NOMBRE).map(([a, n]) => h('option', { value: a }, n)));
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

function viewErrores() {
  const ids = dueQuestions(A.state, Date.now(), A.bank);
  const byId = new Map(A.bank.map((q) => [q.id, q]));
  const pend = Object.entries(A.state.intentos).filter(([id, v]) => v.proximoRepaso !== null && byId.has(id));
  page('#/errores', h('h1', {}, 'Laboratorio de errores'),
    h('p', { class: 'muted' }, 'Aquí corriges las preguntas que fallaste. Las tarjetas (Estudiar › Repasar) son otra cosa: sirven para recordar contenido.'),
    h('p', {}, `Por repasar hoy: ${ids.length}. En seguimiento: ${pend.length}.`),
    ids.length ? h('button', { class: 'btn', onclick: () => runPractice(ids.map((id) => byId.get(id)).filter(Boolean).slice(0, 20),
      { titulo: 'Repaso de errores', volver: '#/errores' }) }, 'Repasar ahora') : h('p', { class: 'muted' }, 'No tienes repasos vencidos.'),
    h('h2', {}, 'En seguimiento'),
    h('table', { class: 'apila' }, h('tr', {}, h('th', {}, 'Pregunta'), h('th', {}, 'Tema'), h('th', {}, 'Errores'), h('th', {}, 'Próximo repaso')),
      pend.sort((a, b) => b[1].errores - a[1].errores).map(([id, v]) => { const q = byId.get(id);
        return h('tr', {}, h('td', {}, q.enunciado.slice(0, 70)), h('td', {}, q.tema), h('td', { 'data-l': 'Errores' }, v.errores),
          h('td', { 'data-l': 'Repaso' }, new Date(v.proximoRepaso).toLocaleDateString())); })));
}
