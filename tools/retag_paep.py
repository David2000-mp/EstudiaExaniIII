"""Reclasifica preguntas PAEP en data/preguntas.json (idempotente).
- Parte VI (Redacción) por tipo de reactivo: 01-06 léxico/homófonos -> Ortográfica; 07-10 ordenar oraciones -> Comunicativa; 11-25 -> Gramatical y semántica.
- Matemáticas por materia, solo las claramente identificables por su enunciado; las de ciencias naturales pasan a 'extra'
  (el EXANI-III vigente no evalúa física, química ni biología). El resto queda como 'Práctica mixta (PAEP)'."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'data', 'preguntas.json')

MAT = {  # id -> tema por contenido
    'paep-III-01': 'Álgebra', 'paep-III-02': 'Aritmética', 'paep-III-03': 'Geometría', 'paep-III-06': 'Probabilidad y estadística',
    'paep-III-07': 'Cálculo', 'paep-III-09': 'Aritmética', 'paep-III-10': 'Geometría', 'paep-III-11': 'Álgebra', 'paep-III-12': 'Aritmética',
    'paep-IV-01': 'Aritmética', 'paep-IV-02': 'Álgebra', 'paep-IV-03': 'Geometría', 'paep-IV-05': 'Probabilidad y estadística',
    'paep-IV-06': 'Aritmética', 'paep-IV-07': 'Trigonometría', 'paep-IV-09': 'Trigonometría', 'paep-IV-10': 'Cálculo',
    'paep-IV-13': 'Geometría', 'paep-IV-15': 'Geometría',
}
CIENCIAS = ['paep-III-14', 'paep-III-15', 'paep-III-17', 'paep-III-18', 'paep-III-19', 'paep-IV-11', 'paep-IV-14', 'paep-IV-17',
            'paep-IV-18', 'paep-IV-19']


def main():
    bank = json.load(open(P, encoding='utf-8'))
    for q in bank:
        i = q['id']
        if q.get('parte') and q['enunciado'].startswith('(ver imagen'):  # la imagen es la página entera: decir cuál es la pregunta
            q['enunciado'] = f"(ver imagen: Parte {q['parte']}, pregunta {int(i[-2:])})"
        if q.get('parte') == 'VI':
            n = int(i[-2:])
            q['tema'] = 'Ortográfica' if n <= 6 else 'Comunicativa' if n <= 10 else 'Gramatical y semántica'
        elif q.get('parte') in ('III', 'IV'):
            if i in MAT:
                q['area'], q['tema'] = 'matematico', MAT[i]
            elif i in CIENCIAS:
                q['area'], q['subarea'], q['tema'] = 'extra', 'Ciencias naturales (PAEP)', 'Ciencias naturales (PAEP)'
            else:
                q['area'], q['tema'] = 'matematico', 'Práctica mixta (PAEP)'
    json.dump(bank, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('reclasificadas; matematico =', sum(q['area'] == 'matematico' for q in bank))


main()
