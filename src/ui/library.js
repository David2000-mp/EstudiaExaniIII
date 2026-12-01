// Biblioteca: teoría por documento/sección + formularios (imágenes).
function viewBiblioteca() {
  const q = h('input', { placeholder: 'Buscar en la teoría…', oninput: () => pinta() });
  const lista = h('div', {});
  const formularios = Object.keys(window.__IMAGES__ || {}).filter((k) => k.startsWith('assets/formulas/')).sort();
  const pinta = () => {
    const t = q.value.trim().toLowerCase();
    lista.replaceChildren(...A.biblioteca.map((doc) => {
      const secs = doc.secciones.filter((s) => !t || (s.titulo + ' ' + s.texto).toLowerCase().includes(t));
      return secs.length ? h('details', { open: !!t }, h('summary', {}, `${doc.titulo} (${secs.length})`),
        h('p', { class: 'muted' }, 'Fuente: ' + doc.fuente),
        secs.map((s) => h('details', {}, h('summary', {}, s.titulo), h('pre', { class: 'ctx' }, s.texto)))) : null;
    }));
  };
  page('#/biblioteca', h('h1', {}, 'Biblioteca'), q, lista,
    h('h2', {}, 'Formularios'),
    formularios.length ? formularios.map((f) => h('img', { class: 'formula', src: imgSrc(f), alt: f })) : h('p', { class: 'muted' }, 'Sin formularios cargados.'));
  pinta();
}
