"""Extrae las preguntas del examen PAEP a data/preguntas.json (origen 'adaptada').

Uso: python -I tools/extract_paep.py <examen.pdf>
Las preguntas que no se pueden separar limpiamente conservan la imagen de su página.
"""
import json, os, re, sys
import pymupdf

PDF = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, 'assets', 'images')
os.makedirs(IMG_DIR, exist_ok=True)
doc = pymupdf.open(PDF)

# Longitud de cada parte (derivada del Anexo 1; ver ledger) y área/tema EXANI-III asignados.
PARTES = {
    'I': dict(n=26), 'II': dict(n=26), 'III': dict(n=20), 'IV': dict(n=20),
    'V': dict(n=28), 'VI': dict(n=25), 'VII': dict(n=25),
}
ORDEN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']
# Columnas de la tabla de claves: filas 1-20 -> 7 partes; 21-25 -> I,II,V,VI,VII; 26 -> I,II,V; 27-28 -> V.
COLS = {r: ORDEN for r in range(1, 21)}
COLS.update({r: ['I', 'II', 'V', 'VI', 'VII'] for r in range(21, 26)})
COLS[26] = ['I', 'II', 'V']
COLS[27] = ['V']
COLS[28] = ['V']


def read_key(page_idx):
    txt = doc[page_idx].get_text('text')
    toks = txt.split()
    key = {p: {} for p in ORDEN}
    # Ubicar la tabla de filas: secuencias "n LETRA" consecutivas.
    pairs = [(int(toks[i]), toks[i + 1]) for i in range(len(toks) - 1)
             if toks[i].isdigit() and toks[i + 1] in 'ABCDE' and len(toks[i + 1]) == 1]
    row, idx = 1, 0
    # Los pares vienen en orden de fila; en cada fila hay len(COLS[row]) pares con el mismo número.
    i = 0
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
    out = []
    prev = ''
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


def parse_part(name, lines, limit):
    """-> lista de dicts {num, enun, ops, ctx, pages}"""
    qs, cur, expected, carry = [], None, 1, ''
    buf = []  # texto entre preguntas (instrucciones / pasajes)
    state = 'between'
    for pg, s in lines:
        m = re.match(r'^(\d{1,2})\.\s*(.*)$', s)
        if m and int(m.group(1)) == expected and expected <= limit:
            if cur:
                qs.append(cur)
            txt = '\n'.join(buf).strip()
            if len(txt) > 900:
                carry = txt          # pasaje nuevo
            elif 'Instrucciones' in txt:
                carry = ''           # sección nueva sin pasaje
            cur = dict(num=expected, enun=[m.group(2)] if m.group(2) else [], ops={}, last=None,
                       ctx=carry, pages={pg})
            buf = []
            expected += 1
            state = 'enun'
            continue
        if cur is None:
            buf.append(s)
            continue
        mo = re.match(r'^\(([A-E])\)\s*(.*)$', s)
        if mo and state in ('enun', 'ops'):
            cur['ops'][mo.group(1)] = [mo.group(2)] if mo.group(2) else []
            cur['last'] = mo.group(1)
            state = 'ops'
            cur['pages'].add(pg)
            continue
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


FIG = re.compile(r'figura|ángulo|triángulo|gráfic|círculo|circunferencia|rectángulo|diagrama|plano|Columna|cuadrado|recta|punto', re.I)


def page_png(i):
    name = f'paep-p{i + 1:02d}.png'
    path = os.path.join(IMG_DIR, name)
    if not os.path.exists(path):
        doc[i].get_pixmap(dpi=100).save(path)
    return 'assets/images/' + name


def clean(parts):
    return ' '.join(' '.join(parts).split())


MAP = {
    'I': ('extra', 'Vocabulario (PAEP)', 'Vocabulario'),
    'II': ('extra', 'Vocabulario (PAEP)', 'Vocabulario'),
    'III': ('matematico', 'Comprensión de lo matemático', 'Sentido numérico'),
    'IV': ('matematico', 'Comprensión de lo matemático', 'Sentido numérico'),
    'V': ('extra', 'Habilidad cognitiva (PAEP)', 'Habilidad cognitiva'),
    'VI': ('redaccion', 'Estudio', 'Gramatical y semántica'),
    'VII': ('ingles', 'Comprensión lectora', 'Leer en busca de información y argumento'),
}
QC_OPS = {'A': 'La cantidad de la Columna A es mayor', 'B': 'La cantidad de la Columna B es mayor',
          'C': 'Las dos cantidades son iguales', 'D': 'No se puede determinar la relación',
          'E': 'Ninguna de las anteriores'}


def main():
    starts = find_part_pages()
    key_page = next(i for i, pg in enumerate(doc) if 'PARTE VII' in pg.get_text('text'))
    key = read_key(key_page)
    bank, report = [], []
    for k, name in enumerate(ORDEN):
        a = starts[name]
        b = starts[ORDEN[k + 1]] if k + 1 < len(ORDEN) else starts['VIII']
        lines = []
        for i in range(a, b):
            lines += page_lines(i)
        qs = parse_part(name, lines, PARTES[name]['n'])
        n_ok = 0
        for q in qs:
            n = q['num']
            letra = key[name].get(n)
            ops = {l: clean(v) for l, v in q['ops'].items()}
            enun = clean(q['enun'])
            ctx = q['ctx'] if len(q['ctx']) > 900 else ''
            pages = sorted(q['pages'])
            good = (len(ops) >= 4 and all(ops.values()) and letra in ops and len(enun) > 0
                    and len(set(ops.values())) == len(ops))
            if not good:
                # figura / formato no separable: dejar imagen de la página y opciones genéricas
                ops = {l: f'Opción {l} (ver imagen)' for l in 'ABCDE'}
                if 'Columna' in ' '.join(q['enun']) or name in ('III', 'IV'):
                    ops = dict(QC_OPS) if 'Columna' in ' '.join(q['enun']) else ops
                enun = enun or f'(ver imagen: Parte {name}, pregunta {n})'
            area, sub, tema = MAP[name]
            if name in ('I', 'II') and ctx:
                area, sub, tema = 'lectora', 'Ámbito de estudio', 'Interpretación'
            needs_img = (not good) or (name in ('III', 'IV') and FIG.search(enun)) or bool(ctx and len(ctx) > 5000)
            item = dict(id=f'paep-{name}-{n:02d}', area=area, subarea=sub, tema=tema, enunciado=enun,
                        opciones=ops, clave=letra or 'A', explicacion='Sin explicación en el examen original; '
                        'clave tomada del Anexo 1 del examen PAEP.', fuente=f'EXAMENEXANNI-III.pdf, Parte {name}, '
                        f'pregunta {n}, pág. {pages[0] + 1} (mapeo aproximado al temario EXANI-III)',
                        origen='adaptada', dificultad='intermedia', parte=name)
            if ctx:
                item['contexto'] = ctx
            if needs_img:
                item['imagen'] = page_png(pages[0])
            if letra is None:
                item['sinClave'] = True
            n_ok += good
            bank.append(item)
        report.append(f'Parte {name}: {len(qs)} parseadas de {PARTES[name]["n"]} esperadas; limpias {n_ok}; claves {len(key[name])}')
    out = os.path.join(ROOT, 'data', 'preguntas.json')
    json.dump(bank, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('\n'.join(report))
    print('total', len(bank))


if __name__ == '__main__':
    main()
