// Empaqueta src/ + data/ + imágenes en un único index.html (abre con doble clic).
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BS = String.fromCharCode(92);
const safeJson = (o) => JSON.stringify(o).replace(/</g, BS + 'u003c')
  .replace(new RegExp(String.fromCharCode(0x2028), 'g'), BS + 'u2028')
  .replace(new RegExp(String.fromCharCode(0x2029), 'g'), BS + 'u2029');

export function inline(template, { js, css, json = {}, images = {} }) {
  const data = `window.__DATA__=${safeJson(json)};window.__IMAGES__=${safeJson(images)};`;
  return template
    .replace('<!--CSS-->', () => `<style>${css}</style>`)
    .replace('<!--JS-->', () => `<script>${data}\n${js.replace(/<\/script/gi, '<' + BS + '/script')}</script>`);
}

// shortcut: quita import/export con regex y concatena; sirve para módulos simples sin nombres repetidos entre archivos.
export function bundleModules(sources) {
  return sources.map((s) => s
    .replace(/^\s*import\s[^;]*;?\s*$/gm, '')
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+/gm, '')).join('\n;\n');
}

// Orden de dependencias; los archivos que aún no existen se omiten.
export const ORDER = ['src/schema.js', 'src/mate.js', 'src/engine.js', 'src/store.js', 'src/backup.js', 'src/srs.js', 'src/sync.js',
  'src/unidos.js', 'src/mastery.js', 'src/ritmo.js', 'src/final.js', 'src/actividad.js', 'src/calidad.js', 'src/modelos.js', 'src/meta.js', 'src/calc.js', 'src/figuras.js', 'src/anki.js', 'src/ui/common.js', 'src/ui/actividad.js', 'src/ui/dashboard.js', 'src/ui/meta.js', 'src/ui/practice.js',
  'src/ui/exam.js', 'src/ui/study.js', 'src/ui/estudio.js', 'src/ui/lectura.js', 'src/ui/ruta.js', 'src/ui/anki.js', 'src/ui/library.js', 'src/ui/sync.js', 'src/ui/cuenta.js', 'src/ui/herramientas.js', 'src/ui/reportes.js', 'src/ui/sesion.js', 'src/ui/formulas.js', 'src/main.js'];

async function main() {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');
  const files = ORDER.filter((p) => fs.existsSync(path.join(root, p)));
  const json = {};
  const dataDir = path.join(root, 'data');
  for (const f of fs.existsSync(dataDir) ? fs.readdirSync(dataDir) : []) {
    if (f.endsWith('.json')) json[f.replace('.json', '')] = JSON.parse(rd(`data/${f}`));
  }
  const schemaPath = path.join(root, 'src/schema.js');
  if (fs.existsSync(schemaPath) && json.preguntas) {
    const { validateBank } = await import(pathToFileURL(schemaPath).href);
    const errs = validateBank(json.preguntas, { imageExists: (p) => fs.existsSync(path.join(root, p)) });
    if (errs.length) { console.error('Banco inválido:\n' + errs.join('\n')); process.exit(1); }
  }
  const images = {};
  for (const sub of ['assets/images', 'assets/formulas']) {
    const dir = path.join(root, sub);
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
      const ext = path.extname(f).slice(1).toLowerCase().replace('jpg', 'jpeg');
      images[`${sub}/${f}`] = `data:image/${ext};base64,` + fs.readFileSync(path.join(dir, f)).toString('base64');
    }
  }
  const html = inline(rd('src/index.template.html'), {
    js: bundleModules(files.map(rd)), css: rd('src/styles.css'), json, images });
  const version = crypto.createHash('sha1').update(html).digest('hex').slice(0, 10);   // cada build distinto = caché nueva
  fs.writeFileSync(path.join(root, 'index.html'), html.replaceAll('__BUILD__', version));   // la versión también se ve en Mi cuenta
  fs.writeFileSync(path.join(root, 'sw.js'), rd('src/sw.template.js').replaceAll("__VERSION__", version));
  if (process.argv.includes('--dist')) {          // salida mínima para publicar (Vercel): solo lo que la app necesita
    const dist = path.join(root, 'dist');
    fs.rmSync(dist, { recursive: true, force: true });
    fs.mkdirSync(path.join(dist, 'icons'), { recursive: true });
    for (const f of ['index.html', 'sw.js', 'manifest.webmanifest']) fs.copyFileSync(path.join(root, f), path.join(dist, f));
    for (const f of fs.readdirSync(path.join(root, 'icons'))) fs.copyFileSync(path.join(root, 'icons', f), path.join(dist, 'icons', f));
    fs.cpSync(path.join(root, 'mazo'), path.join(dist, 'mazo'), { recursive: true });   // imágenes del mazo, se piden al verlas
  }
  console.log(`index.html: ${(html.length / 1024).toFixed(0)} KB, ${files.length} módulos`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
