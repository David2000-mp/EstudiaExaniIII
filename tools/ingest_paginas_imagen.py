"""Agrega a data/biblioteca.json el documento «Páginas transcritas de Explicación y ejemplos (solo imagen)»: 33 páginas del PDF
EXPLICACIONEEJEMPLOS TEMASEXANIIII.pdf que no tienen capa de texto (diapositivas de matemáticas, redacción e inglés), leídas a mano de su imagen.
Idempotente. Uso: python -I tools/ingest_paginas_imagen.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paginas_imagen_a import A
from paginas_imagen_b import B
from paginas_imagen_c import C
from paginas_imagen_d import D
from paginas_imagen_e import E
from paginas_imagen_f import F
from paginas_imagen_g import G
from paginas_imagen_h import H

TITULO = 'Páginas transcritas de «Explicación y ejemplos» (solo imagen)'
PAGS = {**A, **B, **C, **D, **E, **F, **G, **H}
TEMAS = [(20, 'Radicales y planteamiento de ecuaciones'), (22, 'Sistemas de ecuaciones: reducción y problema de la fracción'),
         (23, 'Sistemas de ecuaciones: solución y sustitución'), (30, 'Conteo: permutaciones'), (31, 'Conteo: combinaciones'),
         (33, 'Media aritmética'), (35, 'Redacción: oraciones completas e incompletas'), (36, 'Redacción: sujeto, verbo y predicado'),
         (37, 'Redacción: gerundio introductorio'), (39, 'Redacción: oración incompleta con «que»'), (41, 'Redacción: concordancia sujeto-verbo'),
         (43, 'Redacción: concordancia de referentes'), (48, 'Redacción: redundancia'), (53, 'Redacción: uso incorrecto del gerundio'),
         (63, 'Redacción: orden de oraciones'), (64, 'Redacción: oración inicial'), (65, 'Redacción: orden cronológico'),
         (66, 'Redacción: pistas del orden'), (71, 'Redacción: preescritura'), (72, 'Redacción: esquema IDC'),
         (73, 'Redacción: función de los párrafos'), (74, 'Redacción: marcadores textuales'), (75, 'Redacción: tesis y ejemplo'),
         (76, 'Redacción: función social'), (77, 'Redacción: consumidores críticos'), (78, 'Redacción: libertad de opinión'),
         (79, 'Redacción: cierre del ejemplo'), (82, 'Redacción: lista de marcadores textuales'), (86, 'Inglés: adjetivos, verbos y modales'),
         (87, 'Inglés: preposiciones y conjunciones'), (88, 'Inglés: adverbios y artículos'), (152, 'Inglés: cláusulas adverbiales'),
         (154, 'Inglés: cláusulas adjetivas')]


def main():
    assert sorted(PAGS) == sorted(p for p, _ in TEMAS) and len(PAGS) == 33, sorted(set(p for p, _ in TEMAS) ^ set(PAGS))
    secs = [dict(titulo=f'Pág. {p} — {t}', texto=PAGS[p].strip(), fuente='EXPLICACIONEEJEMPLOS TEMASEXANIIII.pdf, pág. %d (página solo imagen, transcrita a mano)' % p) for p, t in TEMAS]
    pb = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'biblioteca.json')
    bib = [d for d in json.load(open(pb, encoding='utf-8')) if d['titulo'] != TITULO]
    bib.append(dict(titulo=TITULO, area='extra', fuente='EXPLICACIONEEJEMPLOS TEMASEXANIIII.pdf (páginas sin texto), transcritas desde su imagen', secciones=secs))
    json.dump(bib, open(pb, 'w', encoding='utf-8'), ensure_ascii=False)
    print('secciones', len(secs), 'documentos', len(bib))


main()
