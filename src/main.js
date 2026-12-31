const RUTAS = [
  [/^#\/aula\/aprender(?:\/([^/]+)(?:\/([^/]+)(?:\/(.+))?)?)?$/, (m) => viewAprender(m[1], m[2] && decodeURIComponent(m[2]), m[3] && decodeURIComponent(m[3]))],
  [/^#\/aula\/repaso(?:\/([^/]+))?$/, (m) => viewRepaso(m[1])],
  [/^#\/aula\/mapa$/, () => viewMapa()],
  [/^#\/aula\/practicar(?:\/([^/]+))?$/, (m) => viewPracticarTemas(m[1])],
  [/^#\/aula\/([^/]+)\/(.+)$/, (m) => viewAprender(m[1], decodeURIComponent(m[2]))], // enlaces antiguos a un tema
  [/^#\/aula$/, () => viewPlan()],
  [/^#\/practica$/, () => viewPractica()],
  [/^#\/sesion$/, () => viewSesion()],
  [/^#\/formulas$/, () => viewFormulas()],
  [/^#\/reportes$/, () => viewReportes()],
  [/^#\/videos$/, () => viewVideos()],
  [/^#\/notas$/, () => viewNotas()],
  [/^#\/lectura$/, () => viewLectura()],
  [/^#\/lectura\/(.+)$/, (m) => viewTexto(decodeURIComponent(m[1]))],
  [/^#\/simulacro\/revision\/(\d+)(?:\/(todas|reporte|falladas|blanco|marcadas))?$/, (m) => viewRevision(m[1], m[2])],
  [/^#\/simulacro$/, () => viewSimulacro()],
  [/^#\/ruta$/, () => viewRuta()],
  [/^#\/mas$/, () => viewMas()],
  [/^#\/errores$/, () => viewErrores()],
  [/^#\/anki$/, () => viewAnki()],
  [/^#\/biblioteca$/, () => viewBiblioteca()],
  [/^#\/entrar$/, () => viewEntrar()],
  [/^#\/sync$/, () => viewSync()],
  [/^#\/cuenta$/, () => viewCuenta()],
  [/^#\/progreso$/, () => viewProgreso()],
  [/^#\/estadisticas(?:\/([a-z]+))?$/, (m) => viewEstadisticas(m[1])],
  [/^#?\/?$/, () => viewDashboard()],
];

const BUILD_ID = '__BUILD__';   // build.js lo reemplaza por el hash de esta versión (el mismo que usa el service worker)

function render() {
  if (EX && EX.timer) { clearInterval(EX.timer); }
  if (A.pausada) return;
  const hash = location.hash || '#/';
  if (hash !== '#/simulacro') A.abierto = null;   // al volver a Simulacros se muestra el menú
  if (requiereLogin()) return viewEntrar();   // sin sesión: pantalla de inicio de sesión, sea cual sea el enlace
  if (document.querySelectorAll) document.querySelectorAll('.popup-ruta').forEach((e) => e.remove());   // las ventanas de ruta no sobreviven al cambio de pantalla
  if (hash === '#/') popupDiagnostico();   // al abrir la app sin avance: ofrece el diagnóstico (una vez por sesión)
  for (const [re, fn] of RUTAS) { const m = hash.match(re); if (m) return fn(m); }
  viewDashboard();
}

// Instalable y con caché: el service worker solo existe en http(s); con doble clic (file://) la app funciona igual, sin caché.
function registrarSw() {
  if (typeof navigator === 'undefined' || !navigator.serviceWorker || !/^https?:/.test(location.protocol)) return;
  const tenia = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (tenia) avisoActualizacion(); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});   // evita que el móvil borre tu progreso
}
function avisoActualizacion() {
  if (document.querySelector('.actualiza')) return;
  document.body.append(h('div', { class: 'actualiza', role: 'status' }, 'Hay una versión nueva de Estudia Exani III. ',
    h('button', { class: 'btn', onclick: () => location.reload() }, 'Actualizar'), h('button', { class: 'btn alt', onclick: (e) => e.target.parentNode.remove() }, 'Luego')));
}

// Varias pestañas a la vez: cada una avisa lo que guardó y las demás lo releen, para que ninguna escriba encima con datos viejos.
const EN_MEMORIA = ['leidos', 'leidosTs', 'temaEnCurso', 'diagPartes', 'apuntes', 'expuestas', 'ultima', 'tarjetaSrs', 'ankiEdits', 'ankiExport', 'reportes', 'sesionHoy'];
async function relee({ s, k, pausa, recarga }) {
  if (recarga) return location.reload();
  if (pausa) { A.pausada = true; clearTimeout(A.sync.timer); return; }   // otra pestaña está quitando los datos: no escribir
  const v = await A.store.get(s, k);
  if (k === 'actual') return sigueExamen(v);
  if (s === 'intentos') A.state = v || emptyState();
  else if (s === 'config' && EN_MEMORIA.includes(k)) A[k] = v;
  if (s === 'intentos' || k.startsWith('hist-')) await cargaAprobados();
}
function enlazaPestanas() {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const canal = new BroadcastChannel('exani:' + A.base);
  canal.onmessage = (e) => relee(e.data);
  return (dato) => canal.postMessage(dato);
}

async function boot() {
  const D = window.__DATA__ || {};
  A.bank = D.preguntas || []; A.temario = D.temario || []; A.lecciones = D.lecciones || {};
  A.tarjetas = (D.tarjetas || []).concat(D.tarjetas_imagen || []); A.biblioteca = D.biblioteca || [];
  A.videos = unirSubtemas({ lecciones: A.lecciones, preguntas: A.bank, tarjetas: A.tarjetas, videos: D.videos || [] });
  A.base = baseLocal();
  try { A.store = await createIdbStore(A.base); }
  catch (e) {
    A.store = createMemoryStore();
    A.aviso = 'Tu navegador no permite guardar datos locales: el progreso se perderá al cerrar. Usa Chrome o Edge en una ventana normal.';
  }
  A.state = (await A.store.get('intentos', 'state')) || emptyState();
  A.leidos = (await A.store.get('config', 'leidos')) || {};
  // Lecciones de «Método» que se fusionaron: lo que ya estaba leído sigue leído con el título nuevo.
  const FUSION = { 'Experimental, cuasiexperimental y no experimental': 'Diseños de investigación: experimental, cuasiexperimental y no experimental', 'Diseños experimentales, cuasiexperimentales y no experimentales': 'Diseños de investigación: experimental, cuasiexperimental y no experimental',
    'Tipos de muestreo': 'Población, muestra y tipos de muestreo', 'Población, muestra y técnicas de muestreo': 'Población, muestra y tipos de muestreo',
    'Tipos de validez y confiabilidad': 'Validez y confiabilidad: tipos, consistencia interna y triangulación', 'Validez, confiabilidad, consistencia interna y triangulación': 'Validez y confiabilidad: tipos, consistencia interna y triangulación' };
  let migrado = false;
  for (const [viejo, nuevo] of Object.entries(FUSION)) { const kv = 'metodologia|Método|' + viejo; if (A.leidos[kv]) { A.leidos['metodologia|Método|' + nuevo] = A.leidos[kv]; delete A.leidos[kv]; migrado = true; } }
  if (migrado) await A.store.put('config', 'leidos', A.leidos);
  A.temaEnCurso = (await A.store.get('config', 'temaEnCurso')) || null;
  A.diagPartes = (await A.store.get('config', 'diagPartes')) || {};
  A.sesion = (await A.store.get('sesiones', 'actual')) || null;
  if (A.sesion && location.hash === '#/simulacro') A.abierto = A.sesion.id;   // recargar a media prueba la reanuda
  A.leidosTs = (await A.store.get('config', 'leidosTs')) || {};   // cuándo se marcó o desmarcó cada lección (para sincronizar)
  await cargaAprobados();
  A.apuntes = (await A.store.get('config', 'apuntes')) || {};
  A.expuestas = (await A.store.get('config', 'expuestas')) || {};   // preguntas mostradas en exámenes sin terminar
  A.ultima = (await A.store.get('config', 'ultima')) || {};   // última lección abierta de cada tema (solo en este dispositivo)
  A.tarjetaSrs = (await A.store.get('config', 'tarjetaSrs')) || {};   // repaso espaciado de tarjetas: una entrada por tarjeta vista
  A.ankiEdits = (await A.store.get('config', 'ankiEdits')) || {};     // correcciones del usuario a las tarjetas
  A.reportes = (await A.store.get('config', 'reportes')) || {};       // preguntas marcadas como malas
  A.sesionHoy = (await A.store.get('config', 'sesionHoy')) || null;
  A.ankiExport = (await A.store.get('config', 'ankiExport')) || {};   // cuándo se descargó cada mazo
  // Cualquier cambio de progreso programa una sincronización; al abrir o volver a la app también se sincroniza.
  const put0 = A.store.put.bind(A.store), borra0 = A.store.replaceAll.bind(A.store);
  A.avisa = enlazaPestanas();
  A.store.put = (s, k, v) => { if (A.pausada) return Promise.resolve(); const r = put0(s, k, v).then(() => A.avisa({ s, k })); programaSync(); return r; };
  A.store.replaceAll = (d) => borra0(d).then(() => A.avisa({ recarga: true }));
  // Entrar con otra cuenta en una pestaña cambia la base de datos de todas.
  window.addEventListener('storage', (e) => { if (e.key === 'exani-sync' && !A.pausada && baseLocal() !== A.base) { A.pausada = true; location.reload(); } });
  if (document.addEventListener) document.addEventListener('keydown', (e) => atajoDeTeclado(e));
  if (document.addEventListener) document.addEventListener('visibilitychange', () => { const visible = document.visibilityState === 'visible'; marcaPestana(visible); if (visible) { sigueTiempo(); sincronizar(); } else pausaTiempo(); });
  (await recogeSesionOAuth()) || sincronizar();
  window.addEventListener('hashchange', () => { if (location.hash !== '#/simulacro') pausaTiempo(true); });
  window.addEventListener('hashchange', render);
  registrarSw();
  vigilaActividad();
  render();
  if (!A.pausada) popupCuenta();
}
boot();
