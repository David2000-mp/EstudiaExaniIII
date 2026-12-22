// Figuras dibujadas en SVG para las preguntas que describen una («figura»). Sin archivos de imagen; el texto se conserva.
const trazo = (d, extra = '') => `<path d="${d}" fill="none" stroke="#111827" stroke-width="2"${extra}/>`;
const letra = (x, y, t, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle"${extra}>${t}</text>`;
const punto = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="#111827"/>`;
const lienzoSvg = (w, hh, cuerpo) => `<svg viewBox="0 0 ${w} ${hh}" style="max-width:${w}px" font-size="16" fill="#111827" aria-hidden="true">${cuerpo}</svg>`;

// Plano cartesiano de −8 a 6 en x y de −4 a 6 en y.
function plano(puntos) {
  const x = (v) => 20 + (v + 8) * 26, y = (v) => 20 + (6 - v) * 26;
  let s = '';
  for (let i = -8; i <= 6; i++) s += `<path d="M${x(i)} ${y(6)}V${y(-4)}" stroke="#e5e7eb"/>` + (i && i % 2 === 0 ? letra(x(i), y(0) + 16, i, ' font-size="12"') : '');
  for (let j = -4; j <= 6; j++) s += `<path d="M${x(-8)} ${y(j)}H${x(6)}" stroke="#e5e7eb"/>` + (j && j % 2 === 0 ? letra(x(0) - 10, y(j) + 4, j, ' font-size="12"') : '');
  s += trazo(`M${x(-8)} ${y(0)}H${x(6)}M${x(0)} ${y(6)}V${y(-4)}`, ' stroke-opacity=".6"') + letra(x(6) + 10, y(0) + 5, 'x') + letra(x(0), y(6) - 6, 'y');
  const p = Object.values(puntos);
  s += trazo(`M${x(Math.min(...p.map((q) => q[0])))} ${y(p[0][1])}H${x(Math.max(...p.map((q) => q[0])))}`, ' stroke-width="4"');
  for (const [n, [a, b]] of Object.entries(puntos)) s += punto(x(a), y(b)) + letra(x(a), y(b) - 10, `${n}(${a}, ${b})`.replace(/-/g, '−'), ' font-size="13"');
  return lienzoSvg(420, 300, s);
}
// Ejes isométricos: x hacia la derecha, y hacia la izquierda, z hacia arriba.
function ejes(cx, cy) {
  return trazo(`M${cx} ${cy}l150 87M${cx} ${cy}l-150 87`, ' stroke-dasharray="4 4" stroke-opacity=".5"') + letra(cx + 160, cy + 96, 'x') + letra(cx - 160, cy + 96, 'y');
}
// Cara de un dado: matriz que lleva el cuadrado 0..1 a la cara, y sus puntos.
function cara(matriz, puntos, tono) {
  return `<g transform="matrix(${matriz})"><rect width="1" height="1" fill="${tono}" stroke="#111827" stroke-width="0.02"/>${puntos.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="0.09" fill="#111827"/>`).join('')}</g>`;
}
const UNO = [[.5, .5]], TRES = [[.25, .25], [.5, .5], [.75, .75]], CINCO = [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]];

const FIGURAS = {
  'paep-III-08': () => lienzoSvg(400, 300,
    trazo('M20 40H390M20 250H390') + letra(10, 45, 'r') + letra(10, 255, 's') +
    trazo('M97 40L329 250M307 40L12 250') +   // triángulos 4-5-7 y 6-7,5-10,5 (razón 1,5)
    letra(202, 28, '7') + letra(130, 92, '4') + letra(280, 88, '5') + letra(128, 190, 'b') + letra(282, 190, '6') + letra(170, 275, 'a')),
  'paep-III-11': () => lienzoSvg(300, 220,
    trazo('M40 190L150 30L260 190Z') + trazo('M87 105l16 11M213 105l-16 11') + letra(150, 22, 'R') + letra(28, 205, 'P') + letra(272, 205, 'Q')),
  'paep-IV-07': () => lienzoSvg(320, 230,
    trazo('M40 190H280V20Z') + trazo('M262 190V172H280') + trazo('M80 190a40 40 0 0 0-7-23') +
    letra(28, 205, 'A') + letra(294, 205, 'B') + letra(146, 96, '15') + letra(98, 183, 'A', ' font-style="italic"')),
  'paep-IV-11': () => lienzoSvg(340, 260,
    trazo('M20 130L170 220L320 130L170 40Z') + trazo('M20 130H320M170 40V220', ' stroke-dasharray="6 5"') + trazo('M170 114h16v16') +
    letra(8, 135, 'A') + letra(170, 242, 'B') + letra(332, 135, 'C') + letra(170, 30, 'D') + letra(197, 116, 'r', ' font-style="italic"')),
  'bco-mat-04': () => {
    const x = (hora) => 50 + (hora - 10) * 100;
    let s = trazo(`M50 20V200H${x(13.3)}`) + letra(22, 45, 'C') + letra(25, 205, 'Base') + letra(210, 248, 'Hora') + trazo(`M50 40H${x(13.3)}`, ' stroke-dasharray="4 4" stroke-opacity=".4"');
    for (const hora of [10, 11, 12, 13]) s += trazo(`M${x(hora)} 40V200`, ' stroke-dasharray="3 4" stroke-opacity=".35"') + trazo(`M${x(hora)} 200v6`) + letra(x(hora), 224, hora + ':00', ' font-size="13"');
    [[10, 11], [11, 12], [12, 12.9]].forEach(([a, b], i) => { s += trazo(`M${x(a)} 200L${x(b)} 40`) + letra((x(a) + x(b)) / 2 - 4, 112, 'Taxi ' + (i + 1), ' font-size="13"'); });
    return lienzoSvg(400, 260, s);
  },
  'bco-mat-06': () => plano({ M: [-7, 4], P: [-6, 4], N: [-1, 4] }),
  'bco-mat-11': () => {
    let s = '';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = a + Math.PI / 4, p = (t) => `${Math.round(100 + 80 * Math.sin(t))} ${Math.round(100 - 80 * Math.cos(t))}`;
      s += `<path d="M100 100L${p(a)}A80 80 0 0 1 ${p(b)}Z" fill="${i % 2 ? '#fff' : '#111827'}" stroke="#111827"/>`;
    }
    s += '<path d="M240 100A80 80 0 0 1 400 100Z" fill="#111827"/>' + '<path d="M240 100A80 80 0 0 0 400 100Z" fill="#fff" stroke="#111827"/>' + trazo('M320 100V180M320 100L263 157M320 100L377 157');
    return lienzoSvg(420, 220, s + letra(100, 208, 'Ruleta 1') + letra(320, 208, 'Ruleta 2'));
  },
  'bco-mat-12': () => plano({ B: [-2, -2], P: [2, -2], A: [5, -2] }),
  'bco-mat-14': () => lienzoSvg(360, 260, ejes(180, 122) +
    cara('69.3,40,-69.3,40,180,42', CINCO, '#fff') +
    cara('69.3,40,0,80,110.7,82', UNO, '#eef2ff') +
    cara('69.3,-40,0,80,180,122', TRES, '#e0e7ff')),
  'bco-mat-15': () => lienzoSvg(380, 240,
    trazo('M50 30H260V190H50Z') + trazo('M260 120H340V190H260') + letra(32, 115, 'A') + letra(155, 215, 'B') + letra(300, 215, 'C') + letra(355, 160, 'x')),
  'bco-mat-19': () => lienzoSvg(340, 220,
    trazo('M70 40H300V160H70Z') + letra(185, 190, 'x + 2') + letra(35, 105, 'x − 5') + letra(185, 105, 'Área = 30 cm²')),
  'bco-mat-21': () => {
    const x = (v) => 30 + (v - 60) * 17;
    let s = trazo(`M${x(60)} 60H${x(63)}M${x(70)} 60H${x(80)}M${x(60)} 45v30M${x(80)} 45v30M${x(63)} 35H${x(70)}V85H${x(63)}ZM${x(66)} 35v50`) + trazo(`M${x(60)} 115H${x(80)}`);
    for (const v of [60, 63, 66, 70, 80]) s += trazo(`M${x(v)} 115v6`) + letra(x(v), 140, v);
    return lienzoSvg(400, 160, s + letra(200, 156, 'Edad (años)', ' font-size="13"'));
  },
  'bco-mat-23': () => {
    let s = trazo('M45 20V200H390') + letra(20, 14, 't', ' font-size="13"');
    [['Naranjas', 20], ['Limones', 70], ['Mandarinas', 35], ['Toronjas', 50]].forEach(([n, v], i) => {
      const x = 65 + i * 82;
      s += `<rect x="${x}" y="${200 - v * 2.4}" width="50" height="${v * 2.4}" fill="#6366f1"/>` + letra(x + 25, 192 - v * 2.4, v) + letra(x + 25, 220, n, ' font-size="13"');
    });
    return lienzoSvg(400, 232, s);
  },
  'bco-mat-24': () => lienzoSvg(360, 250, ejes(180, 110) + letra(180, 20, 'z') + trazo('M180 110V28', ' stroke-dasharray="4 4" stroke-opacity=".5"') +
    // hojas en el canto de x, lomo redondeado en el lado de y, tapa negra arriba
    '<path d="M180 160L284 100V118L180 178Z" fill="#fff" stroke="#111827" stroke-width="2"/>' + trazo('M180 166L284 106M180 172L284 112', ' stroke-width="1"') +
    '<path d="M180 160L76 100Q62 114 76 118L180 178Z" fill="#374151" stroke="#111827" stroke-width="2"/>' +
    '<path d="M180 40L284 100L180 160L76 100Z" fill="#111827"/>' + letra(180, 105, 'tapa negra', ' style="fill:#fff" font-size="13"') + letra(92, 160, 'lomo', ' font-size="13"')),
  'bco-mat-30': () => {
    let s = trazo('M20 10H280V190H20ZM20 40H280M150 10V190') + letra(85, 31, 'Profundidad (m)', ' font-size="13"') + letra(215, 31, 'Presión (lb/in²)', ' font-size="13"');
    [['23', '49.5'], ['6', '24.0'], ['31', '61.5'], ['11', '31.5'], ['28', '57.0']].forEach(([m, p], i) => { s += letra(85, 66 + i * 30, m) + letra(215, 66 + i * 30, p); });
    return lienzoSvg(300, 200, s);
  },
};

export const figuraSvg = (id) => (FIGURAS[id] ? FIGURAS[id]() : '');
