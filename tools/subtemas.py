# Subtemas («grupo») de las lecciones de profundización en los temas con muchas lecciones. Idempotente. Método lo define fusiona_metodo.py.
import json
# tema -> [(subtema, [posiciones de la lista actual, por título])]
G = {
 'matematico|Aritmética': {'Operaciones y jerarquía': ['Jerarquía de operaciones y números enteros', 'Divisibilidad, números primos, MCD y MCM'],
   'Fracciones, razones y porcentajes': ['Fracciones: simplificar, sumar, restar, multiplicar y dividir', 'Fracciones, razones y proporcionalidad', 'Razones, tasas y proporcionalidad', 'Porcentajes y variaciones sucesivas', 'Porcentajes: variación porcentual y aumentos sucesivos'],
   'Potencias y raíces': ['Exponentes y radicales']},
 'matematico|Álgebra': {'Expresiones y factorización': ['Expresiones algebraicas y propiedad distributiva', 'Productos notables y factorización', 'Factorización de trinomios y método de “tijera”'],
   'Potencias y radicales': ['Potencias y leyes de exponentes', 'Radicales y exponentes fraccionarios'],
   'Ecuaciones y sistemas': ['Ecuaciones lineales de una incógnita', 'Sistemas de ecuaciones lineales 2×2', 'Ecuaciones cuadráticas y discriminante', 'Ecuaciones cuadráticas y sistemas con casos especiales'],
   'Sucesiones y desigualdades': ['Sucesiones numéricas y término general', 'Desigualdades e intervalos']},
 'matematico|Geometría': {'Ángulos y polígonos': ['Ángulos, rectas paralelas y polígonos'],
   'Triángulos y semejanza': ['Teorema de Pitágoras y triángulos rectángulos', 'Semejanza de triángulos, escalas y proporciones', 'Geometría: semejanza, áreas compuestas y sectores'],
   'Áreas, círculo y volumen': ['Perímetros y áreas de figuras planas', 'Circunferencia, círculo y sector circular', 'Volumen y área superficial de sólidos']},
 'matematico|Cálculo': {'Derivadas': ['Derivadas: tasa de cambio y reglas básicas', 'Máximos, mínimos y puntos críticos', 'Cálculo: derivadas, optimización y razones de cambio'],
   'Integrales': ['Integrales inmediatas y área bajo la curva', 'Área entre curvas']},
 'matematico|Conjuntos y conteo': {'Conjuntos': ['Unión, intersección, complemento y diagramas de Venn', 'Diagramas de venn de tres conjuntos'],
   'Conteo': ['Principio multiplicativo, factoriales, permutaciones y combinaciones', 'Conteo: permutaciones y combinaciones']},
 'matematico|Probabilidad y estadística': {'Estadística descriptiva': ['Media, mediana, moda y rango', 'Varianza y desviación estándar', 'Cuartiles, percentiles y posición relativa', 'Estadística: desviación estándar, cuartiles y diagrama de cajas'],
   'Probabilidad': ['Probabilidad clásica, complemento y unión', 'Probabilidad condicional e independencia']},
 'ingles|Redacción de reportes y ensayos': {'Verbos y tiempos': ['Tiempos verbales', 'Verbos modales', 'Condicionales'],
   'Oraciones y conectores': ['Cláusulas adverbiales', 'Voz pasiva y raíces de palabras', 'English grammar: tense, agreement and connectors']},
 'redaccion|Gramatical y semántica': {'Errores frecuentes': ['Gerundio y gerundio de posterioridad', 'Dequeísmo y queísmo', 'Anfibología y uso de preposiciones'],
   'Estructura y cohesión': ['Concordancia, categorías gramaticales y estructura oracional', 'Marcadores textuales y cohesión']},
 'lectora|Interpretación': {'Inferir y concluir': ['Inferencia y conclusión', 'Información explícita, inferencias y conclusiones'],
   'Postura y propósito': ['Postura del autor', 'Propósito, intención y postura del autor']},
}
L = json.load(open('data/lecciones.json', encoding='utf-8'))
for k, grupos in G.items():
    prof = L[k]['profundizacion']; orden = list(grupos)
    pos = {t: g for g, ts in grupos.items() for t in ts}
    faltan = [p['titulo'] for p in prof if p['titulo'] not in pos]
    assert not faltan, (k, faltan)
    for p in prof: p['grupo'] = pos[p['titulo']]
    prof.sort(key=lambda p: (orden.index(p['grupo']), grupos[p['grupo']].index(p['titulo'])))
    # «Probabilidad condicional e independencia» aparece dos veces (guía y Maestro): conviven en el mismo subtema
json.dump(L, open('data/lecciones.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('subtemas en', len(G), 'temas')
