// Mi cuenta: estado de la sesión (comprobado contra el servidor), estadísticas personales y ajustes.
const PROVEEDOR = { google: 'Google', email: 'correo con código' };

// Pregunta al servidor quién es el dueño de la sesión: así se sabe que de verdad estás conectado, no solo que hay algo guardado.
async function verificaSesion() {
  const r = await fetch(`${SYNC_URL}/auth/v1/user`, { headers: { apikey: SYNC_KEY, Authorization: 'Bearer ' + (await tokenCuenta()) } });
  if (r.status === 401 || r.status === 403) throw new Error('Tu sesión caducó: vuelve a entrar.');
  if (!r.ok) throw new Error('El servidor respondió ' + r.status);
  return r.json();
}
const fechaCorta = (t) => (t ? new Date(t).toLocaleString() : '—');

// Borra el progreso de esta cuenta en la nube (solo los datos de esta app; el inicio de sesión se comparte con otras apps y no se toca) y cierra la sesión aquí.
async function borrarDatosNube() {
  if (!confirm('Se borra tu progreso guardado en la nube y se cierra tu sesión en este dispositivo. Lo que hay aquí se conserva. Tu inicio de sesión (correo o Google) no se borra. ¿Continuar?')) return;
  try { await rpc('exani_cuenta_borrar', {}, await tokenCuenta()); }
  catch (e) { A.sync.error = 'No se pudieron borrar los datos: ' + e.message; return viewCuenta(); }
  cerrarSesion(false); A.sync.error = ''; A.sync.info = 'Tus datos de la nube se borraron y se cerró tu sesión. Lo que hay en este dispositivo se conserva.';
  render();
}
// Quita la copia guardada de la app y recarga para traer la última versión. No toca tu progreso (IndexedDB) ni tu sesión.
async function actualizaApp() {
  try { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) if (k.startsWith('estudia-exani-')) await caches.delete(k); } catch (e) { /* sin service worker */ }
  location.reload();
}

async function viewCuenta() {
  const cfg = syncCfg(), cuenta = !!cfg && cfg.modo === 'cuenta', now = Date.now();
  const total = A.state.log.length, aciertos = A.state.log.filter((e) => e.correcta).length;
  const horas = A.state.log.reduce((s, e) => s + e.ms, 0) / 3600000;
  const temas = temasConPreguntas();
  const dominados = temas.filter(([a, t]) => topicMastery(A.state, A.bank, a, t).estado === 'dominado').length;
  const simulacros = Object.keys(await A.store.all('sesiones')).filter((k) => k.startsWith('hist-')).length;
  const fecha = (await A.store.get('config', 'fechaExamen')) || '';
  const msg = h('p', { class: 'muted' }, A.sync.error ? 'Error: ' + A.sync.error : '');

  const estado = h('p', { class: 'muted' }, cuenta ? 'Comprobando la sesión con el servidor…' : '');
  const sesion = cuenta ? h('div', { class: 'cuenta-card' },
      h('div', {}, h('span', { class: 'chip dominado' }, 'Sesión iniciada'), ' ', h('b', {}, cfg.email)),
      estado,
      h('p', { class: 'muted' }, 'Última sincronización: ' + (cfg.ultima ? fechaCorta(cfg.ultima) : 'aún no') + ' · Dispositivos: ' + Object.keys(cfg.dispositivos || {}).length))
    : h('div', { class: 'cuenta-card' },
      h('div', {}, h('span', { class: 'chip sin-iniciar' }, cfg ? 'Sin cuenta (código secreto)' : 'Sin sesión')),
      h('p', {}, cfg ? 'Tu progreso se sincroniza con un código, no con una cuenta.' : 'Tu progreso está solo en este dispositivo.'),
      h('a', { class: 'btn', href: '#/sync' }, cfg ? 'Pasar a una cuenta' : 'Iniciar sesión'));

  const tile = (grande, texto) => h('div', { class: 'tile' }, h('big', {}, grande), texto);
  const ajustes = [
    h('div', { class: 'form' }, h('label', {}, 'Fecha de tu examen: ', h('input', { type: 'date', value: fecha, onchange: async (e) => { await A.store.put('config', 'fechaExamen', e.target.value); viewCuenta(); } }))),
    cuenta ? listaDispositivos(cfg) : '',
    h('div', { class: 'row' },
      cfg ? h('button', { class: 'btn', onclick: async () => { msg.textContent = 'Sincronizando…'; await sincronizar(); viewCuenta(); } }, 'Sincronizar ahora') : '',
      cfg ? h('button', { class: 'btn alt', onclick: () => { if (cerrarSesion()) render(); } }, cuenta ? 'Cerrar sesión en este dispositivo' : 'Desconectar este dispositivo') : '',
      h('a', { class: 'btn alt', href: '#/progreso' }, 'Respaldo y estadísticas por tema'),
      cuenta ? h('button', { class: 'btn alt', onclick: borrarDatosNube }, 'Borrar mis datos de la nube') : ''),
    h('p', { class: 'muted' }, 'Versión de la app: ' + BUILD_ID + ' · ', h('button', { class: 'btn alt', onclick: actualizaApp }, 'Actualizar la app ahora')),
  ];
  page('#/cuenta', h('h1', {}, 'Mi cuenta'), sesion,
    h('h2', {}, 'Tus estadísticas'),
    h('div', { class: 'grid' }, tile(total, 'preguntas contestadas'), tile(total ? pct(aciertos / total) : '—', 'aciertos'), tile(dominados + ' / ' + temas.length, 'temas dominados'),
      tile(rachaDias(A.state.log, now), 'días seguidos estudiando'), tile(diasEstudiados(A.state.log), 'días de estudio'), tile(horas.toFixed(1) + ' h', 'tiempo respondiendo'),
      tile(Object.values(A.leidos).filter(Boolean).length, 'lecciones leídas'), tile(Object.keys(A.tarjetaSrs).length, 'tarjetas en repaso'), tile(simulacros, 'simulacros presentados')),
    h('h2', {}, 'Ajustes'), ...ajustes, msg,
    h('p', { class: 'muted' }, 'Las puntuaciones son estimaciones de práctica con tus propias respuestas; no son una calificación oficial de Ceneval.'));

  if (cuenta) verificaSesion().then((u) => {
    const m = (u.app_metadata || {}), metodos = (m.providers && m.providers.length ? m.providers : [m.provider]).filter(Boolean).map((x) => PROVEEDOR[x] || x).join(' y ');
    estado.textContent = 'Verificada con el servidor ✓ · Métodos de acceso de tu cuenta: ' + (metodos || '—') + ' · Cuenta creada: ' + fechaCorta(u.created_at);
  }).catch((e) => { estado.textContent = '⚠ ' + e.message; });
}
