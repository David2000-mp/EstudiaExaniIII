"""Reactivos de ejemplo de la guía oficial EXANI-III (Ceneval, 2025) -> data/preguntas.json con origen 'oficial'.
Las explicaciones son síntesis de la argumentación de la guía. El relato de lectura se consulta en el PDF de referencia."""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 'Guía EXANI-III 2025 (Ceneval), reactivo de ejemplo, pág. '
def _relato():
    """Texto completo del relato «Esa boca» (guía oficial, págs. 16-18), para que la pregunta no dependa de abrir el PDF."""
    import pymupdf
    d = pymupdf.open(os.path.join(ROOT, 'documents', 'referencias', 'Guia_EXANI-III_2025.pdf'))
    t = ' '.join(' '.join(d[i].get_text('text').split()) for i in (15, 16, 17))
    t = t[t.index('Esa boca'):t.index('Subárea o Ámbito: Literario')]
    t = re.sub(r'\s*\d+ Guía para el sustentante · Examen Nacional de Ingreso al Posgrado · EXANI-III\s*', ' ', t)
    NL = chr(10)
    t = re.sub(r'\s*(\[(?:I|II|III|IV|V|VI|VII)\])\s*', NL * 2 + r'\1 ', t).replace('Esa boca' + NL * 2, 'Esa boca' + NL)
    t = re.sub(r'\s*(Mario Benedetti \(2016\))', NL * 2 + r'\1', t)
    return t.strip()


CTX = _relato()


def q(id, area, sub, tema, enun, ops, clave, expl, pag, ctx=None, dif='intermedia'):
    d = dict(id=id, area=area, subarea=sub, tema=tema, enunciado=enun, opciones=dict(zip('ABC', ops)), clave=clave,
             explicacion=expl, fuente=F + pag, origen='oficial', dificultad=dif)
    if ctx:
        d['contexto'] = ctx
    return d


OFICIALES = [
    q('of-met-01', 'metodologia', 'Proceso de la investigación', 'Método',
      'El objetivo de la investigación es analizar la relación entre el estilo de liderazgo de los directores de empresas y el ambiente laboral de estas. '
      'Con la información obtenida a través de cuestionarios se construyó una matriz para realizar análisis estadísticos desde una perspectiva multifactorial '
      'y determinar si la relación entre las variables de estudio es positiva y significativa. De acuerdo con la situación planteada, la técnica de análisis '
      'de datos que se utilizó fue el modelo...',
      ['correlacional', 'de regresión lineal simple', 'de regresión lineal múltiple'], 'A',
      'Correcta A: la correlación mide la fuerza y el sentido de la asociación entre variables y no es predictiva. B es incorrecta: la regresión simple describe, '
      'explica y predice la relación de una dependiente con una sola independiente. C es incorrecta: la regresión múltiple usa dos o más variables independientes.', '12-13'),
    q('of-lec-01', 'lectora', 'Ámbito literario', 'Identificación de información',
      'De acuerdo con el párrafo III, ¿cuál es la actitud de Carlos durante la función?',
      ['Expectación, pues espera con impaciencia a los payasos', 'Curiosidad, porque sigue atento a los diferentes números', 'Aburrimiento, debido a que bosteza con el espectáculo'], 'A',
      'Correcta A: en el párrafo III se insiste en que Carlos «esperaba a los payasos». B es incorrecta: los números anteriores no le entusiasman, incluso bosteza. '
      'C es incorrecta: su actitud es de expectación, no de aburrimiento general.', '18', CTX),
    q('of-lec-02', 'lectora', 'Ámbito literario', 'Interpretación', '¿Cuál es el tema central del relato?',
      ['La curiosidad insatisfecha de un niño', 'La simulación como práctica social', 'La frustración por las ilusiones rotas'], 'C',
      'Correcta C: Carlos esperaba un espectáculo divertido y encontró payasos cansados y rutinarios; el choque entre expectativa y realidad lo frustra. '
      'A es incorrecta: su curiosidad sí se satisfizo. B es incorrecta: la simulación aparece, pero no como práctica social común.', '19', CTX),
    q('of-lec-03', 'lectora', 'Ámbito literario', 'Evaluación de la forma y el contenido',
      '¿Qué sentido adquiere la expresión «pobre diablo» en el texto?',
      ['Carecer de lo necesario para vivir', 'Fingir la felicidad que no se tiene', 'Mostrar una conducta reprobable'], 'B',
      'Correcta B: se refiere al payaso que oculta bajo el maquillaje su cansancio y debe aparentar alegría. A es incorrecta: no alude a carencias materiales. '
      'C es incorrecta: nada sugiere una conducta reprobable.', '20', CTX),
    q('of-red-01', 'redaccion', 'Estudio', 'Comunicativa',
      'Un grupo de alumnos entregará el objetivo general de su proyecto al profesor; cada miembro elabora una propuesta. ¿Qué versión deben entregarle?',
      ['Es de nuestro agrado informarle que ponemos en las mientes un estudio concienzudísimo de la obra cumbre del laurel mantuano, para vislumbrar su influencia en la conformación de la romanidad imperial bajo la égida del áureo, del Optimus Maximus, del excelso Augusto. Tampoco deleznaremos fuentes alternas, desde el laberíntico Livio hasta los ínfimos vestigios que nos legó la humildad del vulgo que rindió pleitesía al prínceps',
       'En el presente trabajo, analizaremos las maneras en la que la Eneida, de Virgilio, contribuyó a la formación de la identidad nacional del pueblo romano, a través del análisis sistemático del poema virgiliano, de las fuentes históricas contemporáneas (y algunas posteriores) al poeta, y de registros epigráficos diseminados a lo largo del territorio que abarcó el imperio romano bajo Augusto',
       'Tenemos la intención de investigar la Eneida del poeta Virgilio porque creemos que ayudó a formar la identidad nacional de los romanos y vamos a analizar la Eneida con mucho cuidado además de lo que escribieron los escritores de historia de su época y las cosas que quedaron grabadas en paredes, tumbas etc. en lo que venía siendo el imperio cuando estaba gobernando el emperador Augusto'], 'B',
      'Correcta B: registro formal, sucinto e impersonal, adecuado a un proyecto de investigación. A es incorrecta: estilo pretencioso y exagerado. C es incorrecta: tono informal y descuidado.', '23-24'),
    q('of-red-02', 'redaccion', 'Estudio', 'Gramatical y semántica', '¿Cuál enunciado está escrito correctamente?',
      ['El vestido y la chamarra nuevos son regalos de mi madre', 'Últimamente se llevan como el perro y gato', 'Las autoridades y comerciantes se enfrentaron en la plaza principal'], 'A',
      'Correcta A: dos sustantivos singulares de distinto género concuerdan en plural masculino y cada uno lleva su determinante. B es incorrecta: cada sustantivo requiere su determinante. '
      'C es incorrecta: falta el determinante «los» para «comerciantes».', '25'),
    q('of-red-03', 'redaccion', 'Estudio', 'Ortográfica', 'Elija el enunciado correcto.',
      ['Es obvia la grandeza de la bóveda celeste, tan vasta es que a los vates más famosos los ha hecho vibrar',
       'Es ovia la grandeza de la vóbeda celeste, tan basta es que a los vates más famosos los ha hecho vivrar',
       'Es ovbia la grandeza de la bóbeda celeste, tan vasta es que a los bates más famosos los ha hecho vibrar'], 'A',
      'Correcta A: se escribe «v» tras «b» (obvia), «bóveda» lleva b inicial y v intermedia, y «vasta», «vate» y «vibrar» conservan su grafía de origen. B y C contienen errores como «ovia», «vóbeda», «ovbia», «bóbeda» o «bates».', '26'),
    q('of-mat-01', 'matematico', 'Comprensión de lo matemático', 'Sentido numérico', 'Simplifique la expresión algebraica: 2x² − 6y + 14x² − 3x² + 19y',
      ['13(x⁶ + y²)', '26x²y', '13(x² + y)'], 'C',
      'Correcta C: se reducen términos semejantes: 2x² + 14x² − 3x² = 13x² y −6y + 19y = 13y, de modo que resulta 13x² + 13y = 13(x² + y). '
      'A es incorrecta: confunde las leyes de los exponentes. B es incorrecta: suma términos que no son semejantes.', '30'),
]

p = os.path.join(ROOT, 'data', 'preguntas.json')
bank = [x for x in json.load(open(p, encoding='utf-8')) if not x['id'].startswith('of-')]
bank = OFICIALES + bank
json.dump(bank, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(OFICIALES), 'oficiales; banco', len(bank))
