const RUTAS = [
  [/^#\/aula\/aprender(?:\/([^/]+)(?:\/(.+))?)?$/, (m) => viewAprender(m[1], m[2] && decodeURIComponent(m[2]))],
  [/^#\/aula\/practicar(?:\/([^/]+))?$/, (m) => viewPracticarTemas(m[1])],
  [/^#\/aula\/([^/]+)\/(.+)$/, (m) => viewAprender(m[1], decodeURIComponent(m[2]))], // enlaces antiguos a un tema
  [/^#\/aula$/, () => viewPlan()],
  [/^#\/practica$/, () => viewPractica()],
  [/^#\/simulacro$/, () => viewSimulacro()],
  [/^#\/errores$/, () => viewErrores()],
  [/^#\/anki$/, () => viewAnki()],
  [/^#\/biblioteca$/, () => viewBiblioteca()],
  [/^#\/progreso$/, () => viewProgreso()],
  [/^#?\/?$/, () => viewDashboard()],
];

function render() {
  if (EX && EX.timer) { clearInterval(EX.timer); }
  const hash = location.hash || '#/';
  for (const [re, fn] of RUTAS) { const m = hash.match(re); if (m) return fn(m); }
  viewDashboard();
}

async function boot() {
  const D = window.__DATA__ || {};
  A.bank = D.preguntas || []; A.temario = D.temario || []; A.lecciones = D.lecciones || {};
  A.tarjetas = D.tarjetas || []; A.biblioteca = D.biblioteca || [];
  try { A.store = await createIdbStore(); }
  catch (e) {
    A.store = createMemoryStore();
    A.aviso = 'Tu navegador no permite guardar datos locales: el progreso se perderá al cerrar. Usa Chrome o Edge en una ventana normal.';
  }
  A.state = (await A.store.get('intentos', 'state')) || emptyState();
  window.addEventListener('hashchange', render);
  render();
}
boot();
