// Utilidades de UI compartidas. Variables globales: A (estado de la app).
const A = { bank: [], temario: [], lecciones: {}, tarjetas: [], biblioteca: [], store: null, state: null, aviso: '' };
const AREA_NOMBRE = {
  metodologia: 'Metodología de la investigación', lectora: 'Comprensión lectora', redaccion: 'Redacción indirecta',
  matematico: 'Pensamiento matemático', ingles: 'Inglés (diagnóstico)', extra: 'Práctica extra (PAEP)',
};
const ORIGEN_ETIQUETA = { oficial: 'Oficial Ceneval', adaptada: 'Adaptada (PAEP)', material: 'De tus materiales · no oficial', generada: 'Generada · no oficial' };
const AREA_ICON = { metodologia: 'Me', lectora: 'Le', redaccion: 'Re', matematico: 'Ma', ingles: 'En', extra: 'Ex' }; // monograma, sin emojis
const NO_OFICIAL = 'Esto no es una calificación oficial de Ceneval: solo cuenta tus aciertos por área.';

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) el.append(c.nodeType ? c : String(c)); });
  return el;
}
// El DOM convierte null/undefined en el texto "null": se filtran antes de montar.
// Al cambiar de pantalla (no al responder una pregunta) la vista entra con una animación suave.
function mount(...nodes) {
  if (A.pausada) return;   // una pantalla que terminó de cargar tarde no debe reaparecer
  const app = document.getElementById('app');
  const ruta = location.hash || '#/';
  const antes = A.ruta === ruta && app.contains && app.contains(document.activeElement) ? document.activeElement : null;
  app.replaceChildren(...nodes.filter(Boolean));
  if (antes) devuelveFoco(app, antes);
  refrescaHerramientas();
  if (A.ruta !== ruta) { A.ruta = ruta; app.className = ''; void app.offsetWidth; app.className = 'enter'; cuentaCifras(app); }
}
// Al entrar en una pantalla las cifras grandes suben hasta su valor; al final queda exactamente el texto que traían.
function cuentaCifras(app) {
  if (!window.requestAnimationFrame || !app.querySelectorAll || (window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
  const cifras = [...app.querySelectorAll('.tile big')].map((el) => [el, el.textContent]).filter(([, t]) => /^\d+(?![\d.])/.test(t));
  if (!cifras.length) return;
  let inicio = null;
  const paso = (t) => {
    inicio ??= t;
    const f = Math.min(1, (t - inicio) / 500), e = 1 - (1 - f) ** 3;
    for (const [el, texto] of cifras) el.textContent = texto.replace(/^\d+/, (n) => Math.round(n * e));
    if (f < 1) window.requestAnimationFrame(paso);
  };
  window.requestAnimationFrame(paso);
}
// Redibujar borra el control enfocado: el teclado sigue en su gemelo; si quedó desactivado (ya respondiste), en el paso siguiente.
function devuelveFoco(app, antes) {
  const f = [...app.querySelectorAll('button:not([disabled]),a[href],input,select,summary')];
  const destino = f.find((e) => e.tagName === antes.tagName && e.textContent === antes.textContent)
    || f.find((e) => e.classList.contains('op') || /^(Siguiente|Ver resultado|Mostrar respuesta)$/.test(e.textContent) || e.closest('.califica'));
  if (destino) destino.focus({ preventScroll: true });
}
// Ventana emergente: recibe el foco, se cierra con Escape y devuelve el foco a donde estaba.
function modal(capa, cierra) {
  const antes = document.activeElement;
  const fin = () => { cierra(); if (antes && antes.isConnected && antes.focus) antes.focus(); };
  if (capa.addEventListener) capa.addEventListener('keydown', (e) => { if (e.key === 'Escape') fin(); });
  const b = capa.querySelector && capa.querySelector('button');
  if (b) b.focus();
}
// Atajos en prácticas y exámenes: la letra contesta y ← → cambia de pregunta. Solo con una pregunta en pantalla.
function atajoDeTeclado(e, raiz = document.getElementById('app')) {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable],.herramientas,[role=dialog]'))) return;
  if (document.querySelector && document.querySelector('.popup-fondo')) return;
  if (e.key === 'Escape') {   // cierra el desplegable del menú abierto con el teclado
    const foco = document.activeElement;
    if (foco && foco.closest && foco.closest('.menu-grupo')) foco.blur();
    return;
  }
  if (e.key === '/') {
    const caja = document.querySelector && document.querySelector('.buscador input');
    if (caja) { e.preventDefault(); caja.focus(); }
    return;
  }
  let boton = null;
  if (/^[a-e]$/i.test(e.key)) {
    const q = raiz.querySelectorAll('.q');
    if (q.length === 1) boton = q[0].querySelectorAll('.op')[e.key.toLowerCase().charCodeAt(0) - 97];
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') boton = raiz.querySelector(`[data-tecla="${e.key}"]`);
  if (boton && !boton.disabled) { e.preventDefault(); boton.click(); }
}
// Qué está aprobado, calculado siempre del historial (no se reescribe nada guardado).
// Subtema visto: lo demuestran los exámenes. Tema aprobado: todos sus subtemas vistos y no reprobado en el examen final.
// Un tema sin lecciones se aprueba con su examen (80 %).
async function cargaAprobados() {
  const hist = Object.entries(await A.store.all('sesiones')).filter(([k]) => k.startsWith('hist-')).map(([, v]) => v).sort((a, b) => a.fecha - b.fecha);
  A.aprobados = new Set(); A.reprobados = new Set();
  const marca = (k, ok) => { (ok ? A.aprobados : A.reprobados).add(k); (ok ? A.reprobados : A.aprobados).delete(k); };
  for (const v of hist) {
    if (v.temas) Object.entries(v.temas).forEach(([k, r]) => marca(k, r.aprobado));
    else if (examenDeTemaAprobado(v)) marca(v.tema.area + '|' + v.tema.tema, true);
  }
  A.vistos = subtemasVistos(hist, A.state.log, A.bank, A.lecciones);
  A.porRepasar = porRepasar(hist, A.state.log, A.bank, A.lecciones);
  for (const k of Object.keys(A.lecciones)) {
    const [area, t] = k.split('|'), filas = filasDeTema(area, t);
    if (!filas.length) continue;
    if (!A.reprobados.has(k) && filas.every((f) => visto(area, f.titulo))) A.aprobados.add(k); else A.aprobados.delete(k);
  }
  fijaAprobados(A.aprobados, A.reprobados);
}
const visto = (area, titulo) => !!(A.vistos && A.vistos.has(area + '|' + titulo));
const temaListo = (a, t) => nPreguntas(a, t) < TEMA_MIN || !!(A.aprobados && A.aprobados.has(a + '|' + t));
const imgSrc = (p) => (window.__IMAGES__ || {})[p] || p;
const pct = (x) => Math.round(x * 100) + ' %';
// ms negativo = te pasaste del tiempo de la sección: se muestra como «+mm:ss».
function fmtTime(ms) {
  const s = Math.ceil(Math.abs(ms) / 1000);
  return (ms < 0 ? '+' : '') + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
async function persist() { await A.store.put('intentos', 'state', A.state); }
const go = (hash) => { location.hash = hash; };
// Con hora, para que la sincronización sepa cuál fecha es la más reciente.
async function guardaFecha(v) { await A.store.put('config', 'fechaExamenTs', Date.now()); await A.store.put('config', 'fechaExamen', v); }
// El navegador avisa de un cambio en cada tecla del año (0002, 0020…): se guarda al pulsar «Guardar», no mientras escribes.
function campoFecha(valor, alGuardar) {
  const i = h('input', { 'aria-label': 'Fecha de tu examen', type: 'date', min: '2000-01-01', value: valor });
  return h('form', { class: 'fecha', onsubmit: async (e) => { e.preventDefault(); await guardaFecha(i.value); alGuardar(); } }, i, h('button', { class: 'btn alt chico' }, 'Guardar'));
}

const MAS = [['#/reportes', 'Preguntas reportadas', 'Las que marcaste como malas o confusas.'], ['#/cuenta', 'Mi cuenta', 'Tu sesión, tus estadísticas y tus ajustes.'], ['#/errores', 'Errores', 'Repasa lo que fallaste, con repetición espaciada.'], ['#/anki', 'Anki', 'Exporta tarjetas por tema, con teoría, tips, problemas y fórmulas.'],
  ['#/biblioteca', 'Biblioteca', 'Tus materiales y la guía, en texto.'], ['#/progreso', 'Exámenes y respaldo', 'Simulacros presentados y copia de seguridad.'], ['#/sync', 'Sincronizar', 'Une tu progreso entre el celular y la computadora.']];
// En el celular la barra trae hasta cuatro accesos a tu elección y «Más»; lo demás se abre desde «Más». La elección es de cada dispositivo.
// En este orden salen arriba, en tres grupos: estudiar, consultar y lo tuyo (los separadores están en styles.css).
const MENU = [['#/', 'Inicio', 'Tu preparación de hoy.'], ['#/aula', 'Estudiar', 'Plan, lecciones y práctica por tema.'], ['#/ruta', 'Mi ruta', 'Qué temas te faltan y en qué orden.'],
  ['#/practica', 'Práctica libre', 'Preguntas al azar o de tus fallos.'], ['#/simulacro', 'Simulacros', 'Exámenes completos o por sección.'],
  ['#/lectura', 'Lectura', 'Textos con sus preguntas.'], ['#/formulas', 'Fórmulas', 'Todas las fórmulas, por tema.'], ['#/videos', 'Videos', 'Videos de apoyo por tema.'],
  ['#/estadisticas', 'Estadísticas', 'Gráficas de tu avance.'], ['#/notas', 'Mis notas', 'Tus notas, dudas y subrayados.']];
const MENU_LS = 'exani-menu', MENU_BASE = ['#/', '#/aula', '#/ruta', '#/simulacro'], MENU_MAX = 4;
// En computadora la barra es fija y corta; lo demás se abre desde «Más».
const MENU_PC = ['#/', '#/aula', '#/ruta', '#/simulacro', '#/estadisticas'];
const diasPara = (fecha, ahora = Date.now()) => (fecha ? Math.ceil((new Date(fecha + 'T00:00:00').getTime() - ahora) / 86400000) : null);
function diasExamen() {
  const el = h('span', { class: 'dias' });
  A.store.get('config', 'fechaExamen').then((fecha) => {
    const n = diasPara(fecha);
    if (n === null || !(n >= 0)) return;
    el.title = n ? `Faltan ${plural(n, 'día', 'días')} para tu examen` : 'Tu examen es hoy';
    el.replaceChildren(n ? plural(n, 'día', 'días') : 'Hoy');
  });
  return el;
}
function miMenu() {
  try {
    const guardado = JSON.parse(localStorage.getItem(MENU_LS)), mio = MENU.map(([href]) => href).filter((href) => guardado.includes(href)).slice(0, MENU_MAX);
    return mio.length ? mio : MENU_BASE;
  } catch (e) { return MENU_BASE; }   // sin elección guardada o sin localStorage
}
function eligeMenu(lista, foco) {
  try { localStorage.setItem(MENU_LS, JSON.stringify(lista)); } catch (e) { return; }
  viewMas();
  const casilla = foco && document.querySelector && document.querySelector(`[data-menu="${foco}"]`);
  if (casilla) casilla.focus({ preventScroll: true });
}
function editorMenu() {
  const mio = miMenu();
  return h('details', { class: 'menu-movil solo-movil', open: A.menuAbierto ? true : null, ontoggle: (e) => { A.menuAbierto = e.target.open; } },
    h('summary', {}, 'Cambiar mi menú de abajo'),
    h('p', { class: 'muted' }, `Elige hasta ${MENU_MAX}; para agregar otro, quita uno primero. «Más» siempre está.`),
    MENU.map(([href, t]) => h('label', {}, h('input', { type: 'checkbox', 'data-menu': href, checked: mio.includes(href) ? true : null,
      disabled: (mio.includes(href) ? mio.length === 1 : mio.length >= MENU_MAX) ? true : null,
      onchange: (e) => eligeMenu(e.target.checked ? [...mio, href] : mio.filter((x) => x !== href), href) }), t)),
    h('button', { class: 'btn alt', onclick: () => eligeMenu(MENU_BASE) }, 'Volver al menú original'));
}
// Explicación larga: en el celular queda plegada; en pantalla ancha se ve siempre.
const ayuda = (titulo, ...cuerpo) => h('details', { class: 'ayuda', open: !(window.matchMedia && window.matchMedia('(max-width:720px)').matches) }, h('summary', {}, titulo), ...cuerpo);
// En computadora, estas opciones despliegan sus partes al pasar el cursor o al llegar con el teclado.
const submenus = () => ({
  '#/aula': BLOQUES.map(([, href, t]) => [href, t]),
  '#/simulacro': [['#/simulacro', 'Nuevo examen'], ['#/progreso', 'Exámenes presentados'], ['#/errores', 'Errores']],
  '#/estadisticas': [...PESTANAS_EST.map(([k, t]) => ['#/estadisticas/' + k, t]), ['#/estadisticas/colmex', 'Meta COLMEX']],
  '#/mas': [...MENU.filter(([href]) => !MENU_PC.includes(href)), ...MAS],
});
// «Más» abre su lista en pantalla ancha; las demás llevan a su página. Se suelta el foco para que la lista no se quede abierta.
function eligeOpcion(e, href) {
  if (href === '#/mas' && window.matchMedia && window.matchMedia('(min-width:721px)').matches) { e.preventDefault(); e.currentTarget.focus(); }
  else e.currentTarget.blur();
}
function nav(active) {
  const mio = miMenu(), items = [...MENU, ['#/mas', 'Más']];
  const enMas = active === '#/mas' || MAS.some(([href]) => href === active);   // Errores, Anki, Biblioteca y Progreso cuelgan de «Más»
  const enMenu = MENU.some(([x]) => x === active);
  const sub = submenus(), suelta = (e) => e.currentTarget.blur();
  return h('nav', {},
    items.map(([href, t]) => {
      const opcion = h('a', { href, class: [(href === '#/mas' ? enMas : active === href) ? 'on' : '',
      href === '#/mas' || mio.includes(href) ? '' : 'solo-pc', href === '#/mas' || MENU_PC.includes(href) ? '' : 'solo-cel',
      href === '#/mas' && enMenu && !mio.includes(active) ? 'on-movil' : '', href === '#/mas' && enMenu && !MENU_PC.includes(active) ? 'on-pc' : ''].filter(Boolean).join(' ') }, t);
      if (!sub[href]) return opcion;
      opcion.addEventListener('click', (e) => eligeOpcion(e, href));
      return h('div', { class: 'menu-grupo' }, opcion, h('div', { class: 'menu-lista' }, sub[href].map(([x, texto]) => h('a', { class: 'sub-a', href: x, onclick: suelta }, texto))));
    }));
}
function viewMas() {
  const mio = miMenu();
  page('#/mas', h('h1', { class: 'titulo-nav' }, 'Más herramientas'),
    editorMenu(),
    h('div', { class: 'masgrid' }, MENU.filter(([href]) => !mio.includes(href) || !MENU_PC.includes(href)).map(([href, t, d]) => h('a', { href,
      class: ['mascard', mio.includes(href) ? 'solo-pc' : '', MENU_PC.includes(href) ? 'solo-movil' : ''].filter(Boolean).join(' ') }, h('b', {}, t), h('span', {}, d))),
      MAS.map(([href, t, d]) => h('a', { class: 'mascard', href }, h('b', {}, t), h('span', {}, d)))));
}
const sinAcentos = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const BUSCA_MAX = 20;
// En el menú de arriba de todas las pantallas. Busca temas y subtemas, sin importar acentos ni mayúsculas, y lleva a su lección.
// Las filas se arman al escribir: el menú se redibuja en cada pantalla.
function buscadorTemas() {
  let filas = null;
  const arma = () => temasDeRuta().flatMap(([a, t]) => [
    { titulo: t, donde: AREA_NOMBRE[a], enlace: enlaceTema(a, t), extra: AREA_NOMBRE[a] },
    ...filasDeTema(a, t).map((f) => ({ titulo: f.titulo, donde: `${AREA_NOMBRE[a]} · ${t}`, enlace: `${enlaceTema(a, t)}/${encodeURIComponent(f.titulo)}`, extra: f.objetivo || '' }))]);
  const lista = h('ul', { class: 'resultados' }), aviso = h('p', { class: 'muted', role: 'status' });
  const busca = (e) => {
    filas = filas || arma();
    const palabras = sinAcentos(e.target.value).split(/\s+/).filter(Boolean);
    const tiene = (texto) => palabras.every((p) => sinAcentos(texto).includes(p));
    // Primero lo que coincide en el nombre; después lo que solo coincide en la materia o el objetivo.
    const halladas = !palabras.length ? [] : filas.filter((f) => tiene(`${f.titulo} ${f.extra}`)).sort((a, b) => tiene(b.titulo) - tiene(a.titulo));
    lista.replaceChildren(...halladas.slice(0, BUSCA_MAX).map((f) => h('li', {}, h('a', { href: f.enlace, tabindex: '0', onclick: (ev) => ev.currentTarget.blur() }, f.titulo, h('small', {}, f.donde)))));
    aviso.replaceChildren(!palabras.length ? '' : !halladas.length ? 'Ningún tema coincide.'
      : halladas.length > BUSCA_MAX ? `Se muestran ${BUSCA_MAX} de ${halladas.length}: escribe algo más.` : '');
  };
  return h('div', { class: 'buscador', role: 'search' },
    h('input', { type: 'search', class: 'busca-formula', placeholder: 'Buscar…', 'aria-label': 'Buscar tema o subtema', oninput: busca }),
    h('div', { class: 'hallazgos' }, lista, aviso));
}

function page(active, ...body) {
  siguePantalla();
  mount(h('header', { class: 'barra' }, h('b', {}, 'Estudia Exani III'), nav(active), h('div', { class: 'barra-fin' }, diasExamen(), buscadorTemas())), A.aviso ? h('div', { class: 'aviso' }, A.aviso) : null, h('main', {}, ...body));
}

// Lección donde repasar una pregunta: la etiquetada (q.leccion) o, si no, el tema oficial si tiene lección.
function ubicarLeccion(q) {
  if (q.leccion) {
    for (const [k, v] of Object.entries(A.lecciones)) {
      if (k.startsWith(q.area + '|') && (v.profundizacion || []).some((p) => p.titulo === q.leccion)) return { tema: k.slice(q.area.length + 1), titulo: q.leccion, etiqueta: 'Repasa la lección: ' + q.leccion };
    }
  }
  return A.lecciones[q.area + '|' + q.tema] ? { tema: q.tema, titulo: null, etiqueta: 'Repasa el tema: ' + q.tema } : null;
}
function enlaceLeccion(q) {
  const u = ubicarLeccion(q);
  return u ? h('div', { class: 'repasa' }, h('a', { class: 'btn alt', href: `#/aula/aprender/${q.area}/${encodeURIComponent(u.tema)}` + (u.titulo ? '/' + encodeURIComponent(u.titulo) : '') }, u.etiqueta)) : null;
}

// Mazo para Anki de un fallo: la pregunta fallada y otras del mismo tema (primero de su lección), hasta 5.
// Las que dependen de un dibujo sin descripción se saltan: la tarjeta es solo texto.
function mazoDeFallo(q) {
  const sirve = (p) => p.figura || !figuraSvg(p.id);
  const otras = sample(A.bank.filter((p) => p.id !== q.id && p.area === q.area && p.tema === q.tema && sirve(p)), Infinity)
    .sort((a, b) => (b.leccion === q.leccion) - (a.leccion === q.leccion));
  // Temas con menos de 5: se completa con la misma área (primero su subárea).
  const relleno = sample(A.bank.filter((p) => p.area === q.area && p.tema !== q.tema && sirve(p)), Infinity)
    .sort((a, b) => (b.subarea === q.subarea) - (a.subarea === q.subarea));
  return [q, ...otras, ...relleno].filter(sirve).slice(0, 5).map(tarjetaDePregunta);
}
function tarjetaDePregunta(p) {
  return {
    area: p.area, tema: p.tema, dificultad: p.dificultad, origen: p.origen, explicacion: p.explicacion, tags: ['Repaso_de_fallos'],
    frente: [ORIGEN_ETIQUETA[p.origen], p.contexto, p.figura && 'Figura: ' + p.figura, p.enunciado,
      Object.keys(p.opciones).sort().map((l) => l + ') ' + p.opciones[l]).join('\n')].filter(Boolean).join('\n\n'),
    reverso: p.clave + ') ' + p.opciones[p.clave],
  };
}
// Tras fallar: el video del tema y el mazo para repasarlo.
function videosDeFallo(q) {
  const u = ubicarLeccion(q);
  const delTema = videosDe(q.area, u ? u.tema : q.tema, { titulo: u && u.titulo });
  // Preguntas de práctica mixta: no tienen un tema propio, se ofrece el video general del área.
  return delTema.length ? delTema : (A.videos || []).filter((v) => v.area === q.area && !v.tema);
}
function repasoDeFallo(q) {
  const nombre = q.tema.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, '_');
  return h('div', {}, cajaVideos(videosDeFallo(q), true),
    h('button', { class: 'btn alt', onclick: () => descargaAnki(toAnkiTxt(mazoDeFallo(q), { incluirExplicacion: true }), 'repaso_' + nombre + '.txt') }, 'Mazo para Anki de este tema (hasta 5)'));
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
// Texto con fracciones y exponentes dibujados como notación (solo en matemáticas).
const mate = (texto, area) => area !== 'matematico' ? texto : partesMate(texto).map((p) => typeof p === 'string' ? p
  : p.sup !== undefined ? h('sup', {}, p.sup) : h('span', { class: 'frac' }, h('span', {}, p.num), h('span', { class: 'den' }, p.den)));

// Vista de una pregunta. opts: {seleccion, revelar, onSelect}
function cajaFigura(q) {
  const svg = figuraSvg(q.id), texto = q.figura ? [h('b', {}, 'Figura: '), q.figura] : null;   // sin texto: el enunciado ya da los datos
  if (!svg) return h('div', { class: 'figura' }, texto);
  const dibujo = h('div', { class: 'dibujada' });
  dibujo.innerHTML = svg;   // SVG fijo de figuras.js, nunca texto del usuario
  return h('div', { class: 'figura' }, dibujo, texto ? h('p', {}, texto) : null);
}
function questionView(q, { seleccion, revelar, onSelect, sinTexto } = {}) {
  const letras = Object.keys(q.opciones).sort();
  return h('section', { class: 'q', 'data-marca': 'preg|' + q.id, 'data-titulo': 'Pregunta de ' + q.tema },
    h('div', { class: 'meta' }, h('span', { class: 'badge ' + q.origen }, ORIGEN_ETIQUETA[q.origen]),
      ' ', AREA_NOMBRE[q.area] || q.area, ' · ', q.tema),
    q.contexto && !sinTexto ? h('details', { open: true }, h('summary', {}, 'Texto / pasaje'),
      h('pre', { class: 'ctx' }, q.contexto)) : null,
    q.figura || figuraSvg(q.id) ? cajaFigura(q) : null,
    q.imagen ? h('img', { class: 'qimg', src: imgSrc(q.imagen), alt: 'Imagen de la pregunta' }) : null,
    h('p', { class: 'enun' }, mate(q.enunciado, q.area)),
    h('div', { class: 'ops' }, letras.map((l) => {
      let cls = 'op';
      if (revelar) cls += l === q.clave ? ' ok' : l === seleccion ? ' mal' : '';
      else if (l === seleccion) cls += ' sel';
      return h('button', { class: cls, disabled: revelar ? true : null, onclick: () => onSelect && onSelect(l) },
        h('b', {}, l + ') '), mate(q.opciones[l], q.area));
    })),
    revelar ? h('div', { class: 'expl' }, h('b', {}, seleccion === q.clave ? 'Correcto. ' : `La correcta es ${q.clave}. `),
      /^Sin explicación/.test(q.explicacion || '') ? 'Esta pregunta no trae explicación en su fuente.' : q.explicacion,
      enlaceLeccion(q), seleccion === q.clave ? null : repasoDeFallo(q), h('div', { class: 'fuente' }, 'Fuente: ' + q.fuente)) : null,
    cajaReporte(q));
}

// Videos de apoyo: enlaces externos (sin reproductor incrustado). Verlos no cambia el dominio.
function cajaVideos(videos, abierto) {
  return videos.length ? h('details', { class: 'fuentes', open: abierto ? true : null }, h('summary', {}, '¿Te cuesta? Video de apoyo'),
    videos.map((v) => h('p', {}, h('a', { href: 'https://www.youtube.com/watch?v=' + v.id + (v.t ? `&t=${v.t}s` : ''), target: '_blank', rel: 'noopener noreferrer' }, v.titulo), h('small', { class: 'muted' }, ` · ${v.canal} (YouTube)`))),
    h('p', { class: 'muted' }, 'Video externo · no oficial. Necesita internet.')) : null;
}
// El de la lección; si no tiene, el general del tema (en el resumen del tema, hasta 2 de cualquiera).
function videosDe(area, tema, leccion) {
  const delTema = (A.videos || []).filter((v) => v.area === area && v.tema === tema), propios = delTema.filter((v) => v.leccion === leccion.titulo);
  return (propios.length ? propios : leccion.prof ? delTema.filter((v) => !v.leccion) : delTema).filter((v, i, l) => l.findIndex((o) => o.id === v.id && o.t === v.t) === i).slice(0, propios.length ? 4 : 2);
}

