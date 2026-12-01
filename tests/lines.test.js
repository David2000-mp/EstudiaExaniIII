import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bank = JSON.parse(fs.readFileSync(new URL('../data/preguntas.json', import.meta.url), 'utf8'));
const numbered = (ctx) => [...ctx.matchAll(/^\s{0,2}(\d{1,3})  (.*)$/gm)].map((m) => [Number(m[1]), m[2]]);
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '');

test('passages_have_numbered_lines_restarting_at_each_passage', () => {
  const q = bank.find((x) => x.parte === 'I' && /procesador pentium/i.test(x.enunciado));
  assert.ok(q, 'no se encontró la pregunta del procesador Pentium');
  const lines = numbered(q.contexto);
  const pasajeB = lines.slice(lines.findIndex(([n], i) => n === 1 && i > 0));
  const get = (n) => (pasajeB.find(([k]) => k === n) || [])[1] || '';
  assert.match(get(1), /procesador Pentium/);          // «línea 1» del pasaje B
  assert.match(get(5), /causa de ese fallo/);
  assert.match(get(10), /cálculos sobre la teoría de números/);
  assert.match(get(15), /sutiles de los números/);
});

test('every_question_that_cites_line_N_and_a_word_finds_that_word_on_line_N', () => {
  let revisadas = 0;
  for (const q of bank.filter((x) => x.contexto && x.origen === 'adaptada')) {
    const m = q.enunciado.match(/l[ií]nea (\d+)[^.]*?palabra\s+[“"]?(\p{L}+)/iu) || q.enunciado.match(/line (\d+)[^.]*?word\s+[“"]?(\p{L}+)/iu);
    if (!m) continue;
    const [, n, palabra] = m;
    const hits = numbered(q.contexto).filter(([k]) => k === Number(n));
    const tol = q.id === 'paep-II-11' ? 1 : 0; // en el examen impreso esta cita difiere en una línea de nuestra cuenta; las demás son exactas
    const cerca = numbered(q.contexto).filter(([k]) => Math.abs(k - Number(n)) <= tol);
    assert.ok(cerca.some(([, t]) => norm(t).includes(norm(palabra))), `${q.id}: la línea ${n} no contiene «${palabra}»`);
    revisadas++;
  }
  assert.ok(revisadas >= 9, 'solo se verificaron ' + revisadas);
});
