# Fusiona en «Método» las lecciones repetidas (guía didáctica + Maestro) y agrupa «Profundizar» en bloques. Idempotente.
import json, sys
K = 'metodologia|Método'
FUS = {  # nuevo título: (título guía, título Maestro)
 'Diseños de investigación: experimental, cuasiexperimental y no experimental': ('Experimental, cuasiexperimental y no experimental', 'Diseños experimentales, cuasiexperimentales y no experimentales'),
 'Población, muestra y tipos de muestreo': ('Tipos de muestreo', 'Población, muestra y técnicas de muestreo'),
 'Validez y confiabilidad: tipos, consistencia interna y triangulación': ('Tipos de validez y confiabilidad', 'Validez, confiabilidad, consistencia interna y triangulación'),
}
GRUPO = {'Diseño y ética': ['Enfoques cuantitativo, cualitativo y mixto', 'Tipos de estudio: exploratorio, descriptivo, correlacional y explicativo', 'Diseños transversales, longitudinales, cohorte y casos-controles',
          'Consentimiento, confidencialidad, riesgo y protección de datos', 'Diseños de investigación: experimental, cuasiexperimental y no experimental'],
 'Muestra': ['Población, muestra y tipos de muestreo', 'Tamaño de muestra, error, confianza y saturación'],
 'Instrumentos': ['Cuestionarios, entrevistas, observación y escalas', 'Niveles de medición', 'Validez y confiabilidad: tipos, consistencia interna y triangulación'],
 'Análisis': ['Hipótesis, valor p y tipos de relación', 'Cómo elegir una prueba estadística', 'Codificación cualitativa: abierta, axial y selectiva']}
LEC, PRE = 'data/lecciones.json', 'data/preguntas.json'
L = json.load(open(LEC, encoding='utf-8')); B = json.load(open(PRE, encoding='utf-8'))
prof = L[K]['profundizacion']; por = {p['titulo']: p for p in prof}
for nuevo, (g, m) in FUS.items():
    if g not in por or m not in por: continue   # ya fusionada
    a, b = por[g], por[m]
    secs = [dict(s) for s in a['secciones']] + [{'titulo': 'Para practicar (Maestro): ' + s['titulo'], 'texto': s['texto']} for s in b['secciones']]
    fus = {**a, 'titulo': nuevo, 'secciones': secs, 'fuente': a['fuente'] + ' + ' + b['fuente']}
    prof[prof.index(a)] = fus; prof.remove(b)
    for q in B:
        if q.get('leccion') == m: q['leccion'] = nuevo
tit = {p['titulo'] for p in prof}
for gr, ts in GRUPO.items():
    for t in ts: por2 = [p for p in prof if p['titulo'] == t]; por2 and por2[0].update(grupo=gr)
orden = list(GRUPO); prof.sort(key=lambda p: (orden.index(p.get('grupo', 'Diseño y ética')), ))
assert all(p.get('grupo') for p in prof), [p['titulo'] for p in prof if not p.get('grupo')]
json.dump(L, open(LEC, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); json.dump(B, open(PRE, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(prof), 'lecciones de profundización;', {g: sum(p['grupo'] == g for p in prof) for g in GRUPO})
