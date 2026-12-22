import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { figuraSvg } from '../src/figuras.js';

test('every_question_that_describes_a_figure_has_a_drawing', () => {
  const bank = JSON.parse(fs.readFileSync(new URL('../data/preguntas.json', import.meta.url), 'utf8'));
  for (const q of bank.filter((x) => x.figura)) assert.match(figuraSvg(q.id), /^<svg [^]*<\/svg>$/, q.id);
  assert.ok(!/NaN|undefined/.test(bank.map((q) => figuraSvg(q.id)).join('')));
});
