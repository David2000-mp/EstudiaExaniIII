function temasConPreguntas(conExtra = false) {  // Práctica extra no puntúa: solo entra en la tabla de Progreso
  const set = new Map();
  A.bank.filter((q) => conExtra || q.area !== 'extra').forEach((q) => set.set(q.area + '|' + q.tema, [q.area, q.tema]));
  const pos = (a, t) => { const j = rutaPlana(a).indexOf(t); return ORDEN_AREAS.indexOf(a) * 1000 + (j < 0 ? 999 : j); };
  return [...set.values()].sort((x, y) => pos(...x) - pos(...y)); // mismo orden que la ruta del Aula
}

async function viewDashboard() {
  const now = Date.now();
  const stats = areaStats(A.state, A.bank);
  const total = A.state.log.length;
  const aciertos = A.state.log.filter((e) => e.correcta).length;
  const horas = A.state.log.reduce((s, e) => s + e.ms, 0) / 3600000;
  const temas = temasConPreguntas();
  const dominados = temas.filter(([a, t]) => topicMastery(A.state, A.bank, a, t).estado === 'dominado').length;
  const rec = studyRecommendation(A.state, A.bank, now);
  const fecha = await A.store.get('config', 'fechaExamen');
  const dias = fecha ? Math.ceil((new Date(fecha + 'T00:00:00').getTime() - now) / 86400000) : null;
  const inp = h('input', { type: 'date', value: fecha || '', onchange: async (e) => { await A.store.put('config', 'fechaExamen', e.target.value); viewDashboard(); } });

  const hora = new Date().getHours();
  const saludo = hora < 12 ? '¡Buenos días!' : hora < 19 ? '¡Buenas tardes!' : '¡Buenas noches!';
  page('#/', h('section', { class: 'hero' }, h('h1', {}, 'Tu preparación'),
      h('p', {}, `${saludo} ${total ? `Llevas ${total} ${total === 1 ? 'pregunta contestada' : 'preguntas contestadas'}.` : 'Empecemos con una práctica corta.'}`),
      h('p', {}, h('b', {}, 'Hoy te sugiero: '), rec.motivo),
      h('p', { class: 'muted' }, h('a', { href: '#/cuenta' }, (() => { const c = syncCfg(); return c && c.modo === 'cuenta' ? 'Sesión: ' + c.email : c ? 'Sincronizado con código' : 'Sin sesión: tu progreso solo está en este dispositivo'; })())),
      h('a', { class: 'btn', href: rec.tipo === 'repaso' ? '#/errores' : '#/practica' }, 'Empezar')),
    h('div', { class: 'grid' },
      h('div', { class: 'tile' }, h('big', {}, dominados + ' / ' + temas.length), 'temas dominados'),
      h('div', { class: 'tile' }, h('big', {}, total), 'preguntas contestadas'),
      h('div', { class: 'tile' }, h('big', {}, total ? pct(aciertos / total) : '—'), 'aciertos'),
      h('div', { class: 'tile' }, h('big', {}, horas.toFixed(1) + ' h'), 'tiempo respondiendo'),
      h('div', { class: 'tile' }, h('big', {}, dias === null ? '—' : dias), 'días para el examen', h('div', {}, inp))),
    h('h2', {}, 'Tu avance por área'),
    h('div', { class: 'areas' }, Object.keys(AREA_NOMBRE).filter((a) => a !== 'extra' || (stats.extra && stats.extra.respondidas)).map((a) => {
      const s = stats[a] || { respondidas: 0, precision: 0 };
      return h('a', { class: 'areacard area-' + a, href: '#/aula/aprender/' + a, style: 'text-decoration:none;color:inherit' },
        h('div', { class: 't' }, h('span', { class: 'em' }, AREA_ICON[a]), AREA_NOMBRE[a]),
        h('div', { class: 'n' }, s.respondidas ? `${s.respondidas} contestadas · ${pct(s.precision)} de aciertos` : 'Aún sin practicar'),
        h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(s.precision * 100)}%` })));
    })),
    h('p', { class: 'muted' }, 'Un tema se domina al contestar bien (80 % o más) las últimas 5 preguntas distintas.'));
}

async function viewProgreso() {
  const stats = areaStats(A.state, A.bank);
  const fileIn = h('input', { type: 'file', accept: '.json', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = await importBackup(A.store, await f.text());
    if (!r.ok) { msg.textContent = 'No se importó: ' + r.error; return; }
    A.state = (await A.store.get('intentos', 'state')) || emptyState();
    msg.textContent = 'Respaldo restaurado.';
  } });
  const msg = h('p', {}, '');
  const hist = Object.entries(await A.store.all('sesiones')).filter(([k]) => k.startsWith('hist-')).sort().reverse();
  page('#/progreso', h('h1', {}, 'Estadísticas y respaldo'),
    h('h2', {}, 'Precisión por área'),
    Object.keys(AREA_NOMBRE).map((a) => barra(stats[a] ? stats[a].precision : 0, `${AREA_NOMBRE[a]} (${stats[a] ? stats[a].respondidas : 0})`)),
    h('h2', {}, 'Temas'),
    h('table', {}, h('tr', {}, h('th', {}, 'Área'), h('th', {}, 'Tema'), h('th', {}, 'Estado'), h('th', {}, 'Respondidas'), h('th', {}, 'Precisión')),
      temasConPreguntas(true).map(([a, t]) => { const m = topicMastery(A.state, A.bank, a, t);
        return h('tr', {}, h('td', {}, AREA_NOMBRE[a]), h('td', {}, t), h('td', {}, h('span', { class: 'chip ' + m.estado }, ESTADO_TXT[m.estado] || m.estado)), h('td', {}, m.respondidas ? m.respondidas : '—'), h('td', {}, m.respondidas ? pct(m.precision) : '—')); })),
    h('h2', {}, 'Simulacros presentados'),
    hist.length ? h('div', { class: 'simhist' }, hist.map(([k, v]) => {
      const g = v.resultado.global, p = g.total ? g.aciertos / g.total : 0;
      const area = v.solo || (v.tema && v.tema.area) || null, ra = area && v.resultado.porArea[area];
      const pa = ra ? (ra.total ? ra.aciertos / ra.total : 0) : p;
      return h('div', { class: 'simrow' }, h('div', { class: 'nm' }, h('b', {}, v.diag ? 'Diagnóstico por temas' : v.tema ? 'Tema: ' + v.tema.tema : area ? 'Solo ' + AREA_NOMBRE[area] : 'Examen global'), h('small', {}, new Date(v.fecha).toLocaleString())),
        h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(pa * 100)}%` })), h('span', { class: 'pct' }, ra ? `${ra.aciertos}/${ra.total}` : `${g.aciertos}/${g.total}`),
        v.resp ? h('a', { class: 'btn alt', href: '#/simulacro/revision/' + k.slice(5) }, 'Revisar') : h('span', { class: 'muted' }, 'sin revisión'));
    })) : h('p', { class: 'muted' }, 'Ninguno todavía.'),
    h('h2', {}, 'Respaldo'),
    h('button', { class: 'btn', onclick: async () => {
      const blob = new Blob([await exportBackup(A.store)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: 'ceneval-lab-respaldo-' + new Date().toISOString().slice(0, 10) + '.json' });
      a.click();
    } }, 'Exportar respaldo (JSON)'), ' ', h('label', {}, 'Importar: ', fileIn), msg,
    h('p', { class: 'muted' }, 'Importar reemplaza todo el progreso actual. Guarda un respaldo antes.'));
}
