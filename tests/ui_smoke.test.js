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
async function boot() {
  if (!built) { execFileSync(process.execPath, ['build.js'], { cwd: fileURLToPath(root) }); built = true; }
  const html = fs.readFileSync(new URL('index.html', root), 'utf8');
  const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
  const app = new Node_('div');
  const win = { addEventListener() {} };
  const location = { hash: '' };
  const ctx = vm.createContext({ window: win, document: { createElement: (t) => new Node_(t), getElementById: () => app },
    location, setInterval: () => 1, clearInterval() {}, setTimeout, Blob: class { constructor(p) { this.p = p; } },
    URL: { createObjectURL: () => 'blob:x' }, confirm: () => true, console, Date, JSON, Math, Promise });
  win.window = win;
  ctx.window = win;
  vm.runInContext(code, ctx);
  await tick();
  const render = async (hash) => { location.hash = hash; vm.runInContext('render()', ctx); await tick(); };
  return { app, ctx, render, A: (e) => vm.runInContext(e, ctx) };
}

test('every_route_renders_with_its_heading', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""'); // en un navegador con IndexedDB no hay aviso: ahí `null` llegaba como texto a la pantalla
  const rutas = [['#/', 'Tu preparación'], ['#/aula', 'Aula de estudio'], ['#/practica', 'Practicar'], ['#/simulacro', 'Simulacro EXANI-III'],
    ['#/errores', 'Laboratorio de errores'], ['#/anki', 'Exportar a Anki'], ['#/biblioteca', 'Biblioteca'], ['#/progreso', 'Estadísticas y respaldo'],
    ['#/aula/metodologia/' + encodeURIComponent('Método'), 'Método']];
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
  assert.ok(!/puntaje|escala/i.test(textOf(app)));
  assert.equal(A('A.state.log.length') >= 1, true);
});

test('study_check_and_anki_download_do_not_throw', async () => {
  const { app, render } = await boot();
  await render('#/aula/metodologia/' + encodeURIComponent('Método'));
  const tabs = findAll(app, (n) => n.tag === 'button' && /Comprobar/.test(textOf(n)));
  tabs[0].click(); await tick();
  assert.ok(textOf(app).includes('Comenzar comprobación'));
  await render('#/anki');
  findAll(app, (n) => n.tag === 'button' && textOf(n) === 'Descargar .txt')[0].click();
});

test('aula_lists_math_by_subject_and_lessons_show_their_sources', async () => {
  const { app, render } = await boot();
  await render('#/aula');
  const txt = textOf(app);
  assert.ok(txt.includes('Etapa 1') && txt.includes('Aritmética') && txt.includes('Probabilidad y estadística'));
  await render('#/aula/matematico/' + encodeURIComponent('Aritmética'));
  assert.ok(textOf(app).includes('Divisibilidad, MCD y mcm'));
  assert.ok(textOf(app).includes('Fuente:'), 'la lección debe citar su fuente');
  await render('#/aula/redaccion/' + encodeURIComponent('Gramatical y semántica'));
  assert.ok(textOf(app).includes('Uso del gerundio'));
  await render('#/aula/matematico/' + encodeURIComponent('Cálculo') );
  findAll(app, (n) => n.tag === 'button' && /Comprobar/.test(textOf(n)))[0].click(); await tick();
  assert.ok(textOf(app).includes('Comenzar comprobación'), 'con ≥5 preguntas la comprobación debe estar disponible');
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

test('lessons_have_a_profundizar_tab_with_the_worked_explanations_and_english_is_covered', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/aula/matematico/' + encodeURIComponent('Aritmética'));
  const tab = findAll(app, (n) => n.tag === 'button' && /Profundizar/.test(textOf(n)))[0];
  assert.ok(tab, 'debe existir la pestaña Profundizar');
  tab.click(); await tick();
  const txt = textOf(app);
  assert.ok(txt.includes('Fracciones equivalentes y simplificación') && txt.includes('Paso 1. Busca un divisor común'));
  assert.ok(/complementario/i.test(txt) && /no (es|son) (material )?oficial|no oficial/i.test(txt), 'debe indicar que es material complementario no oficial');
  await render('#/aula/ingles/' + encodeURIComponent('Redacción de reportes y ensayos'));
  const t2 = findAll(app, (n) => n.tag === 'button' && /Profundizar/.test(textOf(n)))[0];
  t2.click(); await tick();
  assert.ok(textOf(app).includes('Voz pasiva'), 'el tema de inglés debe mostrar su profundización');
  await render('#/aula');
  assert.ok(textOf(app).includes('Inglés') && textOf(app).includes('Redacción de reportes y ensayos'));
});

test('library_text_is_reflowed_so_pdf_line_breaks_do_not_look_broken', async () => {
  const { A } = await boot();
  const NL = String.fromCharCode(10);
  const r = A(`reflow(['Los antónimos son conceptos que expresan', 'ideas opuestas o contrastantes.', '', 'Segundo párrafo.', '- viñeta uno', '- viñeta dos'].join(String.fromCharCode(10)))`);
  assert.equal(r, 'Los antónimos son conceptos que expresan ideas opuestas o contrastantes.' + NL + NL + 'Segundo párrafo.' + NL + '- viñeta uno' + NL + '- viñeta dos');
});

test('aula_is_a_thematic_study_path_with_stages_numbering_next_step_and_lesson_navigation', async () => {
  const { app, render, A } = await boot();
  A('A.aviso = ""');
  await render('#/aula');
  const txt = textOf(app);
  assert.ok(/Etapa 1/.test(txt) && /Tu siguiente paso/.test(txt));
  // orden temático de Matemáticas: números → álgebra → geometría → trigonometría → datos → cálculo
  const orden = ['Aritmética', 'Álgebra', 'Geometría', 'Trigonometría', 'Conjuntos y conteo', 'Probabilidad y estadística', 'Cálculo'];
  const pos = orden.map((t) => findAll(app, (n) => n.tag === 'a' && n.className.includes('temarow') && n.attrs.href.includes('/aula/matematico/' + encodeURIComponent(t)))[0]);
  assert.ok(pos.every(Boolean), 'faltan temas de matemáticas en la ruta');
  const todos = findAll(app, (n) => n.tag === 'a' && n.className.includes('temarow') && n.attrs.href.includes('/aula/matematico/'));
  assert.deepEqual(todos.map((n) => decodeURIComponent(n.attrs.href.split('/').pop())).filter((t) => orden.includes(t)), orden);
  // Metodología y Lectura conservan su secuencia lógica
  const seq = (area) => findAll(app, (n) => n.tag === 'a' && n.className.includes('temarow') && n.attrs.href.includes('/aula/' + area + '/')).map((n) => decodeURIComponent(n.attrs.href.split('/').pop()));
  assert.deepEqual(seq('lectora'), ['Identificación de información', 'Interpretación', 'Evaluación de la forma y el contenido']);
  assert.deepEqual(seq('metodologia').slice(0, 2), ['Paradigmas de la investigación', 'Construcción del conocimiento científico']);
  // cada lección enlaza al tema siguiente de su ruta
  await render('#/aula/matematico/' + encodeURIComponent('Aritmética'));
  const sig = findAll(app, (n) => n.tag === 'a' && /Siguiente tema/.test(textOf(n)))[0];
  assert.ok(sig && /Álgebra/.test(textOf(sig)), 'la lección de Aritmética debe llevar a Álgebra');
});
