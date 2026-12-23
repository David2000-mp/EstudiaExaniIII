import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rd = (p) => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const cards = rd('data/tarjetas_imagen.json'), lecciones = rd('data/lecciones.json');

test('every_image_card_points_to_a_real_lesson_and_existing_pictures', () => {
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
  for (const c of cards) {
    assert.ok(lecciones[c.area + '|' + c.tema].profundizacion.some((f) => f.titulo === c.leccion), c.id);
    const imgs = [...(c.imgF || []), ...(c.imgB || [])];
    assert.ok(imgs.length, c.id);
    for (const p of imgs) assert.ok(fs.existsSync(new URL('../' + p, import.meta.url)), c.id + ' ' + p);
    for (const [x, y, w, h] of c.tapas || []) assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 101 && y + h <= 101, c.id);
  }
});
