// Panel de la meta de ingreso. Datos de la convocatoria oficial del CES, consultada el 30/12/2026.
const URL_META = 'https://ces.colmex.mx/convocatoria/posgrado/maestria-en-ciencia-social-con-especialidad-en-sociologia';
const ETAPAS_META = [['1. Revisión de documentos y proyecto', 'al registrarte'], ['2. EXANI-III', '11 al 16 de enero de 2027'],
  ['3. Examen interno de teoría social', '6 de febrero de 2027'], ['4. Entrevista', '29 de marzo al 2 de abril de 2027'], ['Resultado final', 'fines de abril de 2027']];
// Nunca 0 ni 100: con estos datos no hay certezas.
const probTexto = (p) => (p > 0.95 ? '>95 %' : p < 0.05 ? '<5 %' : Math.round(p * 100) + ' %');
const chipRango = (r) => h('span', { class: 'chip ' + (r.desde >= 90 ? 'dominado' : r.desde >= 78 ? 'en-progreso' : 'por-reforzar') }, r.nombre);
const fechaMeta = (t) => new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

async function viewMeta() {
  const now = Date.now(), examenes = await registrosExamen(), datos = { log: A.state.log, bank: A.bank, now, examenes };
  const m = pronosticoMeta(datos), e = m.estimacion;
  const fecha = (await A.store.get('config', 'fechaExamen')) || '';
  const prueba = pruebaMeta({ examenes, log: A.state.log, bank: A.bank });
  const origen = comparaOrigen(datos);
  const historia = historiaMeta(datos), tiempos = tiemposMeta(datos).filter((t) => t.lento);
  const tendencia = analizaRendimiento({ log: primerasVeces(A.state.log, A.bank, now).filter((r) => r.q.area !== 'ingles' && r.q.area !== 'extra'), bank: A.bank, fecha, now });
  const g = tendencia.general, menos = Math.min(...e.areas.filter((f) => f.area !== 'ingles').map((f) => f.n));
  const nivel = confianzaMeta(menos, prueba);
  const flojas = e.areas.filter((f) => f.area !== 'ingles' && f.esperados !== null).sort((a, b) => a.esperados - b.esperados).slice(0, 2);
  const enPct = (v) => v / 120 * 100;
  const contesta = e.blancos.total ? 1 - e.blancos.blancos / e.blancos.total : 1;   // lo proyectado también descuenta los blancos

  page('#/estadisticas', h('h1', {}, 'Tu meta: COLMEX Sociología'),
    h('p', {}, h('a', { class: 'btn alt', href: '#/estadisticas' }, 'Volver a Estadísticas')),
    h('p', { class: 'muted' }, 'Maestría en Ciencia Social con especialidad en Sociología, promoción 2027-2029. ', h('a', { href: URL_META, target: '_blank', rel: 'noopener' }, 'Convocatoria oficial'), ' (consultada el 30 de diciembre de 2026).'),

    h('h2', {}, 'Tu rendimiento hoy'),
    m.esperados === null
      ? h('p', {}, `Faltan datos: contesta ${faltanTxt(e)}.`)
      : h('div', {}, h('p', {}, h('b', {}, `Cerca de ${Math.round(m.esperados)} de 120 aciertos `), chipRango(m.actual)),
        h('p', {}, `En 8 de cada 10 casos saldría entre ${m.bajo} y ${m.alto}.` + (m.siguiente ? ` Para «${m.siguiente.nombre}» (${m.siguiente.desde}) te faltan ${plural(m.siguiente.faltan, 'acierto', 'aciertos')}.` : ''))),

    blancosTxt(e) ? h('p', {}, blancosTxt(e)) : null,

    h('p', {}, origen.faltan
      ? `Para saber si las preguntas de la app te salen más fáciles que las publicadas faltan ${origen.faltan} oficiales o adaptadas contestadas por primera vez (llevas ${origen.n}).`
      : origen.oficiales === null ? 'Todavía no hay con qué comparar las preguntas oficiales o adaptadas: contesta otras de esas mismas áreas.'
      : `En ${origen.n} preguntas oficiales o adaptadas aciertas ${Math.round(origen.oficiales * 100)} %; en el resto de las mismas áreas, ${Math.round(origen.resto * 100)} %. `
        + (origen.alerta ? '' : 'Con estos datos no se ve que las oficiales o adaptadas te cuesten claramente más.')),
    origen.alerta && m.esperados !== null ? h('p', {}, h('b', {}, `Pronóstico más prudente: cerca de ${Math.round(m.esperados + origen.ajuste)} de 120 aciertos. `), 'En las oficiales o adaptadas te va peor, así que el de arriba puede estar inflado. Son pocas: tómalo como alerta, no como corrección exacta.') : null,

    m.rangos ? h('div', { class: 'graf' }, h('h2', {}, 'Si presentaras hoy'),
      h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Rango'), h('th', {}, 'Caer ahí'), h('th', {}, 'Llegar o pasar')),
        m.rangos.map((r) => h('tr', {}, h('td', {}, chipRango(r), h('br'), h('small', { class: 'muted' }, `${r.desde}–${r.hasta} aciertos` + (r.desde > m.esperados ? ` · faltan ${Math.max(1, r.desde - Math.round(m.esperados))}` : ''))),
          h('td', { style: 'white-space:nowrap' }, probTexto(r.caer)), h('td', { style: 'white-space:nowrap' }, r.desde ? probTexto(r.llegar) : '')))),
      h('p', { class: 'muted' }, 'Los rangos son objetivos internos de preparación; no son cortes oficiales de COLMEX.')) : null,

    h('h2', {}, 'Rumbo al examen'),
    h('p', {}, g && g.fiable && tendencia.hayExamen
      ? `Si sigues así, el día del examen rondarías entre ${Math.round(g.bajo * 1.2 * contesta)} y ${Math.round(g.alto * 1.2 * contesta)} aciertos.`
      : 'Todavía no se puede proyectar con confianza hacia la fecha del examen.'),
    historia.length > 1 ? h('p', { class: 'muted' }, 'Tu pronóstico día a día, en porcentaje de 120 aciertos:') : null,
    historia.length > 1 ? graficaLineas({ ini: historia[0].t, fin: historia[historia.length - 1].t, tope: 100, hoy: historia[historia.length - 1].t,
      series: [['real', historia.map((x) => [x.t, enPct(x.esperados)])]], puntos: historia.map((x) => [x.t, enPct(x.esperados)]), marcas: [],
      pie: [fechaMeta(historia[0].t), fechaMeta(historia[historia.length - 1].t)],
      aria: `Tu pronóstico pasó de ${Math.round(historia[0].esperados)} a ${Math.round(historia[historia.length - 1].esperados)} de 120` }) : null,

    h('h2', {}, 'Lo que puede bajar tu resultado'),
    h('ul', {}, flojas.map((f) => h('li', {}, `${AREA_NOMBRE[f.area]}: cerca de ${Math.round(f.esperados)} de 30.`)),
      tiempos.map((t) => h('li', {}, `${AREA_NOMBRE[t.area]}: tardas ${t.segundos} s por pregunta y el examen da ${t.limite} s.`)),
      h('li', {}, 'En el examen no se permite calculadora ni formulario: practica sin ellos.')),

    h('h2', {}, 'Las etapas (todas eliminatorias)'),
    h('table', { class: 'ajusta' }, h('tr', {}, h('th', {}, 'Etapa'), h('th', {}, 'Fecha'), h('th', {}, 'Probabilidad de avanzar')),
      ETAPAS_META.map(([etapa, cuando]) => h('tr', {}, h('td', {}, etapa), h('td', {}, cuando), h('td', {}, 'no calibrada')))),
    h('p', {}, h('b', {}, 'Probabilidad de admisión no calibrada: faltan datos verificables.')),
    h('p', { class: 'muted' }, 'La convocatoria no publica puntaje mínimo del EXANI-III, peso de cada etapa, número de lugares ni resultados anteriores. Aprobar el EXANI-III no es ser admitido.'),

    h('h2', {}, 'Qué tan confiable es'),
    h('p', {}, h('b', {}, `Confianza ${nivel}. `), m.esperados === null ? 'Faltan preguntas nuevas.' : `Tu área con menos datos tiene ${menos} preguntas nuevas.`),
    h('p', {}, prueba.error === null ? 'Aún no hay un examen grande con pronóstico previo para comprobarlo: haz un examen final.'
      : `En ${plural(prueba.filas.length, 'examen grande', 'exámenes grandes')}, el pronóstico previo falló en promedio por ${Math.round(prueba.error)} aciertos.`
        + (prueba.error > 6 ? ' Es más de un rango: toma estas probabilidades con mucha cautela.' : '')),
    h('p', { class: 'muted' }, 'La probabilidad de repetir tu nivel en el examen real no está calibrada: no hay ningún resultado real con qué compararla. El cálculo (beta-binomial por área, con tus últimas preguntas nuevas) supone que las preguntas reales son igual de difíciles que las de la app. No pondera dificultad, tiempo ni tendencia, porque no hay resultados reales para ajustar esos pesos.'));
}
