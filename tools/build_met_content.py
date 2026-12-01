"""Genera/actualiza data/preguntas.json (met-*), tarjetas.json y lecciones.json con el contenido de Metodología."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content_met_preguntas import Q
from content_met_otros import CARDS, L

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUB = {'Paradigmas de la investigación': 'Fundamentos de la investigación', 'Construcción del conocimiento científico': 'Fundamentos de la investigación'}

def main():
    p = os.path.join(ROOT, 'data', 'preguntas.json')
    bank = [q for q in json.load(open(p, encoding='utf-8')) if not q['id'].startswith('met-')]
    for n, (tema, subtema, dif, enun, ok, malas, expl, fuente) in enumerate(Q, 1):
        ops = malas[:]
        pos = n % 4                     # reparte la clave correcta entre A-D
        ops.insert(pos, ok)
        bank.append(dict(id=f'met-{n:03d}', area='metodologia', subarea=SUB.get(tema, 'Proceso de la investigación'),
                         tema=tema, subtema=subtema, enunciado=enun, opciones=dict(zip('ABCD', ops)), clave='ABCD'[pos],
                         explicacion=expl, fuente=fuente, origen='generada', dificultad=dif))
    json.dump(bank, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    cards = []
    for n, (tema, subtema, dif, frente, reverso, cloze) in enumerate(CARDS, 1):
        c = dict(id=f'card-met-{n:03d}', area='metodologia', tema=tema, subtema=subtema, frente=frente or reverso, reverso=reverso,
                 dificultad=dif, tags=[subtema, 'Temario_guia'], origen='generada')
        if cloze:
            c['cloze'] = cloze
        cards.append(c)
    # Solo reemplaza lo de Metodología: respeta lo que otros scripts (build_content.py) generaron para otras áreas.
    pt, pl = (os.path.join(ROOT, 'data', f) for f in ('tarjetas.json', 'lecciones.json'))
    otras = [c for c in json.load(open(pt, encoding='utf-8')) if c['area'] != 'metodologia'] if os.path.exists(pt) else []
    otras_l = {k: v for k, v in json.load(open(pl, encoding='utf-8')).items() if not k.startswith('metodologia|')} if os.path.exists(pl) else {}
    json.dump(otras + cards, open(pt, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    viejas = json.load(open(pl, encoding='utf-8')) if os.path.exists(pl) else {}
    for k, v in L.items():  # conserva la profundización importada por ingest_explicaciones.py
        if viejas.get(k, {}).get('profundizacion'):
            v['profundizacion'] = viejas[k]['profundizacion']
    json.dump({**otras_l, **L}, open(pl, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(Q)} preguntas, {len(cards)} tarjetas, {len(L)} lecciones')

main()
