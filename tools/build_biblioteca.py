"""Genera data/biblioteca.json con la teoría de los PDFs, partida en secciones por rangos de páginas.
Uso: python -I tools/build_biblioteca.py <carpeta MASEXAMENES>
"""
import json, os, re, sys
import pymupdf
import pypdf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_formularios as FORM

SRC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def pages_mupdf(name):
    d = pymupdf.open(os.path.join(SRC, name))
    return [p.get_text('text') for p in d]


def pages_decoded(name):
    # CONSEJOS usa una fuente con glifos /gNNNN (NNNN = código decimal del carácter).
    r = pypdf.PdfReader(os.path.join(SRC, name))
    out = []
    for p in r.pages:
        try:
            t = p.extract_text() or ''
        except Exception:
            t = ''
        out.append(re.sub(r'/g(\d{4})', lambda m: chr(int(m.group(1))), t))
    return out


def clean(t):
    t = re.sub(r'-{5,}.*?(Página\s*\d+)', '', t)  # encabezado repetido de la guía de lógica
    t = t.replace('�', '')
    return re.sub(r'\n{3,}', '\n\n', re.sub(r'[ \t]+', ' ', t)).strip()


def section(pages, titulo, a, b):
    return dict(titulo=f'{titulo} (págs. {a}-{b})', texto=clean('\n\n'.join(pages[a - 1:b])))


def chunks(pages, prefijo, n):
    return [section(pages, prefijo, a, min(a + n - 1, len(pages))) for a in range(1, len(pages) + 1, n)]


def keep(secs):
    return [s for s in secs if len(s['texto']) > 50]


def main():
    teoria = pages_mupdf('EXPLICACIONEEJEMPLOS TEMASEXANIIII.pdf')
    t = lambda titulo, a, b: section(teoria, titulo, a, b)
    secs_teoria = keep([
        t('Razonamiento verbal: antónimos', 1, 2), t('Razonamiento verbal: completar oraciones', 3, 5),
        t('Razonamiento verbal: analogías', 6, 8), t('Razonamiento verbal: comprensión de textos', 9, 12),
        t('Cuantitativo: conjuntos', 13, 17), t('Cuantitativo: radicales', 18, 20),
        t('Cuantitativo: sistemas de ecuaciones lineales', 21, 23), t('Cuantitativo: polinomios', 24, 25),
        t('Cuantitativo: pendiente, perímetro y probabilidad', 26, 33), t('Redacción: de la oración al párrafo', 34, 66),
        t('Redacción: léxico (homófonos y parónimos)', 67, 69), t('Redacción: composición', 70, 70),
    ] + [t(f'Inglés {k // 12 + 1}', a, min(a + 11, len(teoria))) for k, a in enumerate(range(71, len(teoria) + 1, 12))])
    docs = [
        dict(titulo='Teoría y ejemplos (verbal, cuantitativo, redacción, inglés)', area='extra',
             fuente='EXPLICACIONEEJEMPLOS TEMASEXANIIII.pdf (material PAEP)', secciones=secs_teoria),
        dict(titulo='Metodología de la investigación: apuntes 1', area='metodologia', fuente='investgacion1.pdf',
             secciones=keep(chunks(pages_mupdf('investgacion1.pdf'), 'Apuntes 1', 4))),
        dict(titulo='Metodología de la investigación: apuntes 2', area='metodologia', fuente='investigacion2.pdf',
             secciones=keep(chunks(pages_mupdf('investigacion2.pdf'), 'Apuntes 2', 5))),
        dict(titulo='Taller de consejos y resumen de matemáticas', area='matematico', fuente='CONSEJOSEXANIIII.pdf',
             secciones=keep(chunks(pages_decoded('CONSEJOSEXANIIII.pdf'), 'Taller', 6))),
        dict(titulo='Guía de razonamiento lógico', area='extra', fuente='logicomatematics.pdf (Grupo CNVL)',
             secciones=keep(chunks(pages_mupdf('logicomatematics.pdf'), 'Lógica', 5))),
    ]
    docs.append(dict(titulo='Formularios (transcritos a texto)', area='matematico',
                     fuente='FORMULARIOEXANIIII.pdf y FORMUALRIO2.pdf (manuscritos; ya no se muestran como imagen)',
                     secciones=[dict(titulo=t, texto=x, fuente=f) for t, x, f in FORM.SECCIONES]))
    pb = os.path.join(ROOT, 'data', 'biblioteca.json')
    if os.path.exists(pb):  # conserva el documento de la guía didáctica (lo genera ingest_explicaciones.py)
        docs += [d for d in json.load(open(pb, encoding='utf-8')) if re.search('explicaciones didácticas|(maestro)|solo imagen', d['titulo'].lower())]
    json.dump(docs, open(pb, 'w', encoding='utf-8'), ensure_ascii=False)
    print({d['titulo'][:30]: len(d['secciones']) for d in docs})


main()
