// Notación matemática mínima: parte un texto en trozos normales, fracciones {num, den} y exponentes {sup}.
// Solo parte lo que es claramente matemático (números, una letra o un paréntesis); «y/o», «km/h» o «entrada/salida» quedan igual.
export function partesMate(texto) {
  const re = /(?<![\p{L}\p{N}\/])(\([^()]{1,24}\)|\d+|[a-z])\/(\([^()]{1,24}\)|\d+|[a-z])(?![\p{L}\p{N}\/²³])|\^(\([^()]{1,12}\)|-?[\p{N}a-z]+)/gu;
  const sin = (t) => t.replace(/^\((.*)\)$/, '$1'), out = [];
  let i = 0;
  for (const m of String(texto).matchAll(re)) {
    if (m[1] && /^(y\/o|m\/s)$/.test(m[0])) continue;
    if (m.index > i) out.push(texto.slice(i, m.index));
    out.push(m[1] ? { num: sin(m[1]), den: sin(m[2]) } : { sup: sin(m[3]) });
    i = m.index + m[0].length;
  }
  if (i < texto.length) out.push(texto.slice(i));
  return out;
}
