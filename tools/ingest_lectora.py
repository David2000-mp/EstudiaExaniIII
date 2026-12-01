"""Importa a data/preguntas.json (ids lec-NN, origen 'generada') las preguntas de COMPRENSIÓN LECTORA Sección Transversal.pdf
que tienen clave propuesta en content_lectora_preguntas.KEEP. Cada pregunta lleva su texto de lectura (contexto).
Uso: python -I tools/ingest_lectora.py <ruta al PDF>"""
import json, os, re, sys
import pymupdf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content_lectora_preguntas import KEEP

PDF = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
doc = pymupdf.open(PDF)
norm = lambda s: ' '.join(s.split())
page = lambda n: norm(doc[n - 1].get_text('text'))

# texto -> (páginas del texto, páginas con sus preguntas, números de pregunta, subárea oficial)
TEXTOS = {
    1: ([1, 2], [3], range(1, 8), 'Ámbito de estudio'),
    2: ([4, 5, 6], [7, 8], range(8, 15), 'Ámbito de estudio'),
    3: ([9, 10], [11], range(15, 22), 'Ámbito literario'),
    4: ([12, 13], [14], range(22, 29), 'Ámbito literario'),
    5: ([15, 16, 17], [18], range(29, 33), 'Ámbito de participación social'),
    6: ([19, 20], [21], range(33, 37), 'Ámbito de participación social'),
}


def passage(pages):
    t = ' '.join(page(p) for p in pages)
    t = re.sub(r'Lea el texto y responda las preguntas relacionadas\.\s*', '', t)
    return re.sub(r'^COMPRENSI.N LECTORA\s*', '', t.strip())  # encabezado de la página del PDF


def parse_questions(pages, nums):
    t = ' '.join(page(p) for p in pages)
    out, pos = {}, 0
    nums = list(nums)
    starts = []
    for n in nums:
        m = re.compile(r'(?:^|\s)%d\.\s' % n).search(t, pos)
        if not m:
            raise SystemExit(f'no se encontró la pregunta {n}')
        starts.append((n, m.start(), m.end())); pos = m.end()
    for i, (n, s, e) in enumerate(starts):
        body = t[e:(starts[i + 1][1] if i + 1 < len(starts) else len(t))].strip()
        parts = re.split(r'\s([ABC])\)\s', ' ' + body)
        # parts = [stem, 'A', textA, 'B', textB, 'C', textC]
        stem = parts[0].strip()
        ops = {parts[k]: parts[k + 1].strip() for k in range(1, len(parts) - 1, 2)}
        out[n] = (stem, ops)
    return out


def main():
    p = os.path.join(ROOT, 'data', 'preguntas.json')
    bank = [q for q in json.load(open(p, encoding='utf-8')) if not q['id'].startswith('lec-')]
    n_ok = 0
    for tx, (tpages, qpages, nums, sub) in TEXTOS.items():
        ctx = passage(tpages)
        parsed = parse_questions(qpages, nums)
        for n in nums:
            if n not in KEEP:
                continue
            _, tema, clave, dif, expl = KEEP[n]
            stem, ops = parsed[n]
            assert sorted(ops) == ['A', 'B', 'C'] and clave in ops, f'pregunta {n}: {ops.keys()}'
            bank.append(dict(id=f'lec-{n:02d}', area='lectora', subarea=sub, tema=tema, enunciado=stem, opciones=ops, clave=clave,
                             explicacion=expl, contexto=ctx,
                             fuente=f'COMPRENSIÓN LECTORA Sección Transversal.pdf, pregunta {n}, pág. {qpages[0]} · clave propuesta por Claude '
                                    '(el PDF no trae claves); no oficial',
                             origen='generada', dificultad=dif))
            n_ok += 1
    json.dump(bank, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('importadas', n_ok, 'de 36 (omitidas las ambiguas)')


main()
