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
  const listos = temasListos(temas).length;
  const fecha = await A.store.get('config', 'fechaExamen');
  const dias = diasPara(fecha, now);
  const ritmo = await miRitmo(fecha || '');
  const inp = campoFecha(fecha || '', viewDashboard);

  // Inicio cabe en una pantalla: lo de hoy, cuatro cifras y las materias. Lo demás queda en «Más detalles».
  const dato = (grande, texto, ...mas) => h('div', { class: 'tile' }, h('big', {}, grande), texto, ...mas);
  const [ritmoNombre, ritmoColor] = RITMO_TXT[ritmo.estado];
  const areas = ORDEN_AREAS.filter((a) => a !== 'extra' || (stats.extra && stats.extra.respondidas));
  const c = syncCfg();
  const sesion = h('p', {}, h('a', { href: '#/cuenta' }, c && c.modo === 'cuenta' ? 'Sesión: ' + c.email : c ? 'Sincronizado con código' : 'Sin sesión: solo en este dispositivo'));
  page('#/', h('section', { class: 'hero' }, h('h1', {}, 'Tu preparación'),
      h('p', {}, total ? lineaCalificacion(await registrosExamen()) : null,
        h('a', { href: '#/estadisticas/ritmo', class: 'chip ' + ritmoColor, title: 'Ver mi ritmo de estudio' }, ritmoNombre)),
      h('p', {}, h('b', {}, 'Hoy: '), hoy.titulo),
      h('div', { class: 'acciones' },
        hoy.tipo === 'diagnostico' ? hoy.boton() : [h('a', { class: 'btn', href: '#/sesion' }, 'Sesión de hoy'), h('span', { class: 'secundaria' }, hoy.boton())]), completarDiagnostico(),
      c ? null : h('div', { class: 'hero-pie' }, sesion)),
    h('div', { class: 'grid resumen cuatro' },
      dato(listos + ' / ' + temas.length, 'temas listos'),
      dato(total ? pct(aciertos / total) : '—', 'aciertos'),
      dato(dias === null ? '—' : dias, 'días para el examen', dias === null ? h('div', {}, inp) : null),
      dato(distintas, 'preguntas distintas', h('span', { class: 'de-total' }, ` de ${A.bank.length}`))),
    h('div', { class: 'areas inicio', 'aria-label': 'Tu avance por área' }, areas.map((a) => {
      const s = stats[a] || { respondidas: 0, precision: 0 };
      const delArea = A.bank.filter((q) => q.area === a), unicas = delArea.filter((q) => A.state.intentos[q.id]).length;
      const detalle = s.respondidas ? `${plural(s.respondidas, 'intento', 'intentos')} · ${unicas} de ${delArea.length} preguntas distintas · ${pct(s.precision)} de aciertos` : 'Aún sin practicar';
      return h('a', { class: 'areacard area-' + a, href: '#/aula/aprender/' + a, title: AREA_NOMBRE[a] + ': ' + detalle, style: 'text-decoration:none;color:inherit' },
        h('div', { class: 't' }, AREA_CHIP[a]),
        h('div', { class: 'n' }, s.respondidas ? pct(s.precision) : '—'),
        h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(s.precision * 100)}%` })));
    })),
    h('details', { class: 'ayuda siempre' }, h('summary', {}, 'Más detalles'),
      h('p', {}, h('a', { href: '#/estadisticas' }, 'Ver detalle de la calificación'), ' · ', h('a', { href: '#/estadisticas/colmex' }, 'Meta COLMEX'), ' · ', h('a', { href: '#/estadisticas/ritmo' }, 'Mi ritmo de estudio')),
      h('div', { class: 'grid resumen' }, dato(total, 'intentos (incluye repeticiones)'), dato(horas.toFixed(1) + ' h', 'tiempo respondiendo')),
      c ? sesion : null,
      dias === null ? null : h('div', {}, h('b', {}, 'Fecha de tu examen'), inp),
      h('p', { class: 'muted' }, LISTO_TXT + ' Son los mismos temas que cuenta Mi ruta.')));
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
      h('p', { class: 'muted' }, 'El ritmo sale de una regresión lineal de tus últimas semanas. Conservador: 30 % menos que ese ritmo. Optimista: 30 % más. Son proyecciones de tu plan de estudio, no una probabilidad de aprobar el examen.')) : null);
}

// Solo aciertos propios: nada de calificaciones estimadas.
function tuAvance() {
  const cambios = avanceSemanal(A.state, A.bank, Date.now()).filter((c) => c.area !== 'extra');
  const fuertes = temasListos(temasConPreguntas(true)).map(([, t]) => t);
  const flojo = temasDebiles(A.state, A.bank)[0];
  return h('div', {}, h('h2', {}, 'Tu avance'),
    h('h3', {}, 'Últimos 7 días contra los 7 anteriores'),
    cambios.length ? h('ul', {}, cambios.map((c) => h('li', {}, `${AREA_NOMBRE[c.area]}: ${pct(c.antes)} → ${pct(c.ahora)} (${c.nAhora} y ${c.nAntes} preguntas)`)))
      : h('p', { class: 'muted' }, `Aún no hay suficiente para comparar: hacen falta ${AVANCE_MIN} preguntas distintas de un área en cada semana.`),
    h('h3', {}, 'Tus puntos fuertes'),
    fuertes.length ? h('p', {}, fuertes.join(' · ')) : h('p', { class: 'muted' }, 'Aún ninguno. ' + LISTO_TXT),
    h('h3', {}, 'Lo que más te conviene reforzar'),
    flojo ? h('p', {}, flojo.tema + ' · ', h('a', { href: enlaceTema(flojo.area, flojo.tema) }, 'Estudiar este tema'))
      : h('p', { class: 'muted' }, 'Ningún tema con 3 o más respuestas va por debajo de 60 %.'));
}

// Gráficas de Progreso: una pregunta por dibujo. Son cajas de HTML, sin librerías.
const ESTADOS_GRAF = [['listo', 'Listos'], ['progreso', 'En progreso'], ['corregir', 'Por corregir'], ['nuevo', 'Sin empezar']];
const estadoGraf = (p) => p.listo ? 'listo' : p.errores || p.color === 'no-aprobado' ? 'corregir' : p.color === 'sin-iniciar' ? 'nuevo' : 'progreso';

function graficaEstados(temas, paso) {
  const cuantos = Object.fromEntries(ESTADOS_GRAF.map(([k]) => [k, 0]));
  temas.forEach(([a, t]) => { cuantos[estadoGraf(paso(a, t))] += 1; });
  const hay = ESTADOS_GRAF.filter(([k]) => cuantos[k]);
  return h('div', { class: 'graf' }, h('h2', {}, `Cómo vas: ${cuantos.listo} de ${temas.length} temas listos`),
    h('div', { class: 'pila', role: 'img', 'aria-label': hay.map(([k, t]) => `${t}: ${cuantos[k]}`).join(', ') }, hay.map(([k]) => h('span', { class: 'e-' + k, style: `flex:${cuantos[k]}` }, cuantos[k]))),
    h('ul', { class: 'leyenda' }, hay.map(([k, t]) => h('li', {}, h('i', { class: 'e-' + k }), t))));
}

// Columnas con fecha. valor(dia) -> número o null (sin datos); se rotulan la última y la mayor, o todas.
function columnas(dias, valor, tope, texto, meta, todas) {
  const vals = dias.map(valor), mayor = vals.indexOf(Math.max(...vals.filter((v) => v !== null)));
  return h('div', { class: 'cols' + (meta ? ' meta' : ''), role: 'img', 'aria-label': dias.map((d, i) => vals[i] !== null ? `${diaCorto(d.fecha)}: ${texto(vals[i])}` : '').filter(Boolean).join(', ') },
    dias.map((d, i) => h('div', { class: 'col', title: `${diaCorto(d.fecha)}: ${vals[i] === null ? 'sin datos' : texto(vals[i])}` },
      h('div', { class: 'pl' }, vals[i] !== null && (todas || i === mayor || i === dias.length - 1) ? h('em', {}, texto(vals[i])) : null, vals[i] ? h('i', { style: `height:${Math.round(vals[i] / tope * 80)}%` }) : null),
      h('small', {}, new Date(d.fecha).getDate()))));
}
const diaCorto = (t) => new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
const POCAS = 5;   // con menos respuestas, el porcentaje de un día engaña

// Mejora frente a los errores: de lo que fallaste, qué parte ya contestas bien, semana a semana.
function graficaErrores() {
  const semanas = erroresPorSemana(A.state.log, Date.now());
  if (!semanas.length) return null;
  const total = (s) => s.corregidas + s.pendientes, parte = (s) => pct(s.corregidas / total(s));
  const hoy = semanas[semanas.length - 1], antes = semanas[semanas.length - 2], tope = Math.max(...semanas.map(total));
  const tramo = (n, cls) => n ? h('i', { class: cls, style: `height:${n / tope * 80}%` }) : null;
  const detalle = (s) => `${diaCorto(s.fecha)}: ${s.corregidas} corregidas, ${s.pendientes} pendientes`;
  return h('div', { class: 'graf' }, h('h2', {}, 'Tu mejora frente a los errores'),
    h('p', {}, h('b', {}, `Corregiste ${hoy.corregidas} de ${total(hoy)} preguntas que habías fallado (${parte(hoy)}).`), antes ? ` Hace una semana: ${parte(antes)}.` : ''),
    h('div', { class: 'cols errores', role: 'img', 'aria-label': semanas.map(detalle).join('; ') },
      semanas.map((s) => h('div', { class: 'col', title: detalle(s) }, h('div', { class: 'pl' }, h('em', {}, parte(s)), tramo(s.pendientes, 'e-corregir'), tramo(s.corregidas, 'e-listo')),
        h('small', {}, new Date(s.fecha).getDate())))),
    h('ul', { class: 'leyenda' }, h('li', {}, h('i', { class: 'e-listo' }), 'Ya las contestas bien'), h('li', {}, h('i', { class: 'e-corregir' }), 'Pendientes')),
    h('p', { class: 'muted' }, 'Cada columna es una semana; abajo, el día en que termina. Pendiente: tu última respuesta a esa pregunta fue incorrecta.'),
    h('details', {}, h('summary', {}, 'Ver los números'), h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Semana al'), h('th', {}, 'Corregidas'), h('th', {}, 'Pendientes')),
      semanas.map((s) => h('tr', {}, h('td', {}, diaCorto(s.fecha)), h('td', {}, s.corregidas), h('td', {}, s.pendientes))))));
}

function graficaDias() {
  if (!A.state.log.length) return h('div', { class: 'graf' }, h('h2', {}, '¿Estás mejorando?'), h('p', { class: 'muted' }, 'Aún no hay respuestas: aquí verás tus gráficas cuando practiques.'));
  const dias = porDia(A.state.log, Date.now()), tope = Math.max(1, ...dias.map((d) => d.n));
  return h('div', { class: 'graf' }, h('h2', {}, '¿Estás mejorando?'),
    h('h3', {}, 'Preguntas por día'), columnas(dias, (d) => d.n || null, tope, (v) => String(v)),
    h('h3', {}, 'Aciertos por día'), columnas(dias, (d) => d.n >= POCAS ? Math.round(d.ok / d.n * 100) : null, 100, (v) => v + ' %', true),
    h('p', { class: 'muted' }, `Del ${diaCorto(dias[0].fecha)} al ${diaCorto(dias[dias.length - 1].fecha)}. La raya punteada es 80 %. Los días con menos de ${POCAS} respuestas no se pintan en aciertos.`),
    h('details', {}, h('summary', {}, 'Ver los números'), h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Día'), h('th', {}, 'Preguntas'), h('th', {}, 'Aciertos')),
      dias.filter((d) => d.n).map((d) => h('tr', {}, h('td', {}, diaCorto(d.fecha)), h('td', {}, d.n), h('td', {}, d.ok))))));
}

function graficaTemario(temas) {
  const filas = temas.flatMap(([a, t]) => filasDeTema(a, t).map((f) => A.vistos && A.vistos.get(a + '|' + f.titulo)));
  const cuando = filas.filter((x) => x !== undefined), ahora = Date.now();
  if (!cuando.length) return null;
  const semanas = Array.from({ length: 8 }, (_, i) => { const fecha = ahora - (7 - i) * 7 * DAY_MS; return { fecha, n: cuando.filter((x) => x <= fecha).length }; });
  return h('div', { class: 'graf' }, h('h2', {}, 'Tu temario, semana a semana'),
    h('p', { class: 'muted' }, `Llevas ${cuando.length} de ${filas.length} subtemas vistos. Cada columna es una semana; abajo, el día en que termina.`),
    columnas(semanas, (d) => d.n || null, cuando.length, (v) => String(v)));
}

// Aciertos de un examen guardado: los de su área si fue de una sola.
function marcaDe(v) {
  const area = v.solo || (v.tema && v.tema.area) || null;
  return (area && v.resultado.porArea[area]) || v.resultado.global;
}

function graficaExamenes(hist) {
  const ult = hist.map(([, v]) => ({ fecha: v.fecha, ...marcaDe(v) })).filter((e) => e.total).slice(0, 10).reverse();
  if (ult.length < 2) return null;
  return h('div', { class: 'graf' }, h('h2', {}, 'Tus exámenes'),
    columnas(ult, (e) => Math.round(e.aciertos / e.total * 100), 100, (v) => v + ' %', true),
    h('p', { class: 'muted' }, `Tus últimos ${ult.length}, del más viejo al más nuevo (abajo, el día). La raya punteada es 80 %. No todos son igual de largos ni de difíciles. `, h('a', { href: '#/progreso' }, 'Ver cuál fue cada uno')));
}

// Líneas en SVG: x entre ini y fin, y de 0 a tope (se rotula en %). Solo entran números calculados.
// «dias»: [[momento, texto]] para leer cualquier día con el control de abajo o pasando el dedo por la gráfica.
function graficaLineas({ ini, fin, tope, hoy, series, puntos = [], marcas, pie, aria, dias = [], inicial = 0 }) {
  const x = (t) => ((t - ini) / (fin - ini) * 100).toFixed(2), y = (n) => (100 - n / tope * 100).toFixed(2);
  const dibujo = h('div', { class: 'lienzo' });
  dibujo.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'
    + [0, 50, 100].map((g) => `<line class="guia" x1="0" x2="100" y1="${g}" y2="${g}"/>`).join('')
    + `<line class="guia hoy" x1="${x(hoy)}" x2="${x(hoy)}" y1="0" y2="100"/>`
    + series.map(([cls, p]) => `<polyline class="${cls}" points="${p.map(([t, n]) => `${x(t)},${y(n)}`).join(' ')}"/>`).join('')
    + puntos.map(([t, n]) => `<line class="punto" x1="${x(t)}" x2="${x(t)}" y1="${y(n)}" y2="${y(n)}"/>`).join('') + '</svg>';
  const etiqueta = (cls, left, top, texto) => h('span', { class: cls, style: `left:${left}%;top:${top}%` }, texto);
  const plano = h('div', { class: 'plano', role: 'img', 'aria-label': aria }, dibujo, [100, 50, 0].map((n) => etiqueta('eje-y', 0, 100 - n, n + ' %')),
    marcas.filter(Boolean).map(([cls, t, n, texto]) => etiqueta(cls, x(t), y(n), texto)));
  const caja = h('div', { class: 'lineas' }, plano, h('div', { class: 'eje-x' }, pie.map((t) => h('span', {}, t))));
  if (dias.length < 2) return caja;
  const regla = h('span', { class: 'regla' }), leido = h('output', { class: 'leido' });
  const ver = (i) => { const [t, texto] = dias[Math.max(0, Math.min(dias.length - 1, i))]; regla.setAttribute('style', `left:${x(t)}%`); leido.replaceChildren(texto); };
  const barra = h('input', { type: 'range', min: 0, max: dias.length - 1, value: inicial, 'aria-label': 'Elegir el día', oninput: (e) => ver(Number(e.target.value)) });
  const apunta = (e) => {
    const r = plano.getBoundingClientRect(), t = ini + (e.clientX - r.left) / r.width * (fin - ini);
    const i = dias.reduce((m, d, j) => (Math.abs(d[0] - t) < Math.abs(dias[m][0] - t) ? j : m), 0);
    barra.value = i; ver(i);
  };
  plano.addEventListener('pointermove', apunta);
  plano.addEventListener('pointerdown', apunta);
  plano.append(regla);
  caja.append(leido, barra);
  ver(inicial);
  return caja;
}

const puntosSem = (v) => Math.abs(v) < 1 ? 'se mantienen' : `${v > 0 ? 'suben' : 'bajan'} ${Math.round(Math.abs(v))} puntos por semana`;
const conSigno = (v) => (Math.round(v) > 0 ? '+' : '') + Math.round(v) + (Math.abs(Math.round(v)) === 1 ? ' punto' : ' puntos');
const FIABLE = 0.3;   // si la recta explica menos que esto de los altibajos, se avisa

// Regresión lineal de tus aciertos de cada día, prolongada hasta el examen.
function graficaAciertos(m, fecha) {
  const titulo = h('h2', {}, 'Tus aciertos: a dónde van'), g = m.general;
  if (!g) return h('div', { class: 'graf' }, titulo, h('p', { class: 'muted' }, `Faltan datos: la predicción aparece con ${DIAS_MODELO} días en los que contestes 5 preguntas o más (llevas ${m.dias.length}).`));
  const ahora = Date.now(), en = (dia) => ahora + dia * DAY_MS, primero = m.dias[0].x;
  const acotado = (v) => Math.max(0, Math.min(100, v));
  // lado: -1 borde bajo del margen, 1 borde alto, 0 la recta. El margen se abre al alejarse de los datos.
  const linea = (desde, hasta, lado) => Array.from({ length: hasta - desde + 1 }, (_, i) => [en(desde + i), acotado(g.recta.predice([desde + i]) + lado * g.margen(desde + i))]);
  const cuando = m.hayExamen ? `El ${new Date(fecha + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}, tu examen,` : `En ${m.hasta} días`;
  const cambio = g.claro ? `Tus aciertos ${puntosSem(g.porSemana)}.` : 'Aún no se ve si suben o bajan.';
  const frase = g.fiable
    ? `${cuando} acertarías cerca de ${Math.round(g.al)} % de las preguntas de la app (entre ${Math.round(g.bajo)} % y ${Math.round(g.alto)} %). ${cambio}`
    : `Todavía no se puede pronosticar cuánto acertarás: con tus datos, cualquier número sería poco confiable. ${cambio}`;
  // Tus días van unidos. La tendencia (punteada) solo sale si es clara o si alcanza para pronosticar.
  const puntos = m.dias.map((d) => [en(d.x), d.pct]);
  const series = [...(g.fiable ? [['otro', linea(0, m.hasta, -1)], ['otro', linea(0, m.hasta, 1)], ['sigue', linea(primero, m.hasta, 0)]]
    : g.claro ? [['sigue', linea(primero, 0, 0)]] : []), ['real', puntos]];
  const dias = m.dias.map((d) => [en(d.x), `${diaCorto(en(d.x))}: ${Math.round(d.pct)} % de aciertos (${Math.round(d.pct * d.n / 100)} de ${d.n}).`])
    .concat(g.fiable ? linea(1, m.hasta, 0).map(([t, v], i) => [t, `${diaCorto(t)}: acertarías cerca de ${Math.round(v)} % (entre ${Math.round(linea(i + 1, i + 1, -1)[0][1])} y ${Math.round(linea(i + 1, i + 1, 1)[0][1])} %).`]) : []);
  return h('div', { class: 'graf' }, titulo, h('p', {}, h('b', {}, frase)),
    graficaLineas({ ini: en(primero), fin: en(g.fiable ? m.hasta : 0), tope: 100, hoy: en(0), aria: frase, series,
      puntos, dias, inicial: m.dias.length - 1,
      marcas: g.fiable ? [['marca fin', en(m.hasta), g.al, `${Math.round(g.al)} %`]] : [],
      pie: [diaCorto(en(primero)), g.fiable ? (m.hayExamen ? 'Examen ' : '') + diaCorto(en(m.hasta)) : 'Hoy'] }),
    h('ul', { class: 'leyenda' }, [['real', 'Tus días'], g.fiable || g.claro ? ['sigue', 'Tendencia'] : null, g.fiable ? ['otro', 'Margen'] : null]
      .filter(Boolean).map(([k, t]) => h('li', {}, h('i', { class: 'l-' + k }), t))),
    h('p', { class: 'muted' }, `Cada punto es un día con 5 respuestas o más. Regresión lineal con ${g.recta.n} días.`
      + (g.fiable ? ' El rango supone que sigues al mismo ritmo y contiene tu nivel real unas 8 de cada 10 veces.' : '')
      + ' Son aciertos en la app (práctica y exámenes), no una calificación de Ceneval.'));
}

// Regresión lineal múltiple (qué acompaña a tus aciertos) y una recta por área.
function cajaModelos(m) {
  const f = m.multiple, areas = m.areas.filter((a) => a.area !== 'extra');
  return h('details', { class: 'temario' }, h('summary', {}, 'Ver qué mueve tus aciertos y cada área'),
    h('h3', {}, '¿Qué mueve tus aciertos?'),
    !f ? h('p', { class: 'muted' }, `Faltan datos: la regresión múltiple necesita ${DIAS_MULTIPLE} días con 5 respuestas o más, y que no todos se parezcan.`) : h('div', {},
      f.r2 < FIABLE ? h('p', {}, h('span', { class: 'chip en-progreso' }, 'Poco fiable'), ' Estos tres factores explican poco de tus altibajos.') : null,
      h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Cuando…'), h('th', {}, 'Tus aciertos')),
        [['pasa una semana', f.porSemana], ['contestas 10 preguntas más en el día', f.porDiez], ['hay 10 % más de preguntas nuevas', f.porNuevas]]
          .map(([t, v]) => h('tr', {}, h('td', {}, t), h('td', {}, conSigno(v))))),
      h('p', { class: 'muted' }, `Regresión lineal múltiple con ${f.n} días; explica el ${Math.round(f.r2 * 100)} % de los altibajos. Muestra coincidencias en tus datos, no causas.`)),
    h('h3', {}, 'Cada área'),
    h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Área'), h('th', {}, 'Tendencia'), h('th', {}, m.hayExamen ? 'Al examen' : `En ${m.hasta} días`)),
      areas.map((a) => h('tr', {}, h('td', {}, AREA_NOMBRE[a.area] || a.area),
        h('td', {}, !a.recta ? 'faltan datos' : a.claro ? puntosSem(a.porSemana) : 'sin cambio claro'),
        h('td', {}, a.fiable ? `${Math.round(a.bajo)} a ${Math.round(a.alto)} %` : '—')))));
}

const registrosExamen = async () => (await examenesGuardados()).map(([, v]) => v);
const estimaHoy = (examenes) => aciertosEstimados({ log: A.state.log, bank: A.bank, now: Date.now(), examenes });
// Cuántos reactivos dejaste en blanco; el pronóstico ya los cuenta como no acertados.
const blancosTxt = ({ blancos: b }) => (!b.total ? '' : b.blancos
  ? `Dejaste en blanco ${b.blancos} de ${b.total} preguntas en tus exámenes recientes; ya cuentan como no acertadas.`
  : `En tus exámenes recientes no dejaste preguntas en blanco (${b.total} revisadas).`);
const faltanTxt = (e) => e.faltan.map((f) => `${f.faltan} preguntas nuevas de ${AREA_NOMBRE[f.area]}`).join(', ');
const provisional = (e) => (e.faltan.length ? ` (provisional: con ${e.conDatos} de ${e.deAreas} áreas)` : '');

// Renglón de Inicio: la calificación estimada a la vista.
function lineaCalificacion(examenes) {
  const e = estimaHoy(examenes);
  return [h('b', {}, 'Calificación estimada en la app: '),
    e.calificacion === null ? 'aún faltan datos. ' : `${e.calificacion.toFixed(1)} de 10${provisional(e)}. `];
}

// La calificación y los aciertos que se esperan hoy en el examen, con tu porcentaje en preguntas nuevas de cada área.
function cajaEstimado(examenes) {
  const e = estimaHoy(examenes);
  return h('div', { class: 'graf' }, h('h2', {}, 'Tu calificación estimada'),
    h('p', {}, h('a', { class: 'btn', href: '#/estadisticas/colmex' }, 'Meta COLMEX: rangos y etapas')),
    e.calificacion === null ? h('p', {}, `Faltan datos para calcularla: contesta ${faltanTxt(e)}.`)
      : h('p', {}, h('b', {}, `Hoy: ${e.calificacion.toFixed(1)} de 10${provisional(e)}.`)),
    e.esperados !== null ? h('p', {}, `En un examen serían cerca de ${Math.round(e.esperados)} de ${e.de} aciertos (entre ${Math.floor(e.bajo)} y ${Math.ceil(e.alto)}).`)
      : e.calificacion !== null ? h('p', {}, `Para la completa contesta ${faltanTxt(e)}.`) : null,
    blancosTxt(e) ? h('p', {}, blancosTxt(e)) : null,
    h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Área'), h('th', {}, 'Aciertos')),
      e.areas.map((f) => h('tr', {}, h('td', {}, AREA_NOMBRE[f.area] + (f.area === 'ingles' ? ' · no suma' : '')),
        h('td', { style: 'white-space:nowrap' }, f.esperados === null ? 'faltan datos' : `${Math.round(f.esperados)} de ${f.de}`)))),
    h('p', { class: 'muted' }, 'Se actualiza con cada examen y práctica: cuenta las preguntas que contestas por primera vez. Las repetidas no, porque ya viste la respuesta; las tarjetas tampoco, porque te calificas tú.'
      + (e.sinVer ? ` No has contestado nada de ${plural(e.sinVer, 'subtema', 'subtemas')}: al verlos, puede cambiar.` : '')
      + ' Sale de preguntas de la app; no es una calificación de Ceneval.'));
}

// Modelos en la sombra: se entrenan y se examinan al abrir esta caja; solo predicen si le ganan a tu promedio reciente.
function cajaAprendizaje() {
  const cuerpo = h('div', {}, h('p', { class: 'muted' }, 'Calculando con tu estudio…'));
  let hecho = false;
  const abre = async (e) => {
    if (!e.target.open || hecho) return;
    hecho = true;
    const repasos = await A.store.all('tarjetas');
    await new Promise((r) => setTimeout(r));   // que se vea «Calculando…» antes de entrenar
    const m = entrenaModelos({ log: A.state.log, bank: A.bank, repasos, now: Date.now() });
    const flojos = m.respuestas.activo ? [...m.respuestas.subtemas].filter(([, s]) => s.n >= 5 && s.p < 0.8).sort((a, b) => a[1].p - b[1].p).slice(0, 5) : [];
    cuerpo.replaceChildren(
      h('h3', {}, 'Con tus preguntas'), h('p', {}, estadoModelo(m.respuestas, 'respuestas')),
      flojos.length ? h('div', {}, h('p', {}, 'Donde es más probable que falles una pregunta nueva:'),
        h('ol', {}, flojos.map(([k, s]) => h('li', {}, `${k.slice(k.indexOf('|') + 1)} · ${Math.round(s.p * 100)} % de acertar`))),
        h('p', { class: 'muted' }, 'Si no coincide con la gráfica de «Ver más», este cálculo es el que mejor predijo tus respuestas.'))
        : h('p', {}, m.respuestas.activo ? 'En los subtemas con 5 respuestas o más, ninguno baja de 80 %.' : ''),
      h('h3', {}, 'Con tus tarjetas'), h('p', {}, estadoModelo(m.tarjetas, 'repasos de tarjetas ya vistas')),
      h('p', {}, m.tarjetas.recuerdo === null ? '' : `Hoy recordarías cerca del ${Math.round(m.tarjetas.recuerdo * 100)} % de tus tarjetas repasadas.`),
      h('p', { class: 'muted' }, 'Aprende de lo guardado en este dispositivo y se vuelve a examinar cada vez que lo abres. Si deja de acertar más que tu promedio, se apaga solo. No es una calificación de Ceneval.'));
  };
  return h('details', { class: 'temario', ontoggle: abre }, h('summary', {}, 'La app aprende de tu estudio'), cuerpo);
}

function estadoModelo(m, que) {
  if (m.activo) return `Activo. Se puso a prueba con ${m.evaluadas} ${que} que no había visto y predijo mejor que tu promedio reciente.`;
  if (m.perdida !== null) return `Aprendiendo. Con ${m.evaluadas} ${que} de prueba todavía no predice mejor que tu promedio reciente, así que no muestra nada.`;
  if (m.faltan) return `Reuniendo datos: faltan ${m.faltan} ${que}, repartidos en varios días.`;
  return `Reuniendo datos: faltan ${que} en más días distintos.`;
}

// Probabilidad de acertar una pregunta nueva de cada subtema (regresión logística), de la más baja a la más alta.
function graficaProbabilidad(prob) {
  const titulo = h('h2', {}, 'Probabilidad de acertar, por subtema');
  if (!prob) return h('div', { class: 'graf' }, titulo, h('p', { class: 'muted' }, `Faltan datos: aparece cuando lleves ${RESPUESTAS_PROB} respuestas.`));
  const todos = temasDeRuta().flatMap(([a, t]) => filasDeTema(a, t).map((f) => ({ t, s: f.titulo, ...prob.subtemas.get(a + '|' + f.titulo) })));
  const con = todos.filter((x) => x.n).sort((a, b) => a.p - b.p), sin = todos.length - con.length;
  const fila = (x) => h('div', { class: 'hbar' }, h('span', {}, x.s, h('small', {}, `${x.t} · ${plural(x.n, 'respuesta', 'respuestas')}${x.n < 5 ? ' (pocas)' : ''}`)),
    h('div', { class: 'bar' + (x.p < 0.6 ? ' lento' : '') }, h('i', { style: `width:${Math.round(x.p * 100)}%` })),
    h('em', {}, Math.round(x.p * 100) + ' %'));
  return h('div', { class: 'graf' }, titulo,
    h('p', { class: 'muted' }, `Si hoy te saliera una pregunta nueva de ese subtema. Primero, donde es más probable que falles. Regresión logística con tus ${prob.n} respuestas; con pocas, el número se acerca a tu promedio. No es una calificación de Ceneval.`),
    con.slice(0, 8).map(fila),
    con.length > 8 ? h('details', {}, h('summary', {}, `Ver los otros ${con.length - 8} subtemas`), con.slice(8).map(fila)) : null,
    sin ? h('p', { class: 'muted' }, `${plural(sin, 'subtema', 'subtemas')} aún sin respuestas.`) : null);
}

// Lo que llevas dominado y hacia dónde va si sigues así. Es avance del temario, no una calificación.
function graficaProyeccion(r, fecha) {
  const { total, dominados } = r.avance;
  if (!total) return null;
  const titulo = h('h2', {}, 'Tu predicción');
  if (!dominados) return h('div', { class: 'graf' }, titulo, h('p', { class: 'muted' }, 'Aquí verás la gráfica cuando domines tu primer subtema: aprueba un examen o haz un diagnóstico.'));
  const ahora = Date.now(), c = curvaRitmo(r, fecha, ahora), [bajo, medio, alto] = c.escenarios, hoy = c.real[c.real.length - 1][0];
  const por = (n) => Math.round(n / total * 100);
  const final = (e) => e.puntos[e.puntos.length - 1][1];
  const dia = (t) => new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
  const cuando = c.hayExamen ? `El ${dia(c.fin)}, tu examen,` : `El ${dia(c.fin)}`;
  const termina = r.escenarios[1].termina;
  const frase = !r.ritmo ? `No has dominado subtemas en las últimas semanas: si sigues así te quedas en ${por(dominados)} %.`
    : `${cuando} tendrás cerca de ${por(final(medio))} % del temario dominado (${Math.round(final(medio))} de ${total} subtemas) si sigues a tu ritmo.`
      + (por(final(bajo)) === por(final(alto)) ? '' : ` Entre ${por(final(bajo))} % y ${por(final(alto))} % si bajas o subes 30 %.`)
      + (c.hayExamen && termina && termina < c.fin ? ` Terminarías el ${dia(termina)}.` : '');
  const filas = diaPorDia(r, c, ahora), iHoy = filas.filter((f) => f.t < ahora).length;
  const de = (n) => `${por(n)} % (${Math.round(n)} de ${total} subtemas)`;
  const lee = (f, i) => i === iHoy ? `Hoy, ${diaCorto(f.t)}: llevas ${de(f.n[1])}.`
    : !f.futuro ? `${diaCorto(f.t)}: llevabas ${de(f.n[1])}.`
      : `${diaCorto(f.t)}: llevarías ${de(f.n[1])}` + (por(f.n[0]) === por(f.n[2]) ? '.' : `, entre ${por(f.n[0])} % y ${por(f.n[2])} %.`);
  return h('div', { class: 'graf' }, titulo,
    h('p', {}, h('b', {}, frase)),
    graficaLineas({ ini: c.ini, fin: c.fin, tope: total, hoy, aria: `Hoy ${por(dominados)} % del temario dominado. ${frase}`,
      series: [['otro', bajo.puntos], ['otro', alto.puntos], ['sigue', medio.puntos], ['real', c.real]],
      marcas: [['marca', hoy, dominados, `Hoy ${por(dominados)} %`], r.ritmo ? ['marca fin', c.fin, final(medio), `${por(final(medio))} %`] : null],
      pie: [diaCorto(c.ini), (c.hayExamen ? 'Examen ' : '') + diaCorto(c.fin)],
      dias: filas.map((f, i) => [f.t, lee(f, i)]), inicial: iHoy }),
    h('ul', { class: 'leyenda' }, [['real', 'Lo que llevas'], ['sigue', 'Si sigues a tu ritmo'], ['otro', 'Con 30 % menos o más']].map(([k, t]) => h('li', {}, h('i', { class: 'l-' + k }), t))),
    h('p', { class: 'muted' }, 'Es una estimación de la app sobre subtemas dominados. No es una calificación de Ceneval ni la probabilidad de aprobar.'),
    h('details', {}, h('summary', {}, 'Ver los números'), h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Escenario'), h('th', {}, 'Hoy'), h('th', {}, diaCorto(c.fin)), h('th', {}, 'Terminas')),
      // Cuando los tres llegan al 100 %, el día en que terminan es lo único que los distingue.
      c.escenarios.map((e, i) => h('tr', {}, h('td', {}, e.nombre[0].toUpperCase() + e.nombre.slice(1)), h('td', {}, por(dominados) + ' %'), h('td', {}, por(final(e)) + ' %'),
        h('td', {}, r.escenarios[i].termina ? diaCorto(r.escenarios[i].termina) : '—'))))),
    h('details', {}, h('summary', {}, 'Día por día'), h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Día'), h('th', {}, 'A tu ritmo'), h('th', {}, '30 % menos'), h('th', {}, '30 % más')),
      filas.slice(iHoy).map((f) => h('tr', {}, h('td', {}, diaCorto(f.t)), [1, 0, 2].map((k) => h('td', {}, por(f.n[k]) + ' %')))))));
}

function graficaTiempo(pred = {}) {
  const seg = segundosPorArea(A.state, A.bank);
  const filas = OFFICIAL_BLUEPRINT.filter((s) => seg[s.area] !== undefined).map((s) => ({ a: s.area, v: seg[s.area], limite: Math.round(s.minutos * 60 / s.n) }));
  const tope = Math.max(1, ...filas.map((f) => Math.max(f.v, f.limite)));
  return h('div', { class: 'graf' }, h('h2', {}, 'Tiempo por pregunta'),
    h('p', { class: 'muted' }, filas.length ? 'Lo que sueles tardar por pregunta, en práctica y en exámenes, contra lo que te toca en el simulacro. La raya es tu límite.' : 'Aparece cuando tengas 10 preguntas con tiempo medido en un área.'),
    filas.map((f) => h('div', { class: 'hbar' }, h('span', {}, AREA_NOMBRE[f.a], h('small', {}, `Tienes ${f.limite} s · ${f.v > f.limite ? 'vas lento' : 'vas bien'}`),
        pred[f.a] ? h('small', {}, `Predicción al final: ${Math.round(pred[f.a].al)} s`) : null),
      h('div', { class: 'bar' + (f.v > f.limite ? ' lento' : '') }, h('i', { style: `width:${Math.round(f.v / tope * 100)}%` }), h('b', { style: `left:${Math.round(f.limite / tope * 100)}%` })),
      h('em', {}, f.v + ' s'))));
}

function graficaRepasos() {
  const dias = repasosPorDia(A.state, A.bank, Date.now()), total = dias.reduce((s, d) => s + d.n, 0);
  if (!total) return null;
  return h('div', { class: 'graf' }, h('h2', {}, 'Repasos que vienen'),
    h('p', { class: 'muted' }, `Preguntas falladas que te toca repetir en 7 días (hoy incluye las atrasadas). `, h('a', { href: '#/errores' }, 'Ir a corregir')),
    columnas(dias, (d) => d.n || null, Math.max(...dias.map((d) => d.n)), (v) => String(v), false, true));
}

// Peso del tema en el examen × lo que fallarías hoy (sin datos, la mitad).
function graficaPrioridad(temas, paso) {
  const porArea = {}; temas.forEach(([a]) => { porArea[a] = (porArea[a] || 0) + 1; });
  const filas = temas.filter(([a, t]) => !paso(a, t).listo).map(([a, t]) => { const r = aciertosRecientes(A.state, A.bank, a, t);
    return { a, t, v: pesoTema(a, t, porArea[a]) * (1 - (r.aciertos + 1) / (r.n + 2)) }; }).filter((f) => f.v > 0).sort((x, y) => y.v - x.v).slice(0, 5);
  if (!filas.length) return null;
  return h('div', { class: 'graf' }, h('h2', {}, 'Dónde ganas más si estudias'),
    h('p', { class: 'muted' }, 'Preguntas del examen que hoy tienes en riesgo, según lo que pesa cada tema y lo que fallas. Es una estimación de la app, no una calificación.'),
    filas.map((f) => h('div', { class: 'hbar' }, h('a', { href: enlaceTema(f.a, f.t) }, f.t, h('small', {}, AREA_NOMBRE[f.a])),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(f.v / filas[0].v * 100)}%` })), h('em', {}, '≈ ' + uno(f.v)))));
}

const medidor = (v, total, de, texto) => h('span', { class: 'medidor' }, h('span', { class: 'bar' }, h('i', { style: `width:${total ? Math.round(v / total * 100) : 0}%` })), h('em', {}, de ? texto : '—'));
function mapaTemas(paso) {
  const temas = temasConPreguntas(true), stats = areaStats(A.state, A.bank);
  return h('div', { class: 'graf' }, h('h2', {}, 'Mapa de temas'),
    h('p', { class: 'muted' }, 'Cuántos subtemas viste y la calificación (1 a 10) de cada tema, promedio de sus subtemas, y de cada materia, promedio de sus temas: rojo reprobado, amarillo pasando apenas, verde bien.'),
    ORDEN_AREAS.map((a) => { const suyos = temas.filter(([x]) => x === a); if (!suyos.length) return null;
      const listos = suyos.filter(([, t]) => paso(a, t).listo).length, { nota: deMateria } = notaMateria(a);
      return h('details', { class: 'temario' }, h('summary', {}, deMateria === null ? null : notaChip(deMateria), deMateria === null ? null : ' ', AREA_NOMBRE[a], h('small', { class: 'muted' }, `${listos} de ${suyos.length} listos` + (stats[a] && stats[a].respondidas ? ` · ${pct(stats[a].precision)} de aciertos` : ''))),
        h('table', { class: 'apila mapa' }, h('tr', {}, h('th', {}, 'Tema'), h('th', {}, 'Subtemas vistos'), h('th', {}, 'Calificación'), h('th', {}, 'Estado')),
          suyos.map(([, t]) => { const filas = filasDeTema(a, t), vistos = filas.filter((f) => visto(a, f.titulo)).length, r = aciertosRecientes(A.state, A.bank, a, t), e = estadoGraf(paso(a, t)), nota = notaTema(a, t);
            return h('tr', {}, h('td', {}, rutaPlana(a).includes(t) ? h('a', { href: enlaceTema(a, t) }, t) : 'Transversal · ' + t),
              h('td', { 'data-l': 'Vistos' }, medidor(vistos, filas.length, filas.length, `${vistos} de ${filas.length}`)),
              h('td', { 'data-l': 'Nota' }, nota === null ? h('small', { class: 'muted' }, r.n ? `faltan ${DOMINIO_MIN_RESPUESTAS - r.n}` : '—') : notaChip(nota)),
              h('td', {}, h('span', { class: 'estado' }, h('i', { class: 'e-' + e }), e === 'listo' ? 'Listo' : ESTADOS_GRAF.find(([k]) => k === e)[1]))); }))); }));
}

// Todo lo que la app ha ido guardando de tu estudio, contado. No registra nada nuevo.
async function verDatos() {
  const d = resumenDatos({ log: A.state.log, bank: A.bank });
  const titulo = h('h2', {}, 'Lo que la app guarda de tu estudio');
  if (!d.total) return [titulo, h('p', { class: 'muted' }, 'Aún no hay respuestas: aquí verás tus datos cuando practiques.')];
  const leidas = Object.entries(A.leidos).filter(([k, v]) => v && !k.endsWith('|@paso')).length;
  const tile = (n, texto) => h('div', { class: 'tile' }, h('big', {}, n), texto);
  const barras = (nombre, filas, nota) => h('div', { class: 'graf' }, h('h2', {}, nombre),
    filas.map((f) => h('div', { class: 'hbar' }, h('span', {}, f.nombre, h('small', {}, plural(f.n, 'respuesta', 'respuestas') + (f.n < POCAS ? ' (pocas)' : ''))),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(f.ok / f.n * 100)}%` })), h('em', {}, pct(f.ok / f.n)))),
    nota ? h('p', { class: 'muted' }, nota) : null);
  return [titulo,
    h('div', { class: 'grid resumen' }, tile(d.total, 'preguntas contestadas'), tile(d.distintas, 'preguntas distintas'), tile(d.horas.toFixed(1) + ' h', 'respondiendo'),
      tile(d.dias.length, 'días con estudio'), tile(rachaDias(A.state.log, Date.now()), 'días seguidos'), tile((await examenesGuardados()).length, 'exámenes guardados'),
      tile(Object.keys(await A.store.all('tarjetas')).length, 'repasos de tarjetas'), tile(leidas, 'lecciones leídas')),
    barras('A qué hora contestas mejor', d.franjas, 'Madrugada: 0 a 6 h. Mañana: 6 a 12. Tarde: 12 a 19. Noche: 19 a 24.'),
    barras('Según la dificultad', d.dificultad),
    barras('Nuevas y repetidas', d.vez, d.segBien === null || d.segMal === null ? null : `Sueles tardar ${d.segBien} s cuando aciertas y ${d.segMal} s cuando fallas.`),
    h('details', { class: 'temario' }, h('summary', {}, 'Día por día'), h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Día'), h('th', {}, 'Preguntas'), h('th', {}, 'Aciertos'), h('th', {}, 'Minutos')),
      [...d.dias].reverse().map((x) => h('tr', {}, h('td', {}, diaCorto(x.t)), h('td', {}, x.n), h('td', {}, pct(x.ok / x.n)), h('td', {}, Math.round(x.ms / 60000))))))];
}

// Lo guardado de cada examen presentado, del más nuevo al más viejo.
const examenesGuardados = async () => Object.entries(await A.store.all('sesiones')).filter(([k]) => k.startsWith('hist-')).sort().reverse();

// Puras estadísticas, en cinco pestañas cortas.
const PESTANAS_EST = [['resumen', 'Resumen'], ['mejora', 'Mejora'], ['ritmo', 'Ritmo'], ['temas', 'Temas'], ['datos', 'Datos']];
async function viewEstadisticas(cual) {
  if (cual === 'colmex') return viewMeta();
  const tab = PESTANAS_EST.some(([k]) => k === cual) ? cual : 'resumen';
  const paso = pasosDeTema(), deRuta = temasDeRuta();
  let cuerpo;
  if (tab === 'mejora') cuerpo = [graficaErrores(), graficaDias(), graficaExamenes(await examenesGuardados()), tuAvance()];
  else if (tab === 'datos') cuerpo = await verDatos();
  else if (tab === 'ritmo') {
    const fecha = (await A.store.get('config', 'fechaExamen')) || '', ritmo = await miRitmo(fecha);
    const modelos = analizaRendimiento({ log: A.state.log, bank: A.bank, fecha, now: Date.now() });
    cuerpo = [h('h2', {}, 'Tu meta para el examen'), cajaMeta(ritmo), graficaProyeccion(ritmo, fecha),
      h('details', { class: 'temario' }, h('summary', {}, 'Ver más: aciertos, tiempo, repasos y hábitos'), graficaAciertos(modelos, fecha),
        graficaProbabilidad(probabilidadSubtemas({ log: A.state.log, bank: A.bank, now: Date.now() })), cajaModelos(modelos),
        graficaTiempo(modelos.tiempos), graficaRepasos(), detalleRitmo(ritmo)), cajaAprendizaje()];
  } else if (tab === 'temas') cuerpo = [mapaTemas(paso)];
  else cuerpo = [cajaEstimado(await registrosExamen()), graficaEstados(deRuta, paso), graficaTemario(deRuta), graficaPrioridad(deRuta, paso)];
  page('#/estadisticas', h('h1', {}, 'Estadísticas'),
    h('div', { class: 'tabs cinco' }, PESTANAS_EST.map(([k, txt]) => h('a', { class: 'btn' + (k === tab ? '' : ' alt'), href: '#/estadisticas/' + k }, txt))), ...cuerpo);
}

async function viewProgreso() {
  const fileIn = h('input', { type: 'file', accept: '.json', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (!confirm('Importar reemplaza TODO el progreso de este dispositivo por el del archivo. ¿Continuar?')) { e.target.value = ''; return; }
    const r = await importBackup(A.store, await f.text());
    if (!r.ok) { msg.textContent = 'No se importó: ' + r.error; return; }
    msg.textContent = 'Respaldo restaurado. Recargando…';
    location.reload();   // la memoria (lecciones leídas, tarjetas, ediciones) debe volver a leerse del disco
  } });
  const msg = h('p', {}, '');
  const hist = await examenesGuardados();
  const fila = ([k, v]) => {
      const m = marcaDe(v), area = v.solo || (v.tema && v.tema.area) || null, pa = m.total ? m.aciertos / m.total : 0;
      return h('div', { class: 'simrow' }, h('div', { class: 'nm' }, h('b', {}, v.final ? `Examen final${v.dificil ? ' difícil' : ''} · vuelta ${v.ronda}` : v.diag ? 'Diagnóstico por temas' : v.tema ? (v.tema.diag ? 'Diagnóstico: ' : v.tema.leccion ? 'Subtema: ' : 'Tema: ') + (v.tema.leccion || v.tema.tema) : area ? 'Solo ' + AREA_NOMBRE[area] : 'Examen global'), h('small', {}, new Date(v.fecha).toLocaleString())),
        h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(pa * 100)}%` })), h('span', { class: 'pct' }, `${m.aciertos}/${m.total}`),
        v.resp ? h('a', { class: 'btn alt', href: '#/simulacro/revision/' + k.slice(5) }, 'Revisar') : h('span', { class: 'muted' }, 'sin revisión'));
  };
  page('#/progreso', h('h1', {}, 'Exámenes y respaldo'), h('p', {}, h('a', { class: 'btn alt', href: '#/estadisticas' }, 'Ver mis estadísticas')),
    h('h2', {}, 'Simulacros presentados'),
    hist.length ? h('div', { class: 'simhist' }, hist.slice(0, 10).map(fila)) : h('p', { class: 'muted' }, 'Ninguno todavía.'),
    hist.length > 10 ? h('details', {}, h('summary', {}, `Ver ${hist.length - 10} más antiguos`), h('div', { class: 'simhist' }, hist.slice(10).map(fila))) : null,
    h('h2', {}, 'Respaldo'),
    h('button', { class: 'btn', onclick: async () => {
      const blob = new Blob([await exportBackup(A.store)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: 'ceneval-lab-respaldo-' + new Date().toISOString().slice(0, 10) + '.json' });
      a.click();
    } }, 'Exportar respaldo (JSON)'), ' ', h('label', {}, 'Importar: ', fileIn), msg,
    h('p', { class: 'muted' }, 'Importar reemplaza todo el progreso actual. Guarda un respaldo antes.'));
}
