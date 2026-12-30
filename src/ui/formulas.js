// Solo las fórmulas de las tarjetas, por tema y en el orden de la ruta. Consultarlas no cambia el progreso.
const nombreFormula = (c) => c.frente.replace(/^Fórmula:\s*/, '').replace(/\.?\s*¿Cuál es y qué significa cada parte\?$/, '');
const sinAcentos = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function viewFormulas() {
  const lista = A.tarjetas.filter((c) => c.tipo === 'formula').map(conEdiciones)
    .sort((a, b) => ORDEN_AREAS.indexOf(a.area) - ORDEN_AREAS.indexOf(b.area) || ordenTema(a) - ordenTema(b));
  const temas = new Map();
  for (const c of lista) { const k = c.area + '|' + c.tema; if (!temas.has(k)) temas.set(k, []); temas.get(k).push(c); }
  const bloques = [...temas.values()].map((cs) => {
    const filas = cs.map((c) => ({ texto: sinAcentos(`${c.tema} ${nombreFormula(c)} ${c.reverso}`),
      el: h('div', { class: 'formula' }, h('h3', {}, nombreFormula(c)), h('p', { class: 'expresion' }, mate(c.reverso, c.area)), c.explicacion ? h('p', { class: 'muted' }, c.explicacion) : null) }));
    return { filas, el: h('details', { class: 'mas formulas' }, h('summary', {}, `${cs[0].tema} (${cs.length})`, h('small', {}, AREA_NOMBRE[cs[0].area])), h('div', {}, filas.map((f) => f.el))) };
  });
  const nada = h('p', { role: 'status' });
  const busca = (e) => {
    const t = sinAcentos(e.target.value.trim());
    let total = 0;
    for (const b of bloques) {
      let n = 0;
      for (const f of b.filas) { f.el.hidden = !f.texto.includes(t); if (!f.el.hidden) n += 1; }
      b.el.hidden = !n; b.el.open = !!t && n > 0; total += n;
    }
    nada.replaceChildren(total ? '' : 'Ninguna fórmula coincide.');
  };
  page('#/formulas', h('h1', {}, 'Fórmulas'),
    h('p', { class: 'muted' }, `${lista.length} fórmulas por tema. Origen: ${[...new Set(lista.map((c) => ORIGEN_ETIQUETA[c.origen]))].join(', ')}.`),
    h('input', { type: 'search', class: 'busca-formula', placeholder: 'Buscar: área, pitágoras, media…', 'aria-label': 'Buscar fórmula', oninput: busca }),
    nada, bloques.map((b) => b.el));
}
