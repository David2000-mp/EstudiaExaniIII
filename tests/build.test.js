import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inline, bundleModules } from '../build.js';

test('inline_produces_self_contained_html', () => {
  const html = inline('<html><head><!--CSS--></head><body><div id="app"></div><!--JS--></body></html>',
    { js: 'console.log(1)', css: 'body{margin:0}', json: { preguntas: [{ id: 'a' }] } });
  assert.ok(!/<script[^>]*src=/.test(html));
  assert.ok(!/<link[^>]*href=/.test(html));
  assert.ok(!/https?:/.test(html));
  assert.match(html, /window\.__DATA__=/);
  assert.match(html, /"preguntas":\[\{"id":"a"\}\]/);
});

test('inline_escapes_script_closing_in_data', () => {
  const html = inline('<!--CSS--><!--JS-->', { js: '', css: '', json: { x: '</script><b>' } });
  assert.equal((html.match(/<\/script>/g) || []).length, 1);
});

test('bundleModules_strips_import_export', () => {
  const out = bundleModules([
    "export const a = 1;\nexport function f(){ return a; }",
    "import { a, f } from './x.js';\nexport const b = f() + a;",
  ]);
  assert.ok(!/^\s*import\s/m.test(out));
  assert.ok(!/^\s*export\s/m.test(out));
  assert.equal(new Function(out + '; return b;')(), 2);
});
