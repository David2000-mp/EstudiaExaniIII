// Genera docs/inventario.md: cuántas preguntas hay por área/origen y cuántas llevan imagen.
import fs from 'node:fs';
const b = JSON.parse(fs.readFileSync('data/preguntas.json', 'utf8'));
const t = JSON.parse(fs.readFileSync('data/temario.json', 'utf8'));
const cnt = (f) => b.filter(f).length;
let md = `# Inventario de preguntas\n\nGenerado por tools/inventory.js. Total: ${b.length}.\n\n| Área | Necesarias (examen) | Oficial | Adaptada | De tus materiales | Generada | Con imagen | Solo imagen* |\n|---|---|---|---|---|---|---|---|\n`;
for (const a of [...t.map((x) => [x.area, x.reactivos]), ['extra', '—']]) {
  const q = (o) => cnt((x) => x.area === a[0] && (!o || x.origen === o));
  md += `| ${a[0]} | ${a[1]} | ${q('oficial')} | ${q('adaptada')} | ${q('material')} | ${q('generada')} | ${cnt((x) => x.area === a[0] && x.imagen)} | ${cnt((x) => x.area === a[0] && /ver imagen/.test(JSON.stringify(x.opciones) + x.enunciado))} |\n`;
}
md += `\n*Solo imagen: no se pudo separar el texto; la pregunta se contesta viendo la imagen de la página original.\n`;
md += `\n## Huecos frente a 30 por área\n`;
for (const x of t) md += `- ${x.area}: ${cnt((q) => q.area === x.area)} / ${x.reactivos}\n`;
fs.writeFileSync('docs/inventario.md', md);
console.log(md);
