"""Dónde cae cada tema del Maestro en la app: (área, tema oficial). Lo usan ingest_maestro.py e ingest_maestro_preguntas.py."""

MAT = {'Aritmética': 'Aritmética', 'Álgebra': 'Álgebra', 'Geometría': 'Geometría', 'Trigonometría': 'Trigonometría',
       'Geometría analítica': 'Geometría analítica y funciones', 'Teoría de conjuntos': 'Conjuntos y conteo',
       'Probabilidad y conteo': 'Conjuntos y conteo', 'Estadística': 'Probabilidad y estadística',
       'Probabilidad': 'Probabilidad y estadística', 'Cálculo diferencial': 'Cálculo', 'Cálculo integral': 'Cálculo'}
POR_ID = {27: ('lectora', 'Identificación de información'), 28: ('lectora', 'Interpretación'), 29: ('lectora', 'Interpretación'),
          30: ('lectora', 'Evaluación de la forma y el contenido'), 31: ('redaccion', 'Gramatical y semántica'),
          32: ('redaccion', 'Comunicativa'), 33: ('redaccion', 'Ortográfica'), 60: ('redaccion', 'Comunicativa'),
          25: ('extra', 'Pensamiento analítico'), 58: ('extra', 'Pensamiento analítico'), 26: ('extra', 'Vocabulario'),
          59: ('extra', 'Vocabulario'), 50: ('ingles', 'Leer en busca de información y argumento'),
          52: ('ingles', 'Leer en busca de información y argumento'), 51: ('ingles', 'Redacción de reportes y ensayos'),
          34: ('metodologia', 'Construcción del conocimiento científico'), 35: ('metodologia', 'Paradigmas de la investigación'),
          36: ('metodologia', 'Planteamiento del problema'), 37: ('metodologia', 'Planteamiento del problema'),
          46: ('metodologia', 'Resultados'), 47: ('metodologia', 'Resultados'), 49: ('metodologia', 'Resultados')}
AREA_TARJ = {'matematico': 'matematico'}


def destino(tid, area, sub):
    if tid in POR_ID:
        return POR_ID[tid]
    if area.startswith('Metodología'):
        return 'metodologia', 'Método'
    return 'matematico', MAT[sub]
