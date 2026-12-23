// Ruta de estudio (orden temático) y exportación a Anki. Las pantallas de Estudiar están en estudio.js.
const ESTADO_TXT = { 'sin-iniciar': 'Sin iniciar', 'en-progreso': 'En progreso', dominado: 'Dominado ', 'por-reforzar': 'Por reforzar', 'no-aprobado': 'No aprobado' };

// Ruta de estudio: orden temático por área, en etapas. Los temas que no aparecen aquí se añaden al final de su área.
const ORDEN_AREAS = ['lectora', 'redaccion', 'matematico', 'metodologia', 'ingles', 'extra'];
// Orden pedagógico de estudio. No es el orden de presentación del EXANI-III (los simulacros usan OFFICIAL_BLUEPRINT).
const ORDEN_ESTUDIO = {
  lectora: [['Localizar', ['Identificación de información']], ['Comprender', ['Interpretación']], ['Valorar', ['Evaluación de la forma y el contenido']]],
  redaccion: [['Escribir correctamente', ['Ortográfica', 'Gramatical y semántica']], ['Escribir con sentido', ['Comunicativa']]],
  matematico: [['Números', ['Aritmética']], ['Álgebra', ['Álgebra']], ['Datos y probabilidad', ['Conjuntos y conteo', 'Probabilidad y estadística']],
    ['Geometría y trigonometría', ['Geometría', 'Trigonometría']], ['Funciones y cálculo', ['Geometría analítica y funciones', 'Cálculo']]],
  metodologia: [['Fundamentos de la investigación', ['Construcción del conocimiento científico', 'Paradigmas de la investigación']],
    ['El proceso de investigación', ['Planteamiento del problema', 'Método', 'Resultados']]],
  ingles: [['Gramática en contexto', ['Redacción de reportes y ensayos']], ['Lectura', ['Leer para orientarse', 'Leer en busca de información y argumento']],
    ['Escritura', ['Escritura creativa']]],
  extra: [['Vocabulario', ['Vocabulario']], ['Razonamiento', ['Pensamiento analítico']]],
};

// Por qué el orden de la ruta: qué aporta cada tema y por qué va después del anterior.
const PORQUE = {
  'metodologia|Paradigmas de la investigación': 'Ya sabes qué es el conocimiento científico; ahora, las distintas maneras de entender la realidad (positivista, interpretativa, sociocrítica) que deciden qué métodos tienen sentido.',
  'metodologia|Construcción del conocimiento científico': 'Es el punto de partida: tipos de conocimiento, ciencia, método y fuentes. Son ideas concretas sobre las que se apoya todo lo demás.',
  'metodologia|Planteamiento del problema': 'Toda investigación empieza por un problema: pregunta, objetivos, justificación, marco teórico e hipótesis. Va aquí porque ya sabes qué es conocimiento científico y puedes decidir qué vale la pena preguntar.',
  'metodologia|Método': 'Con el problema definido, el método dice cómo responderlo: enfoque, diseño, muestra, instrumentos y análisis. Es el tema más largo y el que más pesa, por eso va tras fijar problema e hipótesis.',
  'metodologia|Resultados': 'Cierra el ciclo: interpretar datos, tablas y conclusiones. Solo se entiende bien si recuerdas el diseño, la muestra y los instrumentos que produjeron esos datos.',
  'lectora|Identificación de información': 'Primero se localiza lo que el texto dice explícitamente. Es la habilidad más simple y sostiene a las otras dos: no se puede interpretar ni valorar lo que no se encontró.',
  'lectora|Interpretación': 'Después de localizar datos, se infiere: idea principal, propósito, relaciones entre ideas. Es el tema con más reactivos, y se apoya en lo que aprendiste a identificar.',
  'lectora|Evaluación de la forma y el contenido': 'Al final se valora: calidad del argumento, tipo de texto y recursos. Exige haber comprendido bien el texto, por eso va al cierre.',
  'redaccion|Comunicativa': 'Va al final porque trabaja el texto completo (orden, coherencia, conectores) y para eso conviene dominar antes la palabra y la oración.',
  'redaccion|Gramatical y semántica': 'Sobre la palabra bien escrita, la oración bien armada: concordancia, verbos, preposiciones y significado. Es el tema con más reactivos de la sección.',
  'redaccion|Ortográfica': 'Se empieza por las reglas concretas (grafías, acentos, puntuación): se aplican palabra por palabra y las usarás en todo lo demás.',
  'matematico|Aritmética': 'Es la base de todo el bloque: fracciones, porcentajes, razones y potencias aparecen en álgebra, geometría y probabilidad. Un error aquí se arrastra a todo lo demás.',
  'matematico|Álgebra': 'Generaliza la aritmética con letras. Va tras la aritmética porque usa sus operaciones, y antes de geometría y funciones porque ahí hay que despejar y factorizar.',
  'matematico|Geometría': 'Abre el bloque de formas: áreas, ángulos y Pitágoras. Necesitas despejar y operar con fracciones para resolver casi cualquier problema.',
  'matematico|Trigonometría': 'Se apoya en los triángulos rectángulos y en Pitágoras, que acabas de ver. Aquí aparecen las razones seno, coseno y tangente.',
  'matematico|Geometría analítica y funciones': 'Lleva el álgebra y la geometría al plano (pendiente, distancia, rectas). Queda justo antes de cálculo, que trabaja sobre funciones.',
  'matematico|Conjuntos y conteo': 'Solo pide aritmética y álgebra, y se ve con objetos concretos. Prepara el terreno para calcular probabilidades.',
  'matematico|Probabilidad y estadística': 'Usa el conteo que acabas de ver para calcular probabilidades. Además, la estadística te servirá después en Metodología.',
  'matematico|Cálculo': 'Es contenido complementario y el más avanzado: derivadas e integrales parten de las funciones que acabas de ver. Va al final y solo si te sobra tiempo.',
  'ingles|Redacción de reportes y ensayos': 'En el diagnóstico de inglés, la gramática en contexto es la base para entender tanto lo que lees como lo que escribes.',
  'ingles|Leer en busca de información y argumento': 'Con la gramática en contexto ya puedes leer textos en inglés para localizar información y seguir argumentos.',
  'extra|Vocabulario': 'Práctica extra (no puntúa en el examen): el vocabulario mejora tu lectura y redacción, y se estudia bien en sesiones cortas espaciadas.',
  'extra|Pensamiento analítico': 'Práctica extra: series, analogías y códigos entrenan el razonamiento que usarás en matemáticas y lectura.',
};
const porQueTema = (area, t) => PORQUE[area + '|' + t] || '';

// Temas de un área que existen de verdad: con lección o con preguntas suficientes (las categorías de proceso vacías se omiten).
function temasDisponibles(area) {
  const oficiales = A.temario.filter((a) => a.area === area).flatMap((a) => a.subareas.flatMap((s) => s.temas));
  const conLeccion = Object.keys(A.lecciones).filter((k) => k.startsWith(area + '|')).map((k) => k.split('|')[1]);
  return [...new Set([...oficiales, ...conLeccion])].filter((t) => A.lecciones[area + '|' + t]
    || A.bank.filter((q) => q.area === area && q.tema === t).length >= 5);
}

// -> [[nombre de etapa, [temas]], ...] en orden de estudio
function rutaArea(area) {
  const hay = new Set(temasDisponibles(area));
  const usados = new Set();
  const etapas = (ORDEN_ESTUDIO[area] || []).map(([nombre, temas]) => {
    const ts = temas.filter((t) => hay.has(t));
    ts.forEach((t) => usados.add(t));
    return [nombre, ts];
  }).filter(([, ts]) => ts.length);
  const resto = [...hay].filter((t) => !usados.has(t));
  if (resto.length) etapas.push(['Otros temas', resto]);
  return etapas;
}
const rutaPlana = (area) => rutaArea(area).flatMap(([, ts]) => ts);
function siguienteTema(area, tema) {
  const r = rutaPlana(area);
  const i = r.indexOf(tema);
  return i >= 0 && i + 1 < r.length ? r[i + 1] : null;
}
// La ruta personal: la misma regla para Inicio, Plan, Aprender, Mi ruta y el resultado del diagnóstico.
const temasDeRuta = () => ORDEN_AREAS.filter((a) => a !== 'extra').flatMap((a) => rutaPlana(a).map((t) => [a, t]));
const miOrden = () => ordenEstudio(A.state, A.bank, temasDeRuta(), temaActual());
// Con hora, para que la sincronización sepa cuál es el más reciente.
const temaActual = () => (A.temaEnCurso || {}).k;
async function fijaTema(k) { A.temaEnCurso = { k, t: Date.now() }; await A.store.put('config', 'temaEnCurso', A.temaEnCurso); }
function siguientePaso() {
  const [f] = miOrden();
  return f ? [f.area, f.tema] : null;
}

// Exportar a Anki
// Anki: mazo curado por tema (10 tarjetas: 3 teoría, 3 tips, 4 problemas), fórmulas y el resto de las tarjetas.
// Lo que el usuario corrige a mano y cuándo descargó cada mazo se guarda en el store (config) para no perderlo.
const CONTENIDOS = [['curado', 'Mazo del tema: 10 tarjetas (3 teoría, 3 tips, 4 problemas)'], ['formulas', 'Fórmulas del tema'],
  ['curado+formulas', 'Mazo del tema + fórmulas'], ['todo', 'Todas las tarjetas del tema']];
const deTipo = (c, ...tipos) => c.curada && tipos.includes(c.tipo);
const conEdiciones = (c) => ({ ...c, ...((A.ankiEdits || {})[c.id] || {}) });
const guardaAnki = () => Promise.all([A.store.put('config', 'ankiEdits', A.ankiEdits), A.store.put('config', 'ankiExport', A.ankiExport)]);

function seleccionAnki(a, t, contenido) {
  const delTema = A.tarjetas.filter((c) => c.area === a && c.tema === t && !c.imgF);   // el archivo de texto para Anki no lleva imágenes
  const lista = contenido === 'curado' ? delTema.filter((c) => deTipo(c, 'teoria', 'tip', 'problema'))
    : contenido === 'formulas' ? delTema.filter((c) => deTipo(c, 'formula'))
    : contenido === 'curado+formulas' ? delTema.filter((c) => c.curada) : delTema;
  return lista.map(conEdiciones);
}

function descargaAnki(txt, nombre) {
  h('a', { href: URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })), download: nombre }).click();
}

function viewAnki() {
  const conTarjetas = new Set(A.tarjetas.map((c) => c.area + '||' + c.tema));   // en el orden de estudio; los que no estén en la ruta, al final
  const orden = temasConPreguntas(true).map(([a, t]) => a + '||' + t).filter((k) => conTarjetas.has(k));
  const temas = [...orden, ...[...conTarjetas].sort().filter((k) => !orden.includes(k))];
  const sel = h('select', { 'aria-label': 'Mazo del tema' }, temas.map((k) => { const [a, t] = k.split('||'); return h('option', { value: k }, `${AREA_NOMBRE[a]} — ${t}`); }));
  const contenido = h('select', { 'aria-label': 'Contenido' }, CONTENIDOS.map(([v, t]) => h('option', { value: v }, t)));
  const cant = h('select', { 'aria-label': 'Cantidad de tarjetas' }, [[0, 'Todas las del mazo'], [10, '10 tarjetas'], [20, '20 tarjetas'], [30, '30 tarjetas']].map(([n, t]) => h('option', { value: n }, t)));
  const tipo = h('select', { 'aria-label': 'Tipo de tarjeta' }, [['qa', 'Pregunta y respuesta'], ['cloze', 'Completar espacios (Cloze)'], ['mixto', 'Combinadas']].map(([v, t]) => h('option', { value: v }, t)));
  const dif = h('select', { 'aria-label': 'Dificultad' }, [['', 'Todas'], ['basica', 'Básica'], ['avanzada', 'Avanzada'], ['progresiva', 'Progresiva']].map(([v, t]) => h('option', { value: v }, t)));
  const expl = h('input', { type: 'checkbox', checked: true });
  const lista = h('div', {});
  const aviso = h('p', { class: 'muted' }, '');
  let cartas = [];
  const opts = () => ({ tipo: tipo.value, cantidad: Number(cant.value) || undefined, dificultad: dif.value || undefined, incluirExplicacion: expl.checked });
  const edita = (c, campo) => (e) => {   // se guarda al instante: no se pierde al cambiar de pantalla
    c[campo] = e.target.value;
    A.ankiEdits[c.id] = { ...(A.ankiEdits[c.id] || {}), [campo]: e.target.value };
    guardaAnki();
  };
  const campo = (c, k, rot) => h('label', { class: 'campo' }, h('small', {}, rot), h('textarea', { rows: k === 'frente' ? 3 : 2, onchange: edita(c, k) }, c[k] || ''));
  const pinta = () => {
    const [a, t] = sel.value.split('||');
    cartas = seleccionAnki(a, t, contenido.value);
    const vista = toAnkiTxt(cartas, opts()).split('\n').filter((l) => l && !l.startsWith('#'));
    const ultima = (A.ankiExport || {})[sel.value + '|' + contenido.value];
    aviso.textContent = ultima ? 'Última descarga de este mazo: ' + new Date(ultima).toLocaleString() : 'Aún no has descargado este mazo.';
    lista.replaceChildren(h('p', { class: 'muted' }, `${vista.length} tarjeta(s) con esta configuración. Revisa y corrige antes de exportar: tus cambios se guardan solos.`),
      ...cartas.slice(0, 60).map((c) => h('div', { class: 'card' },
        c.cloze ? campo(c, 'cloze', 'Texto con huecos') : campo(c, 'frente', c.contexto ? c.contexto : 'Frente'),
        campo(c, 'reverso', 'Respuesta'), c.curada || c.explicacion ? campo(c, 'explicacion', c.tipo === 'formula' ? 'Significado y condiciones' : 'Por qué') : h('span', {}),
        h('span', { class: 'badge ' + c.origen }, ORIGEN_ETIQUETA[c.origen]))));
  };
  [sel, contenido, cant, tipo, dif, expl].forEach((el) => el.addEventListener('change', pinta));
  const descargarTema = async () => {
    descargaAnki(toAnkiTxt(cartas, opts()), sel.value.split('||')[1].toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, '_') + '.txt');
    A.ankiExport[sel.value + '|' + contenido.value] = Date.now(); await guardaAnki(); pinta();
  };
  const descargarTodo = async () => {   // todo el mazo curado y las fórmulas en un solo archivo; la etiqueta de tema permite filtrarlo en Anki
    descargaAnki(toAnkiTxt(A.tarjetas.filter((c) => c.curada).map(conEdiciones), { ...opts(), cantidad: undefined, tipo: 'qa', dificultad: dif.value || undefined }), 'exani_iii_mazo_completo.txt');
    A.ankiExport.todo = Date.now(); await guardaAnki();
  };
  page('#/anki', h('h1', {}, 'Exportar a Anki'),
    h('p', {}, 'Cada tema tiene un mazo de 10 tarjetas con contexto y explicación («por qué»): 3 de teoría, 3 de tips y 4 problemas tomados de las preguntas. Aparte están todas las fórmulas.'),
    temas.length ? h('div', { class: 'form' }, sel, contenido, cant, tipo, dif, h('label', {}, expl, ' Incluir explicaciones'),
      h('button', { class: 'btn', onclick: descargarTema }, 'Descargar este mazo (.txt)'),
      h('button', { class: 'btn alt', onclick: descargarTodo }, 'Descargar todo el mazo curado + fórmulas')) : h('p', { class: 'aviso' }, 'Aún no hay tarjetas cargadas.'),
    aviso, lista, h('p', { class: 'muted' }, 'Las tarjetas están escritas desde tus apuntes, la guía y el Maestro (no son oficiales). Importa el .txt en Anki con Archivo → Importar.'));
  if (temas.length) pinta();
}
