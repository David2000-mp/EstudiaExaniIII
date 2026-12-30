import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { UNIDOS, unirSubtemas } from '../src/unidos.js';
import { subtemasVistos, UN_SOLO_EXAMEN } from '../src/mastery.js';
import { molde, variadas } from '../src/engine.js';

const rd = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8'));
const carga = () => {
  const D = { lecciones: rd('lecciones'), preguntas: rd('preguntas'), tarjetas: rd('tarjetas').concat(rd('tarjetas_imagen')), videos: rd('videos') };
  D.videos = unirSubtemas(D);
  return D;
};
const lecciones = (D) => Object.entries(D.lecciones).flatMap(([k, l]) => (l.profundizacion || []).map((p) => ({ area: k.split('|')[0], tema: k.split('|')[1], ...p })));

test('unir_no_pierde_texto_ni_deja_preguntas_tarjetas_o_videos_sin_subtema', () => {
  const antes = lecciones({ lecciones: rd('lecciones') }), D = carga(), ahora = lecciones(D);
  const secciones = (l) => l.reduce((n, p) => n + p.secciones.length, 0);
  assert.equal(ahora.length, antes.length - Object.keys(UNIDOS).length);
  assert.equal(secciones(ahora), secciones(antes));
  const hay = new Set(ahora.map((p) => p.area + '|' + p.tema + '|' + p.titulo));
  for (const x of [...D.preguntas, ...D.tarjetas, ...D.videos].filter((x) => x.antes)) assert.ok(hay.has(x.area + '|' + x.tema + '|' + (x.leccion || x.subtema)), x.id);
  for (const v of D.videos.filter((v) => v.leccion && v.area !== 'extra')) assert.ok(hay.has(v.area + '|' + v.tema + '|' + v.leccion), v.leccion);
  for (const u of Object.values(UNIDOS)) for (const t of [...u.marca, ...Object.keys(u.mueve || {})]) assert.ok(ahora.some((p) => p.titulo === t), t);
});

test('lo_que_ya_tenias_visto_sigue_visto_con_los_subtemas_unidos', () => {
  const D = carga(), viejo = (area, tema, leccion, extra) => ({ fecha: 10, tema: { area, tema, ids: [], ...(leccion ? { leccion } : {}), ...extra }, resultado: { porArea: { [area]: { aciertos: 9, total: 10 } } } });
  const vistos = (hist) => [...subtemasVistos(hist, [], D.preguntas, D.lecciones).keys()];
  assert.deepEqual(vistos([viejo('matematico', 'Aritmética', 'Exponentes y radicales')]).sort(),
    ['matematico|Potencias y leyes de exponentes', 'matematico|Radicales y exponentes fraccionarios']);
  const tema = vistos([viejo('matematico', 'Aritmética')]);
  assert.ok(tema.includes('matematico|Potencias y leyes de exponentes'), 'el examen del tema de antes también incluía exponentes');
  assert.ok(!vistos([viejo('matematico', 'Aritmética', null, { unidos: true })]).includes('matematico|Potencias y leyes de exponentes'));
  // Antes de UN_SOLO_EXAMEN bastaba 4 de 5: se cuenta con las preguntas que tenía el subtema entonces.
  const qs = D.preguntas.filter((q) => q.antes === 'Inferencia y conclusión').slice(0, 5);
  const log = qs.map((q, i) => ({ id: q.id, correcta: true, ex: true, now: UN_SOLO_EXAMEN - 100 + i }));
  assert.ok([...subtemasVistos([], log, D.preguntas, D.lecciones).keys()].includes('lectora|Información explícita, inferencias y conclusiones'));
});

test('un_examen_no_repite_el_mismo_ejercicio_mientras_haya_otros_tipos', () => {
  const D = carga();
  const flojos = lecciones(D).filter((p) => p.area === 'matematico').filter((p) => {
    const qs = D.preguntas.filter((q) => q.area === 'matematico' && q.leccion === p.titulo);
    return new Set(qs.map(molde)).size < 10;   // el examen de un subtema son 10
  });
  assert.deepEqual(flojos.map((p) => p.titulo), []);
  const q = (id, enunciado, a = '1') => ({ id, enunciado, opciones: { A: a } });
  const lista = [q(1, '¿2 + 3?'), q(2, '¿4 + 5?'), q(3, '¿Cuál es correcta?', 'haya'), q(4, '¿Cuál es correcta?', 'halla')];
  assert.deepEqual(variadas(lista).map((x) => x.id), [1, 3, 4, 2]);
  assert.deepEqual(variadas(lista, [lista[2]]).map((x) => x.id), [1, 4, 2, 3]);
});
