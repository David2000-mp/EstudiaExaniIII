import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abreSesion, latido, cierraSesion, masRecientes, horaRepaso } from '../src/actividad.js';
import { registroRepaso, programaTarjeta } from '../src/srs.js';
import { unirSnapshots } from '../src/sync.js';

test('una sesión solo suma el tiempo activo y ningún tramo pasa de 30 segundos', () => {
  const s = abreSesion({ id: 'a', tipo: 'practica' }, 1000);
  latido(s, 11000, true);
  latido(s, 71000, false);        // oculta o sin tocar nada
  latido(s, 3671000, true);       // el equipo se suspendió una hora
  assert.equal(s.activoMs, 40000);
  const fin = cierraSesion({ ...s, clave: 'x', cerrando: true }, 'terminada');
  assert.deepEqual([fin.ini, fin.fin, fin.estado, fin.area, 'visto' in fin, 'clave' in fin, 'cerrando' in fin], [1000, 3671000, 'terminada', null, false, false, false]);
  assert.ok(fin.activoMs <= fin.fin - fin.ini);
});

test('el registro de un repaso guarda calificación, intervalo anterior, nuevo y lapsos; la tarjeta nueva no tiene anterior', () => {
  const uno = programaTarjeta(undefined, 3, 0), dos = programaTarjeta(uno, 1, 1);
  assert.deepEqual(registroRepaso(3, undefined, uno), [3, null, 1, 0]);
  assert.deepEqual(registroRepaso(1, uno, dos), [1, 1, 0, 1]);
});

test('unir dos equipos junta repasos y sesiones sin duplicar y sin importar el orden', () => {
  const a = { repasos: { 'c1|10': [3, null, 1, 0], 'c1|20': [3, 1, 3, 0] }, actividad: { 'act-x': { ini: 1, fin: 5, activoMs: 4 } } };
  const b = { repasos: { 'c1|10': [3, null, 1, 0], 'c2|15': [1, null, 0, 1] }, actividad: { 'act-x': { ini: 1, fin: 9, activoMs: 8 }, 'act-y': { ini: 2, fin: 3, activoMs: 1 } } };
  const ab = unirSnapshots(a, b), ba = unirSnapshots(b, a);
  assert.deepEqual(Object.keys(ab.repasos).sort(), ['c1|10', 'c1|20', 'c2|15']);
  assert.equal(ab.actividad['act-x'].fin, 9);
  assert.deepEqual(ab.actividad, ba.actividad);
  assert.deepEqual(unirSnapshots(ab, b).repasos, ab.repasos);
});

test('a la nube solo suben los más recientes', () => {
  const m = { 'a|b|30': 1, 'c|10': 2, 'd|20': 3 };
  assert.deepEqual(Object.keys(masRecientes(m, 2, horaRepaso)).sort(), ['a|b|30', 'd|20']);
  assert.equal(masRecientes(m, 3, horaRepaso), m);
});
