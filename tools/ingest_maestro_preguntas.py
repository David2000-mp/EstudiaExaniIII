"""Convierte los 136 ejercicios con respuesta de MAESTRO_EXANI_III.sqlite en preguntas de opción múltiple (origen 'generada', ids mae-TT-K).
La respuesta y el procedimiento salen del Maestro (no se inventan); las 3 opciones incorrectas están en maestro_opciones.py.
La letra correcta se reparte con una rotación fija (A-D parejo). Idempotente.
Uso: python -I tools/ingest_maestro_preguntas.py <ruta a MAESTRO_EXANI_III.sqlite>"""
import json, os, re, sqlite3, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maestro_opciones import DIST
from ingest_maestro_destino import destino

DB = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
c = sqlite3.connect(f'file:{DB}?mode=ro', uri=True)
bank_p = os.path.join(ROOT, 'data', 'preguntas.json')
SUBAREA = {'metodologia': 'Proceso de la investigación', 'lectora': 'Ámbito de estudio', 'redaccion': 'Estudio', 'matematico': 'Comprensión de lo matemático',
           'ingles': 'Comprensión lectora', 'extra': 'Práctica extra (Maestro)'}
COMPLEMENTARIOS = {53, 54, 63, 64}  # cálculo: material complementario, fuera de la mezcla del simulacro


def main():
    bank = [q for q in json.load(open(bank_p, encoding='utf-8')) if not q['id'].startswith('mae-')]
    titulos = {tid: t for tid, t in c.execute('select topic_id, title from topics')}
    nuevas, vistos = [], set()
    cont = {}
    for tid, area_s, sub, q, a, sol in c.execute(
            'select x.topic_id, t.area, t.subtema, x.question, x.answer, x.solution from exercises x join topics t on t.topic_id = x.topic_id order by x.topic_id, x.sequence_no'):
        k = cont[tid] = cont.get(tid, 0) + 1
        malas = DIST[(tid, k)]
        assert len(malas) == 3 and a not in malas and len(set(malas)) == 3, (tid, k, a, malas)
        vistos.add((tid, k))
        area, tema = destino(tid, area_s, sub)
        pos = (tid * 3 + k) % 4
        textos = list(malas)
        textos.insert(pos, a)
        item = dict(id=f'mae-{tid:02d}-{k}', area=area, subarea='Contenido complementario (Maestro)' if tid in COMPLEMENTARIOS else (
            'Redacción indirecta' if (area == 'ingles' and tid == 51) else SUBAREA[area]), tema=tema, enunciado=q.strip(),
            opciones=dict(zip('ABCD', textos)), clave='ABCD'[pos], explicacion=f'{sol.strip()}',
            fuente=f'MAESTRO_EXANI_III.sqlite v2.3.0, ejercicio {k} del tema {tid} «{titulos[tid]}» (respuesta y procedimiento del Maestro; opciones incorrectas añadidas; no oficial)',
            origen='generada', dificultad='intermedia', leccion=titulos[tid])
        nuevas.append(item)
    assert set(DIST) == vistos, 'faltan o sobran distractores: ' + str(set(DIST) ^ vistos)
    json.dump(bank + nuevas, open(bank_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('preguntas del Maestro:', len(nuevas))


main()
