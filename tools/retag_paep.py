"""Reclasifica las preguntas PAEP en data/preguntas.json (idempotente). Se identifica cada una por (parte, etiqueta impresa).
- Parte VI (Redacción) por tipo: etiquetas 1-6 léxico/homófonos -> Ortográfica; 7-10 ordenar oraciones -> Comunicativa; resto -> Gramatical y semántica.
- Partes III y IV (Cuantitativo) por materia, según el enunciado. Las de ciencias naturales pasan a 'extra' (el EXANI-III vigente no
  evalúa física, química ni biología)."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'data', 'preguntas.json')
AR, AL, GE, TR, PR, CA, CI = ('Aritmética', 'Álgebra', 'Geometría', 'Trigonometría', 'Probabilidad y estadística', 'Cálculo', 'CIENCIAS')

MAT = {
    ('III', 1): AL, ('III', 2): AR, ('III', 3): GE, ('III', 5): AR, ('III', 6): PR, ('III', 7): CA, ('III', 9): AR, ('III', 10): GE,
    ('III', 11): AL, ('III', 12): AR, ('III', 13): GE, ('III', 14): CI, ('III', 15): CI, ('III', 16): AL, ('III', 17): CI, ('III', 18): CI,
    ('III', 19): CI, ('III', 21): CI, ('III', 22): CI, ('III', 23): CI,
    ('IV', 1): AR, ('IV', 2): AL, ('IV', 3): GE, ('IV', 5): PR, ('IV', 6): AR, ('IV', 7): TR, ('IV', 9): TR, ('IV', 10): CA,
    ('IV', 11): CI, ('IV', 12): AR, ('IV', 13): GE, ('IV', 14): CI, ('IV', 15): GE, ('IV', 16): AL, ('IV', 17): CI, ('IV', 18): CI,
    ('IV', 19): CI, ('IV', 23): CI, ('IV', 24): CI,
}


def main():
    bank = json.load(open(P, encoding='utf-8'))
    sin = []
    for q in bank:
        parte, et = q.get('parte'), q.get('etiqueta')
        if not parte or not q['id'].startswith('paep-'):
            continue
        if parte == 'VI':
            q['tema'] = 'Ortográfica' if et <= 6 else 'Comunicativa' if et <= 10 else 'Gramatical y semántica'
        elif parte == 'VII':  # preguntas 1-12: gramática en contexto; 13 en adelante: lectura de pasajes
            q['subarea'], q['tema'] = (('Redacción indirecta', 'Redacción de reportes y ensayos') if et <= 12
                                       else ('Comprensión lectora', 'Leer en busca de información y argumento'))
        elif parte in ('III', 'IV'):
            t = MAT.get((parte, et))
            if t is None:
                sin.append((parte, et))
            elif t == CI:
                q['area'], q['subarea'], q['tema'] = 'extra', 'Ciencias naturales (PAEP)', 'Ciencias naturales (PAEP)'
            else:
                q['area'], q['tema'] = 'matematico', t
    json.dump(bank, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('reclasificadas; sin materia asignada:', sin)


main()
