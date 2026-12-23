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
  const temas = temasConPreguntas().filter(([a, t]) => rutaPlana(a).includes(t));   // los mismos que cuenta Mi ruta
  const distintas = new Set(A.state.log.map((e) => e.id)).size;
  const hoy = accionHoy(now);
  const dominados = temas.filter(([a, t]) => topicMastery(A.state, A.bank, a, t).estado === 'dominado').length;
  const fecha = await A.store.get('config', 'fechaExamen');
  const dias = fecha ? Math.ceil((new Date(fecha + 'T00:00:00').getTime() - now) / 86400000) : null;
  const ritmo = await miRitmo(fecha || '');
  const inp = h('input', { 'aria-label': 'Fecha de tu examen', type: 'date', value: fecha || '', onchange: async (e) => { await guardaFecha(e.target.value); viewDashboard(); } });

  const hora = new Date().getHours();
  const saludo = hora < 12 ? '¡Buenos días!' : hora < 19 ? '¡Buenas tardes!' : '¡Buenas noches!';
  page('#/', h('section', { class: 'hero' }, h('h1', {}, 'Tu preparación'),
      h('p', {}, `${saludo} ${total ? `Llevas ${plural(total, 'intento', 'intentos')}.` : 'Empecemos por saber dónde estás.'}`),
      h('p', {}, h('b', {}, 'Hoy: '), hoy.titulo + '. ' + hoy.motivo),
      h('p', { class: 'muted' }, h('a', { href: '#/cuenta' }, (() => { const c = syncCfg(); return c && c.modo === 'cuenta' ? 'Sesión: ' + c.email : c ? 'Sincronizado con código' : 'Sin sesión: tu progreso solo está en este dispositivo'; })())),
      hoy.boton(), completarDiagnostico(), estudiarIgual(hoy),
      indicadorRitmo(ritmo), h('p', {}, h('a', { href: '#/progreso' }, 'Ver mi ritmo de estudio'))),
    h('div', { class: 'grid' },
      h('div', { class: 'tile' }, h('big', {}, dominados + ' / ' + temas.length), 'temas dominados'),
      h('div', { class: 'tile' }, h('big', {}, total), 'intentos (incluye repeticiones)'),
      h('div', { class: 'tile' }, h('big', {}, distintas), `preguntas distintas de ${A.bank.length}`),
      h('div', { class: 'tile' }, h('big', {}, total ? pct(aciertos / total) : '—'), 'aciertos'),
      h('div', { class: 'tile' }, h('big', {}, horas.toFixed(1) + ' h'), 'tiempo respondiendo'),
      h('div', { class: 'tile' }, h('big', {}, dias === null ? '—' : dias), 'días para el examen', h('div', {}, inp))),
    h('h2', {}, 'Tu avance por área'),
    h('div', { class: 'areas' }, ORDEN_AREAS.filter((a) => a !== 'extra' || (stats.extra && stats.extra.respondidas)).map((a) => {
      const s = stats[a] || { respondidas: 0, precision: 0 };
      const delArea = A.bank.filter((q) => q.area === a), unicas = delArea.filter((q) => A.state.intentos[q.id]).length;
      return h('a', { class: 'areacard area-' + a, href: '#/aula/aprender/' + a, style: 'text-decoration:none;color:inherit' },
        h('div', { class: 't' }, h('span', { class: 'em' }, AREA_ICON[a]), AREA_NOMBRE[a]),
        h('div', { class: 'n' }, s.respondidas ? `${plural(s.respondidas, 'intento', 'intentos')} · ${unicas} de ${delArea.length} preguntas distintas · ${pct(s.precision)} de aciertos` : 'Aún sin practicar'),
        h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(s.precision * 100)}%` })));
    })),
    h('p', { class: 'muted' }, 'Un tema se domina al aprobar su examen (80 %) con 4 de tus últimas 5 preguntas distintas correctas. El total de temas es el mismo de Mi ruta.'));
}

const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const TENDENCIA_TXT = { sube: 'Vas subiendo', baja: 'Vas bajando', igual: 'Vas igual' };
// Avance, hábitos y proyección de tu ritmo (no es una probabilidad de aprobar).
function detalleRitmo(r) {
  const a = r.avance, b = r.habitos;
  const tile = (grande, texto) => h('div', { class: 'tile' }, h('big', {}, grande), texto);
  const dato = (t) => h('li', {}, t);
  const fecha = (t) => new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
  const dur = (d) => d < 1 ? 'menos de un día' : `${uno(d)} días`;
  return h('div', { class: 'ritmo' },
    h('h3', {}, 'Avance del temario'),
    h('div', { class: 'grid' }, tile(pct(a.pct), 'del temario dominado'), tile(`${a.dominados} / ${a.total}`, 'subtemas dominados'),
      tile(a.estudiados, 'leídos o practicados, sin dominar'), tile(a.sinEmpezar, 'sin empezar'), tile(`${a.temasHechos} / ${a.temas}`, 'temas completos'), tile(a.pendientes, 'subtemas pendientes')),
    h('h3', {}, 'Hoy y los últimos 7 días'),
    h('div', { class: 'grid' }, tile(r.hoy.temasEstudiados, 'temas estudiados hoy'), tile(r.hoy.estudiados, 'subtemas estudiados hoy'), tile(r.hoy.dominados, 'dominados hoy'),
      tile(r.semana.temasEstudiados, 'temas estudiados en 7 días'), tile(r.semana.estudiados, 'subtemas estudiados en 7 días'), tile(r.semana.dominados, 'dominados en 7 días'), tile(r.semana.temas, 'temas completados en 7 días'),
      tile(uno(r.ritmo), `subtemas dominados por día (promedio de ${r.ventana} días)`), tile(uno(r.ritmoTemas), 'temas completados por día (mismo periodo)')),
    h('h3', {}, 'Tus hábitos'),
    !b.diasActivos ? h('p', { class: 'muted' }, 'Aún no hay actividad que analizar.') : h('ul', {},
      dato(`Has estudiado ${plural(b.diasActivos, 'día', 'días')}; llevas ${plural(rachaDias(A.state.log, Date.now()), 'día seguido', 'días seguidos')} contestando.`),
      dato(`Por día de estudio: ${uno(b.subtemasPorDia)} subtemas de ${uno(b.temasPorDia)} ${uno(b.temasPorDia) === '1' ? 'tema' : 'temas'}. Por sesión: ${uno(b.subtemasPorSesion)} subtemas estudiados y ${uno(b.temasPorSesion)} temas completados.`),
      dato(b.diaFuerte === null ? `Tu día más fuerte: faltan datos (mínimo ${DATOS_MIN} días).` : `El día que más estudias: ${DIAS_SEMANA[b.diaFuerte]}.`),
      dato(b.diasSubtema === null ? 'Cuánto tardas en dominar un subtema: faltan datos.' : `Dominar un subtema te toma normalmente ${dur(b.diasSubtema)} desde que lo empiezas${b.diasTema === null ? '.' : `; completar un tema, ${dur(b.diasTema)}.`}`),
      dato(`Exámenes: ${b.examenes} en total, ${uno(b.examenesPorSemana)} por semana últimamente${b.aprobados === null ? '.' : `; apruebas (80 %) el ${pct(b.aprobados)}.`}`),
      dato(b.minutosDia === null ? 'Tiempo de estudio: faltan datos.' : `Respondes preguntas unos ${uno(b.minutosDia)} minutos por día de estudio (no incluye lectura ni videos).`),
      dato(`${TENDENCIA_TXT[b.tendencia]}: ${r.semana.estudiados} subtemas estudiados en los últimos 7 días y ${r.anterior.estudiados} en los 7 anteriores.`)),
    a.pendientes ? h('div', {}, h('h3', {}, 'Proyección'),
      r.ritmo ? h('table', { class: 'apila' }, h('tr', {}, h('th', {}, 'Escenario'), h('th', {}, 'Subtemas por semana'), h('th', {}, 'Terminas'), h('th', {}, 'Margen para repasar'), h('th', {}, 'Temario al examen')),
        r.escenarios.map((e) => h('tr', {}, h('td', {}, e.nombre[0].toUpperCase() + e.nombre.slice(1)), h('td', { 'data-l': 'Por semana' }, uno(e.porSemana)), h('td', { 'data-l': 'Terminas' }, fecha(e.termina)),
          h('td', { 'data-l': 'Margen' }, e.margen === null ? 'sin fecha' : e.margen < 0 ? `no alcanza (${-e.margen} días después)` : plural(e.margen, 'día', 'días')),
          h('td', { 'data-l': 'Al examen' }, e.cubre === null ? 'sin fecha' : pct(e.cubre)))))
        : h('p', { class: 'muted' }, 'Aún no puedo proyectar: en las últimas semanas no hay subtemas dominados. Se dominan al aprobar el examen de su tema o en su diagnóstico.'),
      h('p', { class: 'muted' }, 'Conservador: 30 % menos que tu ritmo reciente. Optimista: 30 % más. Son proyecciones de tu plan de estudio, no una probabilidad de aprobar el examen.')) : null);
}

// Solo aciertos propios: nada de calificaciones estimadas.
function tuAvance() {
  const cambios = avanceSemanal(A.state, A.bank, Date.now()).filter((c) => c.area !== 'extra');
  const fuertes = temasConPreguntas(true).filter(([a, t]) => topicMastery(A.state, A.bank, a, t).estado === 'dominado').map(([, t]) => t);
  const flojo = temasDebiles(A.state, A.bank)[0];
  return h('div', {}, h('h2', {}, 'Tu avance'),
    h('h3', {}, 'Últimos 7 días contra los 7 anteriores'),
    cambios.length ? h('ul', {}, cambios.map((c) => h('li', {}, `${AREA_NOMBRE[c.area]}: ${pct(c.antes)} → ${pct(c.ahora)} (${c.nAhora} y ${c.nAntes} preguntas)`)))
      : h('p', { class: 'muted' }, `Aún no hay suficiente para comparar: hacen falta ${AVANCE_MIN} preguntas distintas de un área en cada semana.`),
    h('h3', {}, 'Tus puntos fuertes'),
    fuertes.length ? h('p', {}, fuertes.join(' · ')) : h('p', { class: 'muted' }, 'Aún ninguno: un tema cuenta al aprobar su examen (80 %).'),
    h('h3', {}, 'Lo que más te conviene reforzar'),
    flojo ? h('p', {}, flojo.tema + ' · ', h('a', { href: enlaceTema(flojo.area, flojo.tema) }, 'Estudiar este tema'))
      : h('p', { class: 'muted' }, 'Ningún tema con 3 o más respuestas va por debajo de 60 %.'));
}

async function viewProgreso() {
  const ritmo = await miRitmo((await A.store.get('config', 'fechaExamen')) || '');
  const stats = areaStats(A.state, A.bank);
  const fileIn = h('input', { type: 'file', accept: '.json', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (!confirm('Importar reemplaza TODO el progreso de este dispositivo por el del archivo. ¿Continuar?')) { e.target.value = ''; return; }
    const r = await importBackup(A.store, await f.text());
    if (!r.ok) { msg.textContent = 'No se importó: ' + r.error; return; }
    msg.textContent = 'Respaldo restaurado. Recargando…';
    location.reload();   // la memoria (lecciones leídas, tarjetas, ediciones) debe volver a leerse del disco
  } });
  const msg = h('p', {}, '');
  const hist = Object.entries(await A.store.all('sesiones')).filter(([k]) => k.startsWith('hist-')).sort().reverse();
  page('#/progreso', h('h1', {}, 'Estadísticas y respaldo'), h('h2', {}, 'Tu meta para el examen'), cajaMeta(ritmo), detalleRitmo(ritmo), tuAvance(),
    h('h2', {}, 'Precisión por área'),
    ORDEN_AREAS.map((a) => barra(stats[a] ? stats[a].precision : 0, `${AREA_NOMBRE[a]} (${stats[a] ? stats[a].respondidas : 0})`)),
    h('h2', {}, 'Temas'),
    h('table', { class: 'apila' }, h('tr', {}, h('th', {}, 'Área'), h('th', {}, 'Tema'), h('th', {}, 'Estado'), h('th', {}, 'Intentos'), h('th', {}, 'Precisión')),
      temasConPreguntas(true).map(([a, t]) => { const m = topicMastery(A.state, A.bank, a, t);
        return h('tr', {}, h('td', {}, AREA_NOMBRE[a]), h('td', {}, rutaPlana(a).includes(t) ? t : 'Transversal · ' + t), h('td', {}, h('span', { class: 'chip ' + estadoVisible(a, t) }, ESTADO_TXT[estadoVisible(a, t)])), h('td', { 'data-l': 'Intentos' }, m.respondidas ? m.respondidas : '—'), h('td', { 'data-l': 'Precisión' }, m.respondidas ? pct(m.precision) : '—')); })),
    h('h2', {}, 'Simulacros presentados'),
    hist.length ? h('div', { class: 'simhist' }, hist.map(([k, v]) => {
      const g = v.resultado.global, p = g.total ? g.aciertos / g.total : 0;
      const area = v.solo || (v.tema && v.tema.area) || null, ra = area && v.resultado.porArea[area];
      const pa = ra ? (ra.total ? ra.aciertos / ra.total : 0) : p;
      return h('div', { class: 'simrow' }, h('div', { class: 'nm' }, h('b', {}, v.final ? `Examen final · vuelta ${v.ronda}` : v.diag ? 'Diagnóstico por temas' : v.tema ? (v.tema.diag ? 'Diagnóstico: ' : 'Tema: ') + v.tema.tema : area ? 'Solo ' + AREA_NOMBRE[area] : 'Examen global'), h('small', {}, new Date(v.fecha).toLocaleString())),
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
