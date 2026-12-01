"""Importa CENEVAL_LAB_explicaciones_didacticas.txt: añade la «profundización» (36 temas, con sus subsecciones) a las lecciones
existentes de data/lecciones.json y un documento de procedencia/referencias a data/biblioteca.json. Idempotente.
Uso: python -I tools/ingest_explicaciones.py <ruta al .txt>
Es material didáctico complementario (no oficial): así se etiqueta en cada tema."""
import json, os, re, sys

SRC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FUENTE = 'CENEVAL_LAB_explicaciones_didacticas.txt (v1.0), tema {n}: material didáctico complementario, no oficial'

# tema de la guía -> lección (clave 'area|tema')
MAPA = {
    1: 'matematico|Aritmética', 2: 'matematico|Aritmética', 3: 'matematico|Aritmética',
    4: 'matematico|Álgebra', 5: 'matematico|Álgebra', 6: 'matematico|Geometría', 7: 'matematico|Trigonometría',
    8: 'matematico|Cálculo', 9: 'matematico|Conjuntos y conteo', 10: 'matematico|Conjuntos y conteo',
    11: 'matematico|Probabilidad y estadística', 12: 'matematico|Probabilidad y estadística',
    **{n: 'metodologia|Método' for n in range(13, 20)},
    20: 'redaccion|Gramatical y semántica', 21: 'redaccion|Gramatical y semántica', 22: 'redaccion|Gramatical y semántica',
    23: 'redaccion|Ortográfica', 24: 'redaccion|Ortográfica', 25: 'redaccion|Gramatical y semántica',
    26: 'lectora|Interpretación', 27: 'lectora|Identificación de información', 28: 'lectora|Evaluación de la forma y el contenido',
    29: 'lectora|Interpretación', 30: 'lectora|Identificación de información',
    **{n: 'ingles|Redacción de reportes y ensayos' for n in range(31, 36)},
    36: 'ingles|Leer en busca de información y argumento',
}
BLOQUES = {'Errores frecuentes', 'Regla práctica', 'Lectura rápida'}  # bloques con título sin numerar


def paragraphs(lines):
    t = '\n'.join(lines).strip()
    return re.sub(r'\n{3,}', '\n\n', t)


def split_sections(body):
    secs, cur = [], None
    intro = []
    for ln in body:
        m = re.match(r'^(\d{1,2}\.\d{1,2}) (.+)$', ln)
        if m or ln.strip() in BLOQUES:
            if cur:
                secs.append(cur)
            cur = dict(titulo=(m.group(2) if m else ln.strip()), lineas=[])
            continue
        (cur['lineas'] if cur else intro).append(ln)
    if cur:
        secs.append(cur)
    out = []
    if paragraphs(intro):
        out.append(dict(titulo='Introducción', texto=paragraphs(intro)))
    out += [dict(titulo=s['titulo'], texto=paragraphs(s['lineas'])) for s in secs]
    return [s for s in out if s['texto']]


def main():
    L = open(SRC, encoding='utf-8').read().split('\n')
    tops = [i for i, l in enumerate(L) if re.match(r'^\d{1,2}\. [A-ZÁÉÍÓÚÑ“¿]', l) and l == l.upper()]
    assert len(tops) == 36, f'se esperaban 36 temas y hay {len(tops)}'
    fin_ultimo = next(i for i in range(tops[-1], len(L)) if L[i].startswith('====='))
    temas = {}
    for k, i in enumerate(tops):
        n = int(L[i].split('.')[0])
        fin = tops[k + 1] if k + 1 < len(tops) else fin_ultimo
        body = L[i + 1:fin]
        while body and (not body[-1].strip() or body[-1].startswith('=====') or re.match(r'^[IVX]+\. [A-ZÁÉÍÓÚÑ ]+$', body[-1])):
            body.pop()   # divisores y rótulos de área que preceden al siguiente tema
        temas[n] = dict(n=n, titulo=L[i].split('. ', 1)[1].capitalize().replace(' b2', ' B2'),  # los títulos vienen en mayúsculas
                        fuente=FUENTE.format(n=n), secciones=split_sections(body))
    # lecciones
    pl = os.path.join(ROOT, 'data', 'lecciones.json')
    lec = json.load(open(pl, encoding='utf-8'))
    for l in lec.values():
        l.pop('profundizacion', None)
    for n, t in temas.items():
        k = MAPA[n]
        lec.setdefault(k, {'secciones': []}).setdefault('profundizacion', []).append(t)
    json.dump(lec, open(pl, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # biblioteca: propósito, referencias y aviso final
    marcas = [i for i in range(fin_ultimo, len(L)) if L[i].startswith('=====')]
    sec = [dict(titulo='Propósito y uso', texto=paragraphs(L[4:15]), fuente='CENEVAL_LAB_explicaciones_didacticas.txt')]
    pos = [L[i + 1] for i in marcas[::2] if i + 1 < len(L)]
    af = next((i for i, l in enumerate(L) if l.strip() == 'AVISO FINAL'), None)
    for a, b, titulo in zip(marcas[1::2], marcas[2::2] + [af or len(L)], pos):
        sec.append(dict(titulo=titulo.strip().capitalize(), texto=paragraphs(L[a + 1:b]), fuente='CENEVAL_LAB_explicaciones_didacticas.txt'))
    if af:
        sec.append(dict(titulo='Aviso final', texto=paragraphs(L[af + 1:]), fuente='CENEVAL_LAB_explicaciones_didacticas.txt'))
    pb = os.path.join(ROOT, 'data', 'biblioteca.json')
    bib = [d for d in json.load(open(pb, encoding='utf-8')) if 'explicaciones didácticas' not in d['titulo'].lower()]
    bib.append(dict(titulo='Guía de explicaciones didácticas: procedencia y referencias', area='extra',
                    fuente='CENEVAL_LAB_explicaciones_didacticas.txt (material complementario, no oficial)', secciones=sec))
    json.dump(bib, open(pb, 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(temas), 'temas;', sum(len(t['secciones']) for t in temas.values()), 'secciones; biblioteca:', [s['titulo'] for s in sec])


main()
