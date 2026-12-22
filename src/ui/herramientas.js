// Herramientas de estudio: subrayar, notas, calculadora y temporizador. Se ocultan durante exámenes y mini exámenes.
const hayDom = () => !!(document.body && document.querySelector && document.createTreeWalker);
const enExamen = () => !!document.querySelector('.examhead, .sin-ayuda');
const zonaNotas = () => {
  const z = document.querySelector('#app [data-marca]');
  return z ? { clave: z.getAttribute('data-marca'), titulo: z.getAttribute('data-titulo') } : { clave: 'general', titulo: 'Notas generales' };
};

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
    const marca = h('mark', { title: 'Toca para quitar el subrayado', onclick: () => quitaMarca(zona, indice) });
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
async function quitaMarca(zona, indice) {
  if (!confirm('¿Quitar este subrayado?')) return;
  const clave = zona.getAttribute('data-marca');
  await guardaApunte(clave, zona.getAttribute('data-titulo'), { marcas: A.apuntes[clave].marcas.filter((_, i) => i !== indice) });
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
async function subraya() {
  const s = seleccionado();
  if (!s) return;
  const clave = s.zona.getAttribute('data-marca'), marcas = ((A.apuntes || {})[clave] || {}).marcas || [];
  window.getSelection().removeAllRanges();
  await guardaApunte(clave, s.zona.getAttribute('data-titulo'), { marcas: [...marcas, s.marca] });
  aplicaMarcas();
}

const TECLAS = ['(', ')', '^', '√(', '7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '%', '+', 'sin(', 'cos(', 'tan(', 'π', 'ln(', 'log(', 'e', '!'];
function pestanaCalculadora() {
  const pantalla = h('input', { type: 'text', 'aria-label': 'Operación', autocomplete: 'off', value: A.calc || '', oninput: (e) => { A.calc = e.target.value; },
    onkeydown: (e) => { if (e.key === 'Enter') igual(); } });
  const salida = h('output', { 'aria-live': 'polite' });
  const igual = () => { try { const r = calcula(pantalla.value); salida.textContent = '= ' + r; } catch (e) { salida.textContent = 'Revisa la operación'; } };
  const pon = (x) => { pantalla.value += x; A.calc = pantalla.value; };
  return h('div', { class: 'calc' }, pantalla, salida,
    h('div', { class: 'teclas' }, TECLAS.map((t) => h('button', { onclick: () => pon(t) }, t.replace('(', t.length > 1 ? '' : '(')))),
    h('div', { class: 'row' }, h('button', { class: 'btn alt chico', onclick: () => { pantalla.value = A.calc = ''; salida.textContent = ''; } }, 'Borrar todo'),
      h('button', { class: 'btn alt chico', onclick: () => { pantalla.value = A.calc = pantalla.value.slice(0, -1); } }, '⌫'),
      h('button', { class: 'btn chico', onclick: igual }, '=')),
    h('p', { class: 'muted' }, 'Ángulos en grados. En los exámenes de esta app la calculadora se oculta.'));
}

function pestanaNotas() {
  const z = zonaNotas(), actual = (A.apuntes || {})[z.clave] || {};
  HERR.zona = z.clave;
  const area = h('textarea', { rows: 5, maxlength: 4000, 'aria-label': 'Nota: ' + z.titulo, placeholder: 'Escribe tu nota…', oninput: (e) => { guardaApunte(z.clave, z.titulo, { nota: e.target.value }); } });
  area.value = actual.nota || '';
  const otras = Object.entries(A.apuntes || {}).filter(([k, v]) => k !== z.clave && (v.nota || (v.marcas || []).length)).sort((a, b) => b[1].ts - a[1].ts);
  return h('div', {}, h('b', {}, z.titulo), area,
    h('p', { class: 'muted' }, 'Se guarda solo. Para subrayar, selecciona texto en una lección, lectura o documento de la Biblioteca.'),
    otras.length ? h('details', {}, h('summary', {}, `Mis otros apuntes (${otras.length})`), otras.map(([, v]) => h('div', { class: 'apunte' },
      v.ruta ? h('a', { href: v.ruta }, v.titulo) : h('b', {}, v.titulo),
      v.nota ? h('p', {}, v.nota) : null, (v.marcas || []).map((m) => h('blockquote', {}, m.t))))) : null);
}

const reloj = { fin: 0, resto: 25 * 60000, id: null };
function pestanaReloj() {
  const cara = h('div', { class: 'reloj', role: 'timer' });
  const queda = () => (reloj.fin ? Math.max(0, reloj.fin - Date.now()) : reloj.resto);
  const pinta = () => { cara.textContent = queda() ? fmtTime(queda()) : '¡Tiempo!'; if (reloj.fin && !queda()) { reloj.fin = 0; reloj.resto = 0; clearInterval(reloj.id); } };
  const corre = () => { clearInterval(reloj.id); if (reloj.fin) reloj.id = setInterval(pinta, 500); };
  const pon = (min) => { reloj.fin = 0; reloj.resto = min * 60000; clearInterval(reloj.id); pinta(); };
  pinta(); corre();
  return h('div', {}, cara,
    h('div', { class: 'row' }, h('button', { class: 'btn chico', onclick: () => { if (reloj.fin) { reloj.resto = queda(); reloj.fin = 0; } else { reloj.fin = Date.now() + (reloj.resto || 25 * 60000); } corre(); pinta(); } }, 'Iniciar o pausar'),
      h('button', { class: 'btn alt chico', onclick: () => pon(25) }, 'Estudio 25 min'), h('button', { class: 'btn alt chico', onclick: () => pon(5) }, 'Descanso 5 min')),
    h('p', { class: 'muted' }, 'Sigue contando aunque cierres este panel.'));
}

const PESTANAS = [['Calculadora', pestanaCalculadora], ['Notas', pestanaNotas], ['Reloj', pestanaReloj]];
const HERR = { abierto: false, pestana: 0, caja: null };
function pintaPanel() {
  const panel = HERR.caja.children[2];
  panel.hidden = !HERR.abierto;
  if (!HERR.abierto) return panel.replaceChildren();
  panel.replaceChildren(
    h('div', { class: 'row pestanas' }, PESTANAS.map(([n], i) => h('button', { class: 'btn chico' + (i === HERR.pestana ? '' : ' alt'), 'aria-pressed': String(i === HERR.pestana), onclick: () => { HERR.pestana = i; pintaPanel(); } }, n)),
      h('button', { class: 'cerrar', 'aria-label': 'Cerrar herramientas', onclick: () => { HERR.abierto = false; pintaPanel(); HERR.caja.children[1].focus(); } }, '×')),
    PESTANAS[HERR.pestana][1]());
}

// Se llama después de cada pantalla.
function refrescaHerramientas() {
  if (!hayDom()) return;
  if (!HERR.caja) {
    const subrayar = h('button', { class: 'btn subrayar', onpointerdown: (e) => e.preventDefault(), onclick: () => { subraya(); subrayar.hidden = true; } }, 'Subrayar');
    const abrir = h('button', { class: 'btn abrir', onclick: () => { HERR.abierto = !HERR.abierto; pintaPanel(); } }, 'Herramientas');
    HERR.caja = h('div', { class: 'herramientas' }, subrayar, abrir, h('div', { class: 'panel', role: 'region', 'aria-label': 'Herramientas de estudio', onkeydown: (e) => { if (e.key === 'Escape') { HERR.abierto = false; pintaPanel(); abrir.focus(); } } }));
    subrayar.hidden = true;
    HERR.caja.children[2].hidden = true;
    document.body.appendChild(HERR.caja);
    document.addEventListener('selectionchange', () => { subrayar.hidden = enExamen() || !seleccionado(); });
  }
  HERR.caja.hidden = enExamen();
  aplicaMarcas();
  // no se repinta mientras escribes, salvo que la nota sea de la pantalla anterior
  if (HERR.abierto && (!HERR.caja.contains(document.activeElement) || HERR.zona !== zonaNotas().clave)) pintaPanel();
}
