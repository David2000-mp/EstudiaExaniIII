// «Sesión de hoy»: errores, tarjetas y una lección seguidos.
// Una tanda corta con lo vencido y lo que sigue. El plan se fija la primera vez del día; lo ya hecho se deduce de lo guardado.
const SESION_ERRORES = 8, SESION_TARJETAS = 10;
function planDeHoy(now = Date.now()) {
  if (A.sesionHoy && A.sesionHoy.dia === claveDia(now)) return A.sesionHoy;
  const paso = siguientePaso(), lec = paso && leccionActual(...paso);
  A.sesionHoy = { dia: claveDia(now), creado: now, errores: dueQuestions(A.state, now, A.bank).slice(0, SESION_ERRORES),
    tarjetas: colaTarjetas({ nuevas: 5 }).slice(0, SESION_TARJETAS).map((c) => c.id), leccion: lec ? { area: paso[0], tema: paso[1], titulo: lec.titulo } : null, abierta: false };
  A.store.put('config', 'sesionHoy', A.sesionHoy);
  return A.sesionHoy;
}

function viewSesion() {
  const plan = planDeHoy(), byId = new Map(A.bank.map((q) => [q.id, q]));
  const contestadas = new Set(A.state.log.filter((e) => e.now >= plan.creado).map((e) => e.id));
  const errores = plan.errores.filter((id) => !contestadas.has(id) && byId.has(id));
  const srs = A.tarjetaSrs || {};
  const tarjetas = plan.tarjetas.filter((id) => !(srs[id] && srs[id].proximo > plan.creado)).map((id) => A.tarjetas.find((c) => c.id === id)).filter(Boolean).map(conEdiciones);
  const pasos = [];
  if (plan.errores.length) pasos.push({ titulo: `Corrige ${plural(plan.errores.length, 'error', 'errores')}`, falta: errores.length,
    abrir: () => runPractice(errores.map((id) => byId.get(id)), { titulo: 'Sesión de hoy: errores', volver: '#/sesion', seccion: '#/' }) });
  if (plan.tarjetas.length) pasos.push({ titulo: `Repasa ${plural(plan.tarjetas.length, 'tarjeta', 'tarjetas')}`, falta: tarjetas.length,
    abrir: () => runRepaso(tarjetas, { titulo: 'Sesión de hoy: tarjetas', volver: '#/sesion' }) });
  if (plan.leccion) pasos.push({ titulo: `Lee: ${plan.leccion.titulo}`, falta: plan.abierta ? 0 : 1,
    abrir: async () => { plan.abierta = true; await A.store.put('config', 'sesionHoy', plan); location.hash = enlaceLecc(plan.leccion.area, plan.leccion.tema, plan.leccion.titulo); } });
  const sigue = pasos.find((p) => p.falta), empezada = pasos.some((p) => !p.falta) || errores.length < plan.errores.length || tarjetas.length < plan.tarjetas.length;
  page('#/', h('h1', {}, 'Sesión de hoy'),
    h('p', { class: 'muted' }, 'Unos 20 minutos. Puedes parar y seguir después.'),
    h('ol', { class: 'pasos-hoy' }, pasos.map((p) => h('li', { class: p.falta ? (p === sigue ? 'paso sigue' : 'paso') : 'paso hecho' },
      h('b', {}, p.titulo), h('span', { class: 'muted' }, p.falta ? (p === sigue ? 'Sigue' : 'Después') : '✓ Hecho')))),
    sigue ? h('button', { class: 'btn', onclick: sigue.abrir }, empezada ? 'Seguir' : 'Empezar')
      : h('div', {}, h('p', {}, h('b', {}, pasos.length ? 'Listo por hoy.' : 'Hoy no hay nada pendiente.')),
        h('a', { class: 'btn', href: '#/simulacro' }, 'Hacer un simulacro'),
        pasos.length ? h('button', { class: 'btn alt', onclick: () => { A.sesionHoy = null; viewSesion(); } }, 'Otra ronda') : null));
}
