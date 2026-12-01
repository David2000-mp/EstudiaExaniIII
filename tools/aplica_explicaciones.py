"""Aplica las explicaciones escritas a mano (explicaciones_*.py) a data/preguntas.json.
Solo reemplaza las que dicen «Sin explicación…»; no toca las demás. Idempotente. Uso: python -I tools/aplica_explicaciones.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from explicaciones_mat1 import E1
from explicaciones_mat2 import E2
from explicaciones_met import E3
from explicaciones_red import E4
from explicaciones_lec import E5

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(ROOT, 'data', 'preguntas.json')
bank = json.load(open(p, encoding='utf-8'))
E = {**E1, **E2, **E3, **E4, **E5}
QUITAR = {'sim4-031'}  # su clave dice «No me recuerdo» y lo correcto en español es «No me acuerdo»: no se enseña un error
ids = {q['id'] for q in bank}
assert set(E) <= ids, 'ids que no existen: ' + str(set(E) - ids)
bank = [q for q in bank if q['id'] not in QUITAR]
n = 0
for q in bank:
    if q['id'] in E and (q['explicacion'].startswith('Sin explicación') or q.get('explicacion_manual')):
        q['explicacion'] = E[q['id']]
        q['explicacion_manual'] = True   # marca para poder volver a aplicar sin tocar las explicaciones originales
        n += 1
json.dump(bank, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
quedan = sum(1 for q in bank if q['explicacion'].startswith('Sin explicación'))
print('explicaciones escritas:', n, '· siguen sin explicación:', quedan)
