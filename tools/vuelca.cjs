// Uso: node tools/vuelca.js <filtroJS sobre q> <desde> <hasta> [maxCtx]  → imprime preguntas compactas para redactar su explicación
const b = require('../data/preguntas.json');
const pend = new Set(require('../tests/explicaciones.pendientes.json'));   // en el filtro: P(q) = sigue pendiente
const f = new Function('q', 'P', 'return ' + process.argv[2]);
const l = b.filter((q) => f(q, (x) => pend.has(x.id))).slice(+process.argv[3] || 0, +process.argv[4] || 30), mc = +process.argv[5] || 500;
for (const q of l) console.log(`\n## ${q.id} [${q.clave}] ${q.tema}${q.contexto ? '\nCTX: ' + q.contexto.replace(/\s+/g, ' ').slice(0, mc) : ''}\nQ: ${q.enunciado.replace(/\s+/g, ' ')}\n` + Object.entries(q.opciones).map(([k, v]) => `${k}) ${v}`).join(' | ') + (/^Sin explicaci/i.test(q.explicacion) ? '' : `\nEXPL ACTUAL: ${q.explicacion}`));
