// Reportar preguntas malas. Los reportes se guardan solo en este dispositivo y no tocan el progreso.
const MOTIVOS = ['La respuesta está mal', 'Confusa o con dos correctas', 'Falta información o tiene un error de texto', 'Otro problema'];
async function guardaReporte(id, motivo) {
  const r = { ...(A.reportes || {}) };
  if (motivo) r[id] = { motivo, ts: Date.now() }; else delete r[id];
  A.reportes = r;
  await A.store.put('config', 'reportes', r);
}

function cajaReporte(q) {
  const titulo = h('summary', {}), caja = h('div', {});
  const pinta = () => {
    const r = (A.reportes || {})[q.id];
    const marca = async (motivo) => { await guardaReporte(q.id, motivo); pinta(); };
    titulo.replaceChildren(r ? 'Reportada' : 'Reportar esta pregunta');
    caja.replaceChildren(...(r
      ? [h('p', { role: 'status' }, r.motivo + '. La ves en Más → Preguntas reportadas.'), h('button', { class: 'btn alt chico', onclick: () => marca(null) }, 'Quitar reporte')]
      : [h('p', { class: 'muted' }, '¿Qué está mal?'), ...MOTIVOS.map((m) => h('button', { class: 'btn alt chico', onclick: () => marca(m) }, m))]));
  };
  pinta();
  return h('details', { class: 'reportar' }, titulo, caja);
}

// La lista no muestra la clave: se puede abrir con un examen a medias.
function viewReportes() {
  const byId = new Map(A.bank.map((q) => [q.id, q]));
  const lista = Object.entries(A.reportes || {}).sort((a, b) => b[1].ts - a[1].ts);
  const texto = () => lista.map(([id, r]) => { const q = byId.get(id); return [id, 'Motivo: ' + r.motivo, ...(q ? [q.enunciado, ...Object.keys(q.opciones).sort().map((l) => l + ') ' + q.opciones[l])] : [])].join('\n'); }).join('\n\n');
  page('#/reportes', h('h1', {}, 'Preguntas reportadas'),
    h('p', { class: 'muted' }, 'Se guardan en este dispositivo. Descarga la lista y compártela para que se corrijan.'),
    lista.length ? h('button', { class: 'btn', onclick: () => descargaAnki(texto(), 'preguntas-reportadas.txt') }, `Descargar lista (${lista.length})`)
      : h('p', {}, 'Aún no has reportado ninguna. El botón está debajo de cada pregunta.'),
    lista.map(([id, r]) => { const q = byId.get(id);
      return h('div', { class: 'reporte' }, h('b', {}, q ? q.enunciado : id), h('p', { class: 'muted' }, q ? `${r.motivo} · ${q.tema} · ${ORIGEN_ETIQUETA[q.origen]}` : `${r.motivo} · ya no está en el banco`),
        h('button', { class: 'btn alt chico', onclick: async () => { await guardaReporte(id, null); viewReportes(); } }, 'Quitar'));
    }));
}
