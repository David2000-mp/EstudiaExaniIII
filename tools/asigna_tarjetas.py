# Asigna a cada tarjeta antigua (sin lección) la lección del mismo tema que más se parece por palabras. Idempotente: escribe c['leccion'].
import json, math, re, sys, unicodedata
from collections import Counter, defaultdict
def toks(s):
    s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return [w for w in re.findall(r'[a-z0-9]{4,}', s)]
L = json.load(open('data/lecciones.json', encoding='utf-8')); T = json.load(open('data/tarjetas.json', encoding='utf-8'))
docs = {}   # (clave de tema, título) -> Counter de palabras (título pesa x3)
for k, v in L.items():
    for p in v['profundizacion']:
        c = Counter(toks(p['titulo'])) ; c = Counter({w: n * 3 for w, n in c.items()})
        for s in p['secciones']: c.update(toks(s['titulo'] + ' ' + s['texto']))
        docs[(k, p['titulo'])] = c
df = Counter(w for c in docs.values() for w in c)
N = len(docs); idf = lambda w: math.log(1 + N / df[w])
titulos = defaultdict(set)
for (k, t) in docs: titulos[k].add(t)
hechas = sin = 0
for c in T:
    k = c['area'] + '|' + c['tema']
    if k not in L or c.get('tipo') == 'problema' or c.get('subtema') in titulos[k] and not c.get('curada'): continue
    q = Counter(toks(' '.join([c.get('subtema', ''), c['frente'], c['reverso'], ' '.join(c.get('tags') or [])])))
    mejor = max(((sum(idf(w) * min(n, 2) * (1 + (docs[(k, t)][w] > 0) * math.log(1 + docs[(k, t)][w])) for w, n in q.items() if docs[(k, t)][w]), t) for t in titulos[k]), default=(0, None))
    if mejor[1] and mejor[0] >= 6: c['leccion'] = mejor[1]; hechas += 1
    else: c.pop('leccion', None); sin += 1
json.dump(T, open('data/tarjetas.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('asignadas', hechas, 'sin asignar', sin)
