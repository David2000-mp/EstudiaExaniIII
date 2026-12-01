"""Genera lecciones, tarjetas y preguntas de Redacción y Matemáticas sin tocar Metodología ni otras áreas (idempotente).
Ejecutar después de ingest PAEP y build_met_content: python -I tools/retag_paep.py && python -I tools/build_content.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_redaccion as RED
import content_matematicas as MAT
import content_mat_preguntas as MQ
import content_lectora as LEC

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda f: os.path.join(ROOT, 'data', f)
load = lambda f: json.load(open(D(f), encoding='utf-8'))


def save(f, obj):
    json.dump(obj, open(D(f), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


def lessons(area, src):
    return {f'{area}|{tema}': {'secciones': [dict(titulo=t, texto=x, ejemplos=e, fuente=f) for t, x, e, f in secs]}
            for tema, secs in src.items()}


def cards(area, prefix, src):
    out = []
    for n, (tema, sub, dif, frente, reverso, cloze) in enumerate(src, 1):
        c = dict(id=f'card-{prefix}-{n:03d}', area=area, tema=tema, subtema=sub, frente=frente or reverso, reverso=reverso,
                 dificultad=dif, tags=[sub, 'Temario_tus_pdfs'], origen='generada')
        if cloze:
            c['cloze'] = cloze
        out.append(c)
    return out


def main():
    L = {k: v for k, v in load('lecciones.json').items() if not k.startswith(('redaccion|', 'matematico|', 'lectora|', 'extra|Vocabulario'))}
    L.update(lessons('redaccion', RED.LESSONS)); L.update(lessons('matematico', MAT.LESSONS))
    L.update({k: {'secciones': [dict(titulo=t, texto=x, ejemplos=e, fuente=f) for t, x, e, f in secs]} for k, secs in LEC.LESSONS.items()})
    for k, v in load('lecciones.json').items():  # conserva la profundización importada por ingest_explicaciones.py
        if v.get('profundizacion') and k in L:
            L[k]['profundizacion'] = v['profundizacion']
    save('lecciones.json', L)
    C = [c for c in load('tarjetas.json') if c['area'] not in ('redaccion', 'matematico', 'lectora') and not (c['area'] == 'extra' and c['tema'] == 'Vocabulario')]
    C += cards('redaccion', 'red', RED.CARDS) + cards('matematico', 'mat', MAT.CARDS)
    for n, (clave, sub, dif, frente, reverso, cloze) in enumerate(LEC.CARDS, 1):  # la clave es 'area|tema'
        a, t = clave.split('|')
        c = dict(id=f'card-lec-{n:03d}', area=a, tema=t, subtema=sub, frente=frente or reverso, reverso=reverso, dificultad=dif,
                 tags=[sub, 'Temario_tus_pdfs'], origen='generada')
        if cloze:
            c['cloze'] = cloze
        C.append(c)
    save('tarjetas.json', C)
    bank = [q for q in load('preguntas.json') if not q['id'].startswith('mat-')]
    for n, (tema, dif, enun, ok, malas, expl) in enumerate(MQ.Q, 1):
        ops = malas[:]
        pos = n % 4
        ops.insert(pos, ok)
        bank.append(dict(id=f'mat-{n:03d}', area='matematico', subarea='Comprensión de lo matemático', tema=tema, enunciado=enun,
                         opciones=dict(zip('ABCD', ops)), clave='ABCD'[pos], explicacion=expl, fuente=MQ.F + ' · redacción propia, no oficial',
                         origen='generada', dificultad=dif))
    save('preguntas.json', bank)
    print(len(RED.CARDS), 'tarjetas red;', len(MAT.CARDS), 'tarjetas mat;', len(MQ.Q), 'preguntas mat;', len(L), 'lecciones en total')


main()
