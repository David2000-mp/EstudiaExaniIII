const ORDEN_DIF = { basica: 0, intermedia: 1, avanzada: 2 };

const ankiHtml = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
// Las llaves de cloze ({{c1::..}}) se conservan porque no se tocan arriba.

const tagWord = (s) => String(s).trim().replace(/\s+/g, '_');

function tagsOf(c) {
  const ls = c.leccion || c.subtema, sub = ls && ls.length < 90 ? `Sub_${ls}` : null;
  const fuente = c.origen === 'oficial' ? 'Fuente_guia_oficial' : 'Fuente_apuntes';
  return ['EXANI-III', c.area, c.tema, `Nivel_${c.dificultad}`, fuente, c.tipo && `Tipo_${c.tipo}`, sub, ...(c.tags || [])]
    .filter(Boolean).map(tagWord).filter((t, i, a) => a.indexOf(t) === i).join(' ');
}

// opts: {tipo:'qa'|'cloze'|'mixto', cantidad, dificultad:'basica'|'intermedia'|'avanzada'|'progresiva', incluirExplicacion}
export function toAnkiTxt(cards, opts = {}) {
  const { tipo = 'qa', cantidad, dificultad, incluirExplicacion = false } = opts;
  let sel = cards.filter((c) => (tipo === 'mixto' ? true : tipo === 'cloze' ? !!c.cloze : !c.cloze));
  if (dificultad && dificultad !== 'progresiva') sel = sel.filter((c) => c.dificultad === dificultad);
  if (dificultad === 'progresiva') sel = sel.slice().sort((a, b) => ORDEN_DIF[a.dificultad] - ORDEN_DIF[b.dificultad]);
  if (cantidad) sel = sel.slice(0, cantidad);

  // Las tarjetas curadas llevan una línea de contexto (área › tema · tipo) arriba y «Por qué» / «Significado» abajo.
  const front = (c) => (c.contexto ? `<small><i>${ankiHtml(c.contexto)}</i></small><br><br>` : '') + ankiHtml(c.frente);
  const etiqueta = (c) => (c.curada ? `<b>${c.tipo === 'formula' ? 'Significado y condiciones' : 'Por qué'}:</b> ` : '');
  const back = (c) => ankiHtml(c.reverso) + (incluirExplicacion && c.explicacion ? '<br><br>' + etiqueta(c) + ankiHtml(c.explicacion) : '');
  const header = ['#separator:tab', '#html:true'];
  const body = [];
  if (tipo === 'mixto') {
    header.push('#notetype column:1', '#tags column:4');
    for (const c of sel) {
      body.push(c.cloze
        ? ['Cloze', ankiHtml(c.cloze), back(c), tagsOf(c)]
        : ['Basic', front(c), back(c), tagsOf(c)]);
    }
  } else {
    header.push(`#notetype:${tipo === 'cloze' ? 'Cloze' : 'Basic'}`, '#tags column:3');
    for (const c of sel) body.push([tipo === 'cloze' ? ankiHtml(c.cloze) : front(c), back(c), tagsOf(c)]);
  }
  return [...header, ...body.map((r) => r.join('\t'))].join('\n') + '\n';
}
