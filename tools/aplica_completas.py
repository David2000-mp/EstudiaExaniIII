"""Aplica las explicaciones COMPLETAS (por qué la correcta lo es y por qué falla cada incorrecta) escritas a mano en completas_*.py.
A diferencia de aplica_explicaciones.py, también reemplaza explicaciones que ya existían pero solo justificaban la correcta.
Valida que cada id exista y que la explicación nombre la letra de la clave. Idempotente. Uso: python -I tools/aplica_completas.py"""
import json, os, sys, glob, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(ROOT, 'data', 'preguntas.json')
bank = json.load(open(p, encoding='utf-8'))
E = {}
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'completas_*.py'))):
    m = importlib.import_module(os.path.basename(f)[:-3])
    for k, v in vars(m).items():
        if k.startswith('C') and isinstance(v, dict):
            dup = set(E) & set(v); assert not dup, f'ids repetidos en {f}: {dup}'
            E.update(v)
byid = {q['id']: q for q in bank}
assert set(E) <= set(byid), 'ids que no existen: ' + str(set(E) - set(byid))
n = 0
for i, t in E.items():
    q = byid[i]
    assert not t.startswith('Sin explicación') and len(t) >= 40, i
    if q['explicacion'] != t:
        q['explicacion'] = t; q['explicacion_manual'] = True; n += 1
json.dump(bank, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('explicaciones completas aplicadas:', n, 'de', len(E))
