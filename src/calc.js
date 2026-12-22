// Calculadora científica: analiza la expresión a mano (sin eval). Trigonometría en grados.
const CALC_FUNCIONES = {
  sin: (x) => Math.sin(x * Math.PI / 180), cos: (x) => Math.cos(x * Math.PI / 180), tan: (x) => Math.tan(x * Math.PI / 180),
  asin: (x) => Math.asin(x) * 180 / Math.PI, acos: (x) => Math.acos(x) * 180 / Math.PI, atan: (x) => Math.atan(x) * 180 / Math.PI,
  ln: Math.log, log: Math.log10, '√': Math.sqrt, abs: Math.abs,
};
function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error('factorial');
  return n < 2 ? 1 : n * factorial(n - 1);
}
export function calcula(texto) {
  const limpio = String(texto).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.').replace(/\s+/g, '');
  const partes = limpio.match(/\d*\.?\d+|asin|acos|atan|sin|cos|tan|ln|log|abs|pi|π|e|√|[-+*/^()!%]/g) || [];
  if (!partes.length || partes.join('') !== limpio) throw new Error('expresión');
  let i = 0;
  const mira = () => partes[i], toma = () => partes[i++];
  const suma = () => { let v = producto(); while (mira() === '+' || mira() === '-') v = toma() === '+' ? v + producto() : v - producto(); return v; };
  const producto = () => {
    let v = signo();
    for (;;) {
      if (mira() === '*') { toma(); v *= signo(); } else if (mira() === '/') { toma(); v /= signo(); }
      else if (mira() !== undefined && !/^[-+*/^)!%]$/.test(mira())) v *= signo();   // 2π, 3(4+1), 2√9
      else return v;
    }
  };
  const signo = () => (mira() === '-' ? (toma(), -signo()) : mira() === '+' ? (toma(), signo()) : potencia());
  const potencia = () => { const v = sufijo(); return mira() === '^' ? (toma(), v ** signo()) : v; };
  const sufijo = () => { let v = base(); while (mira() === '!' || mira() === '%') v = toma() === '!' ? factorial(v) : v / 100; return v; };
  const cierra = (v) => { if (mira() === ')') toma(); else if (mira() !== undefined) throw new Error('paréntesis'); return v; };
  const base = () => {
    const p = toma();
    if (p === '(') return cierra(suma());
    if (p === 'pi' || p === 'π') return Math.PI;
    if (p === 'e') return Math.E;
    if (CALC_FUNCIONES[p]) return CALC_FUNCIONES[p](mira() === '(' ? (toma(), cierra(suma())) : potencia());
    if (p !== undefined && /\d/.test(p)) return Number(p);
    throw new Error('expresión');
  };
  const r = suma();
  if (i < partes.length || !Number.isFinite(r)) throw new Error('resultado');
  return Number(r.toPrecision(12));
}
