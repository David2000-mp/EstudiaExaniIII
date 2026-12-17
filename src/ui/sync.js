// Sincronización: unir el progreso de este dispositivo con el de la nube (Supabase) usando un código secreto.
// El código vive solo en localStorage (no en el respaldo JSON). Límite conocido: desmarcar una lección como leída en un dispositivo no se propaga.
const SYNC_LS = 'exani-sync';
const syncCfg = () => { try { return JSON.parse(localStorage.getItem(SYNC_LS)) || null; } catch (e) { return null; } };
const syncGuarda = (c) => (c ? localStorage.setItem(SYNC_LS, JSON.stringify(c)) : localStorage.removeItem(SYNC_LS));
A.sync = { enCurso: false, aplicando: false, error: '', timer: null, fallos: 0 };

async function rpc(nombre, args) {
  const r = await fetch(`${SYNC_URL}/rest/v1/rpc/${nombre}`, { method: 'POST', headers: { apikey: SYNC_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error('El servidor respondió ' + r.status);
  return r.json();
}
// Lo asíncrono (IndexedDB) se lee antes; el resto se toma, se une y se asigna SIN esperas en medio, para que ninguna respuesta tuya se cuele y se pierda.
async function leeExtras() {
  const hist = Object.fromEntries(Object.entries(await A.store.all('sesiones')).filter(([k]) => k.startsWith('hist-')));
  return { hist, fechaExamen: (await A.store.get('config', 'fechaExamen')) || '' };
}
function uneYAsigna(extras, remoto) {
  const m = unirSnapshots({ state: A.state, leidos: A.leidos, leidosTs: A.leidosTs, tarjetaSrs: A.tarjetaSrs, ankiEdits: A.ankiEdits, ...extras }, remoto);
  A.state = m.state; A.leidos = m.leidos; A.leidosTs = m.leidosTs; A.tarjetaSrs = m.tarjetaSrs; A.ankiEdits = m.ankiEdits;
  return m;
}
async function guardaLocal(m) {
  A.sync.aplicando = true;
  try {
    await A.store.put('intentos', 'state', A.state); await A.store.put('config', 'leidos', A.leidos); await A.store.put('config', 'leidosTs', A.leidosTs);
    await A.store.put('config', 'tarjetaSrs', A.tarjetaSrs); await A.store.put('config', 'ankiEdits', A.ankiEdits);
    if (m.fechaExamen) await A.store.put('config', 'fechaExamen', m.fechaExamen);
    for (const [k, v] of Object.entries(m.hist)) await A.store.put('sesiones', k, v);
  } finally { A.sync.aplicando = false; }
}

// Trae lo de la nube, lo une con lo local, guarda el resultado en ambos lados. Reintenta si otro dispositivo escribió mientras tanto.
async function sincronizar() {
  let cfg = syncCfg();
  if (!cfg || A.sync.enCurso) return false;
  if (!cfg.id) { cfg = { ...cfg, id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random() }; syncGuarda(cfg); }
  A.sync.enCurso = true; A.sync.error = '';
  try {
    const clave = await claveDe(cfg.codigo);
    for (let intento = 0; intento < 3; intento++) {
      const remoto = await rpc('exani_sync_get', { p_clave: clave });
      const extras = await leeExtras();
      extras.dispositivos = { ...(cfg.dispositivos || {}), [cfg.id]: { nombre: cfg.nombre || nombreDispositivo(navigator.userAgent), ultima: Date.now() } };
      const unido = uneYAsigna(extras, remoto && remoto.datos);
      await guardaLocal(unido);
      const r = await rpc('exani_sync_put', { p_clave: clave, p_datos: unido, p_base: remoto ? remoto.actualizado : null });
      if (r.ok) { syncGuarda({ ...cfg, ultima: Date.now(), dispositivos: unido.dispositivos }); A.sync.fallos = 0; return true; }
    }
    throw new Error('Otro dispositivo escribió al mismo tiempo. Intenta de nuevo.');
  } catch (e) {
    A.sync.error = (e.message || String(e)) + ' Si el servidor estaba dormido, vuelve a intentarlo en un minuto.';
    // Sin conexión o servidor dormido: reintenta solo, esperando cada vez más (1, 2, 4, 8 y 16 min), sin perder nada porque todo queda local.
    if (A.sync.fallos < 5) { clearTimeout(A.sync.timer); A.sync.timer = setTimeout(sincronizar, 60000 * 2 ** A.sync.fallos); A.sync.fallos += 1; }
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
  const cuerpo = cfg ? [
    h('p', {}, h('b', {}, 'Sincronización activa. '), cfg.ultima ? 'Última vez: ' + new Date(cfg.ultima).toLocaleString() : 'Aún no se ha sincronizado.'),
    h('p', {}, 'Tu código para conectar otros dispositivos:'), codigoCaja(cfg.codigo.match(/.{4}/g).join('-')),
    h('p', { class: 'aviso-compl' }, 'Guárdalo como una contraseña (por ejemplo en tu gestor de contraseñas): quien lo tenga puede ver y cambiar tu progreso. No aparece en el respaldo JSON. Si crees que alguien lo vio, desconecta y crea uno nuevo.'),
    listaDispositivos(cfg),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => { msg.textContent = 'Sincronizando…'; await sincronizar(); viewSync(); } }, 'Sincronizar ahora'),
      h('button', { class: 'btn alt', onclick: () => { if (confirm('Este dispositivo dejará de sincronizarse. Tu progreso aquí y en la nube se conserva.')) { syncGuarda(null); viewSync(); } } }, 'Desconectar este dispositivo')),
  ] : [
    h('h2', {}, 'Primer dispositivo'), h('p', {}, 'Crea un código y sube tu progreso actual.'),
    h('button', { class: 'btn', onclick: () => conecta(normalizaCodigo(generaCodigo())) }, 'Crear código y sincronizar'),
    h('h2', {}, 'Otro dispositivo'), h('p', {}, 'Escribe el código que creaste en el primer dispositivo. Se unirá su progreso con el de aquí, sin borrar nada.'),
    h('div', { class: 'form' }, entrada, h('button', { class: 'btn alt', onclick: () => { const c = normalizaCodigo(entrada.value); if (!c) { msg.textContent = 'El código debe tener 20 letras y números.'; return; } conecta(c); } }, 'Conectar con este código')),
  ];
  page('#/sync', h('h1', {}, 'Sincronizar dispositivos'),
    h('p', {}, 'Tu progreso (respuestas, repasos, lecciones leídas, simulacros) se une entre tu celular y tu computadora. Sigue funcionando sin conexión: se sincroniza cuando hay internet.'),
    ...cuerpo, msg);
}
