function temasConPreguntas() {
  const set = new Map();
  A.bank.filter((q) => q.area !== 'extra').forEach((q) => set.set(q.area + '|' + q.tema, [q.area, q.tema]));
  return [...set.values()];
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

  page('#/', h('h1', {}, 'Tu preparación'),
    h('div', { class: 'grid' },
      h('div', { class: 'tile' }, h('big', {}, dominados + ' / ' + temas.length), 'temas dominados'),
      h('div', { class: 'tile' }, h('big', {}, total), 'preguntas contestadas'),
      h('div', { class: 'tile' }, h('big', {}, total ? pct(aciertos / total) : '—'), 'aciertos'),
      h('div', { class: 'tile' }, h('big', {}, horas.toFixed(1) + ' h'), 'tiempo respondiendo'),
      h('div', { class: 'tile' }, h('big', {}, dias === null ? '—' : dias), 'días para el examen', h('div', {}, inp))),
    h('div', { class: 'reco' }, h('b', {}, 'Recomendación de hoy: '), rec.motivo, ' ',
      h('a', { class: 'btn', href: rec.tipo === 'repaso' ? '#/errores' : rec.area ? '#/practica' : '#/practica' }, 'Empezar')),
    h('h2', {}, 'Rendimiento por área'),
    Object.entries(AREA_NOMBRE).filter(([a]) => stats[a] && stats[a].respondidas)
      .map(([a]) => barra(stats[a].precision, `${AREA_NOMBRE[a]} (${stats[a].respondidas})`)),
    total ? null : h('p', { class: 'muted' }, 'Aún no has contestado preguntas. Empieza con una práctica corta de cada área.'),
    h('p', { class: 'muted' }, 'Dominar un tema exige contestar preguntas: las últimas 5 distintas con al menos 80 % de aciertos.'));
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
      temasConPreguntas().map(([a, t]) => { const m = topicMastery(A.state, A.bank, a, t);
        return h('tr', {}, h('td', {}, AREA_NOMBRE[a]), h('td', {}, t), h('td', {}, m.estado), h('td', {}, m.respondidas), h('td', {}, pct(m.precision))); })),
    h('h2', {}, 'Simulacros presentados'),
    hist.length ? h('ul', {}, hist.map(([, v]) => h('li', {}, new Date(v.fecha).toLocaleString(), ' — ',
      Object.entries(v.resultado.porArea).map(([a, r]) => `${a}: ${r.aciertos}/${r.total}`).join(' · ')))) : h('p', { class: 'muted' }, 'Ninguno todavía.'),
    h('h2', {}, 'Respaldo'),
    h('button', { class: 'btn', onclick: async () => {
      const blob = new Blob([await exportBackup(A.store)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: 'ceneval-lab-respaldo-' + new Date().toISOString().slice(0, 10) + '.json' });
      a.click();
    } }, 'Exportar respaldo (JSON)'), ' ', h('label', {}, 'Importar: ', fileIn), msg,
    h('p', { class: 'muted' }, 'Importar reemplaza todo el progreso actual. Guarda un respaldo antes.'));
}
