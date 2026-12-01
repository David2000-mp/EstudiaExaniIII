import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const bib = JSON.parse(fs.readFileSync(new URL('data/biblioteca.json', root), 'utf8'));

test('biblioteca_has_the_five_text_documents_with_sources', () => {
  assert.equal(bib.length, 5);
  bib.forEach((d) => { assert.ok(d.titulo && d.fuente && d.area, d.titulo); assert.ok(d.secciones.length > 0, d.titulo); });
});
test('biblioteca_sections_have_clean_nonempty_text', () => {
  for (const d of bib) for (const s of d.secciones) {
    assert.ok(s.titulo && s.texto.trim().length > 50, `${d.titulo} / ${s.titulo}`);
    assert.ok(!/\/g00\d\d/.test(s.texto), 'fuente codificada sin decodificar en ' + s.titulo);
    assert.ok(!s.texto.includes('\ufffd'), 'caracteres rotos en ' + s.titulo);
  }
});
test('formulas_images_exist', () => {
  const f = fs.readdirSync(new URL('assets/formulas/', root));
  assert.equal(f.filter((x) => x.startsWith('f1-')).length, 4);
  assert.equal(f.filter((x) => x.startsWith('f2-')).length, 17);
});
