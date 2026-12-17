// Regenera tests/explicaciones.pendientes.json con las preguntas que aún no tienen explicación completa. Uso: node tools/pendientes.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { explicacionCompleta } from '../tests/explicaciones.js';
const bank = JSON.parse(readFileSync(new URL('../data/preguntas.json', import.meta.url), 'utf8'));
const mal = bank.filter((q) => !explicacionCompleta(q));
writeFileSync(new URL('../tests/explicaciones.pendientes.json', import.meta.url), JSON.stringify(mal.map((q) => q.id)));
const por = {}; mal.forEach((q) => { const k = q.area; por[k] = (por[k] || 0) + 1; });
console.log('pendientes:', mal.length, por);
