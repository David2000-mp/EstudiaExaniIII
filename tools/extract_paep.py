"""Extrae las preguntas del examen PAEP a data/preguntas.json (origen 'adaptada').

Uso: python -I tools/extract_paep.py <examen.pdf>

IMPORTANTE (corrige un error anterior): el PDF imprime números de pregunta sin contenido ("4.", "8."…), artefactos de la
maquetación. El Anexo 1 NO cuenta esas filas: la clave n-ésima corresponde a la n-ésima pregunta CON contenido. Por eso las
preguntas se numeran por orden de aparición real y la etiqueta impresa se conserva en `etiqueta`.
Solo reemplaza las preguntas 'paep-*'; el resto de data/preguntas.json se conserva.
Las que no se separan limpiamente quedan con `pendiente: true` y se completan en tools/content_transcripciones.py.
"""
import json, os, re, sys
import pymupdf

PDF = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
doc = pymupdf.open(PDF)

# Preguntas reales por parte (filas del Anexo 1) y orden de las partes.
PARTES = {'I': 26, 'II': 26, 'III': 20, 'IV': 20, 'V': 28, 'VI': 25, 'VII': 25}
ORDEN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']
# Tabla de claves: filas 1-20 -> 7 partes; 21-25 -> I,II,V,VI,VII; 26 -> I,II,V; 27-28 -> V.
COLS = {r: ORDEN for r in range(1, 21)}
COLS.update({r: ['I', 'II', 'V', 'VI', 'VII'] for r in range(21, 26)})
COLS[26] = ['I', 'II', 'V']
COLS[27] = ['V']
COLS[28] = ['V']


def read_key(page_idx):
    toks = doc[page_idx].get_text('text').split()
    key = {p: {} for p in ORDEN}
    pairs = [(int(toks[i]), toks[i + 1]) for i in range(len(toks) - 1)
             if toks[i].isdigit() and toks[i + 1] in 'ABCDE' and len(toks[i + 1]) == 1]
    row, i = 1, 0
    while i < len(pairs) and row <= 28:
        cols = COLS[row]
        chunk = pairs[i:i + len(cols)]
        if len(chunk) < len(cols) or any(n != row for n, _ in chunk):
            break
        for p, (_, letra) in zip(cols, chunk):
            key[p][row] = letra
        i += len(cols)
        row += 1
    return key


def find_part_pages():
    starts = {}
    for i, pg in enumerate(doc):
        t = pg.get_text('text')
        for m in re.finditer(r'Parte\s+(VIII|VII|VI|V|IV|III|II|I)\b', t):
            if m.group(1) not in starts and 'Tiempo l' in t[m.start():m.start() + 80]:
                starts[m.group(1)] = i
    return starts


NOISE = re.compile(r'^(\(\d+\)|O-PAEP|PAEP\s*\d*|PAEP|CONTIN.E EN LA P.GINA SIGUIENTE|ALTO|\*)$')


def page_lines(i):
    out, prev = [], ''
    for ln in doc[i].get_text('text').split('\n'):
        s = ln.strip()
        if not s or NOISE.match(s) or re.match(r'^Parte\s+[IVX]+$', s) or s.startswith('Tiempo l'):
            continue
        if re.fullmatch(r'\d{1,3}', s) and not re.fullmatch(r'\([A-E]\)', prev):
            prev = s
            continue
        out.append((i, s))
        prev = s
    return out


def parse_part(lines, modo=''):
    """Todas las etiquetas impresas en secuencia (sin límite). -> lista de dicts {etiqueta, enun, ops, ctx, pages, items}
    modo 'items' (parte VI): las frases numeradas 1., 2.… a ordenar pertenecen a la pregunta siguiente.
    modo 'pasajes' (parte VII): tras 2 líneas de continuación, el texto ya no es parte de la opción sino de un pasaje nuevo."""
    qs, cur, expected, carry, buf, state, pend, cont, pending_n = [], None, 1, '', [], 'between', [], 0, None
    for pg, s in lines:
        m = re.match(r'^(\d{1,2})\.\s*(.*)$', s)
        if m and int(m.group(1)) == expected:
            if cur:
                qs.append(cur)
            txt = '\n'.join(buf).strip()
            if len(txt) > 900:
                carry = txt
            elif 'Instrucciones' in txt:
                carry = ''
            cur = dict(etiqueta=expected, enun=[m.group(2)] if m.group(2) else [], ops={}, last=None, ctx=carry, pages={pg}, items=pend)
            buf, expected, state, pend = [], expected + 1, 'enun', []
            continue
        if cur is None:
            buf.append(s)
            continue
        if modo == 'items' and state in ('ops', 'between'):
            mi = re.match(r'^([1-9])\.$', s)          # el número de la frase y su texto vienen en líneas separadas
            if mi and int(mi.group(1)) != expected:
                pending_n = mi.group(1)
                continue
            if re.match(r'^[1-9]\.\s+\S', s) and int(s[0]) != expected:  # número y texto en la misma línea
                pend.append(s)
                continue
            if pending_n:
                pend.append(f'{pending_n}. {s}')
                pending_n = None
                continue
        mo = re.match(r'^\(([A-E])\)\s*(.*)$', s)
        if mo and state in ('enun', 'ops'):
            cur['ops'][mo.group(1)] = [mo.group(2)] if mo.group(2) else []
            cur['last'], state, cont = mo.group(1), 'ops', 0
            cur['pages'].add(pg)
            continue
        if modo == 'pasajes' and state == 'ops' and not s.startswith('(') and ((s[:1].isupper() and len(s) >= 40) or cont >= 4):  # empieza un pasaje nuevo
            buf.append(s)
            state = 'between'
            continue
        if state == 'ops':
            cont += 1
        if state == 'enun':
            cur['enun'].append(s)
            cur['pages'].add(pg)
        elif state == 'ops':
            if s.startswith('Instrucciones') or s.startswith('Pasaje') or s.startswith('Lea '):
                buf.append(s)
                state = 'between'
            else:
                cur['ops'][cur['last']].append(s)
                cur['pages'].add(pg)
        else:
            buf.append(s)
    if cur:
        qs.append(cur)
    return qs


clean = lambda parts: re.sub(r'\s*DET.NGASE.*$', '', ' '.join(' '.join(parts).split()))  # corta el aviso «DETÉNGASE» del final de la sección

def number_lines(ctx):
    """Numera las líneas de cada pasaje (reinicia en «Pasaje A/B» y tras el aviso de responsabilidad del autor), como en el examen
    impreso, para que las referencias «línea N» de las preguntas se puedan seguir. Se cuenta cada línea impresa; las vacías no.
    Los fragmentos sueltos (p. ej. «9-» del margen derecho) se pegan a la línea anterior. Si el bloque no trae aviso ni encabezado
    (pasajes 2 y 3 de la parte VII), todo el texto es el pasaje."""
    lines = ctx.split('\n')
    es_inicio = lambda s: re.match(r'^Pasaje [AB]$', s) or re.search(r'exclusiva de (su|cada) autor\)?\.?$', s)
    marcado = any(es_inicio(l.strip()) for l in lines)
    out, n, on = [], 0, not marcado and not any(l.startswith('Instrucciones') for l in lines)
    for ln in lines:
        s = ln.strip()
        if es_inicio(s):
            out.append(ln); n, on = 0, True
        elif on and s and re.fullmatch(r'[\d\-–*]{1,4}', s) and out:
            out[-1] += ' ' + s
        elif on and s:
            n += 1
            out.append(f'{n:>3}  {ln}')
        else:
            out.append(ln)
    return '\n'.join(out)


MAP = {  # parte -> (área, subárea, tema) aproximados; retag_paep.py los afina
    'I': ('extra', 'Vocabulario (PAEP)', 'Vocabulario'), 'II': ('extra', 'Vocabulario (PAEP)', 'Vocabulario'),
    'III': ('matematico', 'Comprensión de lo matemático', 'Práctica mixta (PAEP)'),
    'IV': ('matematico', 'Comprensión de lo matemático', 'Práctica mixta (PAEP)'),
    'V': ('extra', 'Habilidad cognitiva (PAEP)', 'Habilidad cognitiva'),
    'VI': ('redaccion', 'Estudio', 'Gramatical y semántica'),
    'VII': ('ingles', 'Comprensión lectora', 'Leer en busca de información y argumento'),
}


def main():
    from content_transcripciones import T as TRANS, ARTEFACTOS, OMITIDAS  # {(parte, etiqueta): {...}}
    starts = find_part_pages()
    key_page = next(i for i, pg in enumerate(doc) if 'PARTE VII' in pg.get_text('text'))
    key = read_key(key_page)
    new, report = [], []
    for k, name in enumerate(ORDEN):
        a = starts[name]
        b = starts[ORDEN[k + 1]] if k + 1 < len(ORDEN) else starts['VIII']
        lines = []
        for i in range(a, b):
            lines += page_lines(i)
        raw = parse_part(lines, {'VI': 'items', 'VII': 'pasajes'}.get(name, ''))
        real = [q for q in raw if (q['enun'] or q['ops']) and (name, q['etiqueta']) not in ARTEFACTOS]  # sin contenido o artefacto: no es pregunta
        blank = [q['etiqueta'] for q in raw if not (q['enun'] or q['ops']) or (name, q['etiqueta']) in ARTEFACTOS]
        if len(real) != PARTES[name]:
            report.append(f'!! Parte {name}: {len(real)} con contenido, el Anexo tiene {PARTES[name]}')
        pend = 0
        for seq, q in enumerate(real, 1):
            letra = key[name].get(seq)
            if (name, q['etiqueta']) in OMITIDAS:  # consume su clave pero no entra al banco
                continue
            ops = {l: clean(v) for l, v in q['ops'].items()}
            enun = clean(q['enun'])
            if q['items']:  # frases a ordenar (parte VI)
                enun = 'Ordene estas frases:' + chr(10) + chr(10).join(clean([x]) for x in q['items']) + chr(10) + enun
            ctx = number_lines(q['ctx']) if len(q['ctx']) > 900 else ''
            over = TRANS.get((name, q['etiqueta']))
            good = (len(ops) >= 4 and all(ops.values()) and enun and len(set(ops.values())) == len(ops))
            item = dict(id=f'paep-{name}-{seq:02d}', etiqueta=q['etiqueta'], parte=name)
            area, sub, tema = MAP[name]
            if name in ('I', 'II') and ctx:
                area, sub, tema = 'lectora', 'Ámbito de estudio', 'Interpretación'
            if over:
                enun, ops = over.get('enunciado', enun), over.get('opciones', ops)
                ctx = over.get('contexto', ctx)
                if over.get('figura'):
                    item['figura'] = over['figura']
            elif not good:
                item['pendiente'] = True
                pend += 1
            item.update(area=area, subarea=sub, tema=tema, enunciado=enun or '(pendiente de transcribir)',
                        opciones=ops if len(ops) >= 2 else {l: '(pendiente)' for l in 'ABCDE'}, clave=letra or 'A',
                        explicacion='Sin explicación en el examen original; clave tomada del Anexo 1 del examen PAEP.',
                        fuente=f'EXAMENEXANNI-III.pdf, Parte {name}, pregunta {q["etiqueta"]} del PDF (n.º {seq} del Anexo 1), '
                               f'pág. {sorted(q["pages"])[0] + 1} (mapeo aproximado al temario EXANI-III)',
                        origen='adaptada', dificultad='intermedia')
            if ctx:
                item['contexto'] = ctx
            if letra is None:
                item['sinClave'] = True
            new.append(item)
        report.append(f'Parte {name}: etiquetas {len(raw)}, en blanco {blank}, reales {len(real)}/{PARTES[name]}, pendientes {pend}')
    bank_p = os.path.join(ROOT, 'data', 'preguntas.json')
    bank = [q for q in json.load(open(bank_p, encoding='utf-8')) if not q['id'].startswith('paep-')]
    json.dump(new + bank, open(bank_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('\n'.join(report))
    print('PAEP', len(new), '| banco total', len(new) + len(bank))


if __name__ == '__main__':
    main()
