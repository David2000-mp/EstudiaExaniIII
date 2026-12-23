"""Añade a data/lecciones.json el contenido de la auditoría académica (completa_*.py) y corrige errores detectados.
Idempotente: borra lo que añadió antes (marcado con "auditoria") y lo vuelve a poner. Uso: python tools/completa_lecciones.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from importlib import import_module

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUTA = os.path.join(ROOT, 'data', 'lecciones.json')
BASE = 'Redacción propia de la plataforma (auditoría académica 2026).'
FUENTE = {'O': BASE + ' El tema figura en el temario oficial EXANI-III 2025.',
          'C': BASE + ' Contenido complementario o de apoyo, no tomado de un documento oficial.'}
MODULOS = ['completa_mat', 'completa_met', 'completa_lengua', 'completa_ing']

L = json.load(open(RUTA, encoding='utf-8'))
lecciones = {}
for clave, v in L.items():
    for p in v.get('profundizacion', []):
        lecciones.setdefault(p['titulo'], []).append(p)

correcciones = []
for nombre in MODULOS:
    mod = import_module(nombre)
    correcciones += getattr(mod, 'CORRECCIONES', [])
    for titulo, (objetivo, previos, secciones, dominar) in mod.D.items():
        (p,) = lecciones[titulo]  # falla si el título no existe o está repetido
        p['objetivo'], p['previos'] = objetivo, previos
        p['secciones'] = [s for s in p['secciones'] if 'auditoria' not in s]
        nuevas = [{'titulo': t, 'texto': x, 'fuente': FUENTE[f], 'auditoria': f} for t, x, f in secciones]
        nuevas.append({'titulo': 'Lo que debes dominar', 'texto': dominar, 'fuente': BASE, 'auditoria': 'R'})
        p['secciones'] += nuevas

import completa_guias
GUIA = BASE + ' Basado en los temas de tus guías de estudio ({}); no es material oficial de Ceneval.'
for titulo, (guia, secciones) in completa_guias.D.items():
    (p,) = lecciones[titulo]
    nuevas = [{'titulo': t, 'texto': x, 'fuente': GUIA.format(guia), 'auditoria': 'G'} for t, x in secciones]
    p['secciones'][-1:-1] = nuevas  # antes de «Lo que debes dominar»

for titulo, viejo, nuevo in correcciones:
    (p,) = lecciones[titulo]
    hechas = 0
    for s in p['secciones']:
        for campo in ('texto', 'ejemplos'):
            if campo == 'texto' and viejo in s[campo]:
                s[campo] = s[campo].replace(viejo, nuevo); hechas += 1
            elif campo == 'ejemplos':
                for i, e in enumerate(s.get(campo) or []):
                    if viejo in e:
                        s[campo][i] = e.replace(viejo, nuevo); hechas += 1
    assert hechas or any(nuevo in s['texto'] for s in p['secciones']), f'corrección no aplicada: {titulo}: {viejo}'

sin = [t for t, ps in lecciones.items() if not ps[0].get('objetivo')]
json.dump(L, open(RUTA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('lecciones:', len(lecciones), '· sin objetivo:', len(sin), sin, '· secciones nuevas:',
      sum('auditoria' in s for ps in lecciones.values() for s in ps[0]['secciones']))
