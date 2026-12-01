# Transcripciones manuales (leídas de las imágenes de las páginas del examen PAEP) de preguntas que el extractor no separa
# limpiamente (fracciones, radicales, exponentes, columnas A/B, figuras). Clave = (parte, etiqueta impresa en el PDF).
# `figura`: descripción textual de la figura, para que nada dependa de una imagen.

# Números impresos que no son preguntas: texto suelto de figuras o flechas "CONTINÚE" que la maquetación coló en el flujo.
ARTEFACTOS = {('III', 20), ('IV', 20), ('V', 15)}

# Preguntas reales (cuentan en el Anexo 1) pero inutilizables en texto; se omiten del banco sin desfasar las claves.
OMITIDAS = {
    ('IV', 21): 'las cinco figuras de cargas eléctricas no se pueden transcribir con fiabilidad (rótulos ambiguos)',
    ('V', 18): 'en el PDF las opciones A y C son idénticas; no se puede resolver',
    ('V', 25): 'la pregunta depende de un diagrama de seis conjuntos superpuestos que no se puede describir con fiabilidad en texto',
}

QC = {'A': 'La cantidad de la Columna A es mayor', 'B': 'La cantidad de la Columna B es mayor',
      'C': 'Las dos cantidades son iguales', 'D': 'La relación no puede determinarse con la información proporcionada'}


def qc(a, b, figura=None, previo=''):
    d = {'enunciado': (previo + '\n' if previo else '') + f'Columna A: {a}\nColumna B: {b}', 'opciones': dict(QC)}
    if figura:
        d['figura'] = figura
    return d


T = {
 ('III', 1): {'enunciado': '¿Qué expresión sumada con x³ − x² + 5 tiene como resultado 3x − 6?',
              'opciones': {'A': '−x³ + x² + 3x + 11', 'B': '−x³ + x² − 3x − 1', 'C': '−x³ + x² + 3x − 11', 'D': '−x³ − x² + 3x + 1', 'E': '−x³ − x² − 3x − 11'}},
 ('III', 5): {'enunciado': '−2(1 − 3/4)² =', 'opciones': {'A': '−10/14', 'B': '−1/8', 'C': '1/8', 'D': '10/14', 'E': '17/16'}},
 ('III', 6): {'enunciado': 'La probabilidad de que se obtenga 7 en el lanzamiento de un par de dados bien balanceados es',
              'opciones': {'A': '1/6', 'B': '3/8', 'C': '1/2', 'D': '4/6', 'E': '5/6'}},
 ('III', 7): {'enunciado': 'Si un objeto se mueve siguiendo un comportamiento de acuerdo con la función del tiempo que está definida por la ecuación '
                           'x = −4t³ + 20t² + 80t + 100, ¿cuál es la velocidad en un tiempo t = 3? (La velocidad v es la razón de cambio de la posición x, es decir, v = dx/dt)',
              'opciones': {'A': '92', 'B': '94', 'C': '96', 'D': '98', 'E': '100'}},
 ('III', 9): {'enunciado': 'Al simplificar la expresión √12 + √27 + ∛27 se obtiene',
              'opciones': {'A': '√39 + ∛27', 'B': '5√3 + 3', 'C': '8√3', 'D': '∛66', 'E': '13√3 + ∛27'}},
 ('III', 10): {'enunciado': 'Se sabe que si dos triángulos son semejantes, entonces sus lados correspondientes son proporcionales y sus ángulos correspondientes '
                            'son congruentes, y viceversa. En el dibujo, las rectas r y s son paralelas; por lo tanto las medidas de los lados a y b son:',
               'figura': 'Las rectas paralelas r (arriba) y s (abajo) son cortadas por dos segmentos que se cruzan en un punto entre ellas. '
                         'En r, la distancia entre los dos extremos superiores es 7. Desde el extremo superior izquierdo hasta el punto de cruce hay 4 '
                         'y desde el extremo superior derecho hasta el punto de cruce hay 5. Desde el punto de cruce hasta el extremo inferior izquierdo '
                         'hay b y hasta el extremo inferior derecho hay 6. En s, la distancia entre los dos extremos inferiores es a.',
               'opciones': {'A': 'a = 8.4, b = 4.8', 'B': 'a = 10.5, b = 7.5', 'C': 'a = 2/21, b = 2/15', 'D': 'a = 14/3, b = 10/3', 'E': 'a = 21/2, b = 10/3'}},
 ('III', 11): qc('(x − 1)³ / (x − 1), con x ≠ 1', 'x² − 2x + 1'),
 ('III', 12): qc('(41)(1/53)(82)', '(83)(1/53)(41)'),
 ('III', 13): qc('ángulo P', 'ángulo Q', figura='Triángulo PQR en el que PR = QR (vértice R arriba, P abajo a la izquierda y Q abajo a la derecha).'),
 ('III', 14): qc('Su peso en la cima del monte Everest', 'Su peso a nivel del mar', previo='La masa de una persona es de 80 kilogramos.'),
 ('III', 15): qc('La fuerza que A ejerce sobre B', 'La fuerza que B ejerce sobre A',
                 previo='La masa del objeto A es mayor que la del objeto B; entonces, si chocan frontalmente:'),
 ('III', 16): qc('√(a²)', 'a'),

 ('IV', 2): {'enunciado': '¿Cuántos términos tiene el desarrollo de (x + y)⁶?', 'opciones': {'A': '5', 'B': '6', 'C': '7', 'D': '8', 'E': '9'}},
 ('IV', 3): {'enunciado': 'En un rectángulo cuyo perímetro es de 52 centímetros y su largo es 5 centímetros más que el doble de su altura, las dimensiones son',
             'opciones': {'A': '31/3 × 47/3', 'B': '7 × 19', 'C': '7 × 47/3', 'D': '31/3 × 19', 'E': '21 × 5'}},
 ('IV', 7): {'enunciado': 'Si sen 30° = 1/2, entonces sen 330° será', 'opciones': {'A': '−1/2', 'B': '√3/2', 'C': '2/√3', 'D': '2', 'E': '11/2'}},
 ('IV', 9): {'enunciado': 'Un terreno tiene un ángulo de elevación A constante, tal que sen A = 3/5. Si el terreno es de 15 metros de longitud, '
                          'la longitud horizontal (AB) del terreno es',
             'figura': 'Triángulo rectángulo con el ángulo recto en B. La hipotenusa, que es el terreno, mide 15 y va del vértice A (abajo a la izquierda, '
                       'ángulo de elevación A) hasta el vértice superior; AB es el cateto horizontal.',
             'opciones': {'A': '5 metros.', 'B': '12 metros.', 'C': '14 metros.', 'D': '15 metros.', 'E': '17 metros.'}},
 ('IV', 10): {'enunciado': 'Si la tasa de crecimiento de una población de hongos es proporcional al tiempo t, entonces el crecimiento de la población es proporcional a',
              'opciones': {'A': '1', 'B': '1/t', 'C': 't²', 'D': '1/t²', 'E': 't³'}},
 ('IV', 11): qc('La fuerza con la que un electrón de la primera órbita del átomo de hidrógeno atrae al núcleo atómico',
                'La fuerza con la que el núcleo del átomo de hidrógeno atrae al electrón de la primera órbita'),
 ('IV', 12): qc('5/2', '5/3'),
 ('IV', 13): qc('ángulo r', '90°', previo='El cuadrilátero ABCD es un rombo.',
                figura='Rombo ABCD con A a la izquierda, B abajo, C a la derecha y D arriba. Se trazan las diagonales AC y BD (en línea punteada), que se cortan '
                       'en el centro; r es el ángulo que forman las diagonales en ese cruce.'),
 ('IV', 14): qc('El número de átomos contenidos en un mol de hidrógeno', 'El número de átomos contenidos en un mol de oro'),
 ('IV', 15): qc('El volumen de un vaso cilíndrico de 10 centímetros de altura y 5 centímetros de radio',
                'El volumen de un vaso cónico de 30 centímetros de altura y 5 centímetros de radio'),
 ('IV', 16): qc('Valor absoluto de a', 'a'),

 ('V', 1): {'enunciado': 'Complete el grupo (cada renglón tiene un animal, un vehículo y un medio por donde se desplazan):\n'
                         'caballo — automóvil — tierra\nmar — ballena — barco\n_____ — _____ — _____',
            'opciones': {'A': 'superficie, barco, satélite', 'B': 'tierra, submarino, avestruz', 'C': 'camino, barco, águila',
                         'D': 'avión, cielo, águila', 'E': 'camino, submarino, avestruz'}},
 ('V', 4): {'enunciado': 'Complete la última fila de la tabla:\n8  2  4  6\n6  8  2  4\n4  6  8  2\n_  _  _  _',
            'opciones': {'A': '2 4 6 8', 'B': '2 8 6 4', 'C': '4 6 2 8', 'D': '6 8 4 2', 'E': '8 2 6 4'}},
 ('V', 5): {'enunciado': 'Complete el último recuadro. Cada recuadro tiene un número arriba y otro abajo:\n'
                         '[19 / 38]  [16 / 8]  [13 / 26]  [10 / 5]  [ ? / ? ]',
            'opciones': {'A': '7, 12', 'B': '7, 13', 'C': '7, 14', 'D': '8, 12', 'E': '8, 14'}},
 ('V', 8): {'enunciado': 'Complete la serie en cada columna:\nColumna 1: _____ · trimestre · bilateral\nColumna 2: lustro · _____ · bípedo\n'
                         'Columna 3: pentágono · terna · _____',
            'opciones': {'A': 'polígono · tercia · dos', 'B': 'quinto · triple · bisiesto', 'C': 'quinteto · trineo · par',
                         'D': 'quincuagésimo · trío · doble', 'E': 'quintal · trinomio · dúo'}},
 ('V', 13): {'enunciado': '(20/3) : 60 : :', 'opciones': {'A': '45/20 : 90', 'B': '50/10 : 500', 'C': '72/4 : 18', 'D': '80/8 : 100', 'E': '100/3 : 333'}},
}
