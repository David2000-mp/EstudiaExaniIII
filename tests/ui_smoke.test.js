// Prueba de humo: ejecuta el bundle real (index.html) con un DOM simulado y recorre las pantallas.
// No sustituye una prueba en navegador real (estilos, IndexedDB, descargas), pero detecta errores de ejecución.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);

class Node_ {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.nodeType = 1; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k]; }
  addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
  // Como el DOM real: lo que no es un nodo se convierte en texto (null -> "null").
  append(...k) { k.forEach((c) => this.children.push(c && c.nodeType ? c : { nodeType: 3, text: String(c) })); }
  replaceChildren(...k) { this.children = []; this.append(...k); }
  click() { (this.listeners.click || []).forEach((f) => f({ target: this })); }
  set value(v) { this.attrs.value = v; }
  // <select> sin selección explícita devuelve el valor de su primera <option>, como un navegador real.
  get value() { return this.attrs.value ?? (this.tag === 'select' && this.children[0] ? (this.children[0].attrs.value ?? '') : ''); }
  get text() { return this.children.map((c) => (c.nodeType === 3 ? c.text : c.text)).join(''); }
}
const textOf = (n) => (n.nodeType === 3 ? n.text : n.children.map(textOf).join(' '));
const findAll = (n, pred, out = []) => { if (n.nodeType === 1 && pred(n)) out.push(n); (n.children || []).forEach((c) => findAll(c, pred, out)); return out; };
const tick = () => new Promise((r) => setTimeout(r, 5));

let built = false;
async function boot({ navigator, body, globals } = {}) {
  if (!built) { execFileSync(process.execPath, ['build.js'], { cwd: fileURLToPath(root) }); built = true; }
  const html = fs.readFileSync(new URL('index.html', root), 'utf8');
  const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
  const app = new Node_('div');
  const win = { addEventListener() {} };
  const location = { hash: '' };
  const oyentes = {};
  const document = { createElement: (t) => new Node_(t), getElementById: () => app, body, visibilityState: 'visible', addEventListener: (t, f) => { (oyentes[t] ||= []).push(f); } };
  const pestana = (estado) => { document.visibilityState = estado; (oyentes.visibilitychange || []).forEach((f) => f()); };
  const ctx = vm.createContext({ window: win, document, navigator,
    location, setInterval: () => 1, clearInterval() {}, setTimeout, clearTimeout, Blob: class { constructor(p) { this.p = p; } },
    URL: { createObjectURL: () => 'blob:x' }, confirm: () => true, console, Date, JSON, Math, Promise, ...globals });
  win.window = win;
  ctx.window = win;
  vm.runInContext(code, ctx);
  await tick();
  const render = async (hash) => { location.hash = hash; vm.runInContext('render()', ctx); await tick(); };
  return { app, ctx, render, pestana, A: (e) => vm.runInContext(e, ctx) };
}

test('every_route_renders_with_its_heading', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""'); // en un navegador con IndexedDB no hay aviso: ahí `null` llegaba como texto a la pantalla
  const rutas = [['#/', 'Tu preparación'], ['#/aula', 'Aula de estudio'], ['#/practica', 'Práctica libre'], ['#/lectura', 'Comprensión lectora'], ['#/simulacro', 'Simulacro EXANI-III'],
    ['#/mas', 'Más herramientas'], ['#/errores', 'Laboratorio de errores'], ['#/anki', 'Exportar a Anki'], ['#/biblioteca', 'Biblioteca'], ['#/progreso', 'Exámenes y respaldo'], ['#/estadisticas', 'Estadísticas'], ['#/ruta', 'Mi ruta de estudio'],
    ['#/aula/aprender', 'Aula de estudio'], ['#/aula/aprender/matematico', 'Aritmética'], ['#/aula/practicar', 'Aula de estudio'],
    ['#/aula/practicar/lectora', 'Interpretación'], ['#/aula/metodologia/' + encodeURIComponent('Método'), 'Método']];
  for (const [h, titulo] of rutas) {
    await render(h);
    assert.ok(textOf(app).includes(titulo), `${h} → ${titulo}`);
    assert.ok(!/\bnull\b|\bundefined\b|\[object/.test(textOf(app)), `${h} muestra null/undefined en pantalla`);
  }
});

test('practice_flow_records_answers_and_origin_badge_is_shown', async () => {
  const { app, render, A } = await boot();
  await render('#/practica');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Empezar')[0].click();
  await tick();
  assert.ok(findAll(app, (n) => n.className.startsWith('badge')).length > 0, 'falta etiqueta de origen');
  findAll(app, (n) => n.className === 'op')[0].click();
  await tick();
  assert.equal(A('A.state.log.length'), 1);
  assert.ok(textOf(app).includes('Fuente:'));
});

test('exam_flow_completes_and_never_shows_an_official_score', async () => {
  const { app, render, A } = await boot();
  await render('#/simulacro');
  assert.ok(!textOf(app).includes('El banco no alcanza'), 'con el simulacro 2026 importado ya alcanza para las 5 secciones de 30 preguntas');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Iniciar simulacro')[0].click();
  await tick();
  findAll(app, (n) => n.className === 'op')[0].click(); // responde la primera
  await tick();
  for (let i = 0; i < 5; i++) { findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Terminar sección')[0]?.click(); await tick(); }
  assert.ok(textOf(app).includes('Resultado del simulacro'));
  assert.ok(textOf(app).includes('no es una calificación oficial'));
  const sinReporte = textOf(app).replace(textOf(findAll(app, (n) => n.className === 'informe')[0]), '');
  assert.ok(!/puntaje|escala/i.test(sinReporte));
  assert.equal(A('A.state.log.length') >= 1, true);
});

test('study_check_and_anki_download_do_not_throw', async () => {
  const { app, render } = await boot();
  await render('#/aula/practicar/metodologia');
  const comprobar = findAll(app, (n) => n.tag === 'button' && /^Examen del tema/.test(textOf(n)));
  assert.ok(comprobar.length >= 4, 'cada tema con ≥5 preguntas ofrece su examen');
  assert.ok(!/Mini examen|Examen corto|Examen del subtema/.test(textOf(app)), 'un solo tipo de examen');
  await render('#/anki');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Descargar este mazo (.txt)')[0].click();
});

test('aula_lists_math_by_subject_and_lessons_show_their_sources', async () => {
  const { app, render } = await boot();
  await render('#/aula/aprender/matematico');
  const txt = textOf(app);
  assert.ok(txt.includes('Etapa 1') && txt.includes('Aritmética') && txt.includes('Probabilidad y estadística'));
  assert.ok(txt.includes('Jerarquía de operaciones y números enteros'));
  assert.ok(!txt.includes('Resumen del tema'), 'ya no hay resúmenes, solo las lecciones');
  assert.ok(txt.includes('Fuente:'), 'la lección debe citar su fuente');
  await render('#/aula/aprender/redaccion/' + encodeURIComponent('Gramatical y semántica'));
  assert.ok(textOf(app).includes('Gerundio y gerundio de posterioridad'));
  await render('#/aula/practicar/matematico');
  const cal = findAll(app, (n) => n.className.includes('prow') && /Cálculo/.test(textOf(n)))[0];
  assert.ok(findAll(cal, (n) => n.tag === 'button' && /^Examen del tema/.test(textOf(n))).length, 'con ≥5 preguntas el examen debe estar disponible');
});

test('figures_are_shown_as_text_and_line_references_get_a_note', async () => {
  const { app, A } = await boot();
  A('A.aviso = ""');
  A("runPractice([A.bank.find((q) => q.id.startsWith('paep-III-') && q.figura && /paralelas/.test(q.figura))], { titulo: 'fig' })");
  await tick();
  assert.ok(textOf(app).includes('Figura:') && textOf(app).includes('rectas paralelas'), 'la figura debe verse como texto');
  assert.equal(findAll(app, (n) => n.tag === 'img').length, 0, 'no debe haber imágenes');
  A("runPractice([A.bank.find((q) => q.id === 'paep-I-17')], { titulo: 'lin' })");
  await tick();
  assert.ok(findAll(app, (n) => n.tag === 'pre' && /^ {0,2}1  /m.test(textOf(n))).length > 0, 'el pasaje debe mostrar sus líneas numeradas');
});

test('a_deep_dive_lesson_is_one_screen_with_its_steps_and_non_official_warning', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/aula/aprender/matematico/' + encodeURIComponent('Aritmética') + '/' + encodeURIComponent('Fracciones, razones y proporcionalidad'));
  const txt = textOf(app);
  assert.ok(txt.includes('Fracciones equivalentes y simplificación') && txt.includes('Paso 1. Busca un divisor común'));
  assert.ok(/complementario/i.test(txt) && /no oficial|no es oficial/i.test(txt), 'debe indicar que es material complementario no oficial');
  assert.equal(findAll(app, (n) => n.className.includes('leccion-actual')).length, 1, 'una sola lección en pantalla');
  await render('#/aula/aprender/ingles/' + encodeURIComponent('Redacción de reportes y ensayos'));
  assert.ok(textOf(app).includes('Redacción de reportes y ensayos'));
});

test('library_text_is_reflowed_so_pdf_line_breaks_do_not_look_broken', async () => {
  const { A } = await boot();
  const NL = String.fromCharCode(10);
  const r = A(`reflow(['Los antónimos son conceptos que expresan', 'ideas opuestas o contrastantes.', '', 'Segundo párrafo.', '- viñeta uno', '- viñeta dos'].join(String.fromCharCode(10)))`);
  assert.equal(r, 'Los antónimos son conceptos que expresan ideas opuestas o contrastantes.' + NL + NL + 'Segundo párrafo.' + NL + '- viñeta uno' + NL + '- viñeta dos');
});

test('aula_plan_shows_the_single_action_of_today_and_aprender_is_one_lesson_at_a_time', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/aula');
  assert.ok(textOf(app).includes('Haz el diagnóstico'), 'sin línea base, lo de hoy es el diagnóstico');
  await render('#/');
  assert.ok(textOf(app).includes('Haz el diagnóstico'), 'Inicio propone lo mismo que Plan');
  A("A.state = [...A.bank.filter((q) => q.area === 'metodologia').slice(0, 6)].reduce((s, q) => recordAttempt(s, { preguntaId: q.id, correcta: true, ms: 1, now: Date.now() }), A.state)");
  await render('#/aula');
  const txt = textOf(app);
  assert.ok(/Tu siguiente paso/.test(txt) && /Aprende/.test(txt) && /Practica/.test(txt) && /Examen del tema/.test(txt), 'el plan da 3 pasos concretos');
  const tabs = findAll(app, (n) => n.tag === 'a' && n.className.includes('btn') && /^#\/aula(\/aprender|\/practicar)?$/.test(n.attrs.href || ''));
  assert.deepEqual([...new Set(tabs.map((n) => n.attrs.href))], ['#/aula', '#/aula/aprender', '#/aula/practicar']);
  const temario = () => findAll(app, (n) => n.tag === 'details' && n.className.includes('temario'))[0];
  const grupos = async (area) => { await render('#/aula/aprender/' + area); return findAll(temario(), (n) => n.tag === 'details' && n.className.includes('grupo')).map((n) => n.children[0].attrs['data-tema']); };
  const filas = () => findAll(temario(), (n) => n.tag === 'a' && n.attrs['data-fino']).length;
  assert.deepEqual(await grupos('matematico'), ['Aritmética', 'Álgebra', 'Conjuntos y conteo', 'Probabilidad y estadística', 'Geometría', 'Trigonometría', 'Geometría analítica y funciones', 'Cálculo']);
  assert.ok(filas() >= 36, 'el temario lista las lecciones: ' + filas());
  assert.equal(temario().attrs.open, undefined, 'el temario llega cerrado');
  assert.equal(findAll(app, (n) => n.className.includes('leccion-actual')).length, 1);
  assert.deepEqual(await grupos('lectora'), ['Identificación de información', 'Interpretación', 'Evaluación de la forma y el contenido']);
  await render('#/aula/matematico/' + encodeURIComponent('Cálculo'));
  assert.ok(textOf(findAll(app, (n) => n.className.includes('leccion-actual'))[0]).includes('Derivadas'), 'un enlace antiguo abre la lección del tema');
  const botones = findAll(app, (n) => n.tag === 'button').map(textOf);
  assert.ok(botones.some((b) => /^Practicar \d+/.test(b)) && botones.some((b) => /^Examen del tema/.test(b)), 'acciones al final de la lección');
  assert.ok(findAll(app, (n) => n.tag === 'a' && /Siguiente lección/.test(textOf(n))).length === 1);
  assert.ok(/Subtemas vistos: \d+\/\d+/.test(textOf(app)));
});

test('the_mini_exam_gives_no_feedback_until_the_end', async () => {
  const { app, A } = await boot();
  A('A.aviso = ""');
  A("runPractice(A.bank.filter((q) => q.id.startsWith('bco-met')).slice(0, 2), { titulo: 'mini', sinAyuda: true })");
  await tick();
  findAll(app, (n) => n.className === 'op')[0].click(); await tick();
  assert.ok(!textOf(app).includes('Fuente:'), 'sin retroalimentación al contestar');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Siguiente')[0].click(); await tick();
  findAll(app, (n) => n.className === 'op')[0].click(); await tick();
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Ver resultado')[0].click(); await tick();
  assert.ok(textOf(app).includes('Resultado:') && textOf(app).includes('Fuente:'), 'al final se revisa todo');
  assert.equal(A('A.state.log.length'), 2);
});

test('progress_table_lists_every_topic_including_practica_extra_in_study_order', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/estadisticas/temas');
  const filas = findAll(app, (n) => n.tag === 'tr').map(textOf);
  const idx = (t) => filas.findIndex((f) => f.includes(t));
  assert.ok(idx('Vocabulario') > 0 && idx('Pensamiento analítico') > 0, 'Práctica extra debe aparecer en Progreso');
  assert.ok(idx('Aritmética') < idx('Paradigmas de la investigación') && idx('Paradigmas de la investigación') < idx('Vocabulario'));
});

test('simulacro_can_be_taken_per_section_or_as_a_global_exam', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/simulacro');
  const solos = findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Solo esta sección');
  assert.equal(solos.length, 5, 'una opción por sección');
  assert.ok(findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Iniciar simulacro').length === 1, 'el global sigue disponible');
  solos[1].click(); await tick(); await tick();   // Comprensión lectora
  assert.ok(textOf(app).includes('Comprensión lectora') && /sección 1 de 1/.test(textOf(app)), 'solo esa sección');
  findAll(app, (n) => n.className === 'op')[0].click(); await tick();
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Terminar sección')[0].click(); await tick(); await tick();
  const res = textOf(app);
  assert.ok(res.includes('Resultado') && res.includes('Comprensión lectora'));
  assert.ok(!res.includes('Global (4 áreas)') && !res.includes('Metodología de la investigación'), 'el resultado de una sección no mezcla las demás');
  assert.ok(res.includes('no es una calificación oficial'));
  assert.equal(A('A.state.log.length') >= 1, true);
});

test('feedback_links_to_the_lesson_and_hides_the_missing_explanation_boilerplate', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  A("runPractice([A.bank.find((q) => q.id === 'sim3-035')], { titulo: 'rev' })");
  await tick();
  findAll(app, (n) => n.className === 'op')[0].click(); await tick();
  const txt = textOf(app);
  assert.ok(txt.includes('Repasa la lección: Porcentajes y variaciones sucesivas'), 'enlace a la lección etiquetada');
  assert.ok(!txt.includes('Sin explicación en el PDF'), 'no mostrar el texto técnico de la importación');
  const a = findAll(app, (n) => n.tag === 'a' && /Repasa la lección/.test(textOf(n)))[0];
  await render(a.attrs.href);
  const abiertas = findAll(app, (n) => n.className.includes('leccion-actual')).map((n) => n.attrs['data-fino']);
  assert.deepEqual(abiertas, ['Porcentajes y variaciones sucesivas'], 'el enlace abre justo esa lección');
});

test('finished_exam_can_be_reviewed_question_by_question_with_filters_and_appears_in_progress', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/simulacro');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Solo esta sección')[0].click(); await tick(); await tick();
  findAll(app, (n) => n.className === 'op')[0].click(); await tick();
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Terminar sección')[0].click(); await tick(); await tick();
  const rev = findAll(app, (n) => n.tag === 'a' && textOf(n) === 'Revisar mis respuestas')[0];
  assert.ok(rev, 'el resultado ofrece revisar');
  await render(rev.attrs.href); await tick();
  assert.ok(textOf(app).includes('Revisión del simulacro') && textOf(app).includes('Pregunta 1:'));
  assert.equal(findAll(app, (n) => n.className.startsWith('rev ')).length, 30, 'las 30 preguntas de la sección');
  assert.ok(findAll(app, (n) => n.className.startsWith('op') && n.attrs.disabled !== undefined).length > 0, 'se ven con la respuesta correcta');
  await render(rev.attrs.href + '/blanco'); await tick();
  assert.equal(findAll(app, (n) => n.className.startsWith('rev ')).length, 29, 'filtro: 29 en blanco');
  await render('#/progreso'); await tick(); await tick();
  assert.ok(textOf(app).includes('Solo Metodología de la investigación') && findAll(app, (n) => n.tag === 'a' && textOf(n) === 'Revisar').length === 1);
});

test('exam_per_topic_runs_from_simulacro_and_from_study_screens_with_review_and_history', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/aula/practicar/matematico');
  assert.ok(findAll(app, (n) => n.tag === 'button' && n.attrs['data-examen']).length > 0, 'Practicar ofrece un examen por tema');
  await render('#/aula/aprender/matematico');
  assert.ok(findAll(app, (n) => n.tag === 'button' && n.attrs['data-examen']).length > 0, 'Aprender ofrece un examen por tema');
  await render('#/simulacro');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Iniciar examen del tema')[0].click(); await tick(); await tick(); await tick();
  const tema = A('EX.sess.tema.tema'), n = A('EX.exam.secciones[0].preguntas.length');
  assert.ok(n >= 5 && n <= 20, 'entre 5 y 20 preguntas');
  assert.ok(A('EX.exam.secciones[0].preguntas.every((q) => q.tema === EX.sess.tema.tema)'), 'todas del tema elegido');
  assert.ok(textOf(app).includes('Examen del tema: ' + tema));
  findAll(app, (n2) => n2.className === 'op')[0].click(); await tick();
  findAll(app, (n2) => n2.tag === 'button' && textOf(n2) === 'Terminar sección')[0].click(); await tick(); await tick();
  assert.ok(textOf(app).includes('Resultado del tema: ' + tema) && !textOf(app).includes('Global (4 áreas)'));
  const rev = findAll(app, (n2) => n2.tag === 'a' && textOf(n2) === 'Revisar mis respuestas')[0];
  await render(rev.attrs.href); await tick();
  assert.equal(findAll(app, (n2) => n2.className.startsWith('rev ')).length, n, 'la revisión trae las mismas preguntas');
  await render('#/progreso'); await tick(); await tick();
  assert.ok(textOf(app).includes('Tema: ' + tema), 'aparece en el historial');
});

test('anki_screen_offers_the_curated_deck_and_saves_edits_and_downloads_in_the_store', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/anki');
  assert.ok(textOf(app).includes('10 tarjeta(s)'), 'el mazo curado del primer tema tiene 10 tarjetas');
  assert.ok(findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Descargar todo el mazo curado + fórmulas').length === 1);
  const ta = findAll(app, (n) => n.tag === 'textarea')[0];
  ta.listeners.change[0]({ target: { value: 'Pregunta corregida por mí' } }); await tick();
  const id = A('Object.keys(A.ankiEdits)[0]');
  assert.equal(A(`A.ankiEdits['${id}'].frente`), 'Pregunta corregida por mí', 'la corrección queda en memoria');
  assert.equal(A(`A.store.get('config','ankiEdits').then ? 1 : 0`), 1);
  const guardado = await A(`A.store.get('config','ankiEdits')`);
  assert.equal(guardado[id].frente, 'Pregunta corregida por mí', 'y en el almacén persistente');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Descargar este mazo (.txt)')[0].click(); await tick(); await tick();
  assert.ok(Object.keys(await A(`A.store.get('config','ankiExport')`)).length === 1, 'se recuerda qué mazo se descargó');
  await render('#/anki');
  assert.ok(findAll(app, (n) => n.tag === 'textarea').some((t) => textOf(t).includes('Pregunta corregida por mí')), 'la corrección sigue ahí al volver');
});

test('mapa_shows_the_temario_tree_with_metodo_subtopics_and_practice_buttons', async () => {
  const { app, render } = await boot();
  await render('#/aula/mapa');
  const txt = textOf(app);
  for (const t of ['Metodología de la investigación', 'Método', 'Diseño y ética', 'Instrumentos', 'Pensamiento matemático']) assert.ok(txt.includes(t), t);
  assert.ok(findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Practicar').length > 5, 'cada rama con preguntas ofrece Practicar');
  for (const a of ['Comprensión lectora', 'Redacción indirecta', 'Inglés (diagnóstico)', 'Práctica extra (PAEP)']) assert.ok(txt.includes(a), 'el mapa cubre ' + a);
});

test('repaso_flow_rates_cards_saves_each_rating_and_aprender_explains_why_the_tema', async () => {
  const { app, render, A } = await boot();
  await render('#/aula/aprender/metodologia');
  assert.ok(textOf(app).includes('Por qué este tema'), 'cada tema explica su lugar en la ruta');
  await render('#/aula');
  assert.ok(textOf(app).includes('Tarjetas de hoy'), 'el aviso de tarjetas vive en Plan');
  await render('#/aula/repaso');
  findAll(app, (n) => n.tag === 'button' && /^Empezar/.test(textOf(n)))[0].click(); await tick();
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Mostrar respuesta')[0].click(); await tick();
  findAll(app, (n) => n.tag === 'button' && /^Bien/.test(textOf(n)))[0].click(); await tick(); await tick();
  const guardado = await A(`A.store.get('config','tarjetaSrs')`);
  assert.equal(Object.keys(guardado).length, 1, 'la calificación se guarda al instante');
  assert.equal(Object.values(guardado)[0].dias, 1);
});

test('sync_screen_is_reachable_from_mas_and_offers_creating_or_entering_a_code', async () => {
  const { app, render } = await boot();
  await render('#/mas');
  assert.ok(textOf(app).includes('Sincronizar'), 'Más enlaza a Sincronizar');
  await render('#/sync');
  const t = textOf(app);
  for (const s of ['Sincronizar dispositivos', 'Entrar con Google', 'Enviarme un código', 'Entrar', 'Crear código y sincronizar', 'Conectar con este código']) assert.ok(t.includes(s), s);
});

test('cuenta_screen_shows_session_state_stats_and_settings_and_is_reachable_from_mas', async () => {
  const { app, render } = await boot();
  await render('#/mas'); assert.ok(textOf(app).includes('Mi cuenta'), 'Más enlaza a Mi cuenta');
  await render('#/cuenta');
  const t = textOf(app);
  for (const s of ['Mi cuenta', 'Sin sesión', 'Iniciar sesión', 'Tus estadísticas', 'días seguidos estudiando', 'subtemas vistos', 'Ajustes', 'Fecha de tu examen', 'Versión de la app', 'Actualizar la app ahora']) assert.ok(t.includes(s), s);
});

test('login_screen_offers_google_email_code_and_continuing_without_an_account', async () => {
  const { app, render } = await boot();
  await render('#/entrar');
  const t = textOf(app);
  for (const s of ['Estudia Exani III', 'Entrar con Google', 'Enviarme un código', 'Continuar sin cuenta', 'solo en este dispositivo']) assert.ok(t.includes(s), s);
  assert.ok(!t.includes('Estudiar'), 'la pantalla de inicio de sesión no muestra la navegación');
});

test('the_diagnostic_button_in_simulacro_starts_the_diagnostic', async () => {
  const { app, render } = await boot();
  await render('#/simulacro');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Iniciar diagnóstico')[0].click(); await tick(); await tick();
  assert.ok(textOf(app).includes('Diagnóstico · Lectura'), 'el botón debe abrir el examen de diagnóstico');
});

test('reading_section_groups_every_question_under_its_text_without_repeats', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  assert.equal(A('textosLectura(A.bank).textos.length'), 18);
  assert.equal(A('textosLectura(A.bank).fragmentos.length'), 255);
  assert.equal(A("textosLectura(A.bank).textos.find((t) => t.id === 'sim1-086').preguntas.length"), 3, 'el texto repetido en dos simulacros cuenta una vez');
  await render('#/lectura');
  const txt = textOf(app);
  for (const s of ['Comprensión lectora', 'El mal fotógrafo', 'vacunación', 'Sin leer', 'Fragmentos cortos']) assert.ok(txt.includes(s), s);
  assert.equal(findAll(app, (n) => n.className.includes('texto-card')).length, 18);
  assert.ok(findAll(app, (n) => n.tag === 'a' && n.attrs.href === '#/lectura' && n.className !== 'sub-a' && textOf(n) === 'Lectura').length === 1, 'está en el menú');
});

test('a_text_is_shown_once_while_answering_all_its_questions', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/lectura/bco-lec-12');
  const pasajes = () => findAll(app, (n) => n.tag === 'pre' && n.className === 'ctx');
  assert.equal(pasajes().length, 1);
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Contestar las 4 preguntas')[0].click(); await tick();
  const primero = pasajes()[0];
  findAll(app, (n) => n.className === 'op')[0].click(); await tick();
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Siguiente')[0].click(); await tick();
  assert.ok(textOf(app).includes('Pregunta 2 de 4'));
  assert.equal(pasajes().length, 1, 'el pasaje no se repite');
  assert.equal(pasajes()[0], primero, 'es el mismo bloque: no pierde el sitio al contestar');
});

test('the_back_button_after_practicing_returns_to_the_same_screen', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/lectura/bco-lec-21');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Contestar las 3 preguntas')[0].click(); await tick();
  for (let i = 0; i < 3; i++) {
    findAll(app, (n) => n.className === 'op')[0].click(); await tick();
    findAll(app, (n) => n.tag === 'button' && /^(Siguiente|Ver resultado)$/.test(textOf(n)))[0].click(); await tick();
  }
  findAll(app, (n) => n.tag === 'a' && textOf(n) === 'Volver')[0].click(); await tick();
  assert.ok(findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Contestar las 3 preguntas').length === 1, 'Volver regresa al texto aunque la dirección no cambie');
});

test('free_practice_lists_the_topics_of_the_chosen_area', async () => {
  const { app, render } = await boot();
  await render('#/practica');
  const [areaSel, temaSel] = findAll(app, (n) => n.tag === 'select');
  areaSel.value = 'matematico'; areaSel.onchange();
  assert.ok(findAll(temaSel, (n) => n.tag === 'option').some((o) => textOf(o) === 'Aritmética'));
});

test('the_three_screens_recommend_the_same_thing_today', async () => {
  const { app, render, A } = await boot();
  A(`A.state = { intentos: { [A.bank[0].id]: { errores: 1, aciertos: 0, proximoRepaso: 1, nivel: 0 } }, log: [{ id: A.bank[0].id, correcta: false, ms: 1, now: 1 }] }`);
  for (const h of ['#/', '#/aula', '#/ruta']) { await render(h); assert.match(textOf(app), /Corrige 1 pregunta fallada/, h); }
  const t = textOf(app);
  assert.ok(t.indexOf('Hoy te toca') < t.indexOf('Fecha de tu examen'), 'en Mi ruta lo de hoy va arriba');
});

test('progress_is_counted_as_ready_topics_everywhere', async () => {
  const { app, render, A } = await boot();
  await render('#/ruta');
  A(`filasDeTema('redaccion', 'Ortográfica').forEach((f) => A.vistos.set('redaccion|' + f.titulo, 1)); A.aprobados.add('redaccion|Ortográfica'); fijaAprobados(A.aprobados)`);
  A(`A.state = { intentos: {}, log: A.bank.filter((q) => q.area === 'redaccion' && q.tema === 'Ortográfica').slice(0, 5).map((q, i) => ({ id: q.id, correcta: true, ms: 1, now: i })) }`);
  assert.equal(A("temasListos([['redaccion', 'Ortográfica'], ['redaccion', 'Comunicativa']]).length"), 1);
  for (const h of ['#/', '#/aula', '#/cuenta']) {
    await render(h);
    assert.match(textOf(app), /temas listos/, h);
    assert.doesNotMatch(textOf(app), /temas dominados/, h);
  }
});

test('my_route_names_every_topic', async () => {
  const { app, render } = await boot();
  await render('#/ruta');
  assert.ok(textOf(app).includes('Probabilidad y estadística'));
});

test('exam_by_topic_offers_only_topics_of_the_route', async () => {
  const { app, render } = await boot();
  await render('#/simulacro');
  const [areaSel, temaSel] = findAll(app, (n) => n.tag === 'select');
  areaSel.value = 'matematico'; areaSel.onchange();
  assert.ok(!textOf(temaSel).includes('Práctica mixta'));
});

const opciones = (app) => findAll(findAll(app, (n) => n.tag === 'nav')[0], (n) => n.tag === 'a' && n.className !== 'sub-a');
const boton = (app, inicio) => findAll(app, (n) => n.tag === 'button' && textOf(n).startsWith(inicio))[0];
const pausa = async () => { await tick(); await tick(); };

test('the_diagnostic_comes_in_short_parts_that_can_be_continued_from_home', async () => {
  const { app, render, A } = await boot();
  await render('#/');
  boton(app, 'Empezar diagnóstico').click(); await pausa();
  await render('#/simulacro');
  assert.ok(textOf(app).includes('Diagnóstico · Lectura'));
  assert.equal(findAll(app, (n) => n.className.split(' ')[0] === 'qn').length, 6, 'primera ronda: 2 por tema');
  assert.equal(findAll(app, (n) => n.className.startsWith('clock')).length, 0, 'sin reloj: se puede pausar');
  findAll(app, (n) => n.className === 'op')[0].click(); await pausa();

  await render('#/');
  boton(app, 'Continuar diagnóstico').click(); await pausa();
  await render('#/simulacro');
  assert.equal(findAll(app, (n) => n.className.startsWith('qn done')).length, 1, 'conserva la respuesta');

  A("EX.sess.resp[EX.exam.secciones[0].preguntas[0].id] = 'Z'");   // un fallo seguro
  boton(app, 'Terminar sección').click(); await pausa();
  assert.equal(findAll(app, (n) => n.className.split(' ')[0] === 'qn').length, 8, 'el tema fallado gana 2 preguntas');
  assert.ok(textOf(app).includes('Segunda ronda: 2 preguntas'));
  boton(app, 'Terminar sección').click(); await pausa();
  assert.ok(textOf(app).includes('Resultado: diagnóstico de Lectura'));
  assert.ok(boton(app, 'Seguir: Redacción'));
  assert.ok(textOf(app).includes('Tu ruta se actualizó') && textOf(app).includes('Ver mi ruta'), 'avisa que el diagnóstico cambió la ruta');
  await render('#/');
  assert.ok(textOf(app).includes('Completar diagnóstico (1 de 5)'));
  assert.ok(textOf(app).includes('Estudiar este tema'), 'una parte terminada ya da un tema, aunque queden preguntas en blanco');
});

test('diagnostic_parts_cover_every_route_topic_once', async () => {
  const { A } = await boot();
  const temas = A('PARTES.flatMap((p) => temasDeParte(p).map((t) => p.area + "|" + t))');
  assert.equal(temas.length, A('temasDeRuta().length'));
  assert.equal(new Set(temas).size, temas.length);
});

test('the_diagnostic_never_breaks_in_areas_without_parts_nor_resets_progress', async () => {
  const { A } = await boot();
  await A("diagnosticoTemas('extra')");
  A('A.diagPartes = { lectora: 1, redaccion: 1 }');
  await A("diagnosticoTemas('lectora')");
  assert.equal(A('Object.keys(A.diagPartes).join()'), 'lectora,redaccion');
});

test('revisar_un_diagnostico_general_vuelve_a_mostrar_que_estudiar', async () => {
  const { app, render, A } = await boot();
  const ids = A("A.bank.filter((q) => q.area === 'lectora').slice(0, 4).map((q) => q.id)");
  await A(`A.store.put('sesiones', 'hist-7', { fecha: 7, seed: 1, minutos: { lectora: 9 }, solo: null, tema: null, diag: { lectora: ${JSON.stringify([...ids])} }, ids: null, resp: {}, marc: {}, resultado: { global: { aciertos: 0, total: 4 }, porArea: { lectora: { aciertos: 0, total: 4 } } } })`);
  await render('#/simulacro/revision/7');
  assert.ok(textOf(app).includes('Qué estudiar') && textOf(app).includes('Riesgo de fallo'));
});

// Junta el texto de las cuatro pestañas de Estadísticas.
async function todasLasPestanas(app, render) {
  let texto = '';
  for (const k of ['resumen', 'mejora', 'ritmo', 'temas']) { await render('#/estadisticas/' + k); await tick(); texto += ' ' + textOf(app); }
  return texto;
}

test('progreso_dibuja_temas_dias_y_prioridades', async () => {
  const { app, render, A } = await boot();
  const vacio = await todasLasPestanas(app, render);
  assert.ok(vacio.includes('Mapa de temas') && vacio.includes('Aún no hay respuestas'));
  A(`A.bank.filter((q) => q.area === 'matematico' && q.tema === 'Álgebra').slice(0, 5)
    .forEach((q, i) => { A.state = recordAttempt(A.state, { preguntaId: q.id, correcta: i < 4, ms: 0, now: Date.now() }); })`);
  await render('#/estadisticas');
  assert.deepEqual({ ...A("aciertosRecientes(A.state, A.bank, 'matematico', 'Álgebra')") }, { aciertos: 4, n: 5 });
  const dias = A('porDia(A.state.log, Date.now())');
  assert.deepEqual([dias.length, dias[13].n, dias[13].ok, dias[12].n], [14, 5, 4, 0]);
  const tramos = findAll(app, (n) => n.tag === 'span' && /^e-/.test(n.className || ''));
  assert.equal(tramos.reduce((s, n) => s + Number(textOf(n)), 0), A('temasDeRuta().length'), 'la barra reparte todos los temas');
  const lleno = await todasLasPestanas(app, render);
  assert.ok(['Dónde ganas más', 'Preguntas por día', 'Aciertos por día'].every((t) => lleno.includes(t)));
  assert.ok(!/\bnull\b|\bundefined\b|NaN|\[object/.test(lleno));
});

test('progreso_agrega_temario_examenes_tiempo_y_repasos', async () => {
  const { app, render, A } = await boot();
  A(`A.bank.filter((q) => q.area === 'matematico').slice(0, 10)
    .forEach((q, i) => { A.state = recordAttempt(A.state, { preguntaId: q.id, correcta: i > 1, ms: 150000, now: Date.now() }); })`);
  assert.equal(A('segundosPorArea(A.state, A.bank).matematico'), 150);
  assert.equal(A('segundosPorArea(A.state, A.bank, 11).matematico'), undefined);
  const repasos = A('repasosPorDia(A.state, A.bank, Date.now())');
  assert.deepEqual([repasos.length, repasos[0].n, repasos[1].n], [7, 0, 2]);   // los dos fallos tocan mañana
  for (const [id, hace, ok] of [[1, 2, 3], [2, 1, 9]]) await A(`A.store.put('sesiones', 'hist-${id}', { fecha: Date.now() - ${hace} * 864e5, tema: null, solo: null, diag: null, resultado: { global: { aciertos: ${ok}, total: 10 }, porArea: {} } })`);
  A(`(() => { const [a, t] = temasDeRuta()[0]; A.vistos = new Map([[a + '|' + filasDeTema(a, t)[0].titulo, Date.now()]]); })()`);
  const texto = await todasLasPestanas(app, render);
  for (const s of ['Tu temario, semana a semana', 'Llevas 1 de', 'Tus exámenes', '90 %', 'Tiempo por pregunta', '150 s', 'vas lento', 'Repasos que vienen']) assert.ok(texto.includes(s), s);
  assert.ok(!/\bnull\b|\bundefined\b|NaN|\[object/.test(texto));
});

test('atajos_de_teclado_contestan_y_no_estorban_al_escribir', async () => {
  const { A } = await boot();
  const atajo = A('atajoDeTeclado'), clics = [];
  const boton = (x, disabled) => ({ disabled, click: () => clics.push(x) });
  const pregunta = { querySelectorAll: () => [boton('a'), boton('b')] };
  const raiz = (preguntas) => ({ querySelectorAll: () => preguntas, querySelector: (s) => (s.includes('ArrowRight') ? boton('sigue') : s.includes('ArrowLeft') ? boton('atras', true) : null) });
  const tecla = (key, mas = {}) => ({ key, target: { closest: () => null }, preventDefault() {}, ...mas });
  atajo(tecla('B'), raiz([pregunta]));
  atajo(tecla('ArrowRight'), raiz([pregunta]));
  atajo(tecla('ArrowLeft'), raiz([pregunta]));                       // desactivado
  atajo(tecla('a', { repeat: true }), raiz([pregunta]));             // tecla mantenida
  atajo(tecla('a', { ctrlKey: true }), raiz([pregunta]));
  atajo(tecla('a', { target: { closest: () => ({}) } }), raiz([pregunta]));   // escribiendo una nota
  atajo(tecla('a'), raiz([pregunta, pregunta]));                     // repaso de varias preguntas
  assert.deepEqual(clics, ['b', 'sigue']);
});

test('en_el_celular_la_barra_deja_cinco_y_mas_lleva_a_lo_demas', async () => {
  const { app, render } = await boot();
  await render('#/mas');
  const enlaces = opciones(app);
  const fuera = enlaces.filter((a) => a.className.includes('solo-pc'));
  assert.deepEqual(enlaces.filter((a) => !fuera.includes(a)).map((a) => a.attrs.href), ['#/', '#/aula', '#/ruta', '#/simulacro', '#/mas']);
  const tarjetas = findAll(app, (n) => n.tag === 'a' && String(n.className).includes('mascard')).map((a) => a.attrs.href);
  for (const a of fuera) assert.ok(tarjetas.includes(a.attrs.href), 'en Más falta ' + a.attrs.href);
});

test('en_el_celular_puedes_elegir_los_botones_de_la_barra', async () => {
  const ls = new Map([['exani-menu', JSON.stringify(['#/notas', '#/', '#/no-existe'])]]);
  const localStorage = { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) };
  const { app, render } = await boot({ globals: { localStorage } });
  await render('#/mas');
  const barra = () => opciones(app).filter((n) => !n.className.includes('solo-pc')).map((a) => a.attrs.href);
  assert.deepEqual(barra(), ['#/', '#/notas', '#/mas']);
  findAll(app, (n) => n.tag === 'input' && n.attrs['data-menu'] === '#/videos')[0].listeners.change[0]({ target: { checked: true } });
  assert.deepEqual(barra(), ['#/', '#/videos', '#/notas', '#/mas']);
  assert.equal(ls.get('exani-menu'), JSON.stringify(['#/', '#/notas', '#/videos']));
});

test('reportar_una_pregunta_la_guarda_la_lista_no_muestra_la_clave_y_no_toca_el_progreso', async () => {
  const { app, render, A } = await boot();
  await render('#/practica');
  findAll(app, (x) => x.tag === 'button' && textOf(x) === 'Empezar')[0].click();
  await tick();
  findAll(app, (x) => x.tag === 'button' && textOf(x) === 'La respuesta está mal')[0].click();
  await tick();
  assert.equal(Object.values(A('A.reportes')).map((r) => r.motivo).join(), 'La respuesta está mal');
  assert.equal(A('A.state.log.length'), 0);
  assert.equal(await A("A.store.get('config', 'reportes').then((r) => Object.keys(r).length)"), 1);
  await render('#/reportes');
  const q = A('A.bank.find((x) => x.id === Object.keys(A.reportes)[0])');
  assert.ok(textOf(app).includes(q.enunciado));
  // La tarjeta solo lleva enunciado, motivo y «Quitar»: ni opciones ni clave. (Buscar el texto de la respuesta fallaba cuando ya venía en el enunciado.)
  const tarjeta = findAll(app, (x) => x.className === 'reporte')[0];
  assert.equal(textOf(tarjeta).replace(/\s+/g, ''), (q.enunciado + 'La respuesta está mal · ' + q.tema + ' · ' + A(`ORIGEN_ETIQUETA[${JSON.stringify(q.origen)}]`) + 'Quitar').replace(/\s+/g, ''), 'la lista no debe revelar la respuesta');
  findAll(app, (x) => x.tag === 'button' && textOf(x) === 'Quitar')[0].click();
  await tick();
  assert.equal(Object.keys(A('A.reportes')).length, 0);
});

test('la_sesion_de_hoy_encadena_errores_tarjetas_y_leccion_y_se_puede_seguir_despues', async () => {
  const { app, render, A } = await boot();
  A('A.state = A.bank.slice(0, 3).reduce((s, q) => recordAttempt(s, { preguntaId: q.id, correcta: false, ms: 1, now: Date.now() - 5 * DAY_MS }), A.state)');
  await render('#/sesion');
  const pasos = () => findAll(app, (x) => x.tag === 'li' && x.className.startsWith('paso')).map((x) => x.className);
  assert.deepEqual(pasos(), ['paso sigue', 'paso', 'paso']);
  assert.equal(A('A.sesionHoy.errores.length'), 3);
  A('A.state = A.sesionHoy.errores.reduce((s, id) => recordAttempt(s, { preguntaId: id, correcta: true, ms: 1, now: Date.now() }), A.state)');
  await render('#/sesion');
  assert.deepEqual(pasos(), ['paso hecho', 'paso sigue', 'paso']);
  A('A.sesionHoy.tarjetas.forEach((id) => { A.tarjetaSrs[id] = { proximo: Date.now() + DAY_MS }; })');
  await render('#/sesion');
  assert.deepEqual(pasos(), ['paso hecho', 'paso hecho', 'paso sigue']);
  findAll(app, (x) => x.tag === 'button' && textOf(x) === 'Seguir')[0].click();
  await tick();
  await render('#/sesion');
  assert.deepEqual(pasos(), ['paso hecho', 'paso hecho', 'paso hecho']);
  assert.ok(textOf(app).includes('Listo por hoy'));
});

test('formulas_muestra_solo_las_formulas_por_tema_y_el_buscador_las_filtra', async () => {
  const { app, render, A } = await boot();
  await render('#/formulas');
  const fichas = () => findAll(app, (x) => x.className === 'formula');
  assert.equal(fichas().length, A("A.tarjetas.filter((c) => c.tipo === 'formula').length"));
  assert.ok(textOf(app).includes('Generada · no oficial'));
  const caja = findAll(app, (x) => x.tag === 'input' && x.attrs['aria-label'] === 'Buscar fórmula')[0];
  caja.listeners.input[0]({ target: { value: 'PITAGORAS' } });
  const visibles = fichas().filter((x) => !x.hidden);
  assert.ok(visibles.length > 0 && visibles.length < 10, 'quedaron ' + visibles.length);
  assert.ok(visibles.every((x) => /Pitágoras|pitagóric/i.test(textOf(x))));
  caja.listeners.input[0]({ target: { value: 'zzzz' } });
  assert.ok(textOf(app).includes('Ninguna fórmula coincide.'));
});

test('mi_ruta_siempre_en_orden_de_estudio', async () => {
  const { app, render, A } = await boot();
  A(`A.bank.filter((q) => q.area === 'matematico' && q.tema === 'Aritmética').slice(0, 5)
    .forEach((q, i) => { A.state = recordAttempt(A.state, { preguntaId: q.id, correcta: i < 3, ms: 0, now: Date.now() }); })`);
  A("A.temaEnCurso = { k: 'matematico|Cálculo', t: 1 }");   // quedó guardado un tema del final
  await render('#/ruta');
  const estacion = findAll(app, (n) => n.attrs && n.attrs['data-area'] === 'matematico')[0];
  const temas = findAll(estacion, (n) => n.attrs && n.attrs['data-paso'] !== undefined).map((n) => n.attrs['data-paso']);
  assert.deepEqual(temas, [...A("rutaPlana('matematico')")]);
  const hoy = A('accionHoy(Date.now())');
  assert.equal(hoy.tema, A(`rutaPlana('${hoy.area}')[0]`), '«Hoy te toca» tampoco brinca temas anteriores');
});

test('progress_saved_by_the_previous_version_still_renders_and_resumes', async () => {
  const { app, render, A } = await boot();
  await A(`(async () => {
    const q = A.bank.filter((x) => x.area === 'lectora').slice(0, 6);
    A.state = { intentos: {}, log: [] };
    for (const p of q) A.state = recordAttempt(A.state, { preguntaId: p.id, correcta: false, ms: 0, now: 1 });
    A.sesion = { id: 1, seed: 1, minutos: { lectora: 14 }, solo: null, diag: { lectora: q.map((x) => x.id) }, secIdx: 0, secStart: Date.now(), resp: {}, marc: {}, qIdx: 0, fin: false };
    await A.store.put('sesiones', 'actual', A.sesion);
  })()`);
  for (const h of ['#/', '#/aula', '#/ruta', '#/progreso', '#/estadisticas', '#/simulacro']) {
    await render(h);
    assert.ok(!/\bnull\b|\bundefined\b|\[object/.test(textOf(app)), h);
  }
  boton(app, 'Continuar examen').click(); await pausa();
  assert.ok(textOf(app).includes('sección 1 de 1'));
});

test('support_videos_show_inside_their_lesson_and_never_count_for_mastery', async () => {
  const { app, render, A } = await boot();
  const enlaces = () => findAll(app, (n) => n.tag === 'a' && String(n.attrs.href).startsWith('https://www.youtube.com/watch?v='));
  await render('#/aula/aprender/metodologia/' + encodeURIComponent('Método') + '/' + encodeURIComponent('Población, muestra y tipos de muestreo'));
  assert.deepEqual(enlaces().map((a) => a.attrs.href.slice(-11)), ['QDt-a_IIMRY']);
  assert.equal(enlaces()[0].attrs.rel, 'noopener noreferrer');
  assert.ok(textOf(app).includes('no oficial'));
  await render('#/aula/aprender/metodologia/' + encodeURIComponent('Método') + '/' + encodeURIComponent('Niveles de medición'));
  assert.equal(enlaces()[0].attrs.href.slice(-11), 'jf-JXqEsTYA', 'sin video propio: el general del tema');
  await render('#/aula/aprender/lectora');
  assert.deepEqual(enlaces().map((a) => a.attrs.href.slice(-11)), ['iR0-03DZJGI'], 'al entrar al área: el video del primer tema');
  await render('#/ruta');
  assert.equal(enlaces().length, A("A.videos.filter((v) => v.area !== 'extra' && v.tema).length"), 'Mi ruta enlaza todos los videos de sus temas');
  assert.equal(enlaces().filter((a) => a.attrs.href.endsWith('9CJ3NzV79eI')).length, 0, 'el curso general de la materia está en «Videos»');
  assert.equal(A('A.state.log.length'), 0);
});

test('every_support_video_points_to_an_existing_topic_and_lesson', async () => {
  const { A } = await boot();
  const malos = A("A.videos.filter((v) => v.tema && (!(rutaPlana(v.area).includes(v.tema) || (v.area === 'extra' && A.bank.some((q) => q.area === 'extra' && q.tema === v.tema))) || (v.leccion && !filasDeTema(v.area, v.tema).some((f) => f.titulo === v.leccion)))).map((v) => v.id).join()");
  assert.equal(malos, '');
});

test('specific_videos_stay_in_their_lesson_and_a_topic_video_covers_all_of_it', async () => {
  const { A } = await boot();
  const ids = (area, tema) => A(`filasDeTema('${area}', '${tema}').map((f) => f.titulo + '=' + videosDe('${area}', '${tema}', f).map((v) => v.id).join('+'))`);
  const conVideo = (lista) => [...lista].filter((x) => !x.endsWith('=')).join();
  assert.equal(conVideo(ids('lectora', 'Interpretación').filter((x) => !x.startsWith('Resumen'))), 'Información explícita, inferencias y conclusiones=7Oe2gfWBODA');
  assert.equal(conVideo(ids('redaccion', 'Gramatical y semántica').filter((x) => !x.startsWith('Resumen'))), 'Dequeísmo y queísmo=deeiwBdJfEc');
  assert.deepEqual([...ids('redaccion', 'Ortográfica')], [
    'Ortografía: b/v, g/j, c/s/z y h=r86WYlxbQqQ+hpWbnzxENHQ+C24GoR-H7CM+EDIvi3qJeJs',   // un video por cada grupo de letras
    'Acentuación y puntuación=kOvp9hW3SYE']);
  assert.equal(A('new Set(A.videos.map((v) => v.id + v.tema + v.leccion)).size === A.videos.length'), true);
});

test('math_lessons_open_the_course_at_their_chapter_and_a_summary_never_repeats_a_link', async () => {
  const { app, render, A } = await boot();
  await render('#/aula/aprender/matematico/' + encodeURIComponent('Aritmética') + '/' + encodeURIComponent('Porcentajes y variaciones sucesivas'));
  assert.deepEqual(findAll(app, (n) => n.tag === 'a' && String(n.attrs.href).includes('youtube.com/watch')).map((a) => a.attrs.href), ['https://www.youtube.com/watch?v=9CJ3NzV79eI&t=22850s']);
  assert.equal(A("videosDe('lectora', 'Interpretación', { titulo: 'Resumen del tema' }).length"), 1);
  assert.equal(A("videosDe('matematico', 'Trigonometría', { titulo: 'Resumen del tema' }).length"), 1);
  assert.equal(A("AREAS_RUTA.flatMap((a) => rutaPlana(a).filter((t) => !A.videos.some((v) => v.area === a && v.tema === t))).join()"), '', 'cada tema de la ruta tiene al menos un video');
});

test('a_saved_exam_keeps_its_questions_when_the_bank_changes', async () => {
  const { A } = await boot();
  const r = A(`(() => {
    const min = { matematico: 60 }, base = { seed: 7, minutos: min, solo: 'matematico' };
    const antes = buildFromSess({ ...base, resp: {}, marc: {} }).secciones[0].preguntas.map((q) => q.id);
    const fuera = A.bank.find((q) => q.area === 'matematico' && !antes.includes(q.id)).id;
    const conIds = buildFromSess({ ...base, ids: { matematico: antes } });
    A.bank = A.bank.filter((q) => q.id !== antes[0]);
    const fijo = buildFromSess({ ...base, ids: { matematico: antes } }).secciones[0].preguntas.map((q) => q.id);
    const viejo = buildFromSess({ ...base, resp: { [fuera]: 'A' }, marc: {}, soloTocadas: true });
    return { igual: conIds.secciones[0].preguntas.length, fijo: fijo.join() === antes.slice(1).join(), viejo: viejo.secciones[0].preguntas.map((q) => q.id).join() === fuera, parcial: viejo.parcial };
  })()`);
  assert.equal(r.igual, 30); assert.ok(r.fijo); assert.ok(r.viejo); assert.ok(r.parcial);
});

test('each_topic_offers_one_main_action', async () => {
  const { app, render } = await boot();
  await render('#/aula/practicar/metodologia');
  const filas = findAll(app, (n) => n.className === 'prow');
  assert.ok(filas.length > 0);
  for (const f of filas) assert.equal(findAll(f, (n) => n.attrs['data-paso']).length, 1);
  assert.match(textOf(findAll(filas[0], (n) => n.attrs['data-paso'])[0]), /Estudiar/);
  assert.match(textOf(filas[0]), /Te faltan? \d+ de \d+ subtemas?/, 'dice lo mismo que Mi ruta');
});

test('a_passed_topic_exam_points_out_the_subtopic_you_failed', async () => {
  const { A } = await boot();
  const r = A(`(() => {
    const k = 'redaccion|Ortográfica', titulos = A.lecciones[k].profundizacion.map((p) => p.titulo);
    const ids = [], resp = {};
    titulos.forEach((titulo, i) => A.bank.filter((q) => q.area === 'redaccion' && q.leccion === titulo).slice(0, 2).forEach((q) => {
      ids.push(q.id); resp[q.id] = i ? q.clave : (q.clave === 'A' ? 'B' : 'A'); }));
    const hist = [{ fecha: UN_SOLO_EXAMEN + 1, tema: { area: 'redaccion', tema: 'Ortográfica', ids }, resp }];
    return [[...porRepasar(hist, [], A.bank, A.lecciones).keys()].join(), 'redaccion|' + titulos[0]];
  })()`);
  assert.equal(r[0], r[1]);
});

test('a_mastered_topic_with_due_errors_reads_as_needs_work', async () => {
  const { A } = await boot();
  const r = A(`(() => {
    const q = A.bank.find((x) => x.area === 'metodologia'), antes = estadoVisible(q.area, q.tema);
    A.state = { ...A.state, intentos: { [q.id]: { errores: 1, proximoRepaso: 1, nivel: 0 } } };
    return [antes, estadoVisible(q.area, q.tema), estadoTema(q.area, q.tema).estado];
  })()`);
  assert.equal(r.join(), 'sin-iniciar,por-reforzar,sin-iniciar');
});

test('my_route_opens_each_topic_and_jumps_to_the_missing_lesson', async () => {
  const { app, render, A } = await boot();
  await render('#/ruta');
  const saltos = () => findAll(app, (n) => n.tag === 'a' && n.attrs['data-paso'] && textOf(n) === 'Estudiar').map((n) => n.attrs.href);
  const antes = saltos();
  assert.ok(antes.length > 0);
  assert.equal(findAll(app, (n) => n.className === 'ok' && textOf(n) === '✓').length, 0, 'sin leer nada no hay palomitas');
  const [, , , area, tema, leccion] = antes[0].split('/').map(decodeURIComponent);
  A(`A.vistos = new Map([[${JSON.stringify(area)} + '|' + ${JSON.stringify(leccion)}, 1]])`);
  await render('#/ruta');
  assert.ok(!saltos().includes(antes[0]), 'ya leída: salta a la siguiente');
});

test('my_route_says_what_each_topic_still_needs_with_one_button', async () => {
  const { app, render, A } = await boot();
  const paso = () => A(`(() => { const p = pasosDeTema()('redaccion', 'Ortográfica'); return [p.boton || 'listo', p.texto].join(' | '); })()`);
  await render('#/ruta');
  assert.ok(paso().startsWith('Estudiar | Te faltan 2 de 2'), paso());
  A(`filasDeTema('redaccion', 'Ortográfica').forEach((f) => A.vistos.set('redaccion|' + f.titulo, 1)); A.aprobados.add('redaccion|Ortográfica'); fijaAprobados(A.aprobados)`);
  // Aprobado y sin una sola práctica: ya está listo (no pide además 4 de 5).
  assert.equal(paso(), 'listo | Todos sus subtemas vistos');
  A(`globalThis.__qs = A.bank.filter((q) => q.area === 'redaccion' && q.tema === 'Ortográfica').slice(0, 5);
     A.state = { intentos: {}, log: __qs.map((q, i) => ({ id: q.id, correcta: i < 3, now: i })) }`);
  assert.equal(paso(), 'Subir nota | Examen aprobado · tu nota es 6, necesitas 8', 'con 6 no puede salir listo');
  // La nota mira las últimas 10: 8 de 10 basta aunque en las últimas 5 haya solo 3.
  A(`A.state = { intentos: {}, log: A.bank.filter((q) => q.area === 'redaccion' && q.tema === 'Ortográfica').slice(0, 10).map((q, i) => ({ id: q.id, correcta: i < 8, now: i })) }`);
  assert.equal(paso().split(' | ')[0], 'listo');
  A(`globalThis.__qs = __qs;
     A.state = { intentos: { [__qs[0].id]: { errores: 1, aciertos: 0, proximoRepaso: 1, nivel: 0 } }, log: [] }`);
  // Un error pendiente no quita el «Listo»: sale como aviso, con su botón.
  assert.equal(paso(), 'listo | 1 error por repasar');
  const botones = findAll(app, (n) => n.attrs['data-paso']);
  assert.ok(botones.length > 20, 'cada tema pendiente tiene su botón a la vista, sin desplegar nada');
  await render('#/ruta');
  A(`filasDeTema('redaccion', 'Ortográfica').forEach((f) => A.vistos.set('redaccion|' + f.titulo, 1)); A.aprobados.add('redaccion|Ortográfica'); fijaAprobados(A.aprobados)`);
  A('viewRuta()'); await tick();
  const fila = findAll(app, (n) => n.className === 'fila-tema' && textOf(n).includes('Ortográfica'))[0];
  assert.match(textOf(fila), /✓ Listo/);
  assert.ok(findAll(fila, (n) => n.tag === 'button' && textOf(n) === 'Corregir 1 error').length, 'en la fila del tema, sin abrirlo');
});

test('la_calificacion_usa_las_ultimas_5_y_se_pinta_por_colores', async () => {
  const { app, render, A } = await boot();
  const responde = (bien, mal) => A(`(() => { A.state = { intentos: {}, log: [] };
    A.bank.filter((q) => q.area === 'matematico' && q.tema === 'Álgebra').slice(0, ${bien + mal})
      .forEach((q, i) => { A.state = recordAttempt(A.state, { preguntaId: q.id, correcta: i < ${bien}, ms: 0, now: i + 1 }); }); })()`);
  const notas = () => findAll(app, (n) => n.tag === 'span' && /^nota /.test(n.className || '')).map((n) => n.className + ' ' + textOf(n));
  const fin = () => textOf(A("finDeTema('matematico', 'Álgebra')"));
  assert.deepEqual([...A('[1, 5.9, 6, 7, 8, 10].map(colorNota)')], ['mal', 'mal', 'apenas', 'apenas', 'bien', 'bien']);
  responde(3, 1);
  await render('#/ruta');
  assert.ok(!notas().includes('nota bien 8'), 'con 4 preguntas el tema aún no se califica');
  assert.match(fin(), /Aún no queda listo/, 'practicar no marca el tema');
  responde(3, 2);
  await render('#/ruta');
  assert.ok(notas().includes('nota apenas 6'), notas().join());
  responde(0, 5);
  await render('#/ruta');
  assert.ok(notas().includes('nota mal 1'), 'nunca menos de 1');
  A(`filasDeTema('matematico', 'Álgebra').forEach((f) => A.vistos.set('matematico|' + f.titulo, 1)); A.aprobados.add('matematico|Álgebra'); fijaAprobados(A.aprobados)`);
  responde(5, 0);
  await render('#/ruta');
  assert.ok(notas().includes('nota bien 10'));
  assert.match(fin(), /Tema listo/);
});

test('a_lesson_is_not_marked_by_hand_and_offers_its_subtopic_exam_and_the_topic_exam', async () => {
  const { app, render } = await boot();
  await render('#/aula/aprender/metodologia/' + encodeURIComponent('Método'));
  const botones = findAll(app, (n) => n.tag === 'button').map(textOf);
  assert.ok(!botones.includes('Marcar como leída'));
  assert.deepEqual([...new Set(botones.filter((b) => /^(Examen|Mini)/.test(b)))], ['Examen de este subtema (10)', 'Examen del tema (20)']);
});

test('a_subtopic_exam_uses_only_its_questions_and_marks_only_that_subtopic', async () => {
  const { app, render, A } = await boot();
  const [uno, dos] = A("filasDeTema('matematico', 'Aritmética').map((f) => f.titulo)");
  const boton = () => findAll(app, (n) => n.tag === 'button' && n.attrs['data-subexamen'] === dos);
  const presenta = async (bien) => {
    await render('#/ruta');
    boton()[0].click(); await tick(); await tick();
    await render('#/simulacro');
    assert.equal(A('A.sesion.tema.ids.length'), 10);
    assert.ok(A(`A.sesion.tema.ids.every((id) => A.bank.find((q) => q.id === id).leccion === ${JSON.stringify(dos)})`), 'puras preguntas del subtema');
    assert.ok(textOf(app).includes('Aritmética · Subtema: ' + dos));
    A(`for (const q of A.bank.filter((x) => A.sesion.tema.ids.includes(x.id))) A.sesion.resp[q.id] = ${bien} ? q.clave : Object.keys(q.opciones).find((l) => l !== q.clave);`);
    A('EX.sess.secIdx = EX.exam.secciones.length; finishExam()'); await tick(); await tick();
  };
  const vistos = () => [A(`visto('matematico', ${JSON.stringify(uno)})`), A(`visto('matematico', ${JSON.stringify(dos)})`)];
  await presenta(false);
  assert.deepEqual(vistos(), [false, false]);
  await presenta(true);
  assert.ok(textOf(app).includes('el subtema queda como visto'));
  assert.deepEqual(vistos(), [false, true]);
  assert.ok(!A("A.aprobados.has('matematico|Aritmética')"), 'un subtema no aprueba el tema');
  await render('#/ruta');
  assert.equal(boton().length, 1, 'ya visto, se puede volver a presentar');
});

test('final_exam_marks_failed_topics_and_the_second_round_uses_other_questions_of_only_those', async () => {
  const { app, render, A } = await boot();
  const r = A(`(() => {
    const uno = armaFinal(), ids = Object.values(uno).flat();
    const temas = new Set(ids.map((id) => A.bank.find((q) => q.id === id)).map((q) => q.area + '|' + q.tema));
    const falla = 'lectora|Interpretación';
    const dos = armaFinal(new Set(ids), new Set([falla])), ids2 = Object.values(dos).flat();
    return { n: ids.length, unicas: new Set(ids).size, temas: temas.size, areas: Object.keys(dos).join(), n2: ids2.length, repetidas: ids2.filter((id) => ids.includes(id)).length };
  })()`);
  assert.equal(r.n, 150); assert.equal(r.unicas, 150); assert.equal(r.temas, 21);
  assert.equal(r.areas, 'lectora'); assert.equal(r.n2, 10); assert.equal(r.repetidas, 0);
  await A("examenFinal()"); await tick();
  assert.ok(A('!!A.sesion.final'));
  await render('#/simulacro');
  A("EX.sess.secIdx = EX.exam.secciones.length; finishExam()"); await tick(); await tick();
  assert.ok(textOf(app).includes('No aprobado'));
  assert.equal(A('A.reprobados.size'), 21);
  await render('#/ruta');
  assert.ok(textOf(app).includes('No aprobado'), 'Mi ruta los marca');
});

test('the_result_screen_compares_with_the_previous_attempt', async () => {
  const { app, render, A } = await boot();
  const presenta = async () => {
    await A("examenTema('metodologia', 'Método')"); await tick();
    await render('#/simulacro');
    A("EX.sess.secIdx = EX.exam.secciones.length; finishExam()"); await tick(); await tick();
  };
  await presenta();
  assert.ok(textOf(app).includes('primer examen de este tipo'));
  await new Promise((ok) => setTimeout(ok, 5));
  await presenta();
  assert.ok(textOf(app).includes('Comparado con tu intento del'));
});

test('a_wrong_answer_offers_the_topic_video_and_a_five_card_anki_deck', async () => {
  const { A } = await boot();
  const r = A(`(() => {
    const q = A.bank.find((x) => x.area === 'matematico' && x.tema === 'Álgebra');
    const mal = Object.keys(q.opciones).find((l) => l !== q.clave);
    const texto = (n) => n.nodeType === 3 ? n.text : [...(n.children || [])].map(texto).join(' ');
    const m = mazoDeFallo(q);
    return [texto(questionView(q, { seleccion: mal, revelar: true })), texto(questionView(q, { seleccion: q.clave, revelar: true })),
      m.length, new Set(m.map((c) => c.frente)).size, m.every((c) => c.tema === q.tema),
      toAnkiTxt(m, { incluirExplicacion: true }).split(String.fromCharCode(10)).filter((l) => l && !l.startsWith('#')).length];
  })()`);
  assert.ok(r[0].includes('Mazo para Anki') && r[0].includes('Video de apoyo'));
  assert.ok(!r[1].includes('Mazo para Anki'), 'solo cuando se falla');
  assert.deepEqual([...r.slice(2)], [5, 5, true, 5]);
});

test('every_question_offers_video_and_deck_when_failed', async () => {
  const { A } = await boot();
  const r = A(`(() => {
    const sin = {}, cortos = {}, errores = [];
    for (const q of A.bank) {
      const k = q.area + '|' + q.tema;
      try {
        const u = ubicarLeccion(q);
        if (!videosDeFallo(q).length) sin[k] = (sin[k] || 0) + 1;
        const m = mazoDeFallo(q);
        toAnkiTxt(m, { incluirExplicacion: true });
        questionView(q, { seleccion: '?', revelar: true });
        if (m.length < 5) cortos[k] = m.length;
      } catch (e) { errores.push(q.id + ' ' + e.message); }
    }
    return JSON.stringify({ total: A.bank.length, sin, cortos, errores: errores.slice(0, 5) });
  })()`);
  const o = JSON.parse(r);
  assert.deepEqual([o.sin, o.cortos, o.errores], [{}, {}, []], r);
});

test('free_practice_builds_one_deck_from_the_most_failed_topics', async () => {
  const { app, render, A } = await boot();
  await render('#/practica');
  assert.ok(textOf(app).includes('Aún no tienes fallos'));
  A(`(() => {
    const de = (tema) => A.bank.filter((q) => q.tema === tema);
    const [a, b, c] = [de('Álgebra'), de('Vocabulario'), de('Aritmética')];
    const contesta = (q, correcta) => { A.state = recordAttempt(A.state, { preguntaId: q.id, correcta, ms: 0, now: Date.now() }); };
    b.slice(0, 3).forEach((q) => contesta(q, false));
    a.slice(0, 1).forEach((q) => contesta(q, false));
    c.slice(0, 1).forEach((q) => { contesta(q, false); contesta(q, true); });
  })()`);
  assert.equal(A('temasMasFallados().map((t) => t.tema + ":" + t.falladas.length).join()'), 'Vocabulario:3,Álgebra:1', 'lo ya corregido sale');
  assert.equal(A('mazoConjunto(temasMasFallados()).length'), 8);
  assert.equal(A('new Set(mazoConjunto(temasMasFallados()).map((q) => q.id)).size'), 8);
  await render('#/practica');
  assert.ok(textOf(app).includes('Practicar el mazo (8 preguntas)') && textOf(app).includes('Descargar para Anki'));
});

test('videos_section_lists_every_video_by_area_and_topic', async () => {
  const { app, render, A } = await boot();
  await render('#/videos');
  const enlaces = findAll(app, (n) => n.tag === 'a' && String(n.attrs.href).includes('youtube.com/watch'));
  assert.equal(enlaces.length, A('A.videos.length'));
  assert.ok(textOf(app).includes('Videos de apoyo') && textOf(app).includes('Trigonometría') && textOf(app).includes('Vocabulario'));
});

test('moving_to_the_next_topic_requires_passing_the_topic_exam', async () => {
  const { app, render, A } = await boot();
  const t = 'Identificación de información';
  const ultima = A("filasDeTema('lectora', 'Identificación de información').at(-1).titulo");
  const ruta = '#/aula/aprender/lectora/' + encodeURIComponent(t) + '/' + encodeURIComponent(ultima);
  const candado = () => findAll(app, (n) => n.attrs['data-candado']).length;
  const siguiente = () => findAll(app, (n) => n.tag === 'a' && /Siguiente lección/.test(textOf(n))).length;
  const presenta = async (bien) => {
    await render(ruta);
    findAll(app, (n) => n.tag === 'button' && /^Examen del tema/.test(textOf(n)))[0].click(); await tick();
    await render('#/simulacro');
    assert.ok(A("filasDeTema('lectora', 'Identificación de información').every((f) => A.sesion.tema.ids.some((id) => A.bank.find((q) => q.id === id).leccion === f.titulo))"), 'salen todos los subtemas');
    A(`for (const q of A.bank.filter((x) => A.sesion.tema.ids.includes(x.id))) A.sesion.resp[q.id] = ${bien} ? q.clave : Object.keys(q.opciones).find((l) => l !== q.clave);`);
    A("EX.sess.secIdx = EX.exam.secciones.length; finishExam()"); await tick(); await tick();
  };
  await presenta(false);
  assert.ok(textOf(app).includes('Aún no'));
  await render(ruta);
  assert.ok(candado() && !siguiente(), 'sigue bloqueado');
  await presenta(true);
  assert.ok(textOf(app).includes('el tema queda como visto'));
  await render(ruta);
  assert.ok(!candado() && siguiente(), 'ya puede pasar');
  assert.ok(textOf(app).includes('Subtema visto'));
});

test('a_route_card_opens_the_area_where_you_are', async () => {
  const { app, render, A } = await boot();
  await render('#/ruta');
  const enlace = findAll(app, (n) => n.className === 'ir-area' && textOf(n).includes('Comprensión lectora'))[0];
  assert.ok(enlace.attrs.href.startsWith('#/aula/aprender/lectora/') && enlace.attrs.href.split('/').length === 6);
  await render(enlace.attrs.href);
  assert.ok(findAll(app, (n) => n.className === 'leccion-actual').length, 'abre una lección, no una portada');
});

test('by_topic_lists_every_subtopic_and_marks_where_you_are', async () => {
  const { app, render, A } = await boot();
  const marcado = () => findAll(app, (n) => n.className === 'lec-link actual').map(textOf).join('|');
  await render('#/aula/practicar/redaccion');
  assert.equal(findAll(app, (n) => n.className.includes('subtemas')).length, A("rutaPlana('redaccion').length"));
  assert.ok(marcado().includes('Vas aquí'));
  const segunda = A("filasDeTema('redaccion', 'Ortográfica')[1].titulo");
  await render('#/aula/aprender/redaccion/' + encodeURIComponent('Ortográfica') + '/' + encodeURIComponent(segunda));
  await render('#/aula/practicar/redaccion');
  assert.ok(marcado().includes(segunda), 'recuerda el último subtema abierto');
});

test('my_notes_lists_notes_highlights_and_doubts', async () => {
  const { app, render, A } = await boot();
  await render('#/notas');
  assert.ok(textOf(app).includes('Todavía no tienes apuntes'));
  A("A.apuntes = { 'lec|x': { titulo: 'Lección X', ruta: '#/aula', ts: 1, nota: 'mi nota', marcas: [{ t: 'texto subrayado', n: 0 }, { t: 'con duda', n: 0, tipo: 'duda', c: 'no entiendo' }] } }");
  await render('#/notas');
  const txt = textOf(app);
  for (const s of ['Lección X', 'mi nota', 'Subrayados', 'texto subrayado', 'Dudas', 'no entiendo', 'Ir a esa pantalla']) assert.ok(txt.includes(s), s);
});

// Dos pestañas del mismo dispositivo: comparten IndexedDB y se avisan por BroadcastChannel.
function idbCompartida() {
  const datos = new Map();   // «base/almacén» -> Map
  const tabla = (n) => datos.get(n) || datos.set(n, new Map()).get(n);
  const copia = (v) => (v === undefined ? v : structuredClone(v));
  return { open(base) {
    const db = { createObjectStore() {}, transaction: () => {
      const tx = { objectStore: (s) => { const t = tabla(base + '/' + s); return {
        get: (k) => ({ result: copia(t.get(k)) }), put: (v, k) => { t.set(k, copia(v)); return {}; },
        getAll: () => ({ result: [...t.values()].map(copia) }), getAllKeys: () => ({ result: [...t.keys()] }), clear: () => t.clear() }; } };
      queueMicrotask(() => tx.oncomplete()); return tx; } };
    const req = { result: db }; queueMicrotask(() => req.onsuccess()); return req;
  } };
}
function canales() {
  const todos = [];
  return class { constructor(n) { this.n = n; todos.push(this); }
    postMessage(d) { for (const c of todos) if (c !== this && c.n === this.n) setTimeout(() => c.onmessage && c.onmessage({ data: structuredClone(d) }), 0); } };
}
const espera = () => new Promise((ok) => setTimeout(ok, 120));

test('two_tabs_share_the_progress_and_neither_overwrites_the_other', async () => {
  const globals = { indexedDB: idbCompartida(), BroadcastChannel: canales() };
  const uno = await boot({ navigator: { userAgent: 'x' }, globals }), dos = await boot({ navigator: { userAgent: 'x' }, globals });
  const contesta = (app, id) => app.A(`A.state = recordAttempt(A.state, { preguntaId: '${id}', correcta: true, ms: 1, now: Date.now() }); persist()`);
  await contesta(uno, 'a'); await espera();
  await contesta(dos, 'b'); await espera();
  const guardado = await uno.A("A.store.get('intentos', 'state')");
  assert.deepEqual([...guardado.log.map((e) => e.id)], ['a', 'b']);
  assert.equal(uno.A('A.state.log.length'), 2);
  await uno.A("guardaApunte('x', 'X', { nota: 'de una' })"); await espera();
  await dos.A("guardaApunte('y', 'Y', { nota: 'de otra' })"); await espera();
  assert.deepEqual(Object.keys(await uno.A("A.store.get('config', 'apuntes')")).sort(), ['x', 'y']);
  // El mismo examen en las dos: la otra ve la respuesta y, al terminarlo, no se cuenta dos veces.
  await uno.A("examenTema('metodologia', 'Método')"); await espera();
  await uno.render('#/simulacro'); await dos.render('#/simulacro'); await espera();
  boton(dos.app, 'Continuar examen').click(); await espera();
  uno.A("EX.sess.resp[EX.sess.tema.ids[0]] = 'A'; saveSess()"); await espera();
  assert.equal(dos.A('EX.sess.resp[EX.sess.tema.ids[0]]'), 'A');
  uno.A('nextSection()'); await espera(); await espera();
  assert.equal(uno.A('A.state.log.length'), 3);
  assert.equal((await dos.A("A.store.get('intentos', 'state')")).log.length, 3);
  assert.equal(dos.A('EX'), null, 'la otra deja el examen terminado');
});

test('saved_note_links_only_lead_to_screens_of_the_app', async () => {
  const { app, render, A } = await boot();
  A(`A.apuntes = { general: { titulo: 'x', nota: 'n', ruta: 'javascript:alert(1)', ts: 1, marcas: [{ t: '', n: 0, tipo: 'duda', c: '?' }] }, otra: { titulo: 'y', nota: 'n', ruta: '#/aula', ts: 2, marcas: [] } }`);
  await render('#/notas');
  const enlaces = [...findAll(app, (n) => n.tag === 'a'), ...findAll(A('pestanaDudas()'), (n) => n.tag === 'a')].map((a) => a.attrs.href);
  assert.ok(enlaces.includes('#/aula'));
  assert.ok(!enlaces.some((e) => String(e).startsWith('javascript:')), enlaces.join(' '));
});

test('pomodoro_alternates_study_and_breaks_with_a_long_one_every_fourth', async () => {
  const { A } = await boot();
  const fases = A(`(() => { pomodoro(true); const out = []; for (let i = 0; i < 8; i++) { reloj.fin = 1; tic(); out.push(reloj.fase + ':' + reloj.resto / 60000); } return out.join(' '); })()`);
  assert.equal(fases, 'corto:5 estudio:25 corto:5 estudio:25 corto:5 estudio:25 largo:15 estudio:25');
  assert.equal(A('reloj.hechos'), 4);
  assert.ok(A('reloj.fin > Date.now()'), 'la siguiente fase arranca sola');
});

test('a_plain_timer_stops_when_it_ends', async () => {
  const { A } = await boot();
  A('reloj.fin = 1; tic()');
  assert.deepEqual([A('reloj.fin'), A('reloj.resto')], [0, 0]);
});

test('a_button_dragged_off_a_smaller_screen_comes_back_when_the_panel_closes', async () => {
  const { A } = await boot();
  const left = A(`(() => { window.innerWidth = 375; window.innerHeight = 812; document.body = document.body || { style: {} }; document.body.style = document.body.style || {};
    const boton = { style: { left: '397px' }, offsetWidth: 44, offsetHeight: 44, offsetLeft: 397, offsetTop: 504 };
    HERR.caja = { children: [null, boton, { style: {}, offsetHeight: 0 }] }; HERR.abierto = false; acomoda(); return boton.style.left; })()`);
  assert.equal(left, '327px');
});

test('a_new_mock_exam_uses_unseen_questions_first', async () => {
  const { app, render, A } = await boot();
  A("A.state.intentos = Object.fromEntries(A.bank.filter((q) => q.area === 'metodologia').slice(30).map((q) => [q.id, {}]))");
  await render('#/simulacro');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Iniciar simulacro')[0].click();
  await tick();
  const [ids, libres] = [A('A.sesion.ids.metodologia'), A("A.bank.filter((q) => q.area === 'metodologia').slice(0, 30).map((q) => q.id)")];
  assert.equal(ids.length, 30);
  assert.deepEqual([...ids].sort(), [...libres].sort());
});

test('practice_does_not_repeat_a_question_until_the_group_is_used_up', async () => {
  const { A } = await boot();
  const vistas = A(`(() => {
    const pool = A.bank.filter((q) => q.area === 'matematico').slice(0, 30);
    const salidas = [];
    for (let ronda = 0; ronda < 3; ronda++) for (const q of sample(pool, 10)) { salidas.push(q.id); A.state = recordAttempt(A.state, { preguntaId: q.id, correcta: true, ms: 1, now: Date.now() }); }
    return new Set(salidas).size;
  })()`);
  assert.equal(vistas, 30);
});

test('a_passed_topic_exam_marks_all_its_subtopics_even_old_ones_and_a_failed_one_does_not', async () => {
  const { A } = await boot();
  const r = await A(`(async () => {
    const filas = filasDeTema('metodologia', 'Método');
    const examen = (fecha, aciertos) => A.store.put('sesiones', 'hist-' + fecha, { fecha, tema: { area: 'metodologia', tema: 'Método' },
      resultado: { porArea: { metodologia: { aciertos, total: 20 } }, global: { aciertos, total: 20 } }, resp: {} });
    const estado = () => ({ todos: filas.every((f) => visto('metodologia', f.titulo)), tema: A.aprobados.has('metodologia|Método') });
    await examen(UN_SOLO_EXAMEN + 1, 15);
    await cargaAprobados();
    const antes = estado();
    await examen(1, 16);   // uno aprobado antes del cambio también cuenta
    await cargaAprobados();
    return JSON.stringify([antes, estado()]);
  })()`);
  assert.deepEqual(JSON.parse(r), [{ todos: false, tema: false }, { todos: true, tema: true }]);
});

test('the_study_order_does_not_change_what_each_math_diagnostic_part_covers', async () => {
  const { A } = await boot();
  const partes = A("JSON.stringify(PARTES.filter((p) => p.area === 'matematico').map((p) => temasDeParte(p).sort()))");
  assert.deepEqual(JSON.parse(partes), [['Aritmética', 'Geometría', 'Trigonometría', 'Álgebra'],
    ['Conjuntos y conteo', 'Cálculo', 'Geometría analítica y funciones', 'Probabilidad y estadística']]);
});

test('otra_cuenta_no_recibe_el_progreso_de_la_anterior', async () => {
  const ls = new Map(), subidas = [];
  const localStorage = { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) };
  const entra = (email) => ls.set('exani-sync', JSON.stringify({ modo: 'cuenta', email, id: 'd', access: 't', expira: Date.now() + 3600000 }));
  const fetch = async (url, o) => {
    if (url.includes('exani_cuenta_put')) subidas.push(JSON.parse(o.body).p_datos);
    return { ok: true, status: 200, json: async () => (url.includes('exani_cuenta_put') ? { ok: true } : null) };
  };
  entra('ana@x.mx');
  const { A, ctx } = await boot({ navigator: { userAgent: 'x' }, globals: { localStorage, fetch, setTimeout: (f, ms) => (ms < 1000 ? setTimeout(f, ms) : 0) } });
  let recargas = 0;
  ctx.location.reload = () => { recargas += 1; };
  A("A.state.log.push({ id: 'de-ana', correcta: true, ms: 1, now: 1 })");
  subidas.length = 0;
  entra('beto@x.mx');
  await A('sincronizar()');
  assert.equal(subidas.length, 0, 'subió progreso antes de cambiar de base');
  assert.equal(recargas, 1);
  assert.equal(ls.get('exani-base'), 'ceneval-lab:beto@x.mx');
  entra('ana@x.mx');
  assert.equal(A('baseLocal()'), 'ceneval-lab', 'la primera cuenta conserva su base');
});

test('diagnostico_del_tema_marca_lo_que_dominas_y_deja_por_repasar_lo_demas', async () => {
  const { app, render, A } = await boot();
  const subtemas = [...A("filasDeTema('matematico', 'Álgebra').map((f) => f.titulo)")];
  const boton = () => findAll(app, (n) => n.tag === 'button' && n.attrs['data-diagtema'] === 'Álgebra')[0];
  // Contesta todo bien salvo lo que diga «mal(subtema, posición dentro de él)».
  const contesta = (mal) => A(`(() => { const van = {}; for (const id of A.sesion.tema.ids) { const q = A.bank.find((x) => x.id === id); const k = van[q.leccion] = (van[q.leccion] || 0) + 1;
    A.sesion.resp[id] = (${mal})(q.leccion, k) ? Object.keys(q.opciones).find((l) => l !== q.clave) : q.clave; } })()`);
  const abre = async () => { await A("examenTema('matematico', 'Álgebra', 0, true)"); A('location.hash = "#/simulacro"; EX = { sess: A.sesion, exam: buildFromSess(A.sesion), timer: null }'); };
  await render('#/ruta');
  assert.match(textOf(boton()), /^Diagnóstico del tema/);
  await abre();
  assert.equal(A('A.sesion.tema.ids.length'), subtemas.length * 3, 'primera ronda: 3 por subtema');
  // El primer subtema falla todo; del segundo falla una.
  const mal = `(s, k) => s === ${JSON.stringify(subtemas[0])} || (s === ${JSON.stringify(subtemas[1])} && k === 1)`;
  contesta(mal);
  A('nextSection()'); await tick();
  assert.equal(A('A.sesion.tema.ids.length'), subtemas.length * 3 + 2, 'solo donde fallaste una hay 2 más');
  contesta(mal);
  A('nextSection()'); await tick(); await tick();
  assert.equal(A('A.sesion.fin'), true, 'no hay tercera ronda');
  assert.ok(textOf(app).includes('quedan marcados como vistos') && textOf(app).includes('Riesgo de fallo'));
  assert.deepEqual([...A('A.porRepasar.keys()')], ['matematico|' + subtemas[0]]);
  assert.equal(A(`filasDeTema('matematico', 'Álgebra').filter((f) => visto('matematico', f.titulo)).length`), subtemas.length - 1, '4 de 5 y 3 de 3 quedan vistos');
  assert.ok(!A("A.aprobados.has('matematico|Álgebra')"));
  // Si te sales, «Revisar» vuelve a mostrar la tabla por subtema.
  const id = A('A.sesion.id');
  await render('#/simulacro/revision/' + id);
  assert.ok(['Qué repasar', 'Riesgo de fallo', '✓ visto', 'quedan marcados como vistos'].every((t) => textOf(app).includes(t)));
  // Uno guardado antes de la regla nueva no marcó nada: la tabla no lo afirma.
  const guardado = await A(`A.store.get('sesiones', 'hist-${id}')`);
  await A(`A.store.put('sesiones', 'hist-${id}', ${JSON.stringify({ ...guardado, tema: { ...guardado.tema, marca: false } })})`);
  await render('#/simulacro/revision/' + id);
  assert.ok(textOf(app).includes('Qué repasar') && !textOf(app).includes('✓ visto') && !textOf(app).includes('marcados como vistos'));
  await A(`A.store.put('sesiones', 'hist-${id}', ${JSON.stringify(guardado)})`);
  // Al repetirlo solo pregunta lo que falta; con 3 de 3 el tema queda marcado sin hacer su examen.
  await render('#/ruta');
  assert.match(textOf(boton()), /^Diagnóstico de lo que falta/);
  await new Promise((ok) => setTimeout(ok, 5));
  await abre();
  assert.equal(A('A.sesion.tema.ids.length'), 3);
  contesta('() => false');
  A('nextSection()'); await tick(); await tick();
  assert.ok(A("A.aprobados.has('matematico|Álgebra')"));
  assert.equal(A('A.porRepasar.size'), 0);
  assert.ok(textOf(app).includes('El tema queda marcado'));
});

test('the_exam_date_is_saved_only_when_you_press_save_not_on_each_digit', async () => {
  const { app, render, A } = await boot();
  for (const ruta of ['#/', '#/ruta', '#/cuenta']) {
    await render(ruta);
    const campo = findAll(app, (n) => n.tag === 'input' && n.attrs.type === 'date')[0];
    assert.ok(!campo.listeners.change, ruta + ': no se guarda ni redibuja mientras escribes');
    const forma = findAll(app, (n) => n.tag === 'form' && n.className === 'fecha')[0];
    campo.value = '2027-03-15';
    forma.listeners.submit[0]({ preventDefault() {} }); await tick();
    assert.equal(await A("A.store.get('config', 'fechaExamen')"), '2027-03-15', ruta);
    await A("guardaFecha('')");
  }
});

// Sesión y red simuladas para probar equipos compartidos.
async function equipo() {
  const ls = new Map(), subidas = [], estado = { red: true, respuesta: true, recargas: 0 };
  const localStorage = { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) };
  const fetch = async (url, o) => {
    if (!estado.red) throw new Error('sin red');
    if (url.includes('exani_cuenta_put')) subidas.push(JSON.parse(o.body).p_datos);
    return { ok: true, status: 200, json: async () => (url.includes('exani_cuenta_put') ? { ok: true } : null) };
  };
  const app = await boot({ navigator: { userAgent: 'x' }, globals: { localStorage, fetch, confirm: () => estado.respuesta, setTimeout: (f, ms) => (ms < 1000 ? setTimeout(f, ms) : 0) } });
  app.ctx.location.reload = () => { estado.recargas += 1; };
  const entra = (email, extra = {}) => ls.set('exani-sync', JSON.stringify({ modo: 'cuenta', email, id: 'd', access: 't', expira: Date.now() + 3600000, ...extra }));
  return { ...app, ls, subidas, estado, entra };
}

test('antes_de_heredar_el_avance_del_equipo_pregunta_si_es_tuyo', async () => {
  const { A, ls, subidas, estado, entra } = await equipo();
  A("A.state.log.push({ id: 'de-otro', correcta: true, ms: 1, now: 1 })");
  entra('beto@x.mx');
  estado.respuesta = false;   // «no es mío»
  await A('sincronizar()');
  assert.equal(subidas.length, 0, 'no se sube el avance ajeno');
  assert.equal(estado.recargas, 1);
  assert.equal(A('baseLocal()'), 'ceneval-lab:beto@x.mx');
  assert.ok(!ls.has('exani-dueno'), 'el avance sigue sin dueño para quien sí sea');
  A('A.pausada = false');
  entra('ana@x.mx');
  estado.respuesta = true;   // «es mío»
  await A('sincronizar()');
  assert.equal(ls.get('exani-dueno'), 'ana@x.mx');
  assert.equal(subidas.at(-1).state.log.length, 1);
});

test('cerrar_sesion_quitando_el_avance_solo_si_ya_esta_en_la_nube', async () => {
  const { A, ls, estado, entra } = await equipo();
  entra('ana@x.mx');
  await A('sincronizar()');
  A("A.state.log.push({ id: 'q', correcta: true, ms: 1, now: 1 })");
  await A("A.store.put('intentos', 'state', A.state)");
  estado.red = false;
  await A('cerrarYQuitar({})');
  assert.ok(ls.has('exani-sync'), 'sin red no se cierra');
  assert.ok(await A("A.store.get('intentos', 'state')"), 'sin red no se quita nada');
  estado.red = true;
  await A('cerrarYQuitar({})');
  assert.equal(await A("A.store.get('intentos', 'state')"), undefined);
  assert.ok(!ls.has('exani-sync') && !ls.has('exani-dueno'));
  assert.equal(estado.recargas, 1);
});

test('each_error_exports_two_new_exercises_and_three_explanations_for_anki', async () => {
  const { app, render, A } = await boot();
  A(`globalThis.__e = A.bank.filter((q) => q.area === 'matematico' && q.leccion === 'Porcentajes y variaciones sucesivas' && /[0-9]/.test(q.enunciado)).slice(0, 2)`);
  const r = A(`(() => { const m = mazoDeErrores(__e), txt = toAnkiTxt(m.cartas, { incluirExplicacion: true });
    const lineas = txt.split(String.fromCharCode(10)).filter((l) => l && l[0] !== '#');
    return { ej: m.ejercicios, ex: m.explicaciones, lineas: lineas.length, distintas: new Set(lineas.map((l) => l.split(String.fromCharCode(9))[0])).size,
      repite: __e.some((q) => m.cartas.some((c) => c.frente.includes(q.enunciado + String.fromCharCode(10)))), sinOrigen: m.cartas.filter((c) => !Object.values(ORIGEN_ETIQUETA).some((o) => c.frente.startsWith(o))).length }; })()`);
  assert.deepEqual([r.ej, r.ex, r.lineas, r.distintas], [4, 6, 10, 10], 'por error: 2 ejercicios y 3 explicaciones, sin repetir');
  assert.equal(r.repite, false, 'la pregunta fallada no va en el mazo');
  assert.equal(r.sinOrigen, 0, 'cada tarjeta dice su origen');
  await render('#/errores');
  assert.ok(!findAll(app, (n) => n.tag === 'button' && /Anki/.test(textOf(n))).length, 'sin errores no hay botón');
  A(`A.state = { intentos: { [__e[0].id]: { errores: 1, aciertos: 0, proximoRepaso: 1, nivel: 0 } }, log: [] }`);
  await render('#/errores');
  assert.equal(findAll(app, (n) => n.tag === 'button' && /Exportar a Anki/.test(textOf(n))).length, 1);
});

test('mi_ruta_abre_y_cierra_con_la_flechita_y_lo_recuerda', async () => {
  const { app, render } = await boot();
  const flechas = () => findAll(app, (n) => n.attrs['data-plegar']);
  const de = (clave) => flechas().find((n) => n.attrs['data-plegar'] === clave);
  const abierta = (clave) => de(clave).attrs['aria-expanded'];
  await render('#/ruta');
  assert.equal(abierta('redaccion'), 'true', 'al entrar se ven los temas');
  assert.equal(abierta('redaccion|Ortográfica'), 'false');
  de('redaccion|Ortográfica').click(); de('redaccion').click();
  assert.equal(abierta('redaccion|Ortográfica'), 'true');
  assert.equal(abierta('redaccion'), 'false');
  await render('#/'); await render('#/ruta');
  assert.deepEqual([abierta('redaccion'), abierta('redaccion|Ortográfica')], ['false', 'true'], 'vuelve como lo dejaste');
});

test('el_buscador_encuentra_temas_y_subtemas_sin_acentos', async () => {
  const { app, render } = await boot();
  for (const ruta of ['#/', '#/ruta', '#/aula', '#/mas']) {
    await render(ruta);
    const cajas = findAll(app, (x) => x.tag === 'input' && x.attrs['aria-label'] === 'Buscar tema o subtema');
    assert.equal(cajas.length, 1, 'un solo buscador en ' + ruta);
    const caja = cajas[0];
    const enlaces = () => findAll(findAll(app, (x) => x.className === 'resultados')[0], (x) => x.tag === 'a');
    caja.listeners.input[0]({ target: { value: 'PORCENTAJE' } });
    assert.ok(enlaces().length && enlaces()[0].attrs.href.startsWith('#/aula/aprender/matematico/'), ruta);
    assert.match(textOf(enlaces()[0]), /orcentaje/);
    caja.listeners.input[0]({ target: { value: 'zzzz' } });
    assert.equal(enlaces().length, 0);
    assert.match(textOf(app), /Ningún tema coincide/);
    caja.listeners.input[0]({ target: { value: '' } });
    assert.doesNotMatch(textOf(app), /Ningún tema coincide/);
  }
});

test('al_terminar_un_examen_hay_reporte_de_los_subtemas_fallados', async () => {
  const { app, render, A } = await boot();
  await A("examenTema('matematico', 'Aritmética')"); await tick();
  await render('#/simulacro');
  // La fallada es siempre una pregunta sin subtema: antes caía al azar y la prueba fallaba de vez en cuando.
  A(`const sola = A.bank.find((q) => q.id === 'paep-III-07'), ps = EX.exam.secciones[0].preguntas, ya = ps.indexOf(sola);
    if (ya > 0) ps[ya] = ps[0];
    ps[0] = sola; EX.sess.tema.ids = ps.map((q) => q.id);`);
  A(`const qs = A.sesion.tema.ids.map((id) => A.bank.find((q) => q.id === id));
    qs.forEach((q, i) => { if (i === 1) return; A.sesion.resp[q.id] = i === 0 ? Object.keys(q.opciones).find((l) => l !== q.clave) : q.clave; });`);
  A('EX.sess.secIdx = EX.exam.secciones.length; finishExam()'); await tick(); await tick();
  const reporte = () => findAll(app, (n) => n.className === 'informe')[0];
  const fallados = A('A.sesion.tema.ids.slice(0, 2).map((id) => A.bank.find((q) => q.id === id)).map((q) => q.leccion || q.tema)');   // sin subtema, el reporte usa el tema
  assert.match(textOf(reporte()), /Reporte: qué repasar/);
  for (const nombre of fallados) assert.ok(textOf(reporte()).includes(nombre), 'la fallada y la que quedó en blanco: ' + nombre);
  assert.equal(findAll(reporte(), (n) => n.tag === 'details' && n.className === 'subtema').length, new Set(fallados).size);
  await render('#/simulacro/revision/' + A('A.sesion.id') + '/reporte');
  assert.ok(textOf(reporte()).includes(fallados[0]), 'se puede volver a ver');
});

test('el_examen_guarda_el_tiempo_de_cada_pregunta_tambien_las_omitidas', async () => {
  const { app, render, A } = await boot();
  await A("examenTema('matematico', 'Aritmética')"); await tick();
  await render('#/simulacro');
  const ids = A('A.sesion.tema.ids.slice()');
  await tick(); await tick();
  const siguiente = findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Siguiente')[0];
  siguiente.click(); await tick();   // la primera queda en blanco
  A(`EX.sess.resp[${JSON.stringify(ids[1])}] = 'A'; EX.sess.secIdx = EX.exam.secciones.length; finishExam()`); await tick(); await tick();
  const tiempos = A('A.sesion.tiempos'), log = A('A.state.log');
  assert.ok(tiempos[ids[0]] > 0, 'omitida');
  assert.ok(tiempos[ids[1]] > 0, 'contestada');
  assert.equal(tiempos[ids[2]], undefined, 'la que no viste no tiene tiempo');
  assert.equal(log.find((e) => e.id === ids[1]).ms, tiempos[ids[1]]);
  assert.ok(!log.some((e) => e.id === ids[0]), 'omitir no cuenta como intento');
  const reg = await A("A.store.get('sesiones', 'hist-' + A.sesion.id)");
  assert.equal(reg.tiempos[ids[0]], tiempos[ids[0]]);
});

// Reloj que la prueba adelanta a mano: así «una hora oculta» dura un instante.
function relojFalso() {
  let ahora = Date.parse('2027-03-01T10:00:00');
  const Falso = class extends Date { constructor(...a) { super(...(a.length ? a : [ahora])); } static now() { return ahora; } };
  return { Date: Falso, avanza: (ms) => { ahora += ms; } };
}

test('la_practica_no_cuenta_el_tiempo_con_la_pestana_oculta', async () => {
  const reloj = relojFalso();
  const { app, render, A, pestana } = await boot({ globals: { Date: reloj.Date } });
  await render('#/practica');
  boton(app, 'Empezar').click(); await tick();
  reloj.avanza(20000); pestana('hidden'); reloj.avanza(3600000); pestana('visible'); reloj.avanza(10000);
  findAll(app, (n) => n.className === 'op')[0].click(); await tick();
  assert.equal(A('A.state.log[0].ms'), 30000);
});

test('una_pantalla_olvidada_no_suma_horas_de_estudio_en_examen_ni_en_practica', async () => {
  const reloj = relojFalso();
  const { app, render, A, pestana } = await boot({ globals: { Date: reloj.Date } });
  await A("examenTema('matematico', 'Aritmética')"); await tick();
  await render('#/simulacro');
  const ids = A('A.sesion.tema.ids.slice()');
  A(`EX.sess.resp[${JSON.stringify(ids[0])}] = 'A'; EX.sess.resp[${JSON.stringify(ids[1])}] = 'A'`);
  reloj.avanza(60000); pestana('hidden'); reloj.avanza(3600000); pestana('visible'); reloj.avanza(30000);
  boton(app, 'Siguiente').click(); await tick();
  assert.equal(A('A.sesion.tiempos')[ids[0]], 90000, 'lo oculto no cuenta');
  reloj.avanza(8 * 3600000);   // abierta toda la noche
  A('EX.sess.secIdx = EX.exam.secciones.length; finishExam()'); await tick(); await tick();
  assert.equal(A('A.sesion.tiempos')[ids[1]], 300000, 'como mucho 5 minutos por pregunta');
  assert.equal(A('A.state.log').find((e) => e.id === ids[1]).ms, 300000);

  await render('#/practica');
  boton(app, 'Empezar').click(); await tick();
  reloj.avanza(8 * 3600000);
  findAll(app, (n) => n.className === 'op')[0].click(); await tick();
  assert.equal(A('A.state.log').at(-1).ms, 300000, 'también en práctica');
});

test('las_etiquetas_no_dicen_que_los_datos_de_examenes_son_solo_de_practica', async () => {
  const { app, render, A } = await boot();
  await render('#/estadisticas/ritmo');
  assert.ok(textOf(app).includes('10 preguntas con tiempo medido en un área'), 'sin datos');
  A(`const qs = A.bank.filter((q) => q.area === 'matematico').slice(0, 80);
    A.state.log = qs.map((q, i) => ({ id: q.id, correcta: i % 3 > 0, ms: 40000, now: Date.now() - (9 - Math.floor(i / 8)) * 86400000 }));`);
  await render('#/estadisticas/ritmo');
  assert.ok(textOf(app).includes('en práctica y en exámenes, contra lo que te toca'), 'tiempo por pregunta');
  assert.ok(textOf(app).includes('Son aciertos en la app (práctica y exámenes)'), 'gráfica de aciertos');
  assert.doesNotMatch(textOf(app), /al practicar|preguntas de práctica en un área/);
});

test('con_resultados_muy_cambiantes_no_se_anuncia_ningun_pronostico', async () => {
  const { app, render, A } = await boot();
  A(`const qs = A.bank.filter((q) => q.area === 'matematico');
    A.state.log = [3, 9, 4, 8, 2, 9, 5, 7].flatMap((n, d) => Array.from({ length: 10 }, (_, i) => ({ id: qs[d * 10 + i].id, correcta: i < n, ms: 30000, now: Date.now() - (7 - d) * 86400000 })));`);
  await render('#/estadisticas/ritmo');
  assert.ok(textOf(app).includes('Todavía no se puede pronosticar'));
  assert.ok(!textOf(app).includes('acertarías cerca de'), 'sin número inventado');
  assert.ok(!/(suben|bajan) \d+ puntos por semana\./.test(textOf(app)), 'sin tendencia inventada');
});

test('todos_los_subtemas_tienen_su_examen_de_10_tambien_los_ya_vistos', async () => {
  const { app, render, A } = await boot();
  const total = A("temasDeRuta().flatMap(([a, t]) => filasDeTema(a, t)).length");
  A("A.vistos = A.vistos || new Map(); temasDeRuta().forEach(([a, t]) => filasDeTema(a, t).forEach((f) => A.vistos.set(a + '|' + f.titulo, 1)))");
  await render('#/ruta');
  const botones = findAll(app, (n) => n.tag === 'button' && n.attrs['data-subexamen']);
  assert.equal(botones.length, total);
  assert.deepEqual([...new Set(botones.map(textOf))], ['Examen de este subtema (10)']);
  // En la lección de un subtema ya visto sigue estando, pero el botón grande es el del tema.
  await render('#/aula/aprender/metodologia/' + encodeURIComponent('Método'));
  const clases = findAll(app, (n) => n.tag === 'button' && /^Examen/.test(textOf(n))).map((n) => textOf(n) + ' · ' + n.className);
  assert.deepEqual([...new Set(clases)], ['Examen de este subtema (10) · btn alt', 'Examen del tema (20) · btn grande']);
});

test('mi_ruta_pone_cada_subtema_en_un_renglon_y_sus_opciones_al_abrirlo', async () => {
  const { app, render, A } = await boot();
  await render('#/ruta');
  const subs = findAll(app, (n) => n.tag === 'details' && n.className === 'sub');
  assert.equal(subs.length, A("temasDeRuta().flatMap(([a, t]) => filasDeTema(a, t)).length"), 'un renglón por subtema');
  for (const s of subs) {
    assert.ok(!s.attrs.open, 'empieza cerrado');
    const renglon = findAll(s, (n) => n.tag === 'summary')[0];
    assert.equal(findAll(renglon, (n) => n.tag === 'a' || n.tag === 'button').length, 0, 'cerrado no muestra botones ni enlaces');
    assert.equal(findAll(s, (n) => n.tag === 'button' && n.attrs['data-subexamen']).length, 1, textOf(renglon));
    const leccion = findAll(s, (n) => n.tag === 'a' && textOf(n) === 'Ver la lección');
    assert.equal(leccion.length, 1);
    assert.ok(leccion[0].attrs.href.startsWith('#/aula/aprender/'));
  }
});

test('mi_ruta_no_repite_avisos_y_la_explicacion_empieza_plegada', async () => {
  const { app, render } = await boot();
  await render('#/ruta');
  const listas = findAll(app, (n) => n.className === 'temas-ruta');
  assert.ok(listas.length > 0 && !listas.map(textOf).join(' ').includes('Videos externos'), 'sin la nota repetida en cada tema');
  const explica = findAll(app, (n) => n.tag === 'details' && textOf(n).startsWith('Cómo leer tu ruta'))[0];
  assert.ok(!explica.attrs.open);
  assert.match(textOf(explica), /videos son externos de YouTube, no oficiales/);
  // Lo secundario de cada tema va junto, como enlaces, no como más botones grandes.
  const acciones = findAll(app, (n) => n.className === 'acciones-tema');
  assert.ok(acciones.length > 20);
  assert.ok(acciones.every((a) => findAll(a, (n) => textOf(n) === 'Abrir tema').length >= 1));
});

test('mi_ruta_resume_la_meta_en_una_linea_y_pliega_la_fecha_ya_puesta', async () => {
  const { app, render, A } = await boot();
  const fechas = () => findAll(app, (n) => n.tag === 'input' && n.attrs.type === 'date');
  const plegada = () => findAll(app, (n) => n.tag === 'details' && textOf(n).startsWith('Cambiar fecha'))[0];
  await render('#/ruta');
  assert.equal(fechas().length, 1);
  assert.ok(!plegada(), 'sin fecha, el campo está a la vista');
  await A("A.store.put('config', 'fechaExamen', '2099-01-16')");
  await A('viewRuta()'); await tick();
  assert.ok(plegada() && !plegada().attrs.open, 'con fecha, el campo queda plegado');
  assert.equal(findAll(plegada(), (n) => n.tag === 'input' && n.attrs.type === 'date').length, 1);
  assert.equal(findAll(app, (n) => n.tag === 'table').length, 0, 'la tabla de la meta vive en Estadísticas');
  assert.match(textOf(app), /Meta: [\d.]+ subtemas al día · Faltan \d+ días/);
  assert.ok(!textOf(app).includes('Ver qué toca hoy'), '«Hoy te toca» ya está arriba');
  assert.ok(!textOf(app).includes(A('accionHoy(Date.now()).motivo')), 'la explicación de lo de hoy se lee en Inicio');
  await render('#/estadisticas/ritmo');
  assert.ok(textOf(app).includes('Por semana'), 'en Ritmo sigue completa');
});

test('mi_ruta_deja_los_videos_dentro_de_cada_tema', async () => {
  const { app, render, A } = await boot();
  await render('#/ruta');
  assert.ok(!textOf(app).includes('Video de apoyo'), 'sin caja de video suelta en la materia');
  const enlaces = () => findAll(app, (n) => n.tag === 'a' && n.className === 'video-link');
  const dentro = findAll(app, (n) => n.className === 'temas-ruta').flatMap((l) => findAll(l, (n) => n.className === 'video-link'));
  assert.ok(dentro.length > 0 && dentro.length === enlaces().length);
  // El curso general de matemáticas no se pierde: sigue en «Videos».
  await render('#/videos');
  assert.ok(textOf(app).includes('curso completo de matemáticas'));
});

test('lo_visto_en_un_examen_abandonado_queda_guardado_y_se_une_entre_equipos', async () => {
  const { render, A } = await boot();
  await A('examenFinal()'); await tick();
  await render('#/simulacro');
  const guardado = async () => JSON.parse(await A("A.store.get('config', 'expuestas').then((v) => JSON.stringify(v || {}))"));
  const id = A('EX.exam.secciones[0].preguntas[0].id'), sesion = A('EX.sess.id');
  assert.deepEqual(await guardado(), { [sesion]: { ids: [id], final: true } });
  const u = JSON.parse(A(`JSON.stringify(unirSnapshots(
    { expuestas: { 1: { ids: ['a'] }, 3: { ids: ['z'] } } },
    { expuestas: { 1: { ids: ['b'], final: true }, 2: { ids: ['c'] } }, hist: { 'hist-3': {} }, algoNuevo: 7 }))`));
  assert.deepEqual(u.expuestas, { 1: { ids: ['b', 'a'], final: true }, 2: { ids: ['c'] } }, 'se suman; lo ya terminado vive en el historial');
  assert.equal(u.algoNuevo, 7, 'lo que esta versión no conoce no se borra');
  A('EX.sess.secIdx = EX.exam.secciones.length; finishExam()'); await tick(); await tick();
  assert.deepEqual(await guardado(), {}, 'al terminar, sus preguntas ya están en el historial');
});

test('diez_finales_seguidos_no_repiten_ni_dejan_un_subtema_fuera_dos_veces', async () => {
  const { app, render, A } = await boot();
  const ids = new Set(), moldes = new Set(), filas = [];
  let fueraAntes = [];
  for (let n = 1; n <= 10; n++) {
    await new Promise((ok) => setTimeout(ok, 3));
    await A('examenFinal()'); await tick();
    await render('#/simulacro');
    const r = JSON.parse(A(`JSON.stringify((() => {
      const qs = EX.exam.secciones.flatMap((s) => s.preguntas);
      qs.forEach((q, i) => { EX.sess.resp[q.id] = (i + ${n}) % 3 ? q.clave : 'Z'; });
      const porTema = {}; qs.forEach((q) => { porTema[q.area + q.tema] = (porTema[q.area + q.tema] || 0) + 1; });
      return { areas: EX.exam.secciones.map((s) => s.preguntas.length), ids: qs.map((q) => q.id), moldes: qs.map(molde), nov: EX.sess.novedad, temas: Object.values(porTema) };
    })())`));
    assert.deepEqual(r.areas, [30, 30, 30, 30, 30], 'final ' + n);
    assert.equal(new Set(r.ids).size, 150);
    filas.push({ final: n, repetidas: r.ids.filter((x) => ids.has(x)).length, ejercicios: r.moldes.filter((x) => moldes.has(x)).length,
      fuera: r.nov.fuera.length, dosVeces: r.nov.fuera.filter((x) => fueraAntes.includes(x)).length, temas: r.temas.length, minTema: Math.min(...r.temas), nuevas: r.nov.nuevas });
    fueraAntes = r.nov.fuera;
    r.ids.forEach((x) => ids.add(x)); r.moldes.forEach((x) => moldes.add(x));
    A('EX.sess.secIdx = EX.exam.secciones.length; finishExam()'); await tick(); await tick();
  }
  if (process.env.MEDIR) console.table(filas);
  for (const f of filas) assert.deepEqual([f.repetidas, f.ejercicios, f.dosVeces, f.temas], [0, 0, 0, 21], JSON.stringify(f));
  // «Geometría analítica» solo tiene 18 ejercicios: no da 3 por final diez veces sin repetir.
  assert.ok(filas.slice(0, 3).every((f) => f.minTema >= 3), JSON.stringify(filas));
  const t = textOf(app);
  for (const parte of ['preguntas nuevas', 'Qué estudiar primero', 'Velocidad', 'Resultado por subtema']) assert.ok(t.includes(parte), parte);
});

// Reloj que la prueba adelanta a mano.
const sesiones = async (A) => Object.entries(await A('A.store.all("sesiones")')).filter(([k]) => k.startsWith('act-')).map(([, v]) => v);

test('cada_calificacion_de_tarjeta_queda_en_el_historial_una_sola_vez', async () => {
  const { app, A } = await boot();
  A('runRepaso(A.tarjetas.slice(0, 2), { titulo: "x" })');
  boton(app, 'Mostrar respuesta').click();
  const bien = boton(app, 'Bien');
  bien.click(); bien.click();   // doble toque
  await tick();
  const h = Object.entries(await A('A.store.all("tarjetas")'));
  assert.equal(h.length, 1);
  assert.equal(h[0][0].split('|')[0], A('A.tarjetas[0].id'));
  assert.equal(JSON.stringify(h[0][1]), '[3,null,1,0]');
  assert.equal(A('A.tarjetaSrs[A.tarjetas[0].id].dias'), 1);
  assert.equal(A('Object.keys(A.tarjetaSrs).length'), 1, 'el segundo toque no calificó la tarjeta siguiente');
});

test('una_sesion_terminada_cuenta_solo_el_tiempo_con_la_app_a_la_vista_y_en_uso', async () => {
  const reloj = relojFalso();
  const { app, A, pestana } = await boot({ globals: { Date: reloj.Date } });
  A('runPractice(A.bank.slice(0, 2), { titulo: "x" })');
  reloj.avanza(20000); pestana('hidden');
  reloj.avanza(600000); A('latidoSesion()'); pestana('visible');
  A('huboInteraccion()'); reloj.avanza(10000);
  for (const sigue of ['Siguiente', 'Ver resultado']) {
    findAll(app, (n) => n.className === 'op')[0].click(); await tick();
    boton(app, sigue).click(); await tick();
  }
  const s = await sesiones(A);
  assert.equal(s.length, 1);
  assert.deepEqual([s[0].tipo, s[0].estado, s[0].activoMs], ['practica', 'terminada', 30000]);
  assert.ok(s[0].activoMs <= s[0].fin - s[0].ini);
});

test('tocar_la_pagina_vuelve_a_contar_aunque_no_llegue_el_aviso_de_foco', async () => {
  const reloj = relojFalso();
  const { A, render } = await boot({ globals: { Date: reloj.Date } });
  A('runPractice(A.bank.slice(0, 2), { titulo: "x" })');
  A('enFoco = false');   // así queda al recargar en algunos navegadores
  reloj.avanza(20000); A('huboInteraccion()'); reloj.avanza(10000);
  await render('#/mas');
  assert.equal((await sesiones(A))[0].activoMs, 10000);
});

test('sin_tocar_nada_deja_de_contar_a_los_dos_minutos', async () => {
  const reloj = relojFalso();
  const { A, render } = await boot({ globals: { Date: reloj.Date } });
  A('runPractice(A.bank.slice(0, 2), { titulo: "x" })');
  for (let i = 0; i < 10; i++) { reloj.avanza(30000); A('latidoSesion()'); }
  await render('#/mas');
  const s = await sesiones(A);
  assert.deepEqual([s[0].estado, s[0].activoMs], ['abandonada', 90000]);
});

test('una_leccion_queda_terminada_al_salir_y_un_vistazo_no_cuenta', async () => {
  const reloj = relojFalso();
  const { A, render } = await boot({ globals: { Date: reloj.Date } });
  await render('#/aula/aprender/matematico');
  reloj.avanza(1000);
  await render('#/mas');
  assert.equal((await sesiones(A)).length, 0, 'un segundo no es estudiar');
  await render('#/aula/aprender/matematico');
  reloj.avanza(30000); A('latidoSesion()');
  await render('#/mas');
  const s = await sesiones(A);
  assert.equal(s.length, 1);
  assert.deepEqual([s[0].tipo, s[0].area, s[0].estado], ['leccion', 'matematico', 'terminada']);
  assert.ok(s[0].tema && s[0].sub);
});

test('el_examen_cuenta_como_una_sesion_y_no_guarda_nada_por_pregunta', async () => {
  const reloj = relojFalso();
  const { A } = await boot({ globals: { Date: reloj.Date } });
  A('runPractice([], { titulo: "vacía" })');
  await A('examenTema("metodologia", "Método")'); await A('viewSimulacro()'); await tick();
  reloj.avanza(20000); A('latidoSesion()');
  await A('finishExam()'); await tick();
  const s = await sesiones(A);
  assert.equal(s.length, 1);
  assert.deepEqual([s[0].tipo, s[0].area, s[0].tema, s[0].estado, s[0].activoMs], ['examen', 'metodologia', 'Método', 'terminada', 20000]);
  assert.deepEqual(Object.keys(s[0]).sort(), ['activoMs', 'area', 'estado', 'fin', 'id', 'ini', 'sub', 'tema', 'tipo', 'tz']);
});

test('una_sesion_que_quedo_abierta_al_cerrar_se_recupera_una_vez', async () => {
  const t = Date.now(), ls = new Map();
  const abierta = (id, extra) => ls.set('exani-act:ceneval-lab:' + id, JSON.stringify({ id, tipo: 'examen', area: null, tema: null, sub: null, ini: t - 900000, visto: t - 600000, activoMs: 60000, tz: 0, clave: 'examen|1', ...extra }));
  abierta('a', {}); abierta('b', { cerrando: true, visto: t - 1000 });
  abierta('c', { visto: t - 1000 });   // puede ser otra pestaña abierta: se deja
  const localStorage = { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k), key: (i) => [...ls.keys()][i] ?? null, get length() { return ls.size; } };
  const { A } = await boot({ navigator: { userAgent: 'x' }, globals: { localStorage } });
  const s = (await sesiones(A)).sort((x, y) => (x.id < y.id ? -1 : 1));
  assert.deepEqual(s.map((x) => [x.id, x.estado, x.fin]), [['a', 'interrumpida', t - 600000], ['b', 'abandonada', t - 1000]]);
  assert.deepEqual([...ls.keys()].filter((k) => k.startsWith('exani-act:')), ['exani-act:ceneval-lab:c']);
  A('olvidaAbiertas()');   // «quitar mi avance de este equipo» tampoco deja las abiertas
  assert.deepEqual([...ls.keys()].filter((k) => k.startsWith('exani-act:')), []);
});

test('la_sincronizacion_sube_el_historial_recortado_y_baja_el_de_otros_equipos', async () => {
  const ls = new Map(), subidas = [];
  const localStorage = { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k), key: (i) => [...ls.keys()][i] ?? null, get length() { return ls.size; } };
  const remoto = { actualizado: 'x', datos: { repasos: { 'otra|5': [3, null, 1, 0] }, actividad: { 'act-otra': { id: 'otra', ini: 5, fin: 6, activoMs: 1 } } } };
  const fetch = async (url, o) => {
    if (url.includes('exani_cuenta_put')) subidas.push(JSON.parse(o.body).p_datos);
    return { ok: true, status: 200, json: async () => (url.includes('exani_cuenta_put') ? { ok: true } : url.includes('exani_cuenta_get') ? remoto : null) };
  };
  ls.set('exani-sync', JSON.stringify({ modo: 'cuenta', email: 'ana@x.mx', id: 'd', access: 't', expira: Date.now() + 3600000 }));
  const { A } = await boot({ navigator: { userAgent: 'x' }, globals: { localStorage, fetch, setTimeout: (f, ms) => (ms < 1000 ? setTimeout(f, ms) : 0) } });
  await A('(async () => { for (let i = 100; i < 5200; i++) await A.store.put("tarjetas", "c|" + i, [3, 1, 3, 0]); })()');
  subidas.length = 0;
  await A('sincronizar()');
  assert.equal(Object.keys(subidas.at(-1).repasos).length, 5000);
  assert.ok(!('otra|5' in subidas.at(-1).repasos), 'lo más viejo no sube');
  assert.equal(Object.keys(await A('A.store.all("tarjetas")')).length, 5101, 'el equipo conserva todo, también lo que bajó');
  assert.ok((await A('A.store.get("sesiones", "act-otra")')));
});

test('los_errores_se_agrupan_por_tema_y_llegan_plegados', async () => {
  const { app, render, A } = await boot();
  A(`const mates = A.bank.filter((q) => q.area === 'matematico').slice(0, 1), tema = mates[0].tema;
    const dos = A.bank.filter((q) => q.area === 'redaccion').slice(0, 2);
    globalThis.__t = { a: tema, b: dos[0].tema };
    A.state = { intentos: Object.fromEntries([...mates, ...dos].map((q) => [q.id, { errores: 2, aciertos: 0, proximoRepaso: 1, nivel: 0 }])), log: [] };`);
  await render('#/errores');
  const grupos = findAll(app, (n) => n.tag === 'details' && n.className === 'temario');
  assert.ok(grupos.length >= 2, 'un grupo por tema');
  assert.ok(grupos.every((g) => !('open' in g.attrs)), 'plegados');
  const titulos = grupos.map((g) => textOf(g.children[0]));
  assert.ok(titulos.some((t) => t.includes(A('__t.a')) && /4 errores|2 errores/.test(t)), titulos.join(' | '));
  assert.equal(findAll(app, (n) => n.tag === 'tr' && findAll(n, (c) => c.tag === 'td').length).length, 3, 'no se pierde ningún error');
});

test('el_ritmo_deja_arriba_la_meta_y_pliega_las_demas_graficas', async () => {
  const { app, render } = await boot();
  await render('#/estadisticas/ritmo');
  const plegado = findAll(app, (n) => n.tag === 'details' && /^Ver más/.test(textOf(n.children[0])))[0];
  assert.ok(plegado && !('open' in plegado.attrs));
  assert.ok(textOf(plegado).includes('Tiempo por pregunta'));
  assert.ok(!textOf(plegado).includes('Tu meta para el examen'));
});

test('el_inicio_muestra_primero_los_cuatro_datos_que_importan', async () => {
  const { app, render } = await boot();
  await render('#/');
  const datos = findAll(app, (n) => n.className === 'tile').slice(0, 4).map(textOf);
  [/temas listos/, /aciertos/, /días para el examen/, /preguntas distintas/].forEach((r, i) => assert.match(datos[i], r));
});

const abreAprendizaje = async (app) => {
  const caja = findAll(app, (n) => n.tag === 'details' && /aprende de tu estudio/.test(textOf(n.children[0])))[0];
  caja.listeners.toggle.forEach((f) => f({ target: { open: true } }));
  await new Promise((r) => setTimeout(r, 400));
  return textOf(caja);
};

test('Ritmo: mientras reúne datos, el modelo lo dice y no predice nada', async () => {
  const { app, render } = await boot();
  await render('#/estadisticas/ritmo');
  const texto = await abreAprendizaje(app);
  assert.match(texto, /faltan 300 respuestas/);
  assert.doesNotMatch(texto, /probable que falles/);
});

test('Ritmo: cuando el modelo gana su examen, se activa y dice dónde es más probable que falles', async () => {
  const { app, ctx, render, A } = await boot();
  const [bien, mal] = A('[...new Set(A.bank.map((q) => q.leccion))].slice(0, 2)');
  const ids = (l) => A('A.bank').filter((q) => q.leccion === l).map((q) => q.id);
  const de = [ids(bien), ids(mal)], hoy = Date.now();
  let n = 7;
  ctx.__log = Array.from({ length: 800 }, (_, i) => {
    const d = Math.floor(i / 40), s = i % 2;
    n = (n * 48271) % 2147483647;
    return { id: de[s][Math.floor(i / 2) % de[s].length], correcta: n / 2147483647 < (s ? 0.15 : 0.9), ms: 30000, now: hoy - (20 - d) * 86400000 + (i % 40) * 60000 };
  });
  A('A.state.log = __log');
  await render('#/estadisticas/ritmo');
  const texto = await abreAprendizaje(app);
  assert.match(texto, /Activo/);
  assert.ok(texto.indexOf(mal) > 0 && texto.includes('probable que falles'));
  assert.ok(!texto.includes(bien), 'un subtema que sale bien no va en la lista de fallos');
});

const cajaDeAciertos = (app) => findAll(app, (n) => n.className === 'graf' && /calificación estimada/i.test(textOf(n.children[0])))[0];
const respuestasNuevas = (A, porArea, bien) => ['metodologia', 'lectora', 'redaccion', 'matematico'].flatMap((area) =>
  A('A.bank').filter((q) => q.area === area).slice(0, porArea).map((q, i) => ({ id: q.id, correcta: i % 4 < bien, ms: 30000, now: Date.now() - 86400000 + i })));

test('Estadísticas muestra cuántos aciertos se estiman para el examen', async () => {
  const { app, ctx, render, A } = await boot();
  await render('#/estadisticas');
  assert.match(textOf(cajaDeAciertos(app)), /Faltan datos/);
  ctx.__log = respuestasNuevas(A, 40, 3);
  A('A.state.log = __log');
  await render('#/estadisticas');
  const texto = textOf(cajaDeAciertos(app));
  assert.match(texto, /cerca de 89 de 120/);
  assert.match(texto, /no es una calificación de Ceneval/i);
  assert.doesNotMatch(texto, /\(diagnóstico\)\s*\(diagnóstico/);
});

test('la calificación estimada se ve en Inicio y en Estadísticas, y es provisional si faltan áreas', async () => {
  const { app, ctx, render, A } = await boot();
  const portada = () => textOf(findAll(app, (n) => n.tag === 'section' && n.className === 'hero')[0]);
  ctx.__log = respuestasNuevas(A, 40, 3);
  A('A.state.log = __log');
  await render('#/');
  assert.match(portada(), /Calificación estimada[^:]*:\s*7\.4 de 10/);
  await render('#/estadisticas');
  assert.match(textOf(cajaDeAciertos(app)), /7\.4 de 10/);
  ctx.__log = respuestasNuevas(A, 40, 3).filter((e) => A('A.bank').find((q) => q.id === e.id).area !== 'redaccion');
  A('A.state.log = __log');
  await render('#/');
  assert.match(portada(), /provisional/i);
  await render('#/estadisticas');
  const texto = textOf(cajaDeAciertos(app));
  assert.match(texto, /provisional/i);
  assert.match(texto, /3 de 4 áreas/);
});

test('el panel COLMEX separa las etapas y no inventa la probabilidad de admisión', async () => {
  const { app, ctx, render, A } = await boot();
  await render('#/estadisticas/colmex');
  assert.match(textOf(app), /Faltan datos/);
  assert.match(textOf(app), /Probabilidad de admisión no calibrada: faltan datos verificables/);
  ctx.__log = respuestasNuevas(A, 40, 3);
  A('A.state.log = __log');
  await render('#/estadisticas/colmex');
  const texto = textOf(app);
  for (const t of [/EXANI-III/, /Examen interno/, /Entrevista/, /Muy competitivo/, /11 al 16 de enero/, /no son cortes oficiales/i]) assert.match(texto, t);
  assert.match(texto, /aciertos · faltan \d+/, 'cada escenario dice cuánto falta');
  assert.match(texto, /oficiales o adaptadas/, 'avisa si las preguntas fáciles inflan el pronóstico');
  assert.doesNotMatch(texto, /\b100 %|(^|[^<>\d])0 %/, 'nunca una certeza');
  await render('#/');
  assert.ok(findAll(app, (n) => n.tag === 'a' && n.attrs.href === '#/estadisticas/colmex').length, 'se llega desde Inicio');
});

test('las preguntas en blanco de un examen guardado bajan el pronóstico en todas las pantallas', async () => {
  const { app, ctx, render, A } = await boot();
  ctx.__log = respuestasNuevas(A, 40, 3);
  A('A.state.log = __log');
  const cifra = async (ruta, re) => { await render(ruta); return Number(textOf(app).match(re)[1]); };
  const enInicio = () => cifra('#/', /Calificación estimada en la app:\s*([\d.]+) de 10/);
  const enPanel = () => cifra('#/estadisticas/colmex', /Cerca de (\d+) de 120/);
  const antes = [await enInicio(), await enPanel()];
  await A(`A.store.put('sesiones', 'hist-1', (() => {
    const porArea = {}, resp = {};
    for (const a of ['metodologia', 'lectora', 'redaccion', 'matematico']) {
      porArea[a] = { aciertos: 0, total: 30 };
      A.bank.filter((q) => q.area === a).slice(0, a === 'matematico' ? 15 : 30).forEach((q) => { resp[q.id] = q.clave; });
    }
    return { fecha: Date.now() - 1000, resultado: { porArea, global: { aciertos: 105, total: 120 } }, resp };
  })())`);
  assert.ok(await enInicio() < antes[0]);
  assert.ok(await enPanel() < antes[1]);
  assert.match(textOf(app), /Dejaste en blanco 15 de 120/);
  await render('#/estadisticas');
  assert.match(textOf(app), /Dejaste en blanco 15 de 120/);
});

test('al volver a Simulacros ves el menú con los tipos de examen y puedes continuar el pendiente', async () => {
  const { app, ctx, render, A } = await boot();
  await render('#/simulacro');
  boton(app, 'Iniciar simulacro').click(); await pausa();
  const id = await A('A.store.get("sesiones", "actual").then((s) => s.id)');
  assert.match(textOf(app), /sección 1 de/);
  await render('#/');
  await render('#/simulacro');
  for (const t of [/Iniciar simulacro/, /Iniciar examen final/, /Examen por tema/, /Tienes un examen sin terminar/]) assert.match(textOf(app), t);
  ctx.confirm = () => false;
  boton(app, 'Iniciar simulacro').click(); await pausa();
  assert.equal(await A('A.store.get("sesiones", "actual").then((s) => s.id)'), id, 'no se descarta sin permiso');
  boton(app, 'Continuar examen').click(); await pausa();
  assert.match(textOf(app), /sección 1 de/);
  boton(app, 'Salir (se guarda)').click(); await pausa();
  assert.match(textOf(app), /Tienes un examen sin terminar/);
  assert.equal(await A('A.store.get("sesiones", "actual").then((s) => s.fin)'), false);
});

test('el examen final difícil toma sobre todo preguntas avanzadas', async () => {
  const { app, render, A } = await boot();
  await render('#/simulacro');
  boton(app, 'Examen final difícil').click(); await pausa();
  const sess = await A('A.store.get("sesiones", "actual")');
  assert.equal(sess.dificil, true);
  const porId = new Map(A('A.bank').map((q) => [q.id, q]));
  const qs = Object.values(sess.final).flat().map((id) => porId.get(id));
  assert.equal(qs.length, 150);
  assert.ok(qs.filter((q) => q.dificultad === 'avanzada').length >= 120, 'al menos 8 de cada 10');
  assert.equal(new Set(qs.map((q) => q.id)).size, 150);
});

test('en_computadora_la_barra_deja_seis_y_lo_demas_vive_en_mas', async () => {
  const { app, render } = await boot();
  const nav = () => opciones(app);
  const mas = () => nav().find((a) => a.attrs.href === '#/mas').className;
  await render('#/formulas');
  assert.deepEqual(nav().filter((a) => !a.className.includes('solo-cel')).map((a) => a.attrs.href), ['#/', '#/aula', '#/ruta', '#/simulacro', '#/estadisticas', '#/mas']);
  assert.match(mas(), /on-pc/, 'en una pantalla que vive en Más, se marca Más');
  await render('#/estadisticas');
  assert.doesNotMatch(mas(), /on-pc/);
  await render('#/mas');
  const tarjetas = findAll(app, (n) => n.tag === 'a' && String(n.className).includes('mascard') && !String(n.className).includes('solo-movil')).map((a) => a.attrs.href);
  for (const ruta of ['#/practica', '#/lectura', '#/formulas', '#/videos', '#/notas']) assert.ok(tarjetas.includes(ruta), 'en Más falta ' + ruta);
});

test('la_barra_dice_cuantos_dias_faltan_solo_si_hay_fecha', async () => {
  const { app, render, A } = await boot();
  const dias = () => textOf(findAll(app, (n) => n.className === 'dias')[0]).trim();
  const fecha = (n) => new Date(Date.now() + n * 86400000).toLocaleDateString('sv');
  await render('#/aula'); await pausa();
  assert.equal(dias(), '');
  for (const [n, texto] of [[5, '5 días'], [1, '1 día'], [0, 'Hoy'], [-3, '']]) {
    await A(`guardaFecha('${fecha(n)}')`); await render('#/aula'); await pausa();
    assert.equal(dias(), texto);
  }
});

test('la_tecla_diagonal_lleva_al_buscador_salvo_si_estas_escribiendo', async () => {
  const { ctx, A } = await boot();
  let foco = 0, evitado = 0;
  ctx.document.querySelector = (sel) => (sel === '.buscador input' ? { focus: () => foco++ } : null);
  A('atajoDeTeclado')({ key: '/', preventDefault: () => evitado++ }, {});
  A('atajoDeTeclado')({ key: '/', target: { closest: () => true }, preventDefault: () => evitado++ }, {});
  assert.deepEqual([foco, evitado], [1, 1]);
});

test('las_opciones_del_menu_despliegan_sus_partes', async () => {
  const { app, render } = await boot();
  await render('#/');
  const grupos = findAll(app, (n) => n.className === 'menu-grupo');
  const partes = Object.fromEntries(grupos.map((g) => [g.children[0].attrs.href, findAll(g, (n) => n.className === 'sub-a').map((a) => a.attrs.href)]));
  assert.deepEqual(Object.keys(partes), ['#/aula', '#/simulacro', '#/estadisticas', '#/mas']);
  assert.deepEqual(partes['#/aula'], ['#/aula', '#/aula/aprender', '#/aula/practicar', '#/aula/repaso', '#/aula/mapa']);
  assert.deepEqual(partes['#/simulacro'], ['#/simulacro', '#/progreso', '#/errores']);
  assert.deepEqual(partes['#/estadisticas'], ['#/estadisticas/resumen', '#/estadisticas/mejora', '#/estadisticas/ritmo', '#/estadisticas/temas', '#/estadisticas/datos', '#/estadisticas/colmex']);
  for (const ruta of ['#/practica', '#/lectura', '#/formulas', '#/videos', '#/notas', '#/cuenta', '#/anki', '#/biblioteca', '#/reportes', '#/sync', '#/errores', '#/progreso']) assert.ok(partes['#/mas'].includes(ruta), 'en Más falta ' + ruta);
});

test('en_computadora_tocar_mas_abre_la_lista_y_en_el_celular_lleva_a_su_pagina', async () => {
  for (const [ancha, esperado] of [[true, [1, 1, 0]], [false, [0, 0, 1]]]) {
    const { app, render, ctx } = await boot();
    ctx.window.matchMedia = () => ({ matches: ancha });
    await render('#/');
    let evitado = 0, foco = 0, soltado = 0;
    const mas = opciones(app).find((a) => a.attrs.href === '#/mas');
    mas.listeners.click[0]({ preventDefault: () => evitado++, currentTarget: { focus: () => foco++, blur: () => soltado++ } });
    assert.deepEqual([evitado, foco, soltado], esperado, ancha ? 'pantalla ancha' : 'celular');
  }
});

test('escape_cierra_el_desplegable_que_tiene_el_foco', async () => {
  const { ctx, A } = await boot();
  let soltado = 0;
  ctx.document.activeElement = { closest: (sel) => sel === '.menu-grupo', blur: () => soltado++ };
  A('atajoDeTeclado')({ key: 'Escape', preventDefault() {} }, {});
  assert.equal(soltado, 1);
});

test('las_cifras_grandes_suben_hasta_su_valor_y_quedan_igual_que_antes', async () => {
  const { A, ctx } = await boot();
  const cuadros = [];
  ctx.window.requestAnimationFrame = (f) => cuadros.push(f);
  const entero = { textContent: '724' }, decimal = { textContent: '5.3 h' }, sinDato = { textContent: '—' };
  const app = { querySelectorAll: () => [entero, decimal, sinDato] };
  A('cuentaCifras')(app);
  cuadros.shift()(1000);
  assert.equal(entero.textContent, '0');
  cuadros.shift()(1200);
  assert.ok(Number(entero.textContent) > 0 && Number(entero.textContent) < 724);
  cuadros.shift()(1600);
  assert.deepEqual([entero.textContent, decimal.textContent, sinDato.textContent, cuadros.length], ['724', '5.3 h', '—', 0]);
  ctx.window.matchMedia = () => ({ matches: true });   // movimiento reducido: no se anima
  A('cuentaCifras')(app);
  assert.equal(cuadros.length, 0);
});

test('estudiar_muestra_primero_lo_que_hay_que_hacer_y_pliega_lo_demas', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  const plegadas = () => findAll(app, (n) => n.tag === 'details' && n.attrs.open === undefined).map(textOf).join(' ');
  await render('#/aula');
  const orden = [];
  findAll(app, (n) => { if (n.className.includes('siguiente plan')) orden.push('paso'); if (n.className === 'repasobanner') orden.push('tarjetas'); return false; });
  assert.deepEqual(orden, ['paso', 'tarjetas'], 'primero lo que toca hoy');
  assert.ok(plegadas().includes('Un tema está listo cuando'), 'la regla llega cerrada en el plan');
  const filas = findAll(app, (n) => n.className.startsWith('arearow'));
  assert.ok(filas.length >= 5);
  for (const fila of filas) {
    const enlaces = findAll(fila, (n) => n.tag === 'a');
    assert.equal(enlaces.length, 1, 'un solo botón por materia');
    assert.match(enlaces[0].attrs.href, /^#\/aula\/aprender\//);
  }
  await render('#/aula/practicar');
  assert.ok(plegadas().includes('Un tema está listo cuando'), 'la regla llega cerrada en Por tema');
  await render('#/aula/aprender/lectora');
  assert.ok(plegadas().includes('Objetivo y requisitos'), 'objetivo y requisitos plegados');
  assert.ok(plegadas().includes('Video externo'), 'el video llega cerrado');
  assert.ok(textOf(app).includes('Material complementario') && !plegadas().includes('Material complementario'), 'el aviso de no oficial sigue a la vista');
  assert.ok(!textOf(app).includes('Hoy: 1 lección'), 'encabezado corto');
  const materias = findAll(findAll(app, (n) => n.className.includes('chips'))[0], (n) => n.tag === 'a').map(textOf);
  assert.ok(materias.length >= 5 && materias.every((m) => m.length <= 12), 'nombres cortos: ' + materias);
});

test('el_inicio_es_minimalista_y_lo_secundario_llega_plegado', async () => {
  const { app, ctx, render, A } = await boot();
  ctx.__log = respuestasNuevas(A, 40, 3);
  A('A.state.log = __log');
  await A("guardaFecha('2027-01-16')");
  await render('#/');
  const plegados = findAll(app, (n) => n.tag === 'details' && n.attrs.open === undefined);
  const plegado = plegados.map(textOf).join(' ');
  for (const t of [/tiempo respondiendo/, /intentos \(incluye repeticiones\)/, /Un tema está listo cuando/]) assert.match(plegado, t);
  assert.doesNotMatch(textOf(app), /Buenos días|Buenas tardes|Buenas noches/, 'sin saludo');
  assert.ok(!textOf(app).includes(A('accionHoy(Date.now()).motivo')), 'sin explicación larga de lo de hoy');
  const dentro = plegados.flatMap((d) => findAll(d, (n) => n.className === 'tile'));
  assert.equal(findAll(app, (n) => n.className === 'tile').length - dentro.length, 4, 'solo cuatro cifras a la vista');
  assert.ok(plegados.some((d) => findAll(d, (n) => n.tag === 'input' && n.attrs.type === 'date').length), 'con fecha puesta, cambiarla llega plegado');
  const aLaVista = (n) => (n.nodeType === 3 ? n.text : n.tag === 'details' && n.attrs.open === undefined ? '' : n.children.map(aLaVista).join(' '));
  assert.match(aLaVista(app), /Calificación estimada en la app/);
  assert.match(aLaVista(app), /Sin sesión/, 'sin cuenta, el aviso se queda a la vista');
  const portada = findAll(app, (n) => n.tag === 'main')[0];
  assert.doesNotMatch(aLaVista(portada), /Ver detalle|Meta COLMEX|Mi ritmo|20 min/, 'sin enlaces ni datos de más');
  assert.ok(findAll(app, (n) => n.tag === 'a' && n.attrs.href === '#/estadisticas/ritmo' && n.className.startsWith('chip')).length, 'el semáforo del ritmo sigue a la vista');
  const ls = new Map([['exani-sync', JSON.stringify({ modo: 'cuenta', email: 'ana@ejemplo.test', id: 'd', access: 't', expira: Date.now() + 3600000 })]]);
  const localStorage = { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k), key: (n) => [...ls.keys()][n] ?? null, get length() { return ls.size; } };
  const conCuenta = await boot({ navigator: { userAgent: 'x' }, globals: { localStorage, fetch: async () => { throw new Error('sin red'); }, setTimeout: (f, ms) => (ms < 1000 ? setTimeout(f, ms) : 0) } });   // sin temporizadores largos
  await conCuenta.render('#/');
  assert.doesNotMatch(aLaVista(conCuenta.app), /ana@ejemplo/, 'con cuenta no hace falta decirlo arriba');
  assert.match(textOf(conCuenta.app), /ana@ejemplo/, 'pero sigue en Más detalles');
  const areas = findAll(app, (n) => n.className.startsWith('areacard'));
  assert.ok(areas.length >= 5);
  for (const a of areas) assert.ok(textOf(a).length <= 40, 'área en pocas palabras: ' + textOf(a));
});

test('subir_nota_mezcla_hasta_5_errores_con_preguntas_sin_contestar_y_es_el_unico_boton', async () => {
  const { A } = await boot();
  A(`filasDeTema('redaccion', 'Ortográfica').forEach((f) => A.vistos.set('redaccion|' + f.titulo, 1)); A.aprobados.add('redaccion|Ortográfica'); fijaAprobados(A.aprobados)`);
  // 3 de 10 bien: nota 3 y 7 errores vencidos.
  A(`globalThis.__pool = A.bank.filter((q) => q.area === 'redaccion' && q.tema === 'Ortográfica');
     A.state = { intentos: Object.fromEntries(__pool.slice(0, 10).map((q, i) => [q.id, { aciertos: i < 3 ? 1 : 0, errores: i < 3 ? 0 : 1, proximoRepaso: i < 3 ? null : 1, nivel: 0 }])),
       log: __pool.slice(0, 10).map((q, i) => ({ id: q.id, correcta: i < 3, ms: 1, now: i + 1 })) };
     runPractice = (qs) => { globalThis.__usadas = qs.map((q) => q.id); };
     globalThis.__paso = pasosDeTema()('redaccion', 'Ortográfica')`);
  assert.ok(A('__pool.length') >= 15, 'hay preguntas sin contestar de sobra');
  assert.equal(A('__paso.boton'), 'Subir nota');
  assert.equal(A('botonCorregir(__paso, "btn")'), null, 'un solo botón');
  A('__paso.onclick()');
  const usadas = [...A('__usadas')], contestadas = [...A('__pool.slice(0, 10).map((q) => q.id)')], falladas = contestadas.slice(3);
  assert.equal(new Set(usadas).size, 10);
  assert.equal(usadas.filter((id) => falladas.includes(id)).length, 5, 'hasta 5 errores');
  assert.equal(usadas.filter((id) => !contestadas.includes(id)).length, 5, 'el resto, sin contestar');
});

test('estudiar_queda_en_renglones_y_con_poco_texto', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  const aLaVista = (n) => (n.nodeType === 3 ? n.text : n.tag === 'details' && n.attrs.open === undefined ? '' : n.children.map(aLaVista).join(' '));
  const pantalla = () => aLaVista(findAll(app, (n) => n.tag === 'main')[0]);
  const plegado = () => findAll(app, (n) => n.tag === 'details' && n.attrs.open === undefined);
  // Seis fallos en un tema: hay errores vencidos y un tema a reforzar.
  A(`globalThis.__m = A.bank.filter((q) => q.area === 'metodologia').slice(0, 6);
     A.state = { intentos: Object.fromEntries(__m.map((q) => [q.id, { aciertos: 0, errores: 1, proximoRepaso: 1, nivel: 0 }])),
       log: __m.map((q, i) => ({ id: q.id, correcta: false, ms: 1, now: i + 1 })) }`);
  await render('#/aula');
  assert.doesNotMatch(pantalla(), /Ya vencieron|disponibles|Según tus últimas respuestas/, 'Plan sin explicaciones');
  const renglones = findAll(app, (n) => n.className.startsWith('arearow') || n.className === 'fila-liga');
  assert.ok(renglones.length >= 6, 'materias y temas a reforzar en renglones');
  for (const r of renglones) { assert.equal(r.tag, 'a', 'se toca el renglón'); assert.equal(findAll(r, (n) => n.className.startsWith('btn')).length, 0, 'sin botones dentro'); }

  await render('#/aula/aprender/matematico');
  assert.doesNotMatch(pantalla(), /Práctica: \d|Ver ruta del tema|Diagnóstico/, 'las opciones del tema llegan cerradas');
  const temario = plegado().find((d) => d.className === 'temario');
  assert.ok(findAll(temario, (n) => n.attrs['data-diagtema']).length, 'el diagnóstico está en las opciones');

  await render('#/aula/practicar/matematico');
  assert.doesNotMatch(pantalla(), /preguntas disponibles|Más opciones|Examen del tema/, 'cada tema: nombre, estado y un botón');
  for (const fila of findAll(app, (n) => n.className === 'prow')) assert.equal(fila.children.filter((c) => c.tag === 'details').length, 1, 'un solo desplegable');

  await render('#/aula/repaso');
  assert.doesNotMatch(pantalla(), /como en Anki/);
  assert.match(plegado().map(textOf).join(' '), /como en Anki/);

  await render('#/aula/mapa');
  assert.doesNotMatch(pantalla(), /Todo el temario en un árbol/);
});

test('en_celular_simulacros_pone_primero_empezar_y_los_titulos_no_estorban', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/simulacro');
  const orden = [];
  findAll(app, (n) => { if (n.tag === 'button' && textOf(n) === 'Iniciar simulacro') orden.push('empezar'); if (n.tag === 'table') orden.push('secciones'); return false; });
  assert.deepEqual(orden, ['empezar', 'secciones']);
  const plegables = findAll(app, (n) => n.tag === 'details' && n.className.includes('ayuda'));
  assert.ok(plegables.some((d) => findAll(d, (n) => n.tag === 'table').length), 'las secciones y minutos se pueden plegar');
  for (const t of [/2 preguntas de cada tema/, /150 reactivos repartidos/, /El difícil toma/, /cronometrado de un solo tema/, /Mezcla de origen/]) assert.ok(plegables.some((d) => t.test(textOf(d))), 'plegable: ' + t);
  assert.ok(!plegables.some((d) => /Llevas \d+ de \d+ partes/.test(textOf(d))), 'el avance del diagnóstico queda a la vista');

  // Las pantallas del menú de abajo no repiten su nombre en el celular.
  for (const ruta of ['#/ruta', '#/simulacro', '#/mas']) {
    await render(ruta);
    assert.match(findAll(app, (n) => n.tag === 'h1')[0].className, /titulo-nav/, ruta);
  }
  await render('#/aula');
  A("runPractice(A.bank.slice(0, 2), { titulo: 'Práctica: prueba', volver: '#/aula' })");
  await tick();
  assert.match(findAll(app, (n) => n.tag === 'h1')[0].className, /titulo-q/);
});

test('la_nota_del_tema_es_el_promedio_de_sus_subtemas', async () => {
  const { app, render, A } = await boot();
  A(`filasDeTema('redaccion', 'Ortográfica').forEach((f) => A.vistos.set('redaccion|' + f.titulo, 1)); A.aprobados.add('redaccion|Ortográfica'); fijaAprobados(A.aprobados)`);
  A(`globalThis.__sub = filasDeTema('redaccion', 'Ortográfica').map((f) => A.bank.filter((q) => q.area === 'redaccion' && q.tema === 'Ortográfica' && q.leccion === f.titulo).slice(0, 10));
     globalThis.__responde = (orden) => { const log = orden.flatMap(([k, bien]) => __sub[k].map((q, i) => ({ id: q.id, correcta: i < bien, ms: 1 }))); A.state = { intentos: {}, log: log.map((e, i) => ({ ...e, now: i + 1 })) }; };
     runPractice = (qs) => { globalThis.__usadas = qs.map((q) => q.leccion); };
     globalThis.__paso = () => pasosDeTema()('redaccion', 'Ortográfica')`);
  assert.equal(A('__sub.length'), 2);
  assert.ok(A('__sub.every((s) => s.length === 10)'));

  // Lo último contestado salió 7, pero el promedio (10 y 7) es 8: listo.
  A('__responde([[0, 10], [1, 7]])');
  assert.equal(A('notaTema("redaccion", "Ortográfica")'), 8);
  assert.equal(A('!!__paso().listo'), true);

  // Lo último contestado salió 10, pero el otro subtema va en 4: promedio 7, no está listo.
  A('__responde([[1, 4], [0, 10]])');
  assert.equal(A('notaTema("redaccion", "Ortográfica")'), 7);
  assert.equal(A('__paso().boton + " | " + __paso().texto.split(" · ")[1]'), 'Subir nota | tu nota es 7, necesitas 8');
  A('__paso().onclick()');
  assert.equal(new Set([...A('__usadas')]).size, 1, 'practica solo el subtema flojo');
  assert.equal(A('__usadas[0]'), A('__sub[1][0].leccion'));

  // La misma nota en Mi ruta y en Estadísticas.
  A('A.aviso = ""');
  for (const ruta of ['#/ruta', '#/estadisticas/temas']) {
    await render(ruta);
    const fila = findAll(app, (n) => (n.className === 'fila-tema' || n.tag === 'tr') && textOf(n).includes('Ortográfica'))[0];
    assert.equal(textOf(findAll(fila, (n) => /^nota /.test(n.className || ''))[0]), '7', ruta);
  }
});

test('la_nota_de_la_materia_es_el_promedio_de_sus_temas', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  assert.equal(A('notaMateria("redaccion").nota'), null, 'sin respuestas no hay nota');
  // Primer tema en 8, segundo en 10, tercero sin contestar: la materia va en 9, con 2 temas.
  A(`const log = rutaPlana('redaccion').slice(0, 2).flatMap((t, k) => A.bank.filter((q) => q.area === 'redaccion' && q.leccion === filasDeTema('redaccion', t)[0].titulo).slice(0, 10)
       .map((q, i) => ({ id: q.id, correcta: i < [8, 10][k], ms: 1 })));
     A.state = { intentos: {}, log: log.map((e, i) => ({ ...e, now: i + 1 })) }`);
  assert.equal(A('notaMateria("redaccion").nota + " " + notaMateria("redaccion").con'), '9 2');
  const chips = (el) => findAll(el, (n) => /^nota /.test(n.className || '')).map(textOf).join();
  await render('#/ruta');
  assert.equal(chips(findAll(app, (n) => n.className === 'ruta-tit' && textOf(n).includes('Redacción'))[0]), '9', 'Mi ruta');
  assert.match(textOf(findAll(app, (n) => n.attrs['data-area'] === 'redaccion')[0]), /nota con 2 temas/);
  await render('#/aula');
  assert.equal(chips(findAll(app, (n) => n.className.startsWith('arearow') && textOf(n).includes('Redacción'))[0]), '9', 'Plan');
  await render('#/estadisticas/temas');
  assert.equal(chips(findAll(app, (n) => n.tag === 'summary' && textOf(n).includes('Redacción indirecta'))[0]), '9', 'Estadísticas');
});

test('estadisticas_muestra_la_mejora_frente_a_los_errores', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  A(`globalThis.__r = (i, correcta, dias) => ({ id: A.bank[i].id, correcta, ms: 1, now: Date.now() - dias * 86400000 - 1000 })`);
  // Solo aciertos: no hay errores que seguir.
  A('A.state = { intentos: {}, log: [__r(3, true, 1)] }');
  await render('#/estadisticas/mejora');
  assert.doesNotMatch(textOf(app), /frente a los errores/);
  // 0: fallada hace 20 días y corregida hace 10. 1: fallada hace 20. 2: fallada hoy. 3: siempre bien (no cuenta).
  A('A.state = { intentos: {}, log: [__r(0, false, 20), __r(1, false, 20), __r(0, true, 10), __r(3, true, 5), __r(2, false, 0)] }');
  assert.equal(A('JSON.stringify(erroresPorSemana(A.state.log, Date.now()).map((s) => [s.corregidas, s.pendientes]))'), '[[0,2],[1,1],[1,2]]',
    'sin columnas en las semanas sin datos');
  await render('#/estadisticas/mejora');
  assert.match(textOf(app), /Tu mejora frente a los errores/);
  assert.match(textOf(app), /Corregiste 1 de 3 preguntas que habías fallado \(33 %\)\.\s+Hace una semana: 50 %/);
});

test('la_prediccion_dice_cuando_termina_cada_escenario', async () => {
  const { A } = await boot();
  // Los tres llegan a 100 % al examen: lo que los distingue es el día en que terminan.
  const t = textOf(A(`graficaProyeccion({ avance: { total: 10, dominados: 5 }, ritmo: 1, logrados: [Date.now() - 86400000],
    escenarios: [['conservador', 9], ['realista', 6], ['optimista', 4]].map(([nombre, d]) => ({ nombre, porSemana: 7, termina: new Date(2027, 0, d).getTime(), cubre: 1 })) }, '2027-01-16')`));
  assert.match(t, /Terminas/);
  assert.match(t, /Conservador\s+50 %\s+100 %\s+9 ene/);
  assert.match(t, /Optimista\s+50 %\s+100 %\s+4 ene/);
});

const mueve = (n, i) => findAll(n, (c) => c.tag === 'input' && c.attrs.type === 'range')[0].listeners.input[0]({ target: { value: String(i) } });
const leido = (n) => textOf(findAll(n, (c) => c.tag === 'output')[0]);

test('en_la_prediccion_se_elige_un_dia_y_dice_cuanto_llevarias', async () => {
  const { A } = await boot();
  const g = A(`(() => { const d = 86400000, n = Date.now(), examen = new Date(n + 10 * d); examen.setHours(0, 0, 0, 0);
    const r = { avance: { total: 10, dominados: 5 }, ritmo: 0.5, logrados: [n - 2 * d],
      escenarios: [0.7, 1, 1.3].map((f, i) => ({ nombre: ['conservador', 'realista', 'optimista'][i], porSemana: 0.5 * f * 7, termina: n + Math.ceil(5 / (0.5 * f)) * d, cubre: Math.min(1, (5 + 0.5 * f * 10) / 10) })) };
    const p = (x) => String(x).padStart(2, '0');
    return graficaProyeccion(r, examen.getFullYear() + '-' + p(examen.getMonth() + 1) + '-' + p(examen.getDate())); })()`);
  assert.match(leido(g), /Hoy.*50 %.*5 de 10/);
  mueve(g, 99);
  assert.match(leido(g), /100 %.*10 de 10.*entre 85 % y 100 %/);
  mueve(g, 0);
  assert.match(leido(g), /0 %.*0 de 10/);
  assert.match(textOf(g), /Día por día/);
});

test('los_puntos_de_aciertos_van_unidos_y_cada_dia_se_puede_leer', async () => {
  const { A } = await boot();
  // Sin pronóstico fiable: aun así los días van unidos con una línea.
  const g = A(`graficaAciertos({ general: { fiable: false, claro: false, porSemana: 0, recta: { n: 3, predice: () => 70 }, margen: () => 0 },
    dias: [{ x: -4, n: 10, pct: 60 }, { x: -2, n: 20, pct: 75 }, { x: 0, n: 5, pct: 80 }], hasta: 10, hayExamen: true }, '')`);
  const lienzo = findAll(g, (c) => c.className === 'lienzo')[0];
  assert.equal((lienzo.innerHTML.match(/<polyline class="real" points="([^"]+)"/)[1].split(' ')).length, 3);
  assert.match(leido(g), /80 %.*4 de 5/);
  mueve(g, 0);
  assert.match(leido(g), /60 %.*6 de 10/);
});

test('la_pestana_datos_muestra_lo_que_la_app_guarda', async () => {
  const { app, render, A } = await boot();
  A('A.state = { intentos: {}, log: [{ id: A.bank[0].id, correcta: true, ms: 30000, now: Date.now() - 1000 }] }');
  await render('#/estadisticas/datos');
  const t = textOf(app);
  for (const r of [/Lo que la app guarda/, /preguntas contestadas/, /A qué hora/, /Según la dificultad/, /Nuevas y repetidas/, /Día por día/]) assert.match(t, r);
});
