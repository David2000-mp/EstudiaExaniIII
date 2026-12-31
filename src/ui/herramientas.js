// Herramientas de estudio flotantes: subrayar, notas, dudas, calculadora y reloj. Menú con clic derecho; botón y panel se arrastran.
const hayDom = () => !!(document.body && document.querySelector && document.createTreeWalker);
const zonaNotas = () => {
  const z = document.querySelector('#app [data-marca]');
  return z ? { clave: z.getAttribute('data-marca'), titulo: z.getAttribute('data-titulo') } : { clave: 'general', titulo: 'Notas generales' };
};

// Solo se enlaza a pantallas de la app: un respaldo o la nube podrían traer «javascript:…».
const enPantalla = (v) => String(v.ruta || '').startsWith('#/');
const tituloApunte = (v) => (enPantalla(v) ? h('a', { href: v.ruta }, v.titulo) : h('b', {}, v.titulo));

async function guardaApunte(clave, titulo, cambio) {
  const previo = (A.apuntes || {})[clave] || { nota: '', marcas: [] };
  A.apuntes = { ...A.apuntes, [clave]: { ...previo, ...cambio, titulo, ruta: clave === 'general' ? '' : (location.hash || '#/'), ts: Date.now() } };
  await A.store.put('config', 'apuntes', A.apuntes);
}

function textosDe(zona) {
  const w = document.createTreeWalker(zona, 4), nodos = [];   // 4 = solo texto
  while (w.nextNode()) nodos.push(w.currentNode);
  return nodos;
}
// Pinta la aparición número m.n de m.t, aunque cruce negritas o varios párrafos.
function pintaMarca(zona, m, indice) {
  const nodos = textosDe(zona), todo = nodos.map((x) => x.data).join('');
  let ini = -1;
  for (let k = 0; k <= m.n; k++) { ini = todo.indexOf(m.t, ini + 1); if (ini < 0) return; }
  const fin = ini + m.t.length;
  let pos = 0;
  for (const nodo of nodos) {
    const a = Math.max(ini - pos, 0), b = Math.min(fin - pos, nodo.data.length);
    pos += nodo.data.length;
    if (a >= b) continue;
    const parte = a ? nodo.splitText(a) : nodo;
    if (b - a < parte.data.length) parte.splitText(b - a);
    const marca = h('mark', { class: m.tipo || '', title: m.c || 'Toca para ver opciones', onclick: (ev) => { ev.stopPropagation(); ev.preventDefault(); menuMarca(zona, indice, ev.clientX, ev.clientY); } });
    parte.replaceWith(marca);
    marca.appendChild(parte);
  }
}
function aplicaMarcas() {
  if (!hayDom()) return;
  for (const zona of document.querySelectorAll('#app [data-marca]')) {
    zona.querySelectorAll('mark').forEach((m) => m.replaceWith(...m.childNodes));
    zona.normalize();
    (((A.apuntes || {})[zona.getAttribute('data-marca')] || {}).marcas || []).forEach((m, i) => pintaMarca(zona, m, i));
  }
}
async function quitaMarca(clave, indice) {
  const a = A.apuntes[clave];
  await guardaApunte(clave, a.titulo, { marcas: a.marcas.filter((_, i) => i !== indice) });
  aplicaMarcas();
}

// El texto seleccionado dentro de una zona subrayable, o null.
function seleccionado() {
  const s = window.getSelection && window.getSelection();
  if (!s || !s.rangeCount || s.isCollapsed) return null;
  const r = s.getRangeAt(0), nodo = r.commonAncestorContainer, el = nodo.nodeType === 1 ? nodo : nodo.parentElement;
  const zona = el && el.closest('#app [data-marca]');
  const t = r.toString();
  if (!zona || !t.trim() || t.length > 600) return null;
  const antes = document.createRange();
  antes.setStart(zona, 0); antes.setEnd(r.startContainer, r.startOffset);
  const previo = antes.toString();
  let n = 0;
  for (let k = previo.indexOf(t); k >= 0; k = previo.indexOf(t, k + 1)) n++;
  return { zona, marca: { t, n } };
}
// tipo: '' (subrayado), 'nota' o 'duda'. Sin selección, la nota o duda queda en la pantalla actual.
async function marca(s, tipo) {
  let c = '';
  if (tipo) {
    c = (window.prompt(tipo === 'duda' ? '¿Cuál es tu duda?' : 'Tu anotación:') || '').trim();
    if (!c) return;
  }
  const zona = s && s.zona;
  const { clave, titulo } = zona ? { clave: zona.getAttribute('data-marca'), titulo: zona.getAttribute('data-titulo') } : zonaNotas();
  const marcas = ((A.apuntes || {})[clave] || {}).marcas || [];
  if (window.getSelection) window.getSelection().removeAllRanges();
  await guardaApunte(clave, titulo, { marcas: [...marcas, { ...(s ? s.marca : { t: '', n: 0 }), ...(tipo ? { tipo, c } : {}) }] });
  aplicaMarcas();
  if (HERR.abierto) pintaPanel();
}

function cierraMenu() { if (HERR.menu) HERR.menu.hidden = true; }
function abreMenu(x, y, titulo, opciones) {
  const m = HERR.menu;
  m.replaceChildren(titulo ? h('p', {}, titulo) : '', ...opciones.map(([texto, accion]) => h('button', { role: 'menuitem', onclick: () => { cierraMenu(); accion(); } }, texto)));
  m.hidden = false;
  coloca(m, x, y);
  const primero = m.querySelector('button');
  if (primero) primero.focus({ preventScroll: true });
}
function menuSeleccion(x, y) {
  const s = seleccionado(), texto = String((window.getSelection && window.getSelection()) || '');
  abreMenu(x, y, '', [
    ...(s ? [['Subrayar', () => marca(s, '')], ['Anotar en el texto', () => marca(s, 'nota')], ['Marcar como duda', () => marca(s, 'duda')]]
      : [['Anotar en esta pantalla', () => marca(null, 'nota')], ['Anotar una duda', () => marca(null, 'duda')]]),
    ...(texto && navigator.clipboard ? [['Copiar', () => navigator.clipboard.writeText(texto)]] : []),
    ['Calculadora', () => abrePestana(0)], ['Mis notas', () => abrePestana(1)], ['Mis dudas', () => abrePestana(2)],
  ]);
}
function menuMarca(zona, indice, x, y) {
  const clave = zona.getAttribute('data-marca'), m = A.apuntes[clave].marcas[indice];
  abreMenu(x, y, m.c || '', [['Quitar', () => quitaMarca(clave, indice)]]);
}

// Mantiene un elemento flotante dentro de la pantalla.
function coloca(el, x, y) {
  el.style.left = Math.max(4, Math.min(x, window.innerWidth - el.offsetWidth - 4)) + 'px';
  el.style.top = Math.max(4, Math.min(y, window.innerHeight - el.offsetHeight - 4)) + 'px';
  el.style.right = el.style.bottom = 'auto';
}
// Arrastre con ratón o dedo (y flechas del teclado). La posición se recuerda en este dispositivo.
function arrastrable(asa, el, llave, solo) {
  let origen = null, movido = false;
  const mueve = (x, y) => coloca(el, x, y);
  const guarda = () => { try { localStorage.setItem(llave, JSON.stringify([el.offsetLeft, el.offsetTop])); } catch (err) { /* sin almacenamiento: no se recuerda */ } };
  asa.addEventListener('pointerdown', (ev) => {
    movido = false;
    const boton = ev.target.closest('button');
    if (ev.button || (boton && boton !== asa) || (solo && (esChico() || !ev.target.closest(solo)))) return;
    origen = [ev.clientX, ev.clientY, el.offsetLeft, el.offsetTop];
    asa.setPointerCapture(ev.pointerId);
  });
  asa.addEventListener('pointermove', (ev) => {
    if (!origen) return;
    const dx = ev.clientX - origen[0], dy = ev.clientY - origen[1];
    if (!movido && Math.hypot(dx, dy) < 6) return;
    movido = true;
    mueve(origen[2] + dx, origen[3] + dy);
  });
  const suelta = () => { if (origen && movido) guarda(); origen = null; };
  asa.addEventListener('pointerup', suelta);
  asa.addEventListener('pointercancel', suelta);
  asa.addEventListener('click', (ev) => { if (movido) { ev.stopImmediatePropagation(); movido = false; } }, true);
  asa.addEventListener('keydown', (ev) => {
    const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[ev.key];
    if (d && ev.target === asa) { ev.preventDefault(); mueve(el.offsetLeft + d[0], el.offsetTop + d[1]); guarda(); }
  });
}
const esChico = () => window.innerWidth <= 720;
const posicion = (llave) => { try { return JSON.parse(localStorage.getItem(llave)); } catch (err) { return null; } };

const TECLAS = ['7', '8', '9', '÷', '⌫', '4', '5', '6', '×', 'C', '1', '2', '3', '−', '(', '0', '.', '%', '+', ')', '^', '√(', '='];
const TECLAS_FUNCION = ['sin(', 'cos(', 'tan(', 'π', 'ln(', 'log(', 'e', '!'];
const NOMBRE_TECLA = { '⌫': 'Borrar un carácter', C: 'Borrar todo', '=': 'Calcular' };
function pestanaCalculadora() {
  // inputmode none: en el celular se escribe con estas teclas, sin que el teclado del sistema tape la pantalla.
  const pantalla = h('input', { type: 'text', 'aria-label': 'Operación', autocomplete: 'off', inputmode: 'none' });
  pantalla.value = A.calc || '';   // como propiedad deja el cursor al final
  const salida = h('output', { 'aria-live': 'polite' });
  const vista = () => {   // resultado mientras escribes; con la cuenta a medias no se muestra nada
    A.calc = pantalla.value; HERR.resultado = null; salida.className = 'previa';
    try { const r = calcula(pantalla.value); salida.textContent = String(r) === pantalla.value ? '' : '= ' + r; } catch (e) { salida.textContent = ''; }
  };
  const igual = () => {
    salida.className = '';
    try { HERR.resultado = calcula(pantalla.value); salida.textContent = '= ' + HERR.resultado; } catch (e) { HERR.resultado = null; salida.textContent = 'Revisa la operación'; }
  };
  const pon = (texto, cursor) => { pantalla.value = texto; pantalla.setSelectionRange(cursor, cursor); vista(); };
  const escribe = (t) => { const r = teclea(pantalla.value, pantalla.selectionStart, pantalla.selectionEnd, t, HERR.resultado); pon(r.texto, r.cursor); };
  const atras = () => {
    const a = pantalla.selectionStart, b = pantalla.selectionEnd, ini = a === b ? Math.max(0, a - 1) : a;
    pon(pantalla.value.slice(0, ini) + pantalla.value.slice(b), ini);
  };
  pantalla.addEventListener('input', vista);
  pantalla.addEventListener('pointerdown', () => { HERR.resultado = null; });   // si tocas la cuenta es para corregirla
  pantalla.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); igual(); }
    else if (HERR.resultado != null && e.key.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); escribe(e.key); }
    else if (/^(Arrow|Home|End|Backspace|Delete)/.test(e.key)) HERR.resultado = null;
  });
  if (HERR.resultado != null) igual(); else vista();
  const tecla = (t) => h('button', { class: t === '=' ? 'igual' : '', 'aria-label': NOMBRE_TECLA[t],
    onclick: () => (t === '=' ? igual() : t === '⌫' ? atras() : t === 'C' ? pon('', 0) : escribe(t)) }, t.length > 1 ? t.replace('(', '') : t);
  return h('div', { class: 'calc' }, pantalla, salida,
    h('div', { class: 'teclas' }, TECLAS.map(tecla)),
    h('details', { open: HERR.funciones ?? !esChico(), ontoggle: (e) => { HERR.funciones = e.target.open; acomoda(); } }, h('summary', {}, 'Funciones'),
      h('div', { class: 'teclas funciones' }, TECLAS_FUNCION.map(tecla)), h('p', { class: 'muted' }, 'Ángulos en grados.')),
    h('p', { class: 'muted' }, 'En el examen real podrías no tener calculadora.'));
}

// Lienzo de 600×800 puntos. Cada trazo es [color, x, y, x, y…]; el color 'b' borra.
const COLORES = [['n', '#111827', 'Negro'], ['a', '#1d4ed8', 'Azul'], ['r', '#dc2626', 'Rojo'], ['b', '#000', 'Borrador']];
let conPluma = false;   // si hay lápiz, se ignora la palma y el dedo
function pintaTrazos(ctx, trazos) {
  ctx.clearRect(0, 0, 600, 800);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [c, ...p] of trazos) {
    ctx.globalCompositeOperation = c === 'b' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = (COLORES.find((x) => x[0] === c) || COLORES[0])[1];
    ctx.lineWidth = c === 'b' ? 28 : 3;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.stroke();
  }
}
function lienzo(z) {
  let trazos = ((A.apuntes || {})[z.clave] || {}).trazos || [], actual = null;
  const aviso = h('p', { class: 'muted', role: 'status' });
  const c = h('canvas', { width: 600, height: 800, 'aria-label': 'Dibujo: ' + z.titulo, oncontextmenu: (ev) => ev.preventDefault() });
  const ctx = c.getContext('2d');
  const pinta = () => pintaTrazos(ctx, actual ? [...trazos, actual] : trazos);
  const guarda = () => guardaApunte(z.clave, z.titulo, { trazos });
  const punto = (ev) => { const r = c.getBoundingClientRect(); return [Math.round((ev.clientX - r.left) * 600 / r.width), Math.round((ev.clientY - r.top) * 800 / r.height)]; };
  c.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'pen') conPluma = true;
    if (ev.button > 0 || (conPluma && ev.pointerType === 'touch')) return;
    if (HERR.color !== 'b' && !cabeDibujo(A.apuntes)) { aviso.textContent = 'Ya no caben más dibujos. Borra alguno para seguir.'; return; }
    ev.preventDefault();
    c.setPointerCapture(ev.pointerId);
    actual = [HERR.color, ...punto(ev)];
    pinta();
  });
  c.addEventListener('pointermove', (ev) => {
    if (!actual || (conPluma && ev.pointerType === 'touch')) return;
    const [x, y] = punto(ev), n = actual.length;
    if (Math.hypot(x - actual[n - 2], y - actual[n - 1]) < 3) return;
    actual.push(x, y);
    pinta();
  });
  const termina = () => { if (!actual) return; trazos = [...trazos, actual]; actual = null; guarda(); };
  c.addEventListener('pointerup', termina);
  c.addEventListener('pointercancel', termina);
  pinta();
  const colores = h('div', { class: 'row colores' }, COLORES.map(([k, , nombre]) => h('button', { class: 'btn chico' + (k === HERR.color ? '' : ' alt'), 'aria-pressed': String(k === HERR.color), onclick: () => { HERR.color = k; pintaPanel(); } }, nombre)));
  return h('div', { class: 'dibujo' }, colores, c,
    h('div', { class: 'row' }, h('button', { class: 'btn alt chico', onclick: () => { trazos = trazos.slice(0, -1); guarda(); pinta(); } }, 'Deshacer'),
      h('button', { class: 'btn alt chico', onclick: () => { if (trazos.length && confirm('¿Borrar todo el dibujo?')) { trazos = []; guarda(); pinta(); aviso.textContent = ''; } } }, 'Borrar todo')),
    aviso);
}
function miniatura(trazos) {
  const c = h('canvas', { width: 600, height: 800, class: 'mini', 'aria-label': 'Dibujo guardado' });
  pintaTrazos(c.getContext('2d'), trazos);
  return c;
}

function pestanaNotas() {
  const z = zonaNotas(), actual = (A.apuntes || {})[z.clave] || {};
  HERR.zona = z.clave;
  const area = h('textarea', { rows: 5, maxlength: 4000, 'aria-label': 'Nota: ' + z.titulo, placeholder: 'Escribe tu nota…', oninput: (e) => { guardaApunte(z.clave, z.titulo, { nota: e.target.value }); } });
  area.value = actual.nota || '';
  const otras = Object.entries(A.apuntes || {}).filter(([k, v]) => k !== z.clave && (v.nota || (v.trazos || []).length) || (v.marcas || []).some((m) => m.tipo !== 'duda')).sort((a, b) => b[1].ts - a[1].ts);
  const modo = (dibujar, texto) => h('button', { class: 'btn chico' + (!!HERR.dibujar === dibujar ? '' : ' alt'), 'aria-pressed': String(!!HERR.dibujar === dibujar), onclick: () => { HERR.dibujar = dibujar; pintaPanel(); } }, texto);
  return h('div', {}, h('b', {}, z.titulo),
    h('div', { class: 'row' }, modo(false, 'Escribir'), modo(true, 'Dibujar'), h('button', { class: 'btn alt chico', 'aria-pressed': String(!!HERR.grande), onclick: () => { HERR.grande = !HERR.grande; pintaPanel(); } }, HERR.grande ? 'Reducir' : 'Ampliar')),
    HERR.dibujar ? lienzo(z) : area,
    h('p', { class: 'muted' }, 'Se guarda solo. Para subrayar o anotar, selecciona texto y usa el clic derecho (en el celular, el botón «Opciones»).'),
    otras.length ? h('details', {}, h('summary', {}, `Mis otros apuntes (${otras.length})`), otras.map(([, v]) => h('div', { class: 'apunte' },
      tituloApunte(v),
      v.nota ? h('p', {}, v.nota) : null, (v.trazos || []).length ? miniatura(v.trazos) : null, (v.marcas || []).filter((m) => m.tipo !== 'duda').map((m) => h('blockquote', {}, m.t, m.c ? h('p', {}, m.c) : null))))) : null);
}

// Sección «Mis notas» (en «Más»): todo lo que has anotado, subrayado, dudado o dibujado, lo más reciente primero.
function viewNotas() {
  const hay = Object.entries(A.apuntes || {}).filter(([, v]) => v.nota || (v.marcas || []).length || (v.trazos || []).length)
    .sort((a, b) => b[1].ts - a[1].ts);
  const tarjeta = ([clave, v]) => {
    const q = clave.startsWith('preg|') && A.bank.find((x) => x.id === clave.slice(5));
    const marcas = v.marcas || [], subrayados = marcas.filter((m) => !m.tipo), conTipo = (t) => marcas.filter((m) => m.tipo === t);
    const bloque = (titulo, lista) => lista.length ? [h('h3', {}, titulo), lista.map((m) => h('blockquote', {}, m.t || 'Sobre esta pantalla', m.c ? h('p', {}, m.c) : null))] : null;
    return h('section', { class: 'apunte' }, h('h2', {}, v.titulo || 'Notas generales'),
      q ? h('p', { class: 'muted' }, q.enunciado.slice(0, 160)) : null,
      v.nota ? [h('h3', {}, 'Nota'), h('p', { class: 'leccion' }, v.nota)] : null,
      bloque('Subrayados', subrayados), bloque('Anotaciones', conTipo('nota')), bloque('Dudas', conTipo('duda')),
      (v.trazos || []).length ? [h('h3', {}, 'Dibujo'), miniatura(v.trazos)] : null,
      enPantalla(v) ? h('a', { class: 'btn alt chico', href: v.ruta }, 'Ir a esa pantalla') : null);
  };
  page('#/notas', h('h1', {}, 'Mis notas'),
    h('p', { class: 'muted' }, 'Tus notas, subrayados, anotaciones, dudas y dibujos. Se crean con «Herramientas» o seleccionando texto.'),
    hay.length ? hay.map(tarjeta) : h('p', {}, 'Todavía no tienes apuntes. Selecciona un texto de una lección o pregunta para subrayarlo.'));
}

// Reloj: cuenta regresiva, o ciclo Pomodoro (25 de estudio y 5 de descanso; cada 4 pomodoros, uno de 15).
const FASES_RELOJ = { estudio: [25, 'Estudio'], corto: [5, 'Descanso corto'], largo: [15, 'Descanso largo'] };
// shortcut: el reloj vive en memoria y al recargar la página vuelve a cero; guardarlo si se pide.
const reloj = { fin: 0, resto: 25 * 60000, id: null, pomodoro: false, fase: 'estudio', hechos: 0 };
const queda = () => (reloj.fin ? Math.max(0, reloj.fin - Date.now()) : reloj.resto);
const textoReloj = () => (queda() ? fmtTime(queda()) : '¡Tiempo!');
const textoFase = () => (reloj.pomodoro ? `${FASES_RELOJ[reloj.fase][1]} · pomodoros terminados: ${reloj.hechos}` : '');
function pintaReloj() {
  if (!HERR.caja) return;
  const abrir = HERR.caja.children[1], panel = HERR.caja.children[2];
  abrir.querySelector('.icono').textContent = reloj.fin ? textoReloj() : '';   // el lápiz y el reloj los dibuja el CSS
  const pon = (sel, texto) => { const el = panel.querySelector(sel); if (el) el.textContent = texto; };
  pon('.reloj', textoReloj()); pon('.fase', textoFase()); pon('.pest-reloj', reloj.fin ? textoReloj() : 'Reloj');
}
function ponReloj(min) { reloj.fin = 0; reloj.resto = min * 60000; clearInterval(reloj.id); pintaReloj(); }
function pomodoro(si) { reloj.pomodoro = si; reloj.fase = 'estudio'; reloj.hechos = 0; ponReloj(25); }
function arrancaOPausa() {
  if (reloj.fin) { reloj.resto = queda(); reloj.fin = 0; } else reloj.fin = Date.now() + (reloj.resto || 25 * 60000);
  clearInterval(reloj.id); if (reloj.fin) reloj.id = setInterval(tic, 500);
  pintaReloj();
}
function tic() {
  if (reloj.fin && !queda()) {
    if (reloj.pomodoro) {   // la siguiente fase arranca sola
      if (reloj.fase === 'estudio') { reloj.hechos += 1; reloj.fase = reloj.hechos % 4 ? 'corto' : 'largo'; } else reloj.fase = 'estudio';
      reloj.resto = FASES_RELOJ[reloj.fase][0] * 60000; reloj.fin = Date.now() + reloj.resto;
    } else { reloj.fin = 0; reloj.resto = 0; clearInterval(reloj.id); }
    if (HERR.caja) abrePestana(3);   // avisa sin sonido: abre el panel en el reloj
  }
  pintaReloj();
}
function pestanaReloj() {
  const boton = (texto, accion, clase = 'btn alt chico') => h('button', { class: clase, onclick: accion }, texto);
  return h('div', {}, h('div', { class: 'reloj', role: 'timer' }, textoReloj()),
    h('p', { class: 'fase', role: 'status' }, textoFase()),
    h('label', { class: 'pomodoro' }, h('input', { type: 'checkbox', checked: reloj.pomodoro, onchange: (e) => { pomodoro(e.target.checked); pintaPanel(); } }),
      ' Pomodoro: 25 de estudio y 5 de descanso; cada 4, uno de 15'),
    h('div', { class: 'row' }, boton('Iniciar o pausar', arrancaOPausa, 'btn chico'),
      reloj.pomodoro ? boton('Reiniciar', () => { pomodoro(true); pintaPanel(); }) : [boton('Estudio 25 min', () => ponReloj(25)), boton('Descanso 5 min', () => ponReloj(5))]),
    h('p', { class: 'muted' }, 'Sigue contando aunque cierres este panel. Al terminar se abre solo, sin sonido.'));
}

function pestanaDudas() {
  const dudas = Object.entries(A.apuntes || {}).flatMap(([clave, v]) => (v.marcas || []).map((m, i) => ({ clave, v, m, i })).filter((d) => d.m.tipo === 'duda'));
  return h('div', {}, h('button', { class: 'btn chico', onclick: () => marca(null, 'duda') }, 'Anotar una duda'),
    dudas.length ? dudas.map(({ clave, v, m, i }) => h('div', { class: 'apunte' },
      tituloApunte(v), m.t ? h('blockquote', {}, m.t) : null, h('p', {}, m.c),
      h('button', { class: 'btn alt chico', onclick: async () => { await quitaMarca(clave, i); pintaPanel(); } }, 'Resuelta')))
      : h('p', { class: 'muted' }, 'No tienes dudas pendientes.'));
}

const PESTANAS = [['Calculadora', pestanaCalculadora], ['Notas', pestanaNotas], ['Dudas', pestanaDudas], ['Reloj', pestanaReloj]];
const HERR = { abierto: false, pestana: 0, caja: null, menu: null, color: 'n', dibujar: false, grande: false, resultado: null, funciones: null };
function abrePestana(i) { HERR.abierto = true; HERR.pestana = i; pintaPanel(); }
function acomoda() {
  const abrir = HERR.caja.children[1], panel = HERR.caja.children[2];
  // Un botón arrastrado en una pantalla grande no debe quedar fuera al achicarse (oculto no se puede medir).
  if (abrir.style.left && abrir.offsetWidth) coloca(abrir, abrir.offsetLeft, abrir.offsetTop);
  if (esChico()) {   // la posición la da el CSS
    panel.style.left = panel.style.top = panel.style.right = panel.style.bottom = '';
    document.body.style.paddingBottom = HERR.abierto ? panel.offsetHeight + 'px' : '';
    return;
  }
  document.body.style.paddingBottom = '';
  if (!HERR.abierto) return;
  const p = posicion('herr-panel') || [abrir.offsetLeft + abrir.offsetWidth - panel.offsetWidth, abrir.offsetTop - panel.offsetHeight - 8];
  coloca(panel, p[0], p[1]);
}
function pintaPanel() {
  const panel = HERR.caja.children[2], abrir = HERR.caja.children[1];
  panel.hidden = !HERR.abierto;
  HERR.caja.classList.toggle('abierta', HERR.abierto);
  if (!HERR.abierto) { panel.replaceChildren(); return acomoda(); }
  panel.classList.toggle('grande', HERR.grande && HERR.pestana === 1);
  panel.replaceChildren(
    h('div', { class: 'row pestanas', title: 'Arrastra para mover' }, h('span', { class: 'asa', 'aria-hidden': 'true' }, '⠿'), PESTANAS.map(([n], k) => h('button', { class: 'btn chico' + (k === HERR.pestana ? '' : ' alt') + (k === 3 ? ' pest-reloj' : ''), 'aria-pressed': String(k === HERR.pestana), onclick: () => { HERR.pestana = k; pintaPanel(); } }, k === 3 && reloj.fin ? textoReloj() : n)),
      h('button', { class: 'cerrar', 'aria-label': 'Cerrar herramientas', onclick: () => { HERR.abierto = false; pintaPanel(); abrir.focus(); } }, '×')),
    PESTANAS[HERR.pestana][1]());
  acomoda();
}

function creaHerramientas() {
  const opciones = h('button', { class: 'btn subrayar', onpointerdown: (ev) => ev.preventDefault(), onclick: () => { const r = opciones.getBoundingClientRect(); menuSeleccion(r.left, r.top - 200); opciones.hidden = true; } }, 'Opciones');
  const abrir = h('button', { class: 'btn abrir', title: 'Arrastra para mover', onclick: () => { HERR.abierto = !HERR.abierto; pintaPanel(); } }, h('span', { class: 'icono', 'aria-hidden': 'true' }), h('span', { class: 'texto' }, ' Herramientas'));
  const panel = h('div', { class: 'panel', role: 'region', 'aria-label': 'Herramientas de estudio', onkeydown: (ev) => { if (ev.key === 'Escape') { HERR.abierto = false; pintaPanel(); abrir.focus(); } } });
  HERR.menu = h('div', { class: 'menu', role: 'menu', onkeydown: (ev) => { if (ev.key === 'Escape') cierraMenu(); } });
  HERR.caja = h('div', { class: 'herramientas' }, opciones, abrir, panel, HERR.menu);
  opciones.hidden = panel.hidden = HERR.menu.hidden = true;
  document.body.appendChild(HERR.caja);
  arrastrable(abrir, abrir, 'herr-boton');
  // el panel se arrastra por la fila de pestañas, que se vuelve a crear al cambiar de pestaña
  arrastrable(panel, panel, 'herr-panel', '.pestanas');
  const p = posicion('herr-boton');
  if (p) coloca(abrir, p[0], p[1]);
  window.addEventListener('resize', () => { acomoda(); cierraMenu(); });
  window.addEventListener('hashchange', cierraMenu);
  document.addEventListener('pointerdown', (ev) => { if (!HERR.menu.contains(ev.target)) cierraMenu(); });
  document.addEventListener('selectionchange', () => { opciones.hidden = !seleccionado(); });
  // Clic derecho: menú propio sobre el contenido. Con Mayús, o en campos y enlaces, sale el del navegador; con el dedo, la selección normal.
  document.addEventListener('contextmenu', (ev) => {
    const el = ev.target;
    if (ev.shiftKey || ev.pointerType === 'touch' || !el.closest || !el.closest('#app') || el.closest('input,textarea,select,a')) return;
    ev.preventDefault();
    menuSeleccion(ev.clientX, ev.clientY);
  });
}

// Se llama después de cada pantalla.
function refrescaHerramientas() {
  if (!hayDom()) return;
  if (!HERR.caja) creaHerramientas();
  aplicaMarcas();
  // no se repinta mientras escribes, salvo que la nota sea de la pantalla anterior
  if (HERR.abierto && (!HERR.caja.contains(document.activeElement) || HERR.zona !== zonaNotas().clave)) pintaPanel();
}
