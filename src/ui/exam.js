// Simulacros. La sesión en curso vive en el store ('sesiones'/'actual') y se reanuda al recargar.
let EX = null; // { sess, exam, timer }

function buildFromSess(sess) {
  if (sess.tema) {  // examen de un tema: las preguntas quedan fijas por id para poder revisarlo igual después
    const byId = new Map(A.bank.map((q) => [q.id, q])), { area, ids } = sess.tema;
    const preguntas = ids.map((id) => byId.get(id)).filter(Boolean), mezcla = {};
    preguntas.forEach((q) => { mezcla[q.origen] = (mezcla[q.origen] || 0) + 1; });
    return { seed: sess.seed, secciones: [{ area, preguntas, minutos: sess.minutos[area] }], faltantes: {}, mezcla };
  }
  if (sess.diag || sess.final) {  // diagnóstico y examen final: una sección por área con las preguntas elegidas (fijas por id para poder revisarlo igual)
    const byId = new Map(A.bank.map((q) => [q.id, q])), mezcla = {};
    const secciones = Object.entries(sess.diag || sess.final).map(([area, ids]) => ({ area, preguntas: ids.map((id) => byId.get(id)).filter(Boolean), minutos: sess.minutos[area] }));
    secciones.forEach((x) => x.preguntas.forEach((q) => { mezcla[q.origen] = (mezcla[q.origen] || 0) + 1; }));
    return { seed: sess.seed, secciones, faltantes: {}, mezcla };
  }
  const bp = OFFICIAL_BLUEPRINT.filter((b) => !sess.solo || b.area === sess.solo).map((b) => ({ ...b, minutos: sess.minutos[b.area] }));  // sess.solo: examen de una sola sección
  const byId = new Map(A.bank.map((q) => [q.id, q]));
  if (sess.ids) {   // las preguntas quedan fijas por id: aunque cambie el banco, se revisa o reanuda el mismo examen
    const mezcla = {}, faltantes = {};
    const secciones = bp.map((b) => {
      const preguntas = (sess.ids[b.area] || []).map((id) => byId.get(id)).filter(Boolean);
      preguntas.forEach((q) => { mezcla[q.origen] = (mezcla[q.origen] || 0) + 1; });
      if (preguntas.length < b.n) faltantes[b.area] = b.n - preguntas.length;
      return { area: b.area, preguntas, minutos: b.minutos };
    });
    return { seed: sess.seed, secciones, faltantes, mezcla };
  }
  const ex = buildExam(A.bank, bp, sess.seed);
  // Guardados antes de tener ids: si el banco cambió, la semilla da otras preguntas. Mandan las contestadas y marcadas.
  const tocadas = Object.keys({ ...sess.resp, ...sess.marc }).map((id) => byId.get(id)).filter(Boolean);
  const dentro = new Set(ex.secciones.flatMap((s) => s.preguntas));
  if (tocadas.every((q) => dentro.has(q))) return ex;
  ex.secciones.forEach((s) => {
    const mias = tocadas.filter((q) => q.area === s.area);
    s.preguntas = sess.soloTocadas ? mias : [...mias, ...s.preguntas.filter((q) => !mias.includes(q))].slice(0, 30);
  });
  return { ...ex, parcial: !!sess.soloTocadas };
}

const TEMA_MIN = 5, TEMA_MAX = 20;  // un examen de tema necesita al menos 5 preguntas; con más se toman hasta 20 al azar
const SUBTEMA_EXAMEN = 10;          // el de un solo subtema (con leccion) es más corto

// En un examen no se repite el mismo ejercicio con otros números mientras queden tipos distintos («ya»: los que ya lleva).
const deExamen = (lista, n, ya) => variadas(sample(lista, lista.length), ya).slice(0, n);
// Por turnos entre las lecciones del tema (en cada una, lo menos contestado primero): aprobar el examen las marca todas.
function repartido(pool, n) {
  const turno = {}, suyas = new Set(pool.length ? filasDeTema(pool[0].area, pool[0].tema).map((f) => f.titulo) : []);
  return deExamen(pool, pool.length).map((q) => { const k = suyas.has(q.leccion) ? q.leccion : ''; return [(turno[k] = (turno[k] || 0) + 1), q]; }).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
}

// Examen cronometrado de un solo tema: sin ayuda hasta el final, con resultado, revisión e historial como el simulacro.
// Con leccion: solo preguntas de ese subtema, y aprobarlo marca solo ese.
// Con diag: diagnóstico del tema (3 preguntas por subtema y 2 más donde falles una, sin reloj): marca lo que dominas y dice qué repasar.
async function examenTema(area, tema, n = TEMA_MAX, diag = false, leccion = null) {
  const pool = A.bank.filter((q) => q.area === area && (leccion ? q.leccion === leccion : q.tema === tema));
  if (!diag && pool.length < TEMA_MIN) return;
  const actual = await A.store.get('sesiones', 'actual');
  if (actual && !actual.fin) {
    const t = actual.tema;
    if (diag && t && t.diag && t.area === area && t.tema === tema) { abreExamen(actual); return; }
    if (!confirm('Tienes un examen en curso. ¿Descartarlo y empezar este?')) return;
  }
  const ids = diag ? idsDiagTema(area, tema) : (leccion ? deExamen(pool, n) : repartido(pool, n)).map((q) => q.id);
  if (!ids.length) return;
  const b = OFFICIAL_BLUEPRINT.find((x) => x.area === area);
  const minutos = { [area]: Math.max(5, Math.ceil(ids.length * (b ? b.minutos / b.n : 1.5))) };
  const sess = { id: Date.now(), seed: Date.now() % 1000003, minutos, solo: null, tema: { area, tema, ids, unidos: true, ...(leccion ? { leccion } : {}), ...(diag ? { diag: true, marca: true } : {}) }, ...(diag ? { adaptable: true } : {}), secIdx: 0, secStart: Date.now(), resp: {}, marc: {}, qIdx: 0, fin: false };
  A.sesion = sess;
  await A.store.put('sesiones', 'actual', sess);
  abreExamen(sess);
}

// Diagnóstico por temas en partes cortas: 2 preguntas por tema (y 2 más donde falles), sin reloj (se puede pausar) y con resultado al terminar cada parte.
// Matemáticas va en dos mitades; inglés es opcional porque no entra al global.
// Las mitades son fijas: el orden de estudio no cambia qué temas cubre una parte ya presentada.
const MAT1 = ['Aritmética', 'Álgebra', 'Geometría', 'Trigonometría'];
const PARTES = [{ id: 'lectora', nombre: 'Lectura', area: 'lectora' }, { id: 'redaccion', nombre: 'Redacción', area: 'redaccion' },
  { id: 'metodologia', nombre: 'Metodología', area: 'metodologia' }, { id: 'mat1', nombre: 'Matemáticas 1', area: 'matematico', temas: MAT1 },
  { id: 'mat2', nombre: 'Matemáticas 2', area: 'matematico', sin: MAT1 }, { id: 'ingles', nombre: 'Inglés', area: 'ingles', opcional: true }];
const temasDeParte = (p) => rutaPlana(p.area).filter((t) => (!p.temas || p.temas.includes(t)) && !(p.sin || []).includes(t));
const preguntasDeParte = (p) => `${temasDeParte(p).length * 2} a ${temasDeParte(p).length * 4}`;
const parteHecha = (p) => !!(A.diagPartes || {})[p.id];
const partesObligatorias = () => PARTES.filter((p) => !p.opcional);
const partesHechas = () => partesObligatorias().filter(parteHecha).length;
const siguienteParte = (area = null) => PARTES.find((p) => (!area || p.area === area) && !parteHecha(p));
const diagPendiente = () => !!(A.sesion && !A.sesion.fin && A.sesion.diag);

// Sin parte pendiente (todas hechas) se repite desde la primera; las preguntas no vistas van primero.
async function diagnosticoTemas(area = null) {
  const actual = await A.store.get('sesiones', 'actual');
  if (actual && !actual.fin) {
    if (actual.diag) { abreExamen(actual); return; }
    if (!confirm('Tienes un examen en curso. ¿Descartarlo y empezar este?')) return;
  }
  if (area && !PARTES.some((p) => p.area === area)) return;   // «Práctica extra» no se diagnostica
  // Un área ya medida se repite sin tocar las demás; solo «Repetir diagnóstico» (todo hecho) reinicia.
  let parte = siguienteParte(area) || (area && PARTES.find((p) => p.area === area));
  if (!parte) {
    A.diagPartes = { _reinicio: Date.now() }; await A.store.put('config', 'diagPartes', A.diagPartes);
    parte = siguienteParte();
  }
  const temas = temasDeParte(parte), seed = Date.now() % 1000003;
  const d = armaDiagnostico(A.bank.filter((q) => temas.includes(q.tema)), A.state.intentos, 2, seed, parte.area);
  if (!d.total) return;
  const sess = { id: Date.now(), seed, minutos: { [parte.area]: Math.ceil(d.total * 1.5) }, solo: null, diag: d.ids, parte: parte.id, adaptable: true, secIdx: 0, secStart: Date.now(), resp: {}, marc: {}, qIdx: 0, fin: false };
  A.sesion = sess;
  await A.store.put('sesiones', 'actual', sess);
  abreExamen(sess);
}

// Examen final: los 30 reactivos de cada área repartidos entre los temas de la ruta. Se aprueba tema por tema (80 %).
// La segunda vuelta toma solo los temas no aprobados, primero con preguntas que no salieron en vueltas anteriores.
// Orden en que se reparten los reactivos sobrantes del examen final (independiente del orden de estudio).
const REPARTO = ['Aritmética', 'Álgebra', 'Geometría', 'Trigonometría', 'Geometría analítica y funciones', 'Conjuntos y conteo', 'Probabilidad y estadística', 'Cálculo',
  'Redacción de reportes y ensayos', 'Leer en busca de información y argumento', 'Leer para orientarse', 'Escritura creativa'];
function armaFinal(usados = new Set(), soloTemas = null, dificil = false) {
  const niveles = dificil ? ['avanzada', 'intermedia', 'basica'] : [null];
  const out = {};
  for (const b of OFFICIAL_BLUEPRINT) {
    const pools = [...rutaPlana(b.area)].sort((x, y) => REPARTO.indexOf(x) - REPARTO.indexOf(y)).map((t) => [t, A.bank.filter((q) => q.area === b.area && q.tema === t)]).filter(([, p]) => p.length);
    const cuota = pools.map(() => 0);
    for (let n = 0, i = 0; n < b.n && pools.some(([, p], k) => cuota[k] < p.length); i = (i + 1) % pools.length) if (cuota[i] < pools[i][1].length) { cuota[i]++; n++; }
    const ids = pools.flatMap(([t, p], k) => {
      if (soloTemas && !soloTemas.has(b.area + '|' + t)) return [];
      const sale = [];   // primero por dificultad (si se pide) y, dentro de cada nivel, las que no te han salido
      for (const nivel of niveles) for (const vista of [false, true]) if (sale.length < cuota[k]) {
        sale.push(...deExamen(p.filter((q) => (!nivel || q.dificultad === nivel) && usados.has(q.id) === vista), cuota[k] - sale.length, sale));
      }
      return sale.map((q) => q.id);
    });
    if (ids.length) out[b.area] = ids;
  }
  return out;
}

// Todo lo que un examen ya te puso delante, esté como esté guardado.
const idsDe = (v) => [...Object.values(v.ids || v.final || v.diag || {}).flat(), ...((v.tema && v.tema.ids) || [])];
const usosDe = (hist) => [...hist.map((v) => ({ t: v.fecha, final: !!v.final, ids: idsDe(v) })),
  ...Object.entries(A.expuestas || {}).map(([k, v]) => ({ t: Number(k), final: !!v.final, ids: v.ids }))];

// El final principal: por subtema según lo que necesitas y sin repetir mientras haya ejercicios nuevos.
function finalInteligente(hist, seed) {
  const temas = Object.fromEntries(OFFICIAL_BLUEPRINT.map((b) => [b.area, rutaPlana(b.area)]));
  const subtemas = new Set(OFFICIAL_BLUEPRINT.flatMap((b) => temas[b.area].flatMap((t) => filasDeTema(b.area, t).map((f) => b.area + '|' + f.titulo))));
  // Lo que quedó fuera del último final completo entra ahora; la segunda vuelta no cuenta para rotar.
  const ultimo = hist.filter((v) => v.final && (v.ronda || 1) === 1).sort((a, b) => a.fecha - b.fecha).pop();
  const salieron = new Set(ultimo ? idsDe(ultimo).map((id) => A.bank.find((q) => q.id === id)).filter(Boolean).map((q) => q.area + '|' + q.leccion) : []);
  return armaExamenFinal({ bank: A.bank, blueprint: OFFICIAL_BLUEPRINT, temas, subtemas, seed, usos: usosDe(hist), practicadas: new Set(Object.keys(A.state.intentos)),
    necesidad: necesidadSubtemas({ log: A.state.log, bank: A.bank, now: Date.now() }), omitidos: new Set(ultimo ? [...subtemas].filter((k) => !salieron.has(k)) : []) });
}

async function examenFinal(segundaVuelta = false, dificil = false) {
  const actual = await A.store.get('sesiones', 'actual');
  if (actual && !actual.fin && !confirm('Tienes un examen en curso. ¿Descartarlo y empezar este?')) return;
  const hist = Object.entries(await A.store.all('sesiones')).filter(([k]) => k.startsWith('hist-')).map(([, v]) => v), seed = Date.now() % 1000003;
  const previos = hist.filter((v) => v.final);
  const yaSalieron = usosDe(hist).flatMap((u) => u.ids);
  const { ids: final, novedad } = segundaVuelta ? { ids: armaFinal(new Set(yaSalieron), A.reprobados) }
    : dificil ? { ids: armaFinal(new Set([...yaSalieron, ...Object.keys(A.state.intentos)]), null, true) } : finalInteligente(hist, seed);
  if (!Object.keys(final).length) return;
  const minutos = Object.fromEntries(Object.entries(final).map(([a, ids]) => { const b = OFFICIAL_BLUEPRINT.find((x) => x.area === a); return [a, Math.max(5, Math.ceil(ids.length * b.minutos / b.n))]; }));
  const ronda = segundaVuelta ? Math.max(1, ...previos.map((v) => v.ronda || 1)) + 1 : 1;
  const sess = { id: Date.now(), seed, minutos, solo: null, final, ronda, ...(dificil ? { dificil } : {}), ...(novedad ? { novedad } : {}), secIdx: 0, secStart: Date.now(), resp: {}, marc: {}, qIdx: 0, fin: false };
  A.sesion = sess;
  await A.store.put('sesiones', 'actual', sess);
  abreExamen(sess);
}

const botonSegundaVuelta = () => (A.reprobados && A.reprobados.size ? h('button', { class: 'btn', onclick: () => examenFinal(true) }, `Segunda vuelta: ${plural(A.reprobados.size, 'tema no aprobado', 'temas no aprobados')}`) : null);

function tablaFinal(temas) {
  const filas = Object.entries(temas);
  return h('div', {}, h('p', {}, h('b', {}, filas.every(([, r]) => r.aprobado) ? 'Aprobaste todos los temas de este examen.' : 'Los temas no aprobados quedan marcados en Mi ruta.')),
    h('ul', { class: 'temas-ruta' }, filas.map(([k, r]) => h('li', {}, h('span', { class: 'chip ' + (r.aprobado ? 'dominado' : 'no-aprobado') }, r.aprobado ? 'Aprobado' : 'No aprobado'), ` ${k.split('|')[1]} · ${r.aciertos} de ${r.total}`))));
}

const cambioPuntos = (antes, ahora) => {
  const d = Math.round(ahora.aciertos / ahora.total * 100) - Math.round(antes.aciertos / antes.total * 100);
  return d > 0 ? `subiste ${plural(d, 'punto porcentual', 'puntos porcentuales')}` : d < 0 ? `bajaste ${plural(-d, 'punto porcentual', 'puntos porcentuales')}` : 'igual que antes';
};
const marcadorTexto = (m) => `${m.aciertos} de ${m.total} (${pct(m.aciertos / m.total)})`;

function cajaComparacion(c, nota = '') {
  if (!c.ahora || !c.ahora.total) return null;
  const general = c.antes && c.antes.total
    ? [h('h3', {}, 'Comparado con tu intento del ' + new Date(c.antes.fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })),
      h('p', {}, `Antes ${marcadorTexto(c.antes)} → ahora ${marcadorTexto(c.ahora)}: `, h('b', {}, cambioPuntos(c.antes, c.ahora)))]
    : c.comparable ? [h('p', { class: 'muted' }, 'Es tu primer examen de este tipo: el próximo se comparará con este.')] : [];
  const movidos = c.temas.filter((t) => t.antes.total && t.ahora.total && t.antes.aciertos / t.antes.total !== t.ahora.aciertos / t.ahora.total);
  if (!general.length && !movidos.length) return null;
  return h('section', {}, general,
    movidos.length ? [h('h3', {}, 'Temas que cambiaron'), h('ul', {}, movidos.map((t) => h('li', {}, `${t.tema}: ${marcadorTexto(t.antes)} → ${marcadorTexto(t.ahora)}, ${cambioPuntos(t.antes, t.ahora)}`)))] : null,
    general.length || movidos.length ? h('p', { class: 'muted' }, `Las preguntas cambian entre intentos: tómalo como orientación, no como calificación de Ceneval. ${nota}`) : null);
}

// Selector «Examen por tema» del Simulacro.
function selectorExamenTema() {
  const temas = temasConPreguntas().filter(([a, t]) => rutaPlana(a).includes(t) && nPreguntas(a, t) >= TEMA_MIN);
  const areas = ORDEN_AREAS.filter((a) => temas.some(([x]) => x === a));
  const areaSel = h('select', { 'aria-label': 'Área del examen por tema' }, areas.map((a) => h('option', { value: a }, AREA_NOMBRE[a])));
  const temaSel = h('select', { 'aria-label': 'Tema del examen' });
  const info = h('small', { class: 'muted' });
  const pinta = () => {
    temaSel.replaceChildren(...temas.filter(([a]) => a === areaSel.value).map(([a, t]) => h('option', { value: t }, `${t} (${nPreguntas(a, t)})`)));
    const n = Math.min(TEMA_MAX, nPreguntas(areaSel.value, temaSel.value || ''));
    info.textContent = n ? `${n} preguntas al azar de este tema.` : '';
  };
  areaSel.onchange = pinta; temaSel.onchange = pinta;
  pinta();
  return h('div', { class: 'form' }, areaSel, temaSel, h('button', { class: 'btn', onclick: () => examenTema(areaSel.value, temaSel.value) }, 'Iniciar examen del tema'), info);
}

// Solo se entra directo a un examen que abriste ahora (o al recargar); si no, Simulacros muestra el menú.
function abreExamen(sess) {
  A.abierto = sess.id;
  if (location.hash === '#/simulacro') resumeExam(sess); else location.hash = '#/simulacro';
}

async function salirExamen() {
  clearInterval(EX.timer);
  await saveSess();
  A.abierto = null;
  pausaTiempo(true);
  viewSimulacro();
}

const tituloExamen = (s) => (s.parte ? `Diagnóstico · ${PARTES.find((p) => p.id === s.parte).nombre}` : s.tema ? `${s.tema.diag ? 'Diagnóstico' : 'Examen'} del tema: ${s.tema.leccion || s.tema.tema}`
  : s.final ? (s.dificil ? 'Examen final difícil' : 'Examen final') : s.solo ? 'Solo ' + AREA_NOMBRE[s.solo] : 'Simulacro completo');

async function viewSimulacro() {
  const actual = await A.store.get('sesiones', 'actual');
  const pendiente = actual && !actual.fin ? actual : null;
  if (pendiente && A.abierto === pendiente.id) return resumeExam(pendiente);
  const minutos = (await A.store.get('config', 'minutos')) || {};
  const inputs = {};
  const iniciar = async (solo) => {
    if (pendiente && !confirm('Tienes un examen en curso. ¿Descartarlo y empezar este?')) return;
    const m = {}; for (const [a, el] of Object.entries(inputs)) m[a] = Math.max(1, Number(el.value) || 30);
    await A.store.put('config', 'minutos', m);
    const sess = { id: Date.now(), seed: Date.now() % 1000003, minutos: m, solo, secIdx: 0, secStart: Date.now(), resp: {}, marc: {}, qIdx: 0, fin: false };
    // Primero las preguntas que no has contestado ni te han salido en un examen anterior; los ids quedan fijos en la sesión.
    const vistas = new Set(Object.keys(A.state.intentos));
    usosDe(Object.entries(await A.store.all('sesiones')).filter(([k]) => k.startsWith('hist-')).map(([, v]) => v)).forEach((u) => u.ids.forEach((id) => vistas.add(id)));
    const nuevo = buildExam(A.bank, OFFICIAL_BLUEPRINT.filter((b) => !solo || b.area === solo), sess.seed, vistas, true);
    sess.ids = Object.fromEntries(nuevo.secciones.map((s) => [s.area, s.preguntas.map((q) => q.id)]));
    A.sesion = sess;
    await A.store.put('sesiones', 'actual', sess);
    resumeExam(sess);
  };
  const probe = buildExam(A.bank, OFFICIAL_BLUEPRINT, 1);
  page('#/simulacro', h('h1', { class: 'titulo-nav' }, 'Simulacro EXANI-III'),
    pendiente ? h('div', { class: 'aviso' }, h('p', {}, h('b', {}, 'Tienes un examen sin terminar: '), `${tituloExamen(pendiente)}, ${plural(Object.keys(pendiente.resp).length, 'pregunta contestada', 'preguntas contestadas')}. Si empiezas otro, este se descarta.`),
      h('button', { class: 'btn', onclick: () => abreExamen(pendiente) }, 'Continuar examen')) : null,
    Object.keys(probe.faltantes).length ? h('p', { class: 'aviso' }, 'El banco no alcanza para un simulacro completo en: ' + Object.keys(probe.faltantes).map((a) => AREA_NOMBRE[a]).join(', ') +
      '. Se presentará con las preguntas que hay; no equivale a la estructura oficial.') : null,
    h('button', { class: 'btn', onclick: () => iniciar(null) }, 'Iniciar simulacro'),
    ayuda('¿Cómo es el simulacro?', h('p', {}, '150 reactivos: 4 áreas que puntúan (30 cada una) más inglés diagnóstico (30). El tiempo por sección es editable porque la guía no lo fija, y es una referencia: si te pasas, el reloj se pone en rojo (+mm:ss) y puedes seguir contestando hasta que tú termines la sección. '
      + 'Puedes presentar el examen global o una sola sección.'),
    h('p', { class: 'muted' }, 'Mezcla de origen en un simulacro: ' + Object.entries(probe.mezcla).map(([o, n]) => `${ORIGEN_ETIQUETA[o]} ${n}`).join(' · '))),
    ayuda('Una sola sección y minutos',
    h('table', { class: 'apila' }, h('tr', {}, h('th', {}, 'Sección'), h('th', {}, 'Preguntas disponibles'), h('th', {}, 'Minutos'), h('th', {}, 'Por separado')),
      probe.secciones.map((s) => { inputs[s.area] = h('input', { 'aria-label': 'Minutos de ' + AREA_NOMBRE[s.area], type: 'number', min: 1, max: 180, value: minutos[s.area] || s.minutos });
        return h('tr', {}, h('td', {}, AREA_NOMBRE[s.area]), h('td', { 'data-l': 'Preguntas' }, `${s.preguntas.length} de 30` + (probe.faltantes[s.area] ? ` (faltan ${probe.faltantes[s.area]})` : '')), h('td', { 'data-l': 'Minutos' }, inputs[s.area]),
          h('td', {}, h('button', { class: 'btn alt', onclick: () => iniciar(s.area) }, 'Solo esta sección'))); }))),
    h('h2', {}, 'Diagnóstico por temas'),
    h('p', { class: 'muted' }, `Llevas ${partesHechas()} de ${partesObligatorias().length} partes.`),
    h('button', { class: 'btn', onclick: () => diagnosticoTemas() }, siguienteParte() ? 'Iniciar diagnóstico' : 'Repetir diagnóstico'),
    ayuda('¿Qué es el diagnóstico?',
    h('p', {}, `2 preguntas de cada tema y 2 más donde falles, en partes cortas y sin reloj: puedes salir y continuar después. Al terminar cada parte se ajusta tu ruta.`)),
    h('h2', {}, 'Examen final'),
    h('div', { class: 'row' }, botonSegundaVuelta(), h('button', { class: 'btn' + (A.reprobados && A.reprobados.size ? ' alt' : ''), 'data-final': 'si', onclick: () => examenFinal() }, 'Iniciar examen final'),
      h('button', { class: 'btn alt', onclick: () => examenFinal(false, true) }, 'Examen final difícil')),
    ayuda('¿Cómo funciona el examen final?',
    h('p', {}, '150 reactivos repartidos entre los subtemas de tu ruta: entran más de los que te cuestan, lo que quede fuera sale en el siguiente y no se repiten ejercicios mientras haya nuevos. Necesitas 80 % o más en cada tema; los que no apruebes quedan marcados en Mi ruta y puedes repetir solo esos, con preguntas distintas mientras el banco alcance.'),
    h('p', { class: 'muted' }, 'El difícil toma primero las preguntas de nivel avanzado. Aprueba o reprueba temas igual que el normal y, como cuesta más, puede bajar tu pronóstico.')),
    h('h2', {}, 'Examen por tema'),
    selectorExamenTema(),
    ayuda('¿Cómo es este examen?',
    h('p', {}, 'Un examen cronometrado de un solo tema (hasta 20 preguntas), sin ayuda hasta el final. Al terminar ves tu resultado y puedes revisarlo.')));
}

function resumeExam(sess) {
  A.abierto = sess.id;
  EX = { sess, exam: buildFromSess(sess), timer: null };
  if (!sess.tema && !sess.diag && !sess.final && !sess.ids) { sess.ids = Object.fromEntries(EX.exam.secciones.map((s) => [s.area, s.preguntas.map((q) => q.id)])); saveSess(); }
  paintExam();
}

// Lo que ya se te mostró en un examen cuenta como visto aunque lo abandones. Se guarda aparte porque «actual» se sobrescribe.
function anotaExpuesta(sess, id) {
  const e = ((A.expuestas ||= {})[sess.id] ||= { ids: [], ...(sess.final ? { final: true } : {}) });
  if (!e.ids.includes(id)) { e.ids.push(id); A.store.put('config', 'expuestas', A.expuestas); }
}

const actividadExamen = (sess) => ({ clave: 'examen|' + sess.id, tipo: sess.diag || (sess.tema && sess.tema.diag) ? 'diagnostico' : 'examen',
  area: (sess.tema && sess.tema.area) || sess.solo || null, tema: (sess.tema && sess.tema.tema) || null, sub: (sess.tema && sess.tema.leccion) || null });

async function saveSess() { anotaTiempo(); await A.store.put('sesiones', 'actual', EX.sess); }

// Tiempo real por pregunta: solo cuenta mientras está a la vista. desde = null es en pausa (pestaña oculta).
// Como en Mi ritmo, una pregunta no suma más de TOPE_PREGUNTA: una pantalla olvidada no es estudio.
let mirando = null;
function anotaTiempo() {
  if (!mirando || !mirando.desde) return;
  const { sess, id, desde } = mirando, now = Date.now();
  if (now > desde) { sess.tiempos = sess.tiempos || {}; sess.tiempos[id] = Math.min(TOPE_PREGUNTA, (sess.tiempos[id] || 0) + now - desde); mirando.desde = now; }
}
// Al esconder la pestaña o salir del examen se guarda lo medido y el reloj de la pregunta se detiene.
function pausaTiempo(salir) {
  if (!mirando) return;
  anotaTiempo();
  if (EX && EX.sess === mirando.sess && !EX.sess.fin) saveSess();
  if (salir) mirando = null; else mirando.desde = null;
}
function sigueTiempo() { if (mirando && !mirando.desde) mirando.desde = Date.now(); }

// El mismo examen abierto en otra pestaña: se redibuja con lo último, para no guardar encima respuestas viejas.
function sigueExamen(s) {
  A.sesion = s || null;
  if (!EX || EX.sess.fin || !A.abierto || location.hash !== '#/simulacro') return;
  clearInterval(EX.timer);
  if (!s || s.fin) { EX = null; return render(); }
  if (s.secIdx < buildFromSess(s).secciones.length) resumeExam(s);   // sin secciones pendientes: se está terminando allá
}

function paintExam() {
  clearInterval(EX.timer);
  anotaTiempo();
  const { sess, exam } = EX;
  const sec = exam.secciones[sess.secIdx];
  if (!sec) return finishExam();
  const dur = sec.minutos * 60000;
  const left = () => dur - (Date.now() - sess.secStart);  // negativo = pasado de tiempo; no corta, solo se marca en rojo
  if (!sec.preguntas.length) return nextSection();
  const q = sec.preguntas[Math.min(sess.qIdx, sec.preguntas.length - 1)];
  mirando = { sess, id: q.id, desde: document.visibilityState === 'hidden' ? null : Date.now() };
  anotaExpuesta(sess, q.id);
  estudiando(actividadExamen(sess));
  const clock = h('span', { class: 'clock' + (left() < 0 ? ' over' : left() < 60000 ? ' warn' : '') }, fmtTime(left()));
  const respondidas = sec.preguntas.filter((x) => sess.resp[x.id]).length;
  page('#/simulacro', h('div', { class: 'examhead' }, h('b', {}, sess.parte ? `Diagnóstico · ${PARTES.find((p) => p.id === sess.parte).nombre}` : sess.tema ? (sess.tema.leccion ? `${sess.tema.tema} · Subtema: ${sess.tema.leccion}` : `${sess.tema.diag ? 'Diagnóstico' : 'Examen'} del tema: ${sess.tema.tema}`) : sess.final ? `${tituloExamen(sess)} · vuelta ${sess.ronda} · ${AREA_NOMBRE[sec.area]}` : `${AREA_NOMBRE[sec.area]} · sección ${sess.secIdx + 1} de ${exam.secciones.length}`), sess.parte || (sess.tema && sess.tema.diag) ? null : clock),
    h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(respondidas / sec.preguntas.length * 100)}%` })),
    sess.extra ? h('p', { class: 'aviso', role: 'status' }, `Segunda ronda: ${sess.extra} preguntas más sobre lo que quedó en duda.`) : null,
    h('div', { class: 'grid-q' }, sec.preguntas.map((x, k) => h('button', {
      class: 'qn' + (sess.resp[x.id] ? ' done' : '') + (sess.marc[x.id] ? ' flag' : '') + (k === sess.qIdx ? ' cur' : ''),
      onclick: () => { sess.qIdx = k; saveSess(); paintExam(); } }, k + 1))),
    questionView(q, { seleccion: sess.resp[q.id], revelar: false, onSelect: (l) => { sess.resp[q.id] = l; saveSess(); paintExam(); } }),
    h('div', { class: 'pasar' },
      h('button', { class: 'btn alt', 'data-tecla': 'ArrowLeft', disabled: sess.qIdx === 0 ? true : null, onclick: () => { sess.qIdx -= 1; saveSess(); paintExam(); } }, 'Anterior'),
      h('button', { class: 'btn alt', 'data-tecla': 'ArrowRight', disabled: sess.qIdx >= sec.preguntas.length - 1 ? true : null, onclick: () => { sess.qIdx += 1; saveSess(); paintExam(); } }, 'Siguiente')),
    h('div', { class: 'row' },
      h('button', { class: 'btn alt', onclick: () => { sess.marc[q.id] = !sess.marc[q.id]; saveSess(); paintExam(); } }, sess.marc[q.id] ? 'Quitar marca' : 'Marcar para revisar'),
      h('button', { class: 'btn', onclick: () => { if (confirm('¿Terminar esta sección?')) nextSection(); } }, 'Terminar sección'),
      h('button', { class: 'btn alt', onclick: salirExamen }, 'Salir (se guarda)')),
    h('p', { class: 'atajos muted' }, 'Teclado: la letra de la opción para contestar y ← → para cambiar de pregunta.'));
  const actual = document.querySelector && document.querySelector('.qn.cur');   // en el celular la tira de números se desliza hasta la actual
  if (actual && actual.parentNode) actual.parentNode.scrollLeft = actual.offsetLeft - actual.parentNode.offsetLeft - actual.parentNode.clientWidth / 2 + 22;
  EX.timer = setInterval(() => {
    const l = left();
    clock.textContent = fmtTime(l);
    clock.className = 'clock' + (l < 0 ? ' over' : l < 60000 ? ' warn' : '');
  }, 1000);
}

// Diagnóstico adaptable: al cerrar la primera ronda agrega preguntas donde hubo fallos. -> true si hay segunda ronda.
function segundaRonda() {
  const { sess, exam } = EX;
  if (!sess.adaptable || sess.ampliado) return false;
  const sec = exam.secciones[sess.secIdx];
  let nuevas = seguimiento(A.bank, sec.preguntas, sess.resp, A.state.intentos, sess.tema ? (q) => q.leccion : (q) => q.tema, sess.seed);
  // En el diagnóstico del tema solo tiene caso preguntar más donde fallaste una: con dos fallos ya no alcanza.
  if (sess.tema) nuevas = nuevas.filter((q) => sec.preguntas.filter((x) => x.leccion === q.leccion && sess.resp[x.id] !== x.clave).length === 1);
  sess.ampliado = true;
  if (!nuevas.length) return false;
  (sess.tema ? sess.tema.ids : sess.diag[sec.area]).push(...nuevas.map((q) => q.id));
  sess.extra = nuevas.length; sess.qIdx = sec.preguntas.length;
  EX.exam = buildFromSess(sess);
  saveSess();
  return true;
}

function nextSection() {
  clearInterval(EX.timer);
  if (segundaRonda()) return paintExam();
  EX.sess.secIdx += 1; EX.sess.qIdx = 0; EX.sess.secStart = Date.now();
  saveSess();
  paintExam();
}

// Lo que añade el final: qué tan nuevo fue, qué estudiar y por qué, tu velocidad y el resultado por subtema.
function informeFinal(sess, qs) {
  const nov = sess.novedad, ahora = Date.now();
  const nombre = (q) => (ubicarLeccion(q) || {}).titulo || q.tema;
  const grupos = new Map();
  for (const q of qs) {
    const k = q.area + '|' + q.leccion, g = grupos.get(k) || grupos.set(k, { k, area: q.area, tema: q.tema, nombre: nombre(q), total: 0, bien: 0 }).get(k);
    g.total += 1;
    if (sess.resp[q.id] === q.clave) g.bien += 1;
  }
  const nec = necesidadSubtemas({ log: A.state.log, bank: A.bank, now: ahora });
  const flojos = [...grupos.values()].filter((g) => nec.has(g.k) && nec.get(g.k).necesidad > 0).sort((a, b) => nec.get(b.k).necesidad - nec.get(a.k).necesidad).slice(0, 5);
  const sinDatos = [...grupos.values()].filter((g) => !nec.has(g.k)).length;
  const motivo = (e) => [`${e.aciertos} de tus últimas ${e.de} bien`, e.recurrentes ? plural(e.recurrentes, 'ejercicio fallado más de una vez', 'ejercicios fallados más de una vez') : null,
    e.dias ? `${plural(e.dias, 'día', 'días')} sin repasar` : null].filter(Boolean).join(' · ');
  const v = velocidad({ qs, resp: sess.resp, tiempos: sess.tiempos, log: A.state.log, bank: A.bank, antes: sess.id });
  return h('div', { class: 'informe' },
    nov ? [h('h2', {}, 'Qué tan nuevo fue'), h('p', {}, `${nov.nuevas} de ${nov.total} preguntas nuevas`
      + [nov.conocidas ? `${nov.conocidas} que ya habías visto fuera de un final` : null, nov.variantes ? `${nov.variantes} de un ejercicio ya visto con otros datos` : null,
        nov.repetidas ? `${nov.repetidas} repetidas porque ya no quedaban nuevas` : null].filter(Boolean).map((x) => ', ' + x).join('')
      + `. Cubrió ${nov.subtemas} de ${nov.de} subtemas` + (nov.fuera.length ? `; en el siguiente entran: ${nov.fuera.join(', ')}.` : '.'))] : null,
    h('h2', {}, 'Qué estudiar primero'),
    flojos.length ? h('ol', {}, flojos.map((g) => h('li', {}, h('a', { href: enlaceLecc(g.area, g.tema, g.nombre) }, g.nombre), ` · ${AREA_NOMBRE[g.area]}: ${motivo(nec.get(g.k))}.`)))
      : h('p', {}, 'Todavía no hay respuestas suficientes para ordenar tus subtemas.'),
    h('p', { class: 'muted' }, (sinDatos ? `${plural(sinDatos, 'subtema tiene', 'subtemas tienen')} menos de 5 respuestas: aún no se sabe cómo vas ahí. ` : '') + 'El orden es una estimación de la app, no una predicción de tu resultado.'),
    h('h2', {}, 'Velocidad'),
    h('p', {}, v.comparadas ? `Comparado con tu tiempo típico en ${v.comparadas} preguntas: ${v.lentasBien.length} te salieron bien pero lentas y ${v.rapidasMal.length} las fallaste contestando muy rápido.`
      : 'Todavía no hay tiempos suficientes para comparar tu velocidad.'),
    h('details', { class: 'subtema' }, h('summary', {}, h('span', { class: 'nm' }, 'Resultado por subtema')),
      h('table', { class: 'apila' }, h('tr', {}, h('th', {}, 'Subtema'), h('th', {}, 'Aciertos'), h('th', {}, 'Porcentaje')),
        [...grupos.values()].map((g) => h('tr', {}, h('td', {}, `${AREA_NOMBRE[g.area]} · ${g.nombre}`), h('td', { 'data-l': 'Aciertos' }, `${g.bien} de ${g.total}`), h('td', { 'data-l': 'Porcentaje' }, pct(g.bien / g.total)))))));
}

// Reporte de un examen: los subtemas donde fallaste (primero el peor), dónde repasarlos y cada pregunta con su explicación.
// Lo que dejaste en blanco también sale: tampoco lo acertaste.
function reporteFallos(qs, resp) {
  const grupos = new Map();
  for (const q of qs) {
    const u = ubicarLeccion(q), nombre = (u && u.titulo) || q.tema, k = q.area + '|' + nombre;
    if (!grupos.has(k)) grupos.set(k, { nombre, area: q.area, tema: u ? u.tema : q.tema, u, total: 0, mal: [] });
    const g = grupos.get(k);
    g.total += 1;
    if (resp[q.id] !== q.clave) g.mal.push(q);
  }
  const flojos = [...grupos.values()].filter((g) => g.mal.length).sort((a, b) => b.mal.length - a.mal.length || b.mal.length / b.total - a.mal.length / a.total);
  return h('div', { class: 'informe' }, h('h2', {}, 'Reporte: qué repasar'),
    !flojos.length ? h('p', { class: 'aviso', role: 'status' }, 'Acertaste todas: de este examen no hay nada que repasar.')
      : h('p', {}, flojos.length === 1 ? 'Fallaste en 1 subtema. Ábrelo para ver en qué.' : `Fallaste en ${flojos.length} subtemas. Busca primero los de arriba; abre cada uno para ver en qué fallaste.`),
    flojos.map((g) => h('details', { class: 'subtema' },
      h('summary', {}, h('span', { class: 'nm' }, g.nombre), h('span', { class: 'ct' }, `${g.mal.length} de ${g.total} sin acertar · ${AREA_NOMBRE[g.area]} · ${g.tema}`)),
      g.u ? h('p', {}, h('a', { class: 'btn', href: `#/aula/aprender/${g.area}/${encodeURIComponent(g.tema)}` + (g.u.titulo ? '/' + encodeURIComponent(g.u.titulo) : '') }, 'Repasar este tema')) : null,
      g.mal.map((q) => [resp[q.id] ? null : h('p', { class: 'muted' }, 'Esta la dejaste en blanco:'), questionView(q, { seleccion: resp[q.id], revelar: true })]))));
}

async function finishExam() {
  const { sess, exam } = EX;
  anotaTiempo(); mirando = null;
  sess.fin = true;
  const g = grade(exam, sess.resp), tiempos = sess.tiempos || {};
  const fecha = await A.store.get('config', 'fechaExamen');
  for (const s of exam.secciones) for (const q of s.preguntas) {
    if (sess.resp[q.id]) A.state = recordAttempt(A.state, { preguntaId: q.id, correcta: sess.resp[q.id] === q.clave, ms: tiempos[q.id], now: Date.now(), fecha });
  }
  await persist();
  A.sesion = sess;
  if (sess.diag) await fijaTema(null);   // un diagnóstico nuevo reordena la ruta
  if (sess.parte) { A.diagPartes = { ...A.diagPartes, [sess.parte]: Date.now() }; await A.store.put('config', 'diagPartes', A.diagPartes); }
  const temas = sess.final ? Object.fromEntries(resumenDiagnostico(exam.secciones.flatMap((s) => s.preguntas), sess.resp)
    .filter((f) => f.total >= MIN_POR_TEMA).map((f) => [f.area + '|' + f.tema, { aciertos: f.aciertos, total: f.total, aprobado: f.aciertos / f.total >= DOMINIO_UMBRAL }])) : null;
  const previos = Object.entries(await A.store.all('sesiones')).filter(([k]) => k.startsWith('hist-') && k !== 'hist-' + sess.id).map(([, v]) => v);
  const primera = sess.adaptable ? exam.secciones[0].preguntas.slice(0, exam.secciones[0].preguntas.length - (sess.extra || 0)) : null;
  const registro = { ...(sess.novedad ? { novedad: sess.novedad } : {}), ...(primera ? { base: { aciertos: primera.filter((q) => sess.resp[q.id] === q.clave).length, total: primera.length } } : {}), final: sess.final || null, ronda: sess.ronda || null, ...(sess.dificil ? { dificil: true } : {}), temas, fecha: Date.now(), resultado: g, faltantes: exam.faltantes, mezcla: exam.mezcla,
    solo: sess.solo || null, tema: sess.tema || null, diag: sess.diag || null, ids: sess.ids || null, seed: sess.seed, minutos: sess.minutos, resp: sess.resp, marc: sess.marc, tiempos };  // lo necesario para revisarlo después
  await A.store.put('sesiones', 'hist-' + sess.id, registro);
  if ((A.expuestas || {})[sess.id]) { delete A.expuestas[sess.id]; await A.store.put('config', 'expuestas', A.expuestas); }
  await A.store.put('sesiones', 'actual', sess);
  await cargaAprobados();
  const falladas = exam.secciones.flatMap((s) => s.preguntas).filter((q) => sess.resp[q.id] && sess.resp[q.id] !== q.clave);
  estudiando({ ...actividadExamen(sess), fin: true });
  page('#/simulacro', h('h1', {}, sess.parte ? 'Resultado: diagnóstico de ' + PARTES.find((p) => p.id === sess.parte).nombre : sess.diag ? 'Resultado del diagnóstico' : sess.tema ? (sess.tema.leccion ? `Resultado · ${sess.tema.tema} · Subtema: ${sess.tema.leccion}` : (sess.tema.diag ? 'Resultado del diagnóstico: ' : 'Resultado del tema: ') + sess.tema.tema) : sess.solo ? 'Resultado: ' + AREA_NOMBRE[sess.solo] : 'Resultado del simulacro'),
    h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Área'), h('th', {}, 'Aciertos')),
      Object.entries(g.porArea).map(([a, r]) => h('tr', {}, h('td', {}, AREA_NOMBRE[a] + (a === 'ingles' ? ' (no entra al global)' : '')), h('td', {}, `${r.aciertos} / ${r.total}`))),
      sess.solo || sess.tema || sess.diag ? null : h('tr', {}, h('td', {}, h('b', {}, 'Global (4 áreas)')), h('td', {}, h('b', {}, `${g.global.aciertos} / ${g.global.total}`)))),
    cajaComparacion(comparaExamen(previos, registro, (id) => (A.bank.find((q) => q.id === id) || {}).tema), sess.adaptable ? 'En los diagnósticos se comparan solo las preguntas de la primera ronda.' : ''),
    temas ? tablaFinal(temas) : null, temas ? botonSegundaVuelta() : null,
    sess.final ? informeFinal(sess, exam.secciones.flatMap((s) => s.preguntas)) : null,
    sess.tema && !sess.tema.diag ? h('p', { class: 'aviso', role: 'status' }, examenDeTemaAprobado(registro) ? 'Aprobado: el tema queda como visto.' : examenDeSubtemaAprobado(registro) ? 'Aprobado: el subtema queda como visto.'
      : `Aún no: con 80 % o más el ${sess.tema.leccion ? 'subtema' : 'tema'} queda como visto.`) : null,
    sess.tema && sess.tema.leccion ? h('p', {}, h('a', { class: 'btn', href: '#/ruta' }, 'Volver a Mi ruta')) : null,
    sess.tema && sess.tema.diag ? tablaDiagnostico(exam.secciones[0].preguntas, sess.resp, sess.tema) : null,
    sess.tema && sess.tema.diag ? h('p', {}, h('a', { class: 'btn', href: '#/ruta' }, 'Volver a Mi ruta')) : null,
    sess.diag ? tablaDiagnostico(exam.secciones.flatMap((x) => x.preguntas), sess.resp) : null,
    reporteFallos(exam.secciones.flatMap((s) => s.preguntas), sess.resp),
    h('p', { class: 'aviso' }, NO_OFICIAL),
    Object.keys(exam.faltantes).length ? h('p', { class: 'aviso' }, 'Este simulacro tuvo menos preguntas de las oficiales en: ' + Object.keys(exam.faltantes).join(', ')) : null,
    h('p', {}, `Falladas: ${falladas.length}. Ya están en tu laboratorio de errores.`),
    sess.parte ? despuesDeParte(Object.keys(sess.resp).length > 0) : null,
    h('a', { class: 'btn', href: `#/simulacro/revision/${sess.id}` }, 'Revisar mis respuestas'), ' ',
    h('a', { class: 'btn alt', href: '#/errores' }, 'Ir al laboratorio'), ' ',
    h('button', { class: 'btn alt', onclick: () => { EX = null; viewSimulacro(); } }, 'Nuevo examen'));
}

// Los dos caminos tras una parte: estudiar lo primero de la ruta o medir la siguiente.
function despuesDeParte(contesto) {
  const paso = siguientePaso(), parte = siguienteParte();
  const aviso = !contesto ? 'Dejaste todo en blanco, así que tu ruta no cambió.' : 'Tu ruta se actualizó con estas respuestas.' + (paso ? ` Lo siguiente es: ${paso[1]}.` : '');
  return h('div', {}, h('p', { class: 'aviso', role: 'status' }, aviso), h('div', { class: 'row' }, paso ? h('a', { class: 'btn', href: enlaceTema(...paso) }, 'Estudiar ' + paso[1]) : null,
    parte ? h('button', { class: 'btn alt', onclick: () => diagnosticoTemas() }, `Seguir: ${parte.nombre} (${preguntasDeParte(parte)} preguntas)`) : null,
    h('a', { class: 'btn alt', href: '#/ruta' }, 'Ver mi ruta')));
}

// Revisión de un simulacro ya presentado: todas las preguntas con tu respuesta, la correcta, la explicación y la lección para repasar.
// Una fila por tema (en el orden de la ruta) con su nivel y el botón para estudiarlo. Los temas con pocas preguntas dan una señal, no un veredicto.
const NIVEL_TXT = { estudiar: 'Flojo', reforzar: 'Reforzar', bien: 'Bien' };
// Con «dentro» ({area, tema}) las filas son los subtemas de ese tema.
function tablaDiagnostico(qs, resp, dentro = null) {
  const orden = miOrden(), pos = (f) => { const i = orden.findIndex((o) => o.area === f.area && o.tema === f.tema); return i < 0 ? orden.length : i; };
  const que = dentro ? 'subtema' : 'tema';
  const filas = resumenDiagnostico(dentro ? qs.map((q) => ({ ...q, tema: q.leccion })) : qs, resp).sort((a, b) => (a.nivel === 'bien') - (b.nivel === 'bien') || pos(a) - pos(b)), aEstudiar = filas.filter((f) => f.nivel !== 'bien');
  const marca = dentro && dentro.marca;   // los diagnósticos anteriores a la regla nueva no marcaron subtemas
  const marcados = marca ? filas.filter((f) => diagnosticoDomina(f.aciertos, f.total)).length : 0;
  return h('div', {}, h('h2', {}, dentro ? 'Qué repasar' : 'Qué estudiar'),
    marca ? h('p', { class: 'aviso', role: 'status' }, A.aprobados.has(dentro.area + '|' + dentro.tema) ? 'El tema queda marcado como visto: no necesitas hacer su examen.'
      : `${marcados} de ${filas.length} subtemas quedan marcados como vistos en tu ruta (3 de 3, o un fallo en 5 o más).`) : null,
    h('p', {}, aEstudiar.length ? `${aEstudiar.length} de ${filas.length} ${que}s ${aEstudiar.length === 1 ? 'necesita' : 'necesitan'} trabajo. Empieza por los primeros.` : `Todos los ${que}s salieron bien. Sigue practicando para afianzarlos.`),
    qs.some((q) => !resp[q.id]) ? h('p', { class: 'aviso' }, `${qs.filter((q) => !resp[q.id]).length} en blanco: aquí cuentan como fallo, pero no cuentan para tu ruta.`) : null,
    h('p', { class: 'muted' }, `El riesgo de fallo es una estimación de la app con pocas preguntas por ${que}: sirve para priorizar, no es una medida exacta. Lo que fallas ya queda en tu laboratorio de errores.`),
    h('table', { class: 'apila' }, h('tr', {}, h('th', {}, dentro ? 'Subtema' : 'Tema'), h('th', {}, 'Aciertos'), h('th', {}, 'Riesgo de fallo'), h('th', {}, 'Nivel'), h('th', {}, '')),
      filas.map((f) => h('tr', {}, h('td', {}, dentro ? f.tema : `${AREA_NOMBRE[f.area]} · ${f.tema}`), h('td', {}, `${f.aciertos} / ${f.total}`), h('td', {}, pct(riesgoFallo(f.aciertos, f.total)) + ' de riesgo'),
        h('td', {}, h('span', { class: 'chip ' + (f.nivel === 'bien' ? 'dominado' : f.nivel === 'reforzar' ? 'en-progreso' : '') }, NIVEL_TXT[f.nivel])),
        h('td', {}, marca && diagnosticoDomina(f.aciertos, f.total) ? '✓ visto' : f.nivel === 'bien' ? '' : h('a', { class: 'btn alt', href: dentro ? enlaceLecc(f.area, dentro.tema, f.tema) : enlaceTema(f.area, f.tema) }, 'Estudiar'))))));
}

const FILTROS_REV = [['todas', 'Todas'], ['reporte', 'Reporte por tema'], ['falladas', 'Falladas'], ['blanco', 'En blanco'], ['marcadas', 'Marcadas']];

async function viewRevision(id, filtro = 'todas') {
  const reg = await A.store.get('sesiones', 'hist-' + id);
  if (!reg || !reg.resp) {
    return page('#/simulacro', h('h1', {}, 'Revisión del simulacro'), h('p', { class: 'aviso' }, 'Este simulacro se presentó antes de que se guardaran las respuestas para revisarlas.'),
      h('a', { class: 'btn', href: '#/progreso' }, 'Volver a mis exámenes'));
  }
  const exam = buildFromSess({ seed: reg.seed, minutos: reg.minutos, solo: reg.solo, tema: reg.tema, diag: reg.diag, final: reg.final, ids: reg.ids, resp: reg.resp, marc: reg.marc, soloTocadas: true });
  const pasa = (q) => {
    const r = reg.resp[q.id];
    return filtro === 'reporte' ? false : filtro === 'falladas' ? !!r && r !== q.clave : filtro === 'blanco' ? !r : filtro === 'marcadas' ? !!(reg.marc && reg.marc[q.id]) : true;
  };
  const tarjetas = [];
  for (const sec of exam.secciones) {
    const qs = sec.preguntas.filter(pasa);
    if (!qs.length) continue;
    tarjetas.push(h('h2', {}, AREA_NOMBRE[sec.area]));
    qs.forEach((q) => {
      const r = reg.resp[q.id];
      tarjetas.push(h('div', { class: 'rev ' + (!r ? 'blanco' : r === q.clave ? 'ok' : 'mal') },
        h('div', { class: 'revhead' }, `Pregunta ${sec.preguntas.indexOf(q) + 1}: `, !r ? 'sin contestar' : r === q.clave ? 'acertada' : 'fallada',
          reg.marc && reg.marc[q.id] ? ' · marcada para revisar' : ''),
        questionView(q, { seleccion: r, revelar: true })));
    });
  }
  const g = reg.resultado;
  page('#/simulacro', h('h1', {}, 'Revisión del simulacro'),
    h('p', { class: 'muted' }, new Date(reg.fecha).toLocaleString() + (reg.diag ? ' · diagnóstico por temas' : reg.tema ? (reg.tema.leccion ? ` · ${reg.tema.tema} · subtema: ${reg.tema.leccion}` : ` · ${reg.tema.diag ? 'diagnóstico del tema' : 'tema'}: ${reg.tema.tema}`) + ` · ${g.porArea[reg.tema.area].aciertos} de ${g.porArea[reg.tema.area].total} aciertos`
      : (reg.solo ? ' · solo ' + AREA_NOMBRE[reg.solo] : ' · examen global') + ` · ${g.global.aciertos} de ${g.global.total} aciertos en las 4 áreas que puntúan`)),
    (reg.diag || (reg.tema && reg.tema.diag)) && exam.secciones.length ? tablaDiagnostico(exam.secciones.flatMap((s) => s.preguntas), reg.resp, reg.tema) : null,
    exam.parcial ? h('p', { class: 'aviso' }, 'El banco cambió desde este simulacro: solo se muestran las preguntas que contestaste o marcaste.') : null,
    h('div', { class: 'row chips' }, FILTROS_REV.map(([k, t]) => h('a', { class: 'btn' + (k === filtro ? '' : ' alt'), href: `#/simulacro/revision/${id}/${k}` }, t))),
    ...(filtro === 'reporte' ? [reporteFallos(exam.secciones.flatMap((s) => s.preguntas), reg.resp)]
      : tarjetas.length ? tarjetas : [h('p', { class: 'muted' }, 'No hay preguntas con este filtro.')]),
    h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/errores' }, 'Ir al laboratorio de errores'), h('a', { class: 'btn alt', href: '#/estadisticas' }, 'Estadísticas')));
}
