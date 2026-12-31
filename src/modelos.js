// Modelos que aprenden del estudio de cada quien. Corren en la sombra: solo se muestran mientras aciertan más que «tu último promedio».
// Se reentrenan y se vuelven a examinar cada vez con lo guardado, así que no hay nada nuevo que almacenar ni sincronizar.
import { logistica } from './ritmo.js';
import { OFFICIAL_BLUEPRINT } from './engine.js';
import { limpiaDatos } from './calidad.js';

const MIN_ENTRENA = 200, MIN_EVALUA = 100, MIN_BLOQUES = 3, MAX_BLOQUES = 8;
const MEJORA = 0.01;          // debe equivocarse al menos 1 % menos que el promedio
const PROMEDIO_DE = 200;      // respuestas del «último promedio»
const VUELTAS = 200;          // shortcut: suficiente para pocas variables; subirlo si se añaden más
const UN_DIA = 86400000;

const diasEntre = (a, b) => Math.max(0, (b - a) / UN_DIA);
const rasgosSub = (q, k, h, t, previa) => {
  const ultimas = h ? h.ultimas : [], bien = ultimas.filter(Boolean).length;
  return { base: 1, ['a:' + q.area]: 1, ['s:' + k]: 1, acierto: (bien + 1) / (ultimas.length + 2) - 0.5, intentos: Math.log1p(h ? h.n : 0) / 5,
    dias: h ? Math.min(diasEntre(h.t, t), 30) / 30 : 0, antesBien: previa === true ? 1 : 0, antesMal: previa === false ? 1 : 0 };
};

// Cada respuesta solo ve lo anterior a su hora (las de un examen comparten hora y no se ven entre sí).
function recorreRespuestas(respuestas, bank, now = 0) {
  const preg = new Map(bank.map((q) => [q.id, q])), subs = new Map(), previas = new Map();
  const orden = respuestas.filter((r) => preg.has(r.id)).sort((a, b) => a.t - b.t);
  const muestras = [];
  for (let i = 0, j = 0; i < orden.length; i = j) {
    while (j < orden.length && orden[j].t === orden[i].t) j++;
    const grupo = orden.slice(i, j);
    for (const r of grupo) {
      const q = preg.get(r.id), k = q.area + '|' + q.leccion;
      muestras.push({ t: r.t, k, y: r.correcta ? 1 : 0, x: rasgosSub(q, k, subs.get(k), r.t, previas.get(r.id)),
        simple: { base: 1, semanas: (r.t - now) / (7 * UN_DIA), repetida: previas.has(r.id) ? 1 : 0, ['a:' + q.area]: 1, ['s:' + k]: 1 } });
    }
    for (const r of grupo) {
      const q = preg.get(r.id), k = q.area + '|' + q.leccion, h = subs.get(k) || { q, ultimas: [], n: 0 };
      subs.set(k, { q, t: r.t, n: h.n + 1, ultimas: [...h.ultimas, r.correcta].slice(-10) });
      previas.set(r.id, r.correcta);
    }
  }
  return { muestras, subs };
}
export const muestrasRespuestas = (respuestas, bank, now) => recorreRespuestas(respuestas, bank, now).muestras;

const rasgosTarjeta = (intervalo, lapsos, dias) => ({ base: 1, intervalo: Math.log1p(intervalo) / 5, lapsos: Math.min(lapsos, 10) / 5, dias: Math.log1p(dias) / 5 });
function recorreTarjetas(repasos) {
  const cartas = new Map(), muestras = [];
  for (const r of [...repasos].sort((a, b) => a.t - b.t)) {
    const previa = cartas.get(r.tarjeta);
    if (r.antes > 0) muestras.push({ t: r.t, y: r.calificacion > 1 ? 1 : 0, x: rasgosTarjeta(r.antes, previa ? previa.lapsos : 0, previa ? diasEntre(previa.t, r.t) : r.antes) });
    cartas.set(r.tarjeta, { t: r.t, lapsos: r.lapsos || 0, intervalo: r.despues || 0 });
  }
  return { muestras, cartas };
}

const perdida = (p, y) => { const q = Math.min(0.98, Math.max(0.02, p)); return -(y * Math.log(q) + (1 - y) * Math.log(1 - q)); };
const entrena = (muestras, de) => logistica(muestras.map((m) => ({ x: de(m), y: m.y })), 2, VUELTAS);

// Examen por tiempo: cada bloque de días se predice habiendo aprendido solo de lo anterior. muestras: ordenadas por «t».
function evaluaModelo(muestras, candidatos) {
  const dias = [];   // días que ya tienen suficiente historia antes: { desde, hasta } en posiciones de «muestras»
  for (let i = 0, j = 0; i < muestras.length; i = j) {
    const dia = new Date(muestras[i].t).toDateString();
    while (j < muestras.length && new Date(muestras[j].t).toDateString() === dia) j++;
    if (i >= MIN_ENTRENA) dias.push({ desde: i, hasta: j });
  }
  const evaluadas = dias.reduce((s, d) => s + d.hasta - d.desde, 0);
  const res = { n: muestras.length, evaluadas, faltan: Math.max(0, MIN_ENTRENA + MIN_EVALUA - muestras.length),
    faltanDias: Math.max(0, MIN_BLOQUES - dias.length), base: null, perdida: null, elegido: null };
  if (res.faltanDias || evaluadas < MIN_EVALUA) return res;

  const cuantos = Math.min(MAX_BLOQUES, dias.length), bloques = [];
  dias.forEach((d, i) => { const b = Math.floor(i * cuantos / dias.length); bloques[b] = { desde: bloques[b] ? bloques[b].desde : d.desde, hasta: d.hasta }; });
  const suman = bloques.map(({ desde, hasta }) => {
    const antes = muestras.slice(0, desde), prueba = muestras.slice(desde, hasta);
    const reciente = antes.slice(-PROMEDIO_DE), promedio = reciente.reduce((s, m) => s + m.y, 0) / reciente.length;
    const fila = { base: prueba.reduce((s, m) => s + perdida(promedio, m.y), 0) };
    for (const [nombre, de] of Object.entries(candidatos)) {
      const predice = entrena(antes, de);
      fila[nombre] = prueba.reduce((s, m) => s + perdida(predice(de(m)), m.y), 0);
    }
    return fila;
  });
  const total = (filas, k) => filas.reduce((s, f) => s + f[k], 0);
  res.base = total(suman, 'base') / evaluadas;
  for (const nombre of Object.keys(candidatos)) {
    const media = total(suman, nombre) / evaluadas, recientes = suman.slice(-2);
    // Se activa si gana en conjunto y en la mayoría de los bloques; se apaga en cuanto pierde en los dos últimos.
    const gana = media < res.base * (1 - MEJORA) && suman.filter((f) => f[nombre] < f.base).length * 3 >= suman.length * 2
      && total(recientes, nombre) < total(recientes, 'base');
    if (res.perdida === null || media < res.perdida) res.perdida = media;
    if (gana && (!res.elegido || media < res.elegido.media)) res.elegido = { nombre, media };
  }
  if (res.elegido) { res.perdida = res.elegido.media; res.elegido = res.elegido.nombre; }
  return res;
}

const CANDIDATOS = { historial: (m) => m.x, sencillo: (m) => m.simple };

export function entrenaModelos({ log, bank, repasos, now }) {
  const limpio = limpiaDatos({ log, repasos }, now);

  const { muestras, subs } = recorreRespuestas(limpio.respuestas, bank, now);
  const respuestas = evaluaModelo(muestras, CANDIDATOS);
  respuestas.activo = !!respuestas.elegido;
  respuestas.subtemas = null;
  if (respuestas.activo) {
    const predice = entrena(muestras, CANDIDATOS[respuestas.elegido]);
    respuestas.subtemas = new Map([...subs].map(([k, h]) => {
      const nueva = respuestas.elegido === 'historial' ? rasgosSub(h.q, k, h, now)
        : { base: 1, ['a:' + h.q.area]: 1, ['s:' + k]: 1 };
      return [k, { n: h.n, p: predice(nueva) }];
    }));
  }

  const cartas = recorreTarjetas(limpio.repasos);
  const tarjetas = evaluaModelo(cartas.muestras, { memoria: (m) => m.x });
  tarjetas.activo = !!tarjetas.elegido;
  tarjetas.recuerdo = null;
  if (tarjetas.activo) {
    const predice = entrena(cartas.muestras, (m) => m.x);
    const vistas = [...cartas.cartas.values()].filter((c) => c.intervalo > 0);
    if (vistas.length) tarjetas.recuerdo = vistas.reduce((s, c) => s + predice(rasgosTarjeta(c.intervalo, c.lapsos, diasEntre(c.t, now))), 0) / vistas.length;
  }
  return { respuestas, tarjetas };
}

// La primera vez que contestaste cada pregunta del banco, de la más antigua a la más nueva.
export function primerasVeces(log, bank, now) {
  const preg = new Map(bank.map((q) => [q.id, q])), vistas = new Set();
  return limpiaDatos({ log }, now).respuestas.sort((a, b) => a.t - b.t).flatMap((r) => {
    const q = preg.get(r.id);
    if (!q || vistas.has(r.id)) return [];
    vistas.add(r.id);
    return [{ id: r.id, correcta: r.correcta, ms: r.ms, now: r.t, q }];
  });
}

export const MIN_ESTIMA = 20;   // preguntas nuevas contestadas de un área para estimarla
const RECIENTES = 100, Z80 = 1.2816;

// Preguntas que dejaste en blanco, por área, en tus exámenes guardados más recientes (hasta RECIENTES por área).
// shortcut: un examen contestado a menos de la mitad se ignora, porque suele ser uno que solo abriste.
function blancosPorArea(examenes, bank, now) {
  const areaDe = new Map(bank.map((q) => [q.id, q.area])), out = new Map();
  for (const x of [...examenes].sort((a, b) => b.fecha - a.fecha)) {
    const porArea = x.resultado && x.resultado.porArea;
    if (!porArea || !x.resp || !(x.fecha <= now)) continue;
    const ids = Object.keys(x.resp).filter((id) => x.resp[id]);
    const total = Object.values(porArea).reduce((s, r) => s + r.total, 0);
    // Con una pregunta que ya no está en el banco no se sabe su área: mejor no contar ese examen que inventar blancos.
    if (ids.length * 2 < total || ids.some((id) => !areaDe.has(id))) continue;
    for (const [area, r] of Object.entries(porArea)) {
      const s = out.get(area) || { blancos: 0, total: 0 };
      if (s.total >= RECIENTES) continue;
      out.set(area, { blancos: s.blancos + Math.max(0, r.total - ids.filter((id) => areaDe.get(id) === area).length), total: s.total + r.total });
    }
  }
  return out;
}

// Aciertos que se esperan hoy en un examen con la forma del oficial. Solo cuenta la primera vez que contestaste cada pregunta:
// repetirla con la clave vista no mide lo que sabes.
export function aciertosEstimados({ log, bank, now, examenes = [] }) {
  const blancos = blancosPorArea(examenes, bank, now);
  const porArea = new Map(), subtemas = new Set();
  for (const r of primerasVeces(log, bank, now)) {
    subtemas.add(r.q.area + '|' + r.q.leccion);
    (porArea.get(r.q.area) || porArea.set(r.q.area, []).get(r.q.area)).push(r.correcta ? 1 : 0);
  }
  const filas = OFFICIAL_BLUEPRINT.map(({ area, n: de }) => {
    const todas = porArea.get(area) || [], ultimas = todas.slice(-RECIENTES), n = ultimas.length;
    const bien = ultimas.reduce((s, x) => s + x, 0), b = blancos.get(area);
    const p = (bien + 1) / (n + 2) * (b ? 1 - b.blancos / b.total : 1);   // lo que dejas en blanco no se acierta
    return { area, de, n, bien, p, esperados: n < MIN_ESTIMA ? null : de * p };
  });
  const suman = filas.filter((f) => f.area !== 'ingles'), faltan = suman.filter((f) => f.esperados === null).map((f) => ({ area: f.area, faltan: MIN_ESTIMA - f.n }));
  const de = suman.reduce((s, f) => s + f.de, 0);
  const sinVer = new Set(bank.filter((q) => filas.some((f) => f.area === q.area)).map((q) => q.area + '|' + q.leccion).filter((k) => !subtemas.has(k))).size;
  // De 0 a 10, con las áreas que ya tienen datos («conDatos» de ellas). No es la escala de Ceneval.
  const listas = suman.filter((f) => f.esperados !== null);
  const calificacion = listas.length ? listas.reduce((s, f) => s + f.p, 0) / listas.length * 10 : null;
  const enBlanco = suman.map((f) => blancos.get(f.area)).filter(Boolean)
    .reduce((s, b) => ({ blancos: s.blancos + b.blancos, total: s.total + b.total }), { blancos: 0, total: 0 });
  const base = { areas: filas, faltan, de, sinVer, blancos: enBlanco, calificacion, conDatos: listas.length, deAreas: suman.length };
  if (faltan.length) return { ...base, esperados: null, bajo: null, alto: null };
  const esperados = suman.reduce((s, f) => s + f.esperados, 0);
  // Margen de 8 de cada 10: la suerte de qué preguntas salen más lo poco que se sabe con pocas respuestas.
  const margen = Z80 * Math.sqrt(suman.reduce((s, f) => s + f.p * (1 - f.p) * (f.de + f.de * f.de / (f.n + 2)), 0));
  return { ...base, esperados, bajo: Math.max(0, esperados - margen), alto: Math.min(de, esperados + margen) };
}
