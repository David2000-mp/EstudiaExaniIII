// Biblioteca: teoría y formularios, todo en texto. Tarjetas por documento, secciones desplegables y lectura cómoda.
// Los PDFs traen un salto de línea por renglón impreso: se unen los renglones de una misma oración y se respetan párrafos, viñetas y listas.
function reflow(texto) {
  const out = [];
  for (const ln of texto.split(String.fromCharCode(10))) {
    const prev = out.length ? out[out.length - 1] : null;
    const s = ln.trim();
    const nuevo = prev === null || prev === '' || s === '' || /^([-•·*]|\d+[.)]|[A-ZÁÉÍÓÚÑ¿¡])/.test(s) || /[.:;?!)”"]$/.test(prev);
    if (nuevo) out.push(s); else out[out.length - 1] = prev + ' ' + s;
  }
  return out.join(String.fromCharCode(10));
}

function viewBiblioteca() {
  const buscar = h('input', { placeholder: 'Busca un tema, fórmula o palabra…', oninput: () => pinta(), 'aria-label': 'Buscar en la biblioteca' });
  const lista = h('div', { class: 'libgrid' });
  const pinta = () => {
    const t = buscar.value.trim().toLowerCase();
    const tarjetas = A.biblioteca.map((doc) => {
      const secs = doc.secciones.filter((s) => !t || (s.titulo + ' ' + s.texto).toLowerCase().includes(t));
      if (!secs.length) return null;
      const d = h('details', { class: 'doccard area-' + doc.area }, h('summary', {},
        h('span', { class: 'em' }, AREA_ICON[doc.area] || ''),
        h('span', { class: 'tt' }, doc.titulo, h('small', {}, `${secs.length} ${secs.length === 1 ? 'sección' : 'secciones'} · ${doc.fuente}`))),
        h('div', { class: 'secs' }, secs.map((s) => h('details', { class: 'secrow' }, h('summary', {}, s.titulo),
          h('div', { class: 'reader', 'data-marca': 'bib|' + doc.titulo + '|' + s.titulo, 'data-titulo': s.titulo }, s.fuente ? h('div', { class: 'fuente' }, 'Fuente: ' + s.fuente) : null, reflow(s.texto))))));
      if (t) d.setAttribute('open', '');
      return d;
    }).filter(Boolean);
    lista.replaceChildren(...(tarjetas.length ? tarjetas : [h('p', { class: 'vacio' }, ' No encontré nada con esa búsqueda. Prueba con otra palabra.')]));
    aplicaMarcas();
  };
  page('#/biblioteca', h('h1', {}, 'Biblioteca'),
    h('p', { class: 'muted' }, 'Tu teoría, apuntes y formularios, ya en texto. Abre un documento y elige una sección.'),
    h('div', { class: 'lib-search' }, h('span', {}, ''), buscar), lista);
  pinta();
}
