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

// Tabla: la primera fila es el encabezado; anchos en píxeles.
function tabla(filas, anchos) {
  const w = anchos.reduce((a, b) => a + b, 0), alto = 28;
  let s = trazo(`M10 10h${w}v${filas.length * alto}h${-w}ZM10 ${10 + alto}h${w}`);
  filas.forEach((f, j) => { let x = 10; f.forEach((c, i) => { s += letra(x + anchos[i] / 2, 29 + j * alto, c, j ? ' font-size="14"' : ' font-size="14" font-weight="bold"'); x += anchos[i]; }); });
  return lienzoSvg(w + 20, filas.length * alto + 20, s);
}
const rectangulo = (x, y, w, hh, extra = '') => trazo(`M${x} ${y}h${w}v${hh}h${-w}Z`, extra);
const rectoEn = (x, y) => trazo(`M${x} ${y}v-14h14`);   // ángulo recto con el vértice en (x + 14, y)
const rectoIzq = (x, y) => trazo(`M${x} ${y - 14}h14v14`);   // vértice en (x, y)
const triangulo = (base, lado, hip) => trazo('M40 180H240V30Z') + rectoEn(226, 180) + letra(140, 205, base) + letra(262, 110, lado) + letra(126, 96, hip);
const cilindro = (x, y, r, hh) => trazo(`M${x - r} ${y}a${r} ${r / 4} 0 0 0 ${2 * r} 0a${r} ${r / 4} 0 0 0 ${-2 * r} 0v${hh}a${r} ${r / 4} 0 0 0 ${2 * r} 0v${-hh}`);

const FIGURAS = {
  'paep-III-03': () => lienzoSvg(340, 200, trazo('M20 160H320') + trazo('M40 160L280 60V160') + trazo('M280 60H320') + rectoEn(266, 160) + letra(302, 115, '5 m') + letra(160, 183, '12 m') + letra(145, 100, 'rampa')),
  'paep-IV-13': () => lienzoSvg(360, 260, cilindro(90, 60, 50, 80) + letra(160, 105, '10 cm') + letra(90, 42, 'r = 5 cm') +
    trazo('M220 40a50 12 0 0 0 100 0a50 12 0 0 0-100 0L270 220L320 40') + letra(338, 135, '30 cm') + letra(270, 20, 'r = 5 cm') + letra(90, 250, 'Columna A') + letra(270, 250, 'Columna B')),
  'paep-V-04': () => {
    let s = '';
    [[19, 38], [16, 8], [13, 26], [10, 5], ['?', '?']].forEach(([a, b], i) => { const x = 10 + i * 70; s += rectangulo(x, 10, 56, 80) + trazo(`M${x} 50h56`) + letra(x + 28, 37, a) + letra(x + 28, 77, b); });
    return lienzoSvg(362, 100, s);
  },
  'sim1-040': () => {
    let s = '';
    for (let f = 0; f < 3; f++) [20, 70, 180, 230, 280].forEach((x) => { s += rectangulo(x, 40 + f * 50, 40, 36, ' rx="6"'); });
    return lienzoSvg(340, 200, s + letra(65, 25, 'izquierda') + letra(250, 25, 'derecha') + letra(145, 115, 'pasillo', ' transform="rotate(-90 145 110)"'));
  },
  'sim1-109': () => tabla([['Compañía', '2001', '2002'], ['1', '103.3', '103.9'], ['2', '4.8', '5.1'], ['3', '5.9', '6.0'], ['4', '1.081', '1.9']], [110, 80, 80]),
  'sim1-115': () => tabla([['Estilo de crianza', 'Bajo (1 a 3)', 'Moderado (4 a 6)', 'Alto (más de 6)'], ['Tolerante', '10%', '70%', '20%'], ['Democrático', '60%', '20%', '20%'], ['Autoritario', '10%', '40%', '50%']], [130, 100, 130, 120]),
  'sim2-005': () => lienzoSvg(360, 220, '<rect x="10" y="10" width="340" height="190" fill="#dcfce7"/><path d="M10 80C110 60 230 150 350 110V160C230 200 110 110 10 130Z" fill="#bae6fd"/>' +
    trazo('M165 75V165M195 75V165', ' stroke-width="4"') + trazo('M180 20V200', ' stroke-dasharray="7 5"') + letra(268, 58, 'puente: 0.4 cm en la foto') + letra(268, 78, '22 m en la realidad') + letra(180, 215, 'Esquema, no es la fotografía original', ' font-size="12"')),
  'sim2-103': () => tabla([['Año', 'Amortizaciones', 'Intereses', 'Total'], ['1983', '33,507.80', '6,468.80', '39,976.60'], ['1984', '3,618.00', '7,611.10', '11,229.10'], ['1985', '4,050.10', '7,601.00', '11,651.10'],
    ['1986', '4,782.10', '6,130.80', '10,912.90'], ['1987', '6,573.50', '5,700.30', '12,273.80'], ['1988', '9,258.70', '6,353.00', '15,611.70']], [60, 130, 100, 100]),
  'sim3-069': () => {
    const mano = (grados, largo, ancho) => trazo(`M100 100L${Math.round(100 + largo * Math.sin(grados * Math.PI / 180))} ${Math.round(100 - largo * Math.cos(grados * Math.PI / 180))}`, ` stroke-width="${ancho}"`);
    let s = '<circle cx="100" cy="100" r="88" fill="none" stroke="#111827" stroke-width="2"/>';
    for (let n = 1; n <= 12; n++) s += letra(Math.round(100 + 72 * Math.sin(n * Math.PI / 6)), Math.round(105 - 72 * Math.cos(n * Math.PI / 6)), n, ' font-size="14"');
    return lienzoSvg(200, 200, s + mano(57.5, 40, 6) + mano(330, 62, 3) + punto(100, 100));
  },
  'mat-006': () => lienzoSvg(290, 215, triangulo('8', '6', '?')),
  'mat-008': () => lienzoSvg(290, 215, triangulo('8', '6', 'h') + trazo('M76 180a36 36 0 0 0-7-21') + letra(92, 172, 'θ')),
  'mae-19-1': () => lienzoSvg(260, 230, trazo('M60 190H180V30Z') + rectoEn(166, 190) + letra(120, 215, '3') + letra(200, 115, '4') + letra(100, 108, '5') + trazo('M88 190a28 28 0 0 0-11-22') + letra(100, 178, 'θ')),
  'mae-14-3': () => lienzoSvg(340, 220, trazo('M20 60H320M20 160H320') + trazo('M231 20L110 200') + letra(236, 86, '124°') + letra(168, 148, '?') + letra(10, 65, 'r') + letra(10, 165, 's')),
  'mae-16-1': () => lienzoSvg(300, 190, trazo('M30 150H210L270 40H90Z') + trazo('M90 40V150', ' stroke-dasharray="5 4"') + rectoIzq(90, 150) + letra(120, 172, '9') + letra(78, 100, '4')),
  'mae-16-2': () => lienzoSvg(300, 200, trazo('M30 150H270L230 50H86Z') + trazo('M86 50V150', ' stroke-dasharray="5 4"') + rectoIzq(86, 150) + letra(158, 38, '6') + letra(150, 175, '10') + letra(74, 105, '5')),
  'mae-18-2': () => lienzoSvg(240, 190, cilindro(100, 50, 70, 90) + trazo('M100 50H170', ' stroke-dasharray="4 3"') + letra(135, 45, 'r = 3') + letra(195, 100, 'h = 2')),
  'mae-55-1': () => lienzoSvg(400, 220, trazo('M20 180H90L50 120Z') + trazo('M160 180H370L250 0Z', ' transform="translate(0 8)"') + letra(55, 200, '5') + letra(20, 150, '7') + letra(265, 210, '15') + letra(190, 100, '?')),
  'bco-mat-20': () => {
    const ejesXY = (x) => trazo(`M${x} 20V120H${x + 110}`, ' stroke-opacity=".5"');
    return lienzoSvg(420, 150, ejesXY(15) + trazo('M20 90L105 30M35 115L120 55') + letra(70, 143, 'A') + ejesXY(155) + trazo('M160 30L260 110M160 110L260 30') + letra(210, 143, 'B') + ejesXY(295) + trazo('M300 110L400 30', ' stroke-width="5"') + letra(350, 143, 'C'));
  },
  'bco-mat-26': () => lienzoSvg(400, 210, trazo('M190 180H380') + trazo('M190 180L25 42') + trazo('M380 180L25 42', ' stroke-dasharray="6 5"') + trazo('M220 180a30 30 0 0 0-53-19') +
    letra(205, 150, '140°') + letra(285, 200, '210 km') + letra(70, 125, '190 km') + letra(215, 95, 'x') + punto(190, 180) + punto(380, 180) + punto(25, 42) + letra(190, 202, 'aeropuerto', ' font-size="13"')),
  'bco-mat-27': () => lienzoSvg(320, 230, trazo('M260 40H125') + trazo('M260 40V220') + trazo('M125 40L260 220', ' stroke-dasharray="6 5"') + trazo('M246 40v14h14') + punto(260, 40) + letra(272, 30, 'muelle') +
    letra(180, 28, 'oeste: 72 km/h') + letra(206, 228, 'sur: 96 km/h') + letra(135, 140, 'hasta 720 km')),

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
