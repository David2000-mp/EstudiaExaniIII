"""Elige del banco los 4 problemas de cada tema para las tarjetas curadas.
Criterios: sin figura, con explicación real (o escrita a mano en explicaciones_problemas.py), enunciado completo,
y variedad de lecciones. Uso: python -I tools/selecciona_problemas.py  (imprime la selección)."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load = lambda n: json.load(open(os.path.join(ROOT, 'data', n + '.json'), encoding='utf-8'))
DEPENDE = re.compile(r'figura|gráfic|gráfica|tabla|imagen|siguiente texto|texto anterior|fragmento anterior|\[I\]|ordene|orden correcto', re.I)


def explicada(q, manuales):
    e = q.get('explicacion', '')
    return q['id'] in manuales or (len(e) >= 40 and 'Sin explicación' not in e and 'no trae explicación' not in e)


SIN_EXPLICACION_OK = {('ingles', 'Redacción de reportes y ensayos'), ('ingles', 'Leer en busca de información y argumento'),
                      ('extra', 'Vocabulario'), ('extra', 'Pensamiento analítico')}   # su banco no trae explicaciones: se escriben a mano


# Temas con pocas preguntas bien etiquetadas: se eligen a mano (la etiqueta de lección por palabras clave a veces confunde el tema).
FORZAR = {('matematico', 'Geometría analítica y funciones'): ['mat-012', 'mat-014', 'mat-015', 'mat-016'],
          ('matematico', 'Conjuntos y conteo'): ['mat-021', 'mat-024', 'mae-20-1', 'mae-56-2'],
          ('lectora', 'Evaluación de la forma y el contenido'): ['of-lec-03', 'lec-05', 'lec-26', 'lec-06'],
          ('metodologia', 'Paradigmas de la investigación'): ['met-001', 'met-002', 'met-003', 'mae-35-2'],
          ('metodologia', 'Construcción del conocimiento científico'): ['met-009', 'met-014', 'met-017', 'met-019'],
          ('metodologia', 'Planteamiento del problema'): ['met-026', 'met-028', 'met-029', 'met-024'],
          ('metodologia', 'Método'): ['met-034', 'met-043', 'met-050', 'met-057'],
          ('metodologia', 'Resultados'): ['met-074', 'met-076', 'met-079', 'mae-46-4'],
          ('redaccion', 'Ortográfica'): ['of-red-03', 'paep-VI-01', 'sim2-069', 'sim4-011'],
          ('extra', 'Vocabulario'): ['mae-26-1', 'mae-26-2', 'mae-59-1', 'sim2-054'],
          ('extra', 'Pensamiento analítico'): ['mae-25-1', 'mae-58-1', 'mae-58-2', 'sim1-043']}


def problemas_por_tema(bank, lecciones, manuales):
    """{(area, tema): [4 preguntas]} en el orden de lecciones.json; lo forzado se reserva primero para no repetirse."""
    ids = {q['id']: q for q in bank}
    usadas = {i for v in FORZAR.values() for i in v}
    out = {}
    for key in lecciones:
        area, tema = key.split('|')
        out[(area, tema)] = [ids[i] for i in FORZAR[(area, tema)]] if (area, tema) in FORZAR else \
            elige(candidatas(bank, lecciones, area, tema, manuales), 4, usadas, tema)
        usadas |= {q['id'] for q in out[(area, tema)]}
    return out


def candidatas(bank, lecciones, area, tema, manuales):
    titulos = {p['titulo'] for p in lecciones.get(f'{area}|{tema}', {}).get('profundizacion', [])}
    out = []
    for q in bank:
        if q['area'] != area or q.get('figura'): continue
        if area == 'matematico' and q['id'].startswith('paep-'): continue   # claves PAEP sin verificar: no se enseñan como problema
        if not (q['tema'] == tema or (q['tema'].startswith('Práctica mixta') and q.get('leccion') in titulos)): continue
        if (area, tema) not in SIN_EXPLICACION_OK and not explicada(q, manuales): continue
        if DEPENDE.search(q['enunciado']): continue
        if len((q.get('contexto') or '')) > (6500 if area == 'lectora' else 1800): continue
        if area in ('lectora',) and not q.get('contexto'): continue   # sin el texto no se puede responder
        if len(q['enunciado']) > 400 or len(q['opciones']) < 3: continue
        out.append(q)
    return out


def elige(cands, n=4, usadas=frozenset(), tema=None):
    cands = [q for q in cands if q['id'] not in usadas]
    rank = lambda q: (0 if q['tema'] == tema else 1, 0 if q.get('explicacion_manual') or q['origen'] == 'oficial' else 1, 0 if q['origen'] == 'oficial' else 1, q['id'])
    vistas, picks = set(), []
    for q in sorted(cands, key=rank):          # primero una por lección distinta, luego las que falten
        k = q.get('leccion') or q['subarea']
        if k in vistas: continue
        vistas.add(k); picks.append(q)
        if len(picks) == n: return picks
    for q in sorted(cands, key=rank):
        if q not in picks:
            picks.append(q)
            if len(picks) == n: break
    return picks


if __name__ == '__main__':
    from explicaciones_problemas import EXPL
    sys.stdout.reconfigure(encoding='utf-8')
    bank, lec = load('preguntas'), load('lecciones')
    for (area, tema), p in problemas_por_tema(bank, lec, EXPL).items():
        print(f'## {area}|{tema}: {len(p)}')
        for q in p:
            print('  ', q['id'], '|', q['enunciado'][:80].replace('\n', ' '), '| clave', q['clave'])
