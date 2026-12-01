import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const bib = JSON.parse(fs.readFileSync(new URL('data/biblioteca.json', root), 'utf8'));
const formularios = bib.find((d) => /Formularios/.test(d.titulo));

test('biblioteca_has_the_five_pdfs_plus_formularios_and_the_didactic_guide', () => {
  assert.equal(bib.length, 10); // 5 PDFs + formularios + guía didáctica + 2 del Maestro + 33 páginas transcritas
  bib.forEach((d) => { assert.ok(d.titulo && d.fuente && d.area, d.titulo); assert.ok(d.secciones.length > 0, d.titulo); });
  assert.ok(formularios, 'falta el documento de formularios transcritos');
});
test('biblioteca_sections_have_clean_nonempty_text', () => {
  for (const d of bib) for (const s of d.secciones) {
    assert.ok(s.titulo && s.texto.trim().length > 50, `${d.titulo} / ${s.titulo}`);
    assert.ok(!/\/g00\d\d/.test(s.texto), 'fuente codificada sin decodificar en ' + s.titulo);
    assert.ok(!s.texto.includes('�'), 'caracteres rotos en ' + s.titulo);
  }
});
test('formularios_are_text_with_the_key_formulas_of_the_handwritten_sheet', () => {
  const todo = formularios.secciones.map((s) => s.texto).join('\n');
  for (const f of ['c² = a² + b²', '(a ± b)² = a² ± 2ab + b²', 'm₁·m₂ = −1', 'sen θ = cateto opuesto / hipotenusa', 'A = πr²',
    '(A ∪ B)′ = A′ ∩ B′', 'a² − b² = (a + b)(a − b)', 'y″']) {
    assert.ok(todo.includes(f) || (f === '(A ∪ B)′ = A′ ∩ B′' && todo.includes('De Morgan')), 'falta: ' + f);
  }
  assert.ok(formularios.secciones.some((s) => /FORMULARIOEXANIIII\.pdf/.test(s.fuente)));
  assert.ok(formularios.secciones.some((s) => /sin los enunciados|SIN sus enunciados/i.test(s.texto)), 'debe avisar que el cuaderno no trae enunciados');
});
test('no_image_files_are_shipped_in_the_app', () => {
  for (const dir of ['assets/images/', 'assets/formulas/']) {
    const u = new URL(dir, root);
    const files = fs.existsSync(u) ? fs.readdirSync(u).filter((f) => /\.(png|jpe?g|gif)$/i.test(f)) : [];
    assert.deepEqual(files, [], dir);
  }
});
