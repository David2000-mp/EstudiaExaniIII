// Biblioteca: teoría y formularios, todo en texto (sin imágenes).
function viewBiblioteca() {
  const q = h('input', { placeholder: 'Buscar en la teoría y los formularios…', oninput: () => pinta() });
  const lista = h('div', {});
  const pinta = () => {
    const t = q.value.trim().toLowerCase();
    lista.replaceChildren(...A.biblioteca.map((doc) => {
      const secs = doc.secciones.filter((s) => !t || (s.titulo + ' ' + s.texto).toLowerCase().includes(t));
      return secs.length ? h('details', { open: !!t }, h('summary', {}, `${doc.titulo} (${secs.length})`),
        h('p', { class: 'muted' }, 'Fuente: ' + doc.fuente),
        secs.map((s) => h('details', {}, h('summary', {}, s.titulo),
          s.fuente ? h('p', { class: 'muted' }, 'Fuente: ' + s.fuente) : null, h('pre', { class: 'ctx' }, s.texto)))) : null;
    }).filter(Boolean));
  };
  page('#/biblioteca', h('h1', {}, 'Biblioteca'), q, lista);
  pinta();
}
