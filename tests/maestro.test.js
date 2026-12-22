import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const rd = (n) => JSON.parse(fs.readFileSync(new URL(`data/${n}.json`, root), 'utf8'));
const L = rd('lecciones'), cards = rd('tarjetas'), bib = rd('biblioteca'), bank = rd('preguntas');
const mae = Object.entries(L).flatMap(([k, l]) => (l.profundizacion || []).filter((p) => p.fuente.includes('MAESTRO_EXANI_III.sqlite')).map((p) => ({ k, ...p })));

test('the_64_topics_of_the_maestro_are_in_the_deep_dive_tab_with_their_parts', () => {
  assert.equal(mae.length, 64);
  for (const p of mae) {
    const t = p.secciones.map((s) => s.titulo);
    const tiene = (x) => t.some((n) => n === x || n.endsWith(': ' + x));  // las lecciones fusionadas con la guía llevan el prefijo «Para practicar (Maestro): »
    assert.ok(tiene('Explicación') && tiene('Paso a paso') && tiene('Ejemplos resueltos') && tiene('Ejercicios con respuesta'), p.titulo);
    assert.ok(!JSON.stringify(p).includes('\ufffd'), p.titulo);
  }
  assert.ok(mae.some((p) => p.k === 'matematico|Cálculo' && /complementario/.test(p.fuente)), 'el cálculo debe avisar que es complementario');
  assert.ok(mae.some((p) => p.k === 'matematico|Aritmética' && p.titulo.startsWith('Porcentajes')));
});
test('maestro_examples_and_exercises_become_cards_labeled_generated', () => {
  const m = cards.filter((c) => c.id.startsWith('card-mae-'));
  assert.equal(m.length, 115 + 136);
  m.forEach((c) => { assert.equal(c.origen, 'generada'); assert.ok(c.frente && c.reverso, c.id); assert.ok(L[`${c.area}|${c.tema}`], c.id + ' sin lección'); });
});
test('formulas_sources_structure_and_warnings_are_in_the_library', () => {
  const f = bib.find((d) => /Fórmulas verificadas/.test(d.titulo)), e = bib.find((d) => /Estructura vigente/.test(d.titulo));
  const txt = f.secciones.map((s) => s.texto).join('\n');
  assert.equal((txt.match(/Verificación:/g) || []).length, 90);
  assert.ok(txt.includes('a/b ± c/d = (ad ± bc)/(bd)') && txt.includes('openstax.org'));
  const et = e.secciones.map((s) => s.texto).join('\n');
  assert.ok(et.includes('150') && et.includes('162 preguntas') && /varianza/i.test(et) && et.includes('https://ceneval.edu.mx'));
});
test('paa_questions_are_labeled_material_have_keys_and_checked_answers', () => {
  const paa = bank.filter((q) => q.id.startsWith('paa-'));
  assert.ok(paa.length >= 20, 'hay ' + paa.length);
  paa.forEach((q) => { assert.equal(q.origen, 'material'); assert.deepEqual(Object.keys(q.opciones), ['A', 'B', 'C', 'D', 'E']); assert.ok(q.opciones[q.clave], q.id); });
  const k = (id) => paa.find((q) => q.id === id)?.clave;
  // comprobadas a mano: 15 % de descuento (3060/0.85 = 3600), área +38 %, MCD(75,175) = 25, la unión de conjuntos (14+30-40 = 4) y el promedio faltante (120-100 = 20)
  assert.deepEqual(['paa-020', 'paa-017', 'paa-024', 'paa-031', 'paa-076'].map(k), ['C', 'D', 'D', 'B', 'D']);
  assert.ok(!paa.some((q) => /[√∑∫]/.test(q.enunciado + Object.values(q.opciones).join(' '))), 'sin símbolos perdidos');
});

test('the_39_image_only_pages_are_transcribed_to_text_in_the_library', () => {
  const d = bib.find((x) => /solo imagen/.test(x.titulo));
  assert.equal(d.secciones.length, 39);
  for (const n of [15, 26, 42, 89, 90, 141, 20, 22, 23, 30, 31, 33, 35, 36, 37, 39, 41, 43, 48, 53, 63, 64, 65, 66, 71, 72, 73, 74, 75, 76, 77, 78, 79, 82, 86, 87, 88, 152, 154]) {
    assert.ok(d.secciones.some((s) => s.titulo.startsWith(`Pág. ${n} `)), 'falta la página ' + n);
  }
  const t = d.secciones.map((s) => s.texto).join('\n');
  // valores comprobados contra la cuenta: P(10,4)=5040, C(11,5)=462, C(8,3)·C(4,2)+C(8,4)·C(4,1)+C(8,5)=672, 4.07/8=0.508
  for (const f of ['P(10,4) = 5040', 'C(11,5) = 462', '= 672', '4.07/8 = 0.508', '16ab·∛a', 'Redundancia']) assert.ok(t.includes(f), f);
  assert.ok(!t.includes('\ufffd'));
});

test('questions_are_tagged_by_lesson_and_every_tag_points_to_an_existing_lesson', () => {
  const titulos = new Set(Object.values(L).flatMap((l) => (l.profundizacion || []).map((p) => p.titulo)));
  const tag = bank.filter((q) => q.leccion);
  assert.ok(tag.length > 450, 'hay ' + tag.length);
  tag.forEach((q) => assert.ok(titulos.has(q.leccion), `${q.id}: «${q.leccion}» no es una lección`));
  const met = bank.filter((q) => q.area === 'metodologia');
  assert.ok(met.filter((q) => q.leccion).length / met.length > 0.95, 'casi toda Metodología debe quedar etiquetada');
  const por = (t) => tag.filter((q) => q.leccion === t).length;
  for (const p of mae.filter((x) => x.k.startsWith('metodologia|'))) assert.ok(por(p.titulo) >= 2, `Metodología: «${p.titulo}» sin preguntas`);
  // comprobadas a mano: porcentajes, sistemas, trigonometría y muestreo
  const de = (id) => bank.find((q) => q.id === id).leccion;
  assert.match(de('sim3-035'), /Porcentajes/); assert.match(de('mat-004'), /Sistemas/); assert.match(de('mat-009'), /Seno, coseno/);
});

test('maestro_exercises_became_multiple_choice_questions_with_the_maestro_answer_and_procedure', () => {
  const mq = bank.filter((q) => q.id.startsWith('mae-'));
  assert.equal(mq.length, 136);
  const titulos = new Set(mae.map((p) => p.titulo));
  for (const q of mq) {
    assert.equal(q.origen, 'generada');
    assert.deepEqual(Object.keys(q.opciones), ['A', 'B', 'C', 'D']);
    assert.equal(new Set(Object.values(q.opciones)).size, 4, q.id + ': opciones repetidas');
    assert.ok(q.opciones[q.clave] && q.explicacion.length >= 4 && titulos.has(q.leccion), q.id);
  }
  const por = (l) => mq.filter((q) => q.clave === l).length;
  ['A', 'B', 'C', 'D'].forEach((l) => assert.ok(por(l) >= 25 && por(l) <= 45, `letra ${l}: ${por(l)}`));
  // respuesta del Maestro tal cual y procedimiento como explicación
  const q = mq.find((x) => x.id === 'mae-04-1');
  assert.equal(q.opciones[q.clave], '$680'); assert.match(q.explicacion, /800 × 0\.85 = \$680/);
  assert.ok(mq.filter((x) => /Cálculo/.test(x.tema)).every((x) => /complementario/i.test(x.subarea)), 'el cálculo queda fuera de la mezcla del simulacro');
  // ya hay preguntas en lecciones que antes tenían 0
  const n = (t) => bank.filter((x) => x.leccion === t).length;
  for (const t of ['Potencias y leyes de exponentes', 'Productos notables y factorización', 'Varianza y desviación estándar', 'Probabilidad condicional e independencia', 'Desigualdades e intervalos']) assert.ok(n(t) >= 2, t);
});

test('handwritten_explanations_cover_math_and_metodologia_and_match_the_key', () => {
  const man = bank.filter((q) => q.explicacion_manual);
  assert.ok(man.length >= 280, 'hay ' + man.length);
  man.forEach((q) => { assert.ok(q.explicacion.length > 30 && !/^Sin explicación/.test(q.explicacion), q.id); });
  const ex = (id) => bank.find((q) => q.id === id).explicacion;
  // cuentas comprobadas: 3 060 ÷ 0.85, 1 340 ÷ 1.35, C(8,2), 61 790.20 ÷ 6
  assert.match(ex('paa-020'), /3 600/); assert.match(ex('sim1-006'), /992\.59/); assert.match(ex('paa-094'), /= 28/); assert.match(ex('sim2-103'), /10 298\.37/);
  // las que no se pudieron justificar siguen sin explicación (no se inventan)
  assert.match(bank.find((q) => q.id === 'paep-III-08').explicacion, /^Sin explicación/);
  const sin = bank.filter((q) => /^Sin explicación/.test(q.explicacion)).length;
  assert.ok(sin < 310, 'quedan ' + sin);
  assert.ok(!bank.some((q) => q.id === 'sim4-031'), 'se quitó la pregunta cuya clave enseña un error de español');
});

test('every_paa_key_matches_the_answer_table_of_the_pdf', () => {
  // tabla «Respuestas» de EXAMENLOGICOMATEMATICASEXANIIII.pdf, reactivos 1 a 100
  const tabla = 'DEDECBCDEDEDBDEEDBECCCEDEEAACDBCBCAEBCECCDBEECDBEACDCABCDCADBCDEDCDDACCDDBCDBDABBEDCCAEAECCADAEBCEAE';
  const paa = bank.filter((q) => q.id.startsWith('paa-'));
  assert.equal(paa.length, 94);
  paa.forEach((q) => assert.equal(q.clave, tabla[+q.id.slice(4) - 1], q.id));
  // 37 y 45 traen la clave mal en el PDF; 48, 50, 59 y 98 dependen del dibujo
  [37, 45, 48, 50, 59, 98].forEach((n) => assert.ok(!paa.some((q) => +q.id.slice(4) === n), 'paa ' + n));
});
