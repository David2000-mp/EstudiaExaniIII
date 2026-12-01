const ORDEN_DIF = { basica: 0, intermedia: 1, avanzada: 2 };

const ankiHtml = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
// Las llaves de cloze ({{c1::..}}) se conservan porque no se tocan arriba.

const tagWord = (s) => String(s).trim().replace(/\s+/g, '_');

function tagsOf(c) {
  const fuente = c.origen === 'oficial' ? 'Fuente_guia_oficial' : 'Fuente_apuntes';
  return ['EXANI-III', c.area, c.tema, `Nivel_${c.dificultad}`, fuente, ...(c.tags || [])]
    .filter(Boolean).map(tagWord).filter((t, i, a) => a.indexOf(t) === i).join(' ');
}

// opts: {tipo:'qa'|'cloze'|'mixto', cantidad, dificultad:'basica'|'intermedia'|'avanzada'|'progresiva', incluirExplicacion}
export function toAnkiTxt(cards, opts = {}) {
  const { tipo = 'qa', cantidad, dificultad, incluirExplicacion = false } = opts;
  let sel = cards.filter((c) => (tipo === 'mixto' ? true : tipo === 'cloze' ? !!c.cloze : !c.cloze));
  if (dificultad && dificultad !== 'progresiva') sel = sel.filter((c) => c.dificultad === dificultad);
  if (dificultad === 'progresiva') sel = sel.slice().sort((a, b) => ORDEN_DIF[a.dificultad] - ORDEN_DIF[b.dificultad]);
  if (cantidad) sel = sel.slice(0, cantidad);

  const back = (c) => ankiHtml(c.reverso) + (incluirExplicacion && c.explicacion ? '<br><br>' + ankiHtml(c.explicacion) : '');
  const header = ['#separator:tab', '#html:true'];
  const body = [];
  if (tipo === 'mixto') {
    header.push('#notetype column:1', '#tags column:4');
    for (const c of sel) {
      body.push(c.cloze
        ? ['Cloze', ankiHtml(c.cloze), back(c), tagsOf(c)]
        : ['Basic', ankiHtml(c.frente), back(c), tagsOf(c)]);
    }
  } else {
    header.push(`#notetype:${tipo === 'cloze' ? 'Cloze' : 'Basic'}`, '#tags column:3');
    for (const c of sel) body.push([ankiHtml(tipo === 'cloze' ? c.cloze : c.frente), back(c), tagsOf(c)]);
  }
  return [...header, ...body.map((r) => r.join('\t'))].join('\n') + '\n';
}
