// Sincronización: unir el progreso de este dispositivo con el de la nube (Supabase) usando un código secreto.
// El código vive solo en localStorage (no en el respaldo JSON). Límite conocido: desmarcar una lección como leída en un dispositivo no se propaga.
const SYNC_LS = 'exani-sync';
const syncCfg = () => { try { return JSON.parse(localStorage.getItem(SYNC_LS)) || null; } catch (e) { return null; } };
const syncGuarda = (c) => (c ? localStorage.setItem(SYNC_LS, JSON.stringify(c)) : localStorage.removeItem(SYNC_LS));
// Sin sesión se muestra la pantalla de inicio de sesión. «Continuar sin cuenta» vale solo por esta visita (sessionStorage); sin sessionStorage no se exige.
const sinCuentaEstaVisita = () => { try { return typeof sessionStorage === 'undefined' || !!sessionStorage.getItem('exani-sinCuenta'); } catch (e) { return true; } };
const requiereLogin = () => !syncCfg() && !sinCuentaEstaVisita();
// Cada cuenta guarda en su propia base local: al entrar con otra no se mezcla ni se le sube el progreso anterior. Ninguna base se borra.
// La base original es de la primera cuenta que confirme que ese avance es suyo. Sin sesión se sigue en la última usada.
function baseLocal() {
  try {
    const cfg = syncCfg();
    if (!cfg || cfg.modo !== 'cuenta') return localStorage.getItem('exani-base') || 'ceneval-lab';
    const dueno = localStorage.getItem('exani-dueno');
    const base = (dueno ? cfg.email === dueno : !cfg.ajeno) ? 'ceneval-lab' : 'ceneval-lab:' + cfg.email;
    localStorage.setItem('exani-base', base);
    return base;
  } catch (e) { return 'ceneval-lab'; }   // sin localStorage tampoco hay sesión
}
// Si la base original no tiene dueño y guarda avance, solo se une a una cuenta cuando confirmas que es tuyo. -> false: no lo es.
function reclamaBase(cfg) {
  if (localStorage.getItem('exani-dueno')) return true;
  const hay = A.state.log.length || Object.values(A.leidos || {}).some(Boolean) || Object.keys(A.apuntes || {}).length || Object.keys(A.tarjetaSrs || {}).length;
  // Quien ya sincronizaba desde este equipo (cfg.ultima) no necesita responder.
  if (!hay || cfg.ultima || confirm(`En este equipo hay avance guardado. ¿Es tuyo?\n\nAceptar: sí, se une a ${cfg.email}.\nCancelar: no, ${cfg.email} empieza sin él y ese avance se queda aquí.`)) { localStorage.setItem('exani-dueno', cfg.email); return true; }
  syncGuarda({ ...cfg, ajeno: true, codigoViejo: undefined });
  return false;
}
A.sync = { enCurso: false, aplicando: false, error: '', info: '', timer: null, fallos: 0 };

async function rpc(nombre, args, token) {
  const r = await fetch(`${SYNC_URL}/rest/v1/rpc/${nombre}`, { method: 'POST', headers: { apikey: SYNC_KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(args) });
  if (r.status === 401 && token) throw new Error('Tu sesión caducó: vuelve a entrar con tu correo.');
  if (!r.ok) throw new Error('El servidor respondió ' + r.status);
  return r.json();
}
// Cuenta con correo (Supabase Auth, código de un solo uso por email). La sesión vive en localStorage junto al resto de la config, nunca en el respaldo JSON.
async function authFetch(ruta, cuerpo, token) {
  const r = await fetch(`${SYNC_URL}/auth/v1/${ruta}`, { method: 'POST', headers: { apikey: SYNC_KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 429 ? 'Se enviaron demasiados correos; espera unos minutos.' : /expired or invalid/i.test(j.msg || j.message || '') ? 'El código es incorrecto o ya caducó. Pide uno nuevo.' : j.msg || j.error_description || j.message || 'Error ' + r.status);
  return j;
}
const sesionDe = (j, base) => ({ ...base, modo: 'cuenta', email: (j.user && j.user.email) || base.email, access: j.access_token, refresh: j.refresh_token, expira: Date.now() + (j.expires_in || 3600) * 1000 });
// Devuelve un token vigente; si está por vencer lo renueva (el token de renovación rota, por eso se guarda de inmediato).
async function tokenCuenta() {
  let cfg = syncCfg();
  if (cfg.expira - 60000 < Date.now()) {
    try { cfg = sesionDe(await authFetch('token?grant_type=refresh_token', { refresh_token: cfg.refresh }), cfg); syncGuarda(cfg); }
    catch (e) { throw new Error('Tu sesión caducó: vuelve a entrar con tu correo.'); }
  }
  return cfg.access;
}
// Lo asíncrono (IndexedDB) se lee antes; el resto se toma, se une y se asigna SIN esperas en medio, para que ninguna respuesta tuya se cuele y se pierda.
async function leeExtras() {
  const guardadas = Object.entries(await A.store.all('sesiones'));
  const hist = Object.fromEntries(guardadas.filter(([k]) => k.startsWith('hist-')));
  const actividad = Object.fromEntries(guardadas.filter(([k]) => k.startsWith('act-')));
  return { hist, actividad, repasos: await A.store.all('tarjetas'), fechaExamen: (await A.store.get('config', 'fechaExamen')) || '', fechaExamenTs: (await A.store.get('config', 'fechaExamenTs')) || 0 };
}
function uneYAsigna(extras, remoto) {
  const m = unirSnapshots({ state: A.state, leidos: A.leidos, leidosTs: A.leidosTs, tarjetaSrs: A.tarjetaSrs, ankiEdits: A.ankiEdits, diagPartes: A.diagPartes, temaEnCurso: A.temaEnCurso, apuntes: A.apuntes, expuestas: A.expuestas, ...extras }, remoto);
  A.apuntes = m.apuntes || {};
  A.state = m.state; A.leidos = m.leidos; A.leidosTs = m.leidosTs; A.tarjetaSrs = m.tarjetaSrs; A.ankiEdits = m.ankiEdits;
  A.diagPartes = m.diagPartes; A.temaEnCurso = m.temaEnCurso; A.expuestas = m.expuestas;
  return m;
}
async function guardaLocal(m) {
  A.sync.aplicando = true;
  try {
    await A.store.put('intentos', 'state', A.state); await A.store.put('config', 'leidos', A.leidos); await A.store.put('config', 'leidosTs', A.leidosTs);
    await A.store.put('config', 'tarjetaSrs', A.tarjetaSrs); await A.store.put('config', 'ankiEdits', A.ankiEdits);
    await A.store.put('config', 'apuntes', A.apuntes); await A.store.put('config', 'expuestas', A.expuestas);
    await A.store.put('config', 'diagPartes', A.diagPartes); await A.store.put('config', 'temaEnCurso', A.temaEnCurso);
    if (m.fechaExamen || m.fechaExamenTs) await A.store.put('config', 'fechaExamen', m.fechaExamen);
    if (m.fechaExamenTs) await A.store.put('config', 'fechaExamenTs', m.fechaExamenTs);
    for (const [k, v] of Object.entries(m.hist)) await A.store.put('sesiones', k, v);
    for (const [almacen, todo] of [['tarjetas', m.repasos], ['sesiones', m.actividad]]) {   // solo lo que este equipo no tenía
      const ya = await A.store.all(almacen);
      for (const [k, v] of Object.entries(todo || {})) if (!ya[k]) await A.store.put(almacen, k, v);
    }
    await cargaAprobados();
  } finally { A.sync.aplicando = false; }
}

// Trae lo de la nube, lo une con lo local, guarda el resultado en ambos lados. Reintenta si otro dispositivo escribió mientras tanto.
async function sincronizar() {
  let cfg = syncCfg();
  if (!cfg || A.sync.enCurso || A.pausada) return false;
  if (baseLocal() !== A.base || (cfg.modo === 'cuenta' && !cfg.ajeno && !reclamaBase(cfg))) { A.pausada = true; location.reload(); return true; }   // otra cuenta: se abre su base antes de unir nada
  if (!cfg.id) { cfg = { ...cfg, id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random() }; syncGuarda(cfg); }
  A.sync.enCurso = true; A.sync.error = '';
  try {
    const cuenta = cfg.modo === 'cuenta', clave = cuenta ? null : await claveDe(cfg.codigo);
    const getRemoto = async () => (cuenta ? rpc('exani_cuenta_get', {}, await tokenCuenta()) : rpc('exani_sync_get', { p_clave: clave }));
    const putRemoto = async (datos, base) => (cuenta ? rpc('exani_cuenta_put', { p_datos: datos, p_base: base }, await tokenCuenta()) : rpc('exani_sync_put', { p_clave: clave, p_datos: datos, p_base: base }));
    // Pasando de código a cuenta: lo que hay bajo el código se suma a la cuenta y, solo si la subida salió bien, se borra para que el código deje de servir.
    const claveVieja = cuenta && cfg.codigoViejo ? await claveDe(cfg.codigoViejo) : null;
    const viejo = claveVieja ? await rpc('exani_sync_get', { p_clave: claveVieja }) : null;
    for (let intento = 0; intento < 3; intento++) {
      const remoto = await getRemoto();
      const extras = await leeExtras();
      extras.dispositivos = { ...(cfg.dispositivos || {}), [cfg.id]: { nombre: cfg.nombre || nombreDispositivo(navigator.userAgent), ultima: Date.now() } };
      const unido = uneYAsigna(extras, viejo && viejo.datos ? unirSnapshots(remoto && remoto.datos, viejo.datos) : remoto && remoto.datos);
      await guardaLocal(unido);
      if ((syncCfg() || {}).email !== cfg.email) return false;   // se cerró o cambió la sesión mientras tanto: no subir con la de otro
      // shortcut: el límite de la copia es 2 MB con cuenta y 1 MB con código (si se pasa no sube nada); lo más viejo de los historiales
      // queda solo en el equipo. Si alguien pasa de estos topes, pasar los historiales a tablas propias.
      const sube = { ...unido, repasos: masRecientes(unido.repasos, cuenta ? 5000 : 2000, horaRepaso), actividad: masRecientes(unido.actividad, cuenta ? 1000 : 400, horaActividad) };
      const r = await putRemoto(sube, remoto ? remoto.actualizado : null);
      if (r.ok) {
        const act = syncCfg();
        if (act) syncGuarda({ ...act, ultima: Date.now(), dispositivos: unido.dispositivos });
        if (claveVieja) { try { await rpc('exani_sync_borrar', { p_clave: claveVieja }); const a2 = syncCfg(); if (a2) { delete a2.codigoViejo; syncGuarda(a2); } } catch (e) { /* se reintenta en la próxima sincronización */ } } A.sync.fallos = 0; return true; }
    }
    throw new Error('Otro dispositivo escribió al mismo tiempo. Intenta de nuevo.');
  } catch (e) {
    const sesion = /sesión/.test(e.message || '');
    A.sync.error = (e.message || String(e)) + (sesion ? '' : ' Si el servidor estaba dormido, vuelve a intentarlo en un minuto.');
    // Sin conexión o servidor dormido: reintenta solo, esperando cada vez más (1, 2, 4, 8 y 16 min), sin perder nada porque todo queda local.
    if (!sesion && A.sync.fallos < 5) { clearTimeout(A.sync.timer); A.sync.timer = setTimeout(sincronizar, 60000 * 2 ** A.sync.fallos); A.sync.fallos += 1; }
    return false;
  }
  finally { A.sync.enCurso = false; }
}
// Tras cualquier cambio de progreso, sincroniza 15 s después (junta varios cambios en una sola subida).
function programaSync() {
  if (!syncCfg() || A.sync.aplicando) return;
  clearTimeout(A.sync.timer);
  A.sync.timer = setTimeout(sincronizar, 15000);
}

// El código se muestra oculto: hay que pulsar para verlo o copiarlo, para que no quede a la vista de quien mire la pantalla.
function codigoCaja(codigo) {
  const txt = h('span', { class: 'codigo' }, '••••-••••-••••-••••-••••'); let visible = false;
  const ver = h('button', { class: 'btn alt', onclick: () => { visible = !visible; txt.textContent = visible ? codigo : '••••-••••-••••-••••-••••'; ver.textContent = visible ? 'Ocultar' : 'Mostrar'; } }, 'Mostrar');
  const copia = h('button', { class: 'btn alt', onclick: async () => { try { await navigator.clipboard.writeText(codigo); copia.textContent = 'Copiado'; } catch (e) { copia.textContent = 'No se pudo copiar'; } } }, 'Copiar');
  return h('div', { class: 'row' }, txt, ver, copia);
}

// Lista de dispositivos que ya se sincronizaron con este código, con su última vez. «Esta» marca el dispositivo actual; el nombre se puede cambiar.
function listaDispositivos(cfg) {
  const ds = Object.entries(cfg.dispositivos || {}).sort((a, b) => b[1].ultima - a[1].ultima);
  if (!ds.length) return h('p', { class: 'muted' }, 'Aún no hay dispositivos en la lista: pulsa «Sincronizar ahora».');
  const nombre = h('input', { type: 'text', value: cfg.nombre || nombreDispositivo(navigator.userAgent), maxlength: '30', 'aria-label': 'Nombre de este dispositivo' });
  const guarda = h('button', { class: 'btn alt', onclick: async () => { syncGuarda({ ...syncCfg(), nombre: nombre.value.trim() || nombreDispositivo(navigator.userAgent) }); await sincronizar(); viewSync(); } }, 'Guardar nombre');
  return h('div', {}, h('h2', {}, `Dispositivos sincronizados (${ds.length})`),
    h('ul', { class: 'dispositivos' }, ...ds.map(([id, d]) => h('li', {}, h('b', {}, d.nombre), id === cfg.id ? ' (este dispositivo)' : '', ' — última vez: ' + new Date(d.ultima).toLocaleString()))),
    h('p', { class: 'muted' }, 'Nombre de este dispositivo:'), h('div', { class: 'form' }, nombre, guarda));
}

// Vuelta de «Entrar con Google»: Supabase regresa a la app con la sesión en el hash (#access_token=...). Se guarda, se limpia la barra y se sincroniza.
// Devuelve true si la URL traía una sesión (o un error de Google), para que el arranque no sincronice dos veces.
async function recogeSesionOAuth() {
  if (!/^#(access_token|error)=/.test(location.hash)) return false;
  const p = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', location.pathname + location.search + '#/cuenta');   // los tokens no se quedan en la barra ni en el historial
  const inicio = +localStorage.getItem('exani-oauth') || 0; localStorage.removeItem('exani-oauth');
  if (p.get('access_token') && (!inicio || Date.now() - inicio > 600000)) { A.sync.error = 'Se ignoró un enlace de inicio de sesión que no empezaste tú. Si querías entrar, pulsa «Entrar con Google».'; return true; }
  if (p.get('error')) { A.sync.error = 'Google no permitió entrar: ' + (p.get('error_description') || p.get('error')); return true; }
  try {
    const r = await fetch(`${SYNC_URL}/auth/v1/user`, { headers: { apikey: SYNC_KEY, Authorization: 'Bearer ' + p.get('access_token') } });
    if (!r.ok) throw new Error('Error ' + r.status);
    const viejo = syncCfg() || {};
    syncGuarda(sesionDe({ user: await r.json(), access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: +p.get('expires_in') || 3600 }, { id: viejo.id, nombre: viejo.nombre, ultima: 0, codigoViejo: viejo.modo !== 'cuenta' ? viejo.codigo : undefined }));
    if (!(await sincronizar())) { const e = A.sync.error; syncGuarda(null); A.sync.error = 'Entraste con Google, pero no se pudo sincronizar: ' + e; }
  } catch (e) { A.sync.error = 'No se pudo entrar con Google: ' + e.message; }
  return true;
}
const entrarGoogle = () => { try { localStorage.setItem('exani-oauth', String(Date.now())); } catch (e) { /* sin localStorage */ } location.href = `${SYNC_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(urlApp())}`; };
const urlApp = () => location.origin + location.pathname.replace(/index\.html$/, '');

// Entrar con correo: se pide un código, llega por email y se escribe aquí. Funciona igual en el primer dispositivo y en los demás.
function entrarCorreo(msg, alTerminar = () => viewSync()) {
  const correo = h('input', { type: 'email', placeholder: 'tu@correo.com', autocomplete: 'email', inputmode: 'email', 'aria-label': 'Correo' });
  const codigo = h('input', { type: 'text', placeholder: 'Código del correo', autocomplete: 'one-time-code', inputmode: 'numeric', maxlength: '10', 'aria-label': 'Código del correo' });
  const limpio = () => correo.value.trim().toLowerCase();
  const pide = h('button', { class: 'btn', onclick: async () => {
    if (!/^\S+@\S+\.\S+$/.test(limpio())) { msg.textContent = 'Escribe un correo válido.'; return; }
    msg.textContent = 'Enviando…';
    try { await authFetch('otp', { email: limpio(), create_user: true }); msg.textContent = 'Te enviamos un código a ' + limpio() + '. Revisa también la carpeta de spam y escríbelo abajo.'; }
    catch (e) { msg.textContent = 'No se pudo enviar el código: ' + e.message; }
  } }, 'Enviarme un código');
  const entra = h('button', { class: 'btn alt', onclick: async () => {
    if (!codigo.value.trim()) { msg.textContent = 'Escribe el código que llegó a tu correo.'; return; }
    msg.textContent = 'Verificando…';
    try {
      const j = await authFetch('verify', { type: 'email', email: limpio(), token: codigo.value.trim() });
      const viejo = syncCfg() || {};
      syncGuarda(sesionDe(j, { id: viejo.id, nombre: viejo.nombre, ultima: 0, codigoViejo: viejo.modo !== 'cuenta' ? viejo.codigo : undefined }));
      if (!(await sincronizar())) { const e = A.sync.error; syncGuarda(null); msg.textContent = 'Entraste, pero no se pudo sincronizar: ' + e; return; }
      alTerminar();
    } catch (e) { msg.textContent = 'No se pudo entrar: ' + e.message; }
  } }, 'Entrar');
  const google = h('button', { class: 'btn', onclick: entrarGoogle }, 'Entrar con Google');
  return h('div', {}, h('h2', {}, 'Entrar con Google'), h('p', {}, 'Un toque con tu cuenta de Google. Hazlo igual en cada dispositivo y todos compartirán tu progreso.'), google,
    h('h2', {}, 'O con un código por correo'), h('p', {}, 'Escribe tu correo, te llega un código y entras.'),
    h('div', { class: 'form' }, correo, pide), h('div', { class: 'form' }, codigo, entra));
}

// Cierra la sesión (o desconecta el código) en este dispositivo tras confirmar. Devuelve true si se cerró. Tu progreso local y el de la nube se conservan.
function cerrarSesion(confirmar = true) {
  const cfg = syncCfg(), cuenta = !!cfg && cfg.modo === 'cuenta';
  if (!cfg || (confirmar && !confirm(cuenta ? 'Se cerrará tu sesión en este dispositivo. Tu progreso aquí y en la nube se conserva.' : 'Este dispositivo dejará de sincronizarse. Tu progreso aquí y en la nube se conserva.'))) return false;
  if (cuenta) authFetch('logout?scope=local', {}, cfg.access).catch(() => {});   // revoca SOLO la sesión de este dispositivo (scope=local): el usuario se comparte con otras apps y un cierre global las desconectaría. Sin red, igual se cierra aquí
  syncGuarda(null);
  try { sessionStorage.removeItem('exani-sinCuenta'); } catch (e) { /* sin sessionStorage */ }   // al cerrar sesión vuelve la pantalla de inicio
  return true;
}

// Para equipos compartidos: cierra la sesión y quita de aquí el avance de esa cuenta. Antes confirma que todo está en la nube; si no, no quita nada.
async function cerrarYQuitar(msg) {
  msg.textContent = 'Guardando en la nube antes de quitar nada…';
  const ok = await sincronizar();
  if (A.pausada) return;
  if (!ok) { msg.textContent = 'No se quitó nada: no se pudo comprobar que tu avance está en la nube. ' + A.sync.error; return; }
  const reportes = Object.keys(A.reportes || {}).length;
  if (!confirm('Tu avance y tus notas ya están en la nube. Se quitarán de este equipo y se cerrará tu sesión. Un examen a medias no se guarda en la nube y se perderá.' + (reportes ? ' Tus preguntas reportadas (' + reportes + ') tampoco: descarga antes la lista.' : '') + ' ¿Continuar?')) { msg.textContent = ''; return; }
  A.pausada = true; clearTimeout(A.sync.timer);   // que nada vuelva a escribir mientras se quita
  A.avisa({ pausa: true });   // las otras pestañas dejan de guardar; replaceAll las recarga al final
  cerrarSesion(false);
  olvidaAbiertas();
  await A.store.replaceAll({});
  if (A.base === 'ceneval-lab') localStorage.removeItem('exani-dueno');
  location.reload();
}
const botonQuitar = (msg) => h('button', { class: 'btn alt', onclick: () => cerrarYQuitar(msg) }, 'Cerrar sesión y quitar mi avance de este equipo');

// Pop-up al abrir la app: si este dispositivo sincroniza con un código (sin cuenta), avisa y ofrece pasar a Google. «Ahora no» lo oculta hasta la próxima visita.
function popupCuenta() {
  const cfg = syncCfg();
  if (!cfg || cfg.modo === 'cuenta') return;
  try { if (sessionStorage.getItem('exani-popupCuenta')) return; } catch (e) { return; }   // sin sessionStorage no se muestra
  const cierra = () => { try { sessionStorage.setItem('exani-popupCuenta', '1'); } catch (e) { /* nada */ } capa.remove(); };
  const principal = h('button', { class: 'btn', onclick: () => { cierra(); entrarGoogle(); } }, 'Entrar con Google');
  const capa = h('div', { class: 'popup-fondo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Iniciar sesión con Google' },
    h('div', { class: 'popup' }, h('h2', {}, 'Ya sincronizas con un código'),
      h('p', {}, 'Este dispositivo no tiene una cuenta. Entra con tu cuenta de Google: tu progreso pasa a ella sin perder nada y el código se borra de la nube, para que nadie más pueda usarlo.'),
      h('div', { class: 'row' }, principal, h('button', { class: 'btn alt', onclick: () => { cierra(); location.hash = '#/sync'; } }, 'Usar correo'), h('button', { class: 'btn alt', onclick: cierra }, 'Ahora no'))));
  document.body.appendChild(capa);
  modal(capa, cierra);
}

// Pantalla de inicio de sesión: lo primero que se ve sin sesión. Reusa Google y el código por correo de entrarCorreo.
function viewEntrar() {
  const msg = h('p', { class: 'muted' }, A.sync.error ? 'Error: ' + A.sync.error : A.sync.info);
  mount(A.aviso ? h('div', { class: 'aviso' }, A.aviso) : null, h('main', { class: 'entrar' },
    h('section', { class: 'hero' }, h('h1', {}, 'Estudia Exani III'), h('p', {}, 'Tu preparación para el EXANI-III. Entra con tu cuenta y tu progreso te sigue en el celular y en la computadora.')),
    entrarCorreo(msg, () => render()), msg,
    h('p', {}, h('button', { class: 'btn alt', onclick: () => { try { sessionStorage.setItem('exani-sinCuenta', '1'); } catch (e) { /* sin sessionStorage */ } render(); } }, 'Continuar sin cuenta')),
    h('p', { class: 'muted' }, 'Sin cuenta, tu progreso se queda solo en este dispositivo y esta pantalla volverá a aparecer la próxima vez que abras la app.')));
}

function viewSync() {
  const cfg = syncCfg();
  const msg = h('p', { class: 'muted' }, A.sync.error ? 'Error: ' + A.sync.error : '');
  const entrada = h('input', { type: 'text', placeholder: 'XXXX-XXXX-XXXX-XXXX-XXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
  const conecta = async (codigo) => {
    msg.textContent = 'Sincronizando…';
    syncGuarda({ codigo, ultima: 0 });
    const ok = await sincronizar();
    if (!ok) { syncGuarda(null); msg.textContent = 'No se pudo conectar: ' + A.sync.error; return; }
    viewSync();
  };
  const cuenta = cfg && cfg.modo === 'cuenta';
  const cuerpo = cfg ? [
    ...(cuenta ? [] : [h('div', { class: 'cuenta-card' }, h('h2', {}, 'Pasar a una cuenta'), h('p', {}, 'Ahora sincronizas con un código. Entra con Google o con tu correo: tu progreso, el de aquí y el que esté bajo el código, pasa a tu cuenta sin perder nada. Después el código se borra de la nube y deja de funcionar para cualquiera que lo tenga. Haz lo mismo en cada dispositivo.'), entrarCorreo(msg))]),
    h('p', {}, h('b', {}, 'Sincronización activa. '), cfg.ultima ? 'Última vez: ' + new Date(cfg.ultima).toLocaleString() : 'Aún no se ha sincronizado.'),
    ...(cuenta ? [h('p', {}, 'Sesión iniciada como ', h('b', {}, cfg.email), '. En otro dispositivo, entra con este mismo correo.')] : [
      h('p', {}, 'Tu código para conectar otros dispositivos:'), codigoCaja(cfg.codigo.match(/.{4}/g).join('-')),
      h('p', { class: 'aviso-compl' }, 'Guárdalo como una contraseña (por ejemplo en tu gestor de contraseñas): quien lo tenga puede ver y cambiar tu progreso. No aparece en el respaldo JSON. Si crees que alguien lo vio, desconecta y crea uno nuevo.')]),
    listaDispositivos(cfg),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => { msg.textContent = 'Sincronizando…'; await sincronizar(); viewSync(); } }, 'Sincronizar ahora'),
      h('button', { class: 'btn alt', onclick: () => { if (cerrarSesion()) render(); } }, cuenta ? 'Cerrar sesión en este dispositivo' : 'Desconectar este dispositivo'), cuenta ? botonQuitar(msg) : null),
  ] : [
    entrarCorreo(msg),
    h('details', {}, h('summary', {}, 'Avanzado: sincronizar con un código secreto, sin correo'),
      h('h2', {}, 'Primer dispositivo'), h('p', {}, 'Crea un código y sube tu progreso actual.'),
      h('button', { class: 'btn', onclick: () => conecta(normalizaCodigo(generaCodigo())) }, 'Crear código y sincronizar'),
      h('h2', {}, 'Otro dispositivo'), h('p', {}, 'Escribe el código que creaste en el primer dispositivo. Se unirá su progreso con el de aquí, sin borrar nada.'),
      h('div', { class: 'form' }, entrada, h('button', { class: 'btn alt', onclick: () => { const c = normalizaCodigo(entrada.value); if (!c) { msg.textContent = 'El código debe tener 20 letras y números.'; return; } conecta(c); } }, 'Conectar con este código'))),
  ];
  page('#/sync', h('h1', {}, 'Sincronizar dispositivos'),
    h('p', {}, 'Tu progreso (respuestas, repasos, lecciones leídas, simulacros) se une entre tu celular y tu computadora. Sigue funcionando sin conexión: se sincroniza cuando hay internet.'),
    ...cuerpo, msg);
}
