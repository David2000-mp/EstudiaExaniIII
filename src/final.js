// Examen final inteligente: cuánto necesita cada subtema, cuáles entran y con qué preguntas. Lógica pura.
import { molde, rng, shuffle } from './engine.js';
import { probabilidadSubtemas, mediana } from './ritmo.js';
import { DAY_MS } from './srs.js';

export const PESOS = { error: 0.375, historico: 0.1875, reciente: 0.1875, recurrente: 0.125, repaso: 0.125 };
const MIN_EVIDENCIA = 5, DIAS_REPASO = 30;
export const MIN_POR_TEMA = 3;   // con menos de 3 preguntas, un solo acierto aprobaría el tema
// Ejercicios nuevos que cada subtema guarda para los siguientes finales antes de dar preguntas extra: así uno pequeño no se agota en tres.
const RESERVA = 12;

// Map 'área|lección' -> { necesidad 0..1, n, aciertos y de (últimas 10), recurrentes, dias }. Sin 5 respuestas no hay entrada.
export function necesidadSubtemas({ log, bank, now }) {
  const preg = new Map(bank.map((q) => [q.id, q])), grupos = new Map();
  for (const e of [...log].sort((a, b) => a.now - b.now)) {
    const q = preg.get(e.id);
    if (!q) continue;
    const k = q.area + '|' + q.leccion;
    (grupos.get(k) || grupos.set(k, []).get(k)).push({ ...e, molde: molde(q) });
  }
  const prob = probabilidadSubtemas({ log, bank, now }), out = new Map();
  const fallo = (es) => (es.length ? es.filter((e) => !e.correcta).length / es.length : null);
  for (const [k, es] of grupos) {
    if (es.length < MIN_EVIDENCIA) continue;
    const mal = new Map();
    for (const e of es) mal.set(e.molde, (mal.get(e.molde) || 0) + (e.correcta ? 0 : 1));
    const recurrentes = [...mal.values()].filter((v) => v >= 2).length, ultimas = es.slice(-10);
    const dias = Math.max(0, now - es[es.length - 1].now) / DAY_MS, p = prob && prob.subtemas.get(k);
    const f = { error: p ? 1 - p.p : null, historico: fallo(es.slice(0, -10)), reciente: fallo(ultimas), recurrente: recurrentes / mal.size, repaso: Math.min(1, dias / DIAS_REPASO) };
    // El peso de lo que no tiene datos se reparte entre los demás.
    const hay = Object.keys(PESOS).filter((x) => f[x] !== null);
    const necesidad = hay.reduce((s, x) => s + PESOS[x] * f[x], 0) / hay.reduce((s, x) => s + PESOS[x], 0);
    out.set(k, { necesidad, n: es.length, aciertos: ultimas.filter((e) => e.correcta).length, de: ultimas.length, recurrentes, dias: Math.floor(dias) });
  }
  return out;
}

const antes = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
const lectura = (q) => (q.contexto || '').length > 200;

// usos: [{ t, final, ids }] de exámenes anteriores, terminados o no. practicadas: ids contestados. omitidos: subtemas fuera del último final.
export function armaExamenFinal({ bank, blueprint, temas, subtemas, usos = [], practicadas = new Set(), necesidad = new Map(), omitidos = new Set(), seed = 1 }) {
  const rand = rng(seed), preg = new Map(bank.map((q) => [q.id, q]));
  const enFinal = new Map(), moldeEnFinal = new Map(), vistas = new Set(practicadas), lecturas = new Set();
  const anota = (m, k, t) => { const v = m.get(k) || { veces: 0, t: 0 }; m.set(k, { veces: v.veces + 1, t: Math.max(v.t, t) }); };
  for (const u of usos) for (const id of u.ids) {
    const q = preg.get(id);
    if (!q) continue;
    if (u.final) { anota(enFinal, id, u.t); anota(moldeEnFinal, molde(q), u.t); } else vistas.add(id);
    if (lectura(q)) lecturas.add(q.contexto);
  }
  const moldesVistos = new Set([...vistas].map((id) => preg.get(id)).filter(Boolean).map(molde));
  // Primero lo nunca usado, luego ejercicios nuevos; para repetir, lo usado hace más tiempo y menos veces.
  const orden = (q) => {
    const m = molde(q), id = enFinal.get(q.id), fam = moldeEnFinal.get(m), uso = id || fam || { veces: 0, t: 0 };
    return [id ? 1 : 0, fam ? 1 : 0, vistas.has(q.id) ? 1 : 0, moldesVistos.has(m) ? 1 : 0, lecturas.has(q.contexto) ? 1 : 0, uso.t, uso.veces, rand()];
  };
  const ids = {}, cubiertos = [], fuera = [], elegidos = new Set();
  const novedad = { total: 0, nuevas: 0, variantes: 0, repetidas: 0, conocidas: 0 };
  for (const { area, n } of blueprint) {
    const grupos = new Map();
    for (const q of bank) {
      if (q.area !== area || !temas[area].includes(q.tema)) continue;
      const sub = subtemas.has(area + '|' + q.leccion), k = sub ? area + '|' + q.leccion : area + '|' + q.tema + '|';
      (grupos.get(k) || grupos.set(k, { k, sub, tema: q.tema, qs: [], toma: 0 }).get(k)).qs.push({ q, o: orden(q) });
    }
    const unidades = [...grupos.values()], subs = unidades.filter((u) => u.sub), porTema = new Map(), lista = [];
    const cupo = Math.max(4, Math.ceil(n / (subs.length || 1)) + 1);   // tope normal por subtema; los muy grandes aguantan más
    const nueva = ({ q }) => !enFinal.has(q.id) && !moldeEnFinal.has(molde(q)) && !elegidos.has(molde(q));
    for (const u of unidades) { u.qs.sort((a, b) => (antes(a.o, b.o) ? -1 : 1)); u.libres = new Set(u.qs.filter(nueva).map(({ q }) => molde(q))).size;
      u.tope = Math.max(cupo, Math.ceil(new Set(u.qs.map(({ q }) => molde(q))).size / RESERVA)); }
    const toma = (u, i = u.qs.findIndex(({ q }) => !elegidos.has(molde(q)))) => {
      if (nueva(u.qs[Math.max(0, i)])) u.libres -= 1;
      const [{ q }] = u.qs.splice(Math.max(0, i), 1), m = molde(q);
      lista.push(q.id); elegidos.add(m); u.toma += 1; porTema.set(q.tema, (porTema.get(q.tema) || 0) + 1);
      novedad.total += 1;
      if (enFinal.has(q.id)) novedad.repetidas += 1;
      else if (moldeEnFinal.has(m)) novedad.variantes += 1;
      else if (vistas.has(q.id)) novedad.conocidas += 1;
      else novedad.nuevas += 1;
    };
    const peso = (u) => (u.sub ? 1 + 2 * (necesidad.get(u.k)?.necesidad ?? 0.5) : 0.5);
    // La primera pregunta de un subtema, y las extra con reserva de sobra, van a lo que más necesitas; sin reserva, donde queden más.
    const valor = (u) => (!u.toma || u.libres > RESERVA ? [0, -peso(u) / (u.toma + 1), 0] : [1, -u.libres, u.toma]);
    for (const u of subs) if (omitidos.has(u.k) && lista.length < n) toma(u);
    if (subs.length <= n) for (const u of subs) if (!u.toma && lista.length < n) toma(u);   // si caben todos, ninguno queda fuera
    // Cada tema sale, y llega a 3 preguntas mientras le quede reserva. El tema es el de la pregunta: un subtema puede tocar varios.
    const nuevasTema = new Map();
    for (const u of unidades) for (const x of u.qs) nuevasTema.set(x.q.tema, (nuevasTema.get(x.q.tema) || new Set()).add(nueva(x) ? molde(x.q) : null));
    for (let ronda = 1; ronda <= MIN_POR_TEMA; ronda++) for (const [tema, libres] of nuevasTema) {
      if ((porTema.get(tema) || 0) >= ronda || (ronda > 1 && libres.size < RESERVA) || lista.length >= n) continue;
      let mejor = null, clave = null;
      for (const u of unidades) {
        const i = u.qs.findIndex((x) => x.q.tema === tema && !elegidos.has(molde(x.q)));
        if (i < 0) continue;
        const c = [nueva(u.qs[i]) ? 0 : 1, u.toma < u.tope ? 0 : 1, ...valor(u), rand()];
        if (!clave || antes(c, clave)) { mejor = [u, i]; clave = c; }
      }
      if (mejor) toma(...mejor);
    }
    // El resto: sin repetir, dentro del tope y, al final, lo que más se necesita.
    while (lista.length < n) {
      let mejor = null, clave = null;
      for (const u of unidades) {
        if (!u.qs.length) continue;
        const [sinReserva, a, b] = valor(u), c = [u.qs.some(nueva) ? 0 : 1, sinReserva, u.toma < u.tope ? 0 : 1, a, b, rand()];
        if (!clave || antes(c, clave)) { mejor = u; clave = c; }
      }
      if (!mejor) break;
      toma(mejor);
    }
    for (const u of subs) (u.toma ? cubiertos : fuera).push(u.k);
    if (lista.length) ids[area] = shuffle(lista, rand);
  }
  return { ids, novedad: { ...novedad, subtemas: cubiertos.length, de: cubiertos.length + fuera.length, fuera: fuera.map((k) => k.slice(k.indexOf('|') + 1)) } };
}

// Contra tu propio tiempo típico en la misma área y dificultad (con 10 respuestas o más), solo con lo anterior a este examen.
export function velocidad({ qs, resp, tiempos, log, bank, antes: corte }) {
  const preg = new Map(bank.map((q) => [q.id, q])), grupo = (q) => q.area + '|' + q.dificultad, previos = new Map();
  for (const e of log) {
    const q = preg.get(e.id);
    if (q && e.ms > 0 && e.now < corte) (previos.get(grupo(q)) || previos.set(grupo(q), []).get(grupo(q))).push(e.ms);
  }
  const out = { comparadas: 0, lentasBien: [], rapidasMal: [] };
  for (const q of qs) {
    const t = (tiempos || {})[q.id], ms = previos.get(grupo(q));
    if (!resp[q.id] || !t || !ms || ms.length < 10) continue;
    out.comparadas += 1;
    const tipico = mediana(ms), bien = resp[q.id] === q.clave;
    if (bien && t > 1.5 * tipico) out.lentasBien.push(q.id);
    if (!bien && t < 0.5 * tipico) out.rapidasMal.push(q.id);
  }
  return out;
}
