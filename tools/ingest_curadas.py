"""Mazo curado para Anki. Idempotente: quita lo generado antes (ids cur-* y form-*) y lo vuelve a crear.
  - 10 tarjetas por tema (23 temas): 3 de teoría, 3 de tips y 4 problemas tomados del banco, con contexto y «por qué».
  - 1 tarjeta por fórmula: las 90 de MAESTRO_EXANI_III.sqlite más las complementarias de EXTRA_FORMULAS.
Uso: python -I tools/ingest_curadas.py <ruta a MAESTRO_EXANI_III.sqlite>"""
import json, os, sqlite3, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from curadas_met import CURADAS as C1
from curadas_esp import CURADAS as C2
from curadas_mat import CURADAS as C3
from explicaciones_problemas import EXPL
from selecciona_problemas import problemas_por_tema

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load = lambda n: json.load(open(os.path.join(ROOT, 'data', n + '.json'), encoding='utf-8'))
save = lambda n, x: json.dump(x, open(os.path.join(ROOT, 'data', n + '.json'), 'w', encoding='utf-8'), ensure_ascii=False)
CURADAS = {**C1, **C2, **C3}
NOMBRE = {'metodologia': 'Metodología de la investigación', 'lectora': 'Comprensión lectora', 'redaccion': 'Redacción indirecta',
          'matematico': 'Pensamiento matemático', 'ingles': 'Inglés (diagnóstico)', 'extra': 'Práctica extra'}
ETIQ = {'teoria': 'Teoría', 'tip': 'Tip', 'problema': 'Problema', 'formula': 'Fórmula'}
TEMA_FORMULA = {'Aritmética': 'Aritmética', 'Aritmética financiera': 'Aritmética', 'Álgebra': 'Álgebra', 'Geometría': 'Geometría',
                'Trigonometría': 'Trigonometría', 'Geometría analítica': 'Geometría analítica y funciones', 'Cálculo': 'Cálculo',
                'Estadística': 'Probabilidad y estadística', 'Probabilidad': 'Probabilidad y estadística',
                'Teoría de conjuntos': 'Conjuntos y conteo', 'Conteo': 'Conjuntos y conteo'}
# Fórmulas que no están en la base verificada pero se piden en el examen; se marcan como complementarias.
EXTRA_FORMULAS = [
 ('Trigonometría', 'Identidad pitagórica', 'sen²θ + cos²θ = 1', 'Relación fundamental entre seno y coseno de un mismo ángulo.', 'Sirve para hallar cos θ si conoces sen θ (y el cuadrante).'),
 ('Trigonometría', 'Valores de ángulos notables', '30°: sen 1/2, cos √3/2, tan √3/3 · 45°: sen √2/2, cos √2/2, tan 1 · 60°: sen √3/2, cos 1/2, tan √3', 'Valores exactos que conviene memorizar.', 'Seno y coseno intercambian valores entre ángulos complementarios.'),
 ('Trigonometría', 'Ley de senos y de cosenos', 'a/sen A = b/sen B = c/sen C;  c² = a² + b² − 2ab·cos C', 'Resuelven triángulos que no son rectángulos.', 'Ley de cosenos con C = 90° se reduce al teorema de Pitágoras.'),
 ('Geometría analítica', 'Ecuación de la recta (pendiente-ordenada)', 'y = mx + b', 'm es la pendiente y b la ordenada al origen.', 'Paralelas: misma m. Perpendiculares: m₁·m₂ = −1.'),
 ('Geometría analítica', 'Ecuación de la circunferencia', '(x − h)² + (y − k)² = r²', 'Circunferencia con centro (h, k) y radio r.', 'El signo dentro del paréntesis es el opuesto a la coordenada del centro.'),
 ('Geometría', 'Área de paralelogramo y de rombo', 'Paralelogramo: A = b·h;  rombo: A = (D·d)/2', 'La altura es perpendicular a la base; D y d son las diagonales del rombo.', 'No uses el lado inclinado como altura.'),
 ('Geometría', 'Superficie lateral y total del cilindro', 'A lateral = 2πrh;  A total = 2πrh + 2πr²', 'Se suma el área de las dos bases circulares a la superficie lateral.', 'r es el radio de la base y h la altura.'),
 ('Geometría', 'Teorema de Tales (proporcionalidad)', 'a/b = a′/b′', 'Paralelas que cortan a dos transversales determinan segmentos proporcionales.', 'Úsalo con triángulos semejantes y escalas.'),
 ('Aritmética', 'Interés compuesto', 'M = C(1 + i)ⁿ', 'Monto final M a partir del capital C, la tasa i por periodo y n periodos.', 'i y n deben estar en la misma unidad de tiempo (mensual con meses, anual con años).'),
 ('Aritmética', 'Regla de tres: proporcionalidad directa e inversa', 'Directa: a/b = c/x → x = bc/a.  Inversa: a·b = c·x → x = ab/c', 'Directa: si una crece, la otra crece. Inversa: si una crece, la otra disminuye.', 'Pregunta clave: ¿al aumentar una magnitud, la otra aumenta o disminuye?'),
 ('Probabilidad', 'Eventos independientes y mutuamente excluyentes', 'Independientes: P(A∩B) = P(A)·P(B).  Excluyentes: P(A∪B) = P(A) + P(B)', 'Independientes: uno no afecta al otro. Excluyentes: no pueden ocurrir juntos.', 'Mutuamente excluyentes con probabilidad positiva nunca son independientes.'),
 ('Conteo', 'Permutaciones con repetición', 'n!/(n₁!·n₂!·…)', 'Ordenamientos de n objetos con grupos de objetos iguales.', 'Ejemplo: las letras de «CASA» → 4!/2! = 12.'),
 ('Estadística', 'Media de datos agrupados', 'x̄ = Σ(f·x)/Σf', 'Cada valor se pondera por su frecuencia.', 'Es la media ponderada con las frecuencias como pesos.'),
 ('Aritmética', 'Descuento y aumento en un solo paso', 'Precio final = precio × (1 ± p/100)', 'Aumento p %: factor 1 + p/100; descuento p %: factor 1 − p/100.', 'Para precio original dado el final: divide entre el factor (3 060 ÷ 0.85).'),
 ('Aritmética', 'Criterios de divisibilidad', '÷2: termina en cifra par · ÷3: la suma de sus cifras es múltiplo de 3 · ÷4: sus dos últimas cifras forman un múltiplo de 4 · ÷5: termina en 0 o 5 · ÷9: la suma de sus cifras es múltiplo de 9 · ÷10: termina en 0', 'Permiten saber si un número divide a otro sin hacer la división.', 'Para 6, el número debe ser divisible entre 2 y entre 3.'),
 ('Aritmética', 'Comparación de fracciones (en cruz)', 'a/b < c/d ⇔ ad < bc', 'Multiplicar en cruz compara dos fracciones sin buscar denominador común.', 'Válido con b > 0 y d > 0.'),
 ('Aritmética', 'Ganancia sobre el costo y porcentaje de la ganancia', 'p = c(1 + g);  ganancia = c·g;  ganancia/precio = g/(1 + g)', 'Con 25 % de ganancia sobre el costo c: p = 1.25c y la ganancia es 0.25c.', 'La ganancia es 0.25/1.25 = 20 % del precio de venta: el porcentaje cambia según la base.'),
 ('Álgebra', 'Factorizaciones útiles', 'Factor común · a² − b² = (a + b)(a − b) · a³ − b³ = (a − b)(a² + ab + b²) · a³ + b³ = (a + b)(a² − ab + b²) · x² + bx + c = (x + m)(x + n) con m + n = b y m·n = c', 'Para Ax² + Bx + C se usa el método de la «tijera».', 'Factoriza antes de simplificar u operar.'),
 ('Álgebra', 'Sistemas 2×2: cuántas soluciones tienen', 'Una solución: pendientes distintas · Infinitas: una ecuación es múltiplo de la otra · Ninguna: misma pendiente y distinto término independiente', 'En un sistema homogéneo (términos independientes 0) la solución es x = 0, y = 0 cuando tiene solución única.', 'Ejemplo: 2x + 3y = 1 y 4x + 6y = 2 tienen infinitas soluciones.'),
 ('Álgebra', 'Raíz de un cuadrado y simplificación de radicales', '√(a²) = |a|;  √(a²b) = a√b (a ≥ 0)', 'Ejemplos: √18 = 3√2; √(16x⁸) = 4x⁴.', 'Cuidado: √(a²) es |a|, no siempre a.'),
 ('Álgebra', 'Comparar potencias con la misma base', 'aᵐ = aⁿ ⇒ m = n;  1ⁿ = 1;  (−a)ⁿ > 0 si n es par', 'Reescribe con la misma base: 8⁵ = (2³)⁵ = 2¹⁵.', 'La base debe ser positiva y distinta de 1 para igualar exponentes.'),
 ('Geometría', 'Ternas pitagóricas y triángulo de 45°', 'Ternas: 3-4-5, 6-8-10, 9-12-15, 12-16-20 (y sus múltiplos). Triángulo de 45°: c² = 2a², c = a√2. Diagonal de un cuadrado de lado l: l√2', 'Reconocer una terna evita calcular la raíz.', 'La hipotenusa es siempre el lado mayor.'),
 ('Geometría', 'Longitud de arco y área de sector', 'Arco = (θ/360°)·2πr;  sector = (θ/360°)·πr²', 'Un arco es una fracción de la circunferencia: 180° → 1/2; 90° → 1/4; 60° → 1/6; 45° → 1/8.', 'Distingue radio de diámetro antes de sustituir.'),
 ('Geometría', 'Ángulos alrededor de un punto y entre paralelas', 'Alrededor de un punto: 360°. Dos paralelas cortadas por una transversal: los ángulos agudos son iguales entre sí, los obtusos también, y agudo + obtuso = 180°', 'Los ángulos opuestos por el vértice son iguales.', 'Identifica primero cuáles ángulos son agudos y cuáles obtusos.'),
 ('Geometría analítica', 'Pendiente de rectas paralelas y perpendiculares', 'Paralelas: m₂ = m₁.  Perpendiculares: m₁·m₂ = −1, es decir m₂ = −1/m₁', 'Para la perpendicular se invierte la fracción y se cambia el signo.', 'Una recta horizontal es perpendicular a una vertical (pendiente indefinida).'),
 ('Trigonometría', 'Signos de las razones por cuadrante', 'I: todas positivas · II: solo el seno · III: solo la tangente · IV: solo el coseno', 'Sirve para decidir el signo de sen, cos y tan de un ángulo cualquiera.', 'En el III cuadrante seno y coseno son negativos, y su cociente (tangente) es positivo.'),
 ('Probabilidad', 'Casos posibles de dados y monedas', 'Dos dados: 36 casos · tres monedas: 8 casos (2ⁿ para n monedas) · P = favorables/total', 'Lista los casos favorables y divide entre el total.', 'Por ejemplo, P(suma 7 con dos dados) = 6/36 = 1/6.'),
 ('Teoría de conjuntos', 'Leyes de De Morgan y diferencia de conjuntos', '(A ∪ B)′ = A′ ∩ B′;  (A ∩ B)′ = A′ ∪ B′;  A − B = A ∩ B′', 'El complemento de una unión es la intersección de complementos, y viceversa.', '«Ninguno» = U − (al menos uno); «máximo dos» = U − (los tres).'),
 ('Teoría de conjuntos', 'Diagrama de Venn de tres conjuntos: orden de llenado', 'Primero la intersección triple, luego las dobles (restando la triple) y al final las regiones de un solo conjunto', 'Cada región se obtiene restando lo que ya se contó en las intersecciones.', 'Verifica que la suma de todas las regiones sea el total.'),
 ('Cálculo', 'Derivada de una potencia de función (regla de la cadena)', '(uⁿ)′ = n·uⁿ⁻¹·u′', 'Se deriva la potencia y se multiplica por la derivada de lo de adentro.', 'Ejemplo: (3x + 1)⁴ → 4(3x + 1)³·3.'),
 ('Cálculo', 'Posición, velocidad y aceleración', 'v = dx/dt;  a = d²x/dt²', 'La primera derivada de la posición es la velocidad y la segunda, la aceleración.', 'Cada derivada baja un grado el polinomio.'),
 ('Cálculo', 'Área con regiones bajo el eje', 'A = −∫ₐᵇ f(x)dx + ∫ᵇᶜ f(x)dx (f < 0 en [a, b] y f > 0 en [b, c])', 'Lo que queda bajo el eje se resta para que el área sea positiva.', 'Si integras de a a c sin separar, las partes se cancelan.'),
 ('Estadística', 'Media con un dato faltante y media de dos grupos', 'x̄ = (suma + a)/n → a = n·x̄ − suma;  x̄ = (n₁x̄₁ + n₂x̄₂)/(n₁ + n₂)', 'Despeja el dato faltante o pondera por el tamaño de cada grupo.', 'La media de dos grupos no es el promedio simple de las medias, salvo que n₁ = n₂.'),
]


def contexto(area, tema, tipo):
    return f'{NOMBRE[area]} › {tema} · {ETIQ[tipo]}'


def opcion_txt(q):
    return '\n'.join(f'{k}) {v}' for k, v in sorted(q['opciones'].items()))


def tarjeta_problema(area, tema, q, ident):
    ctx = (q.get('contexto') or '').strip()
    frente = (f'Texto:\n{ctx}\n\n' if ctx else '') + q['enunciado'].strip() + '\n\n' + opcion_txt(q)
    expl = EXPL.get(q['id']) or q.get('explicacion', '')
    cuando = f"Lección para repasar: {q['leccion']}." if q.get('leccion') else ''
    return {'id': ident, 'area': area, 'tema': tema, 'subtema': q.get('leccion') or q.get('subarea') or '', 'tipo': 'problema', 'curada': True, 'contexto': contexto(area, tema, 'problema'),
            'frente': frente, 'reverso': f"Respuesta: {q['clave']}) {q['opciones'][q['clave']]}", 'explicacion': (expl + ' ' + cuando).strip(),
            'dificultad': q['dificultad'] if q.get('dificultad') in ('basica', 'intermedia', 'avanzada') else 'intermedia',
            'tags': ['Curada', 'Problema'], 'origen': q['origen'], 'fuente': q.get('fuente', ''), 'pregunta': q['id']}


def main(db):
    lec, bank, tarj = load('lecciones'), load('preguntas'), load('tarjetas')
    tarj = [t for t in tarj if not t['id'].startswith(('cur-', 'form-'))]
    probs = problemas_por_tema(bank, lec, EXPL)
    nuevas = []
    for n, key in enumerate(lec, 1):
        area, tema = key.split('|')
        cur = CURADAS[(area, tema)]
        assert len(cur) == 6 and len(probs[(area, tema)]) == 4, (key, len(cur), len(probs[(area, tema)]))
        for k, (f, r, por) in enumerate(cur, 1):
            tipo = 'teoria' if k <= 3 else 'tip'
            nueva = {'id': f'cur-{n:02d}-{k:02d}', 'area': area, 'tema': tema, 'subtema': '', 'tipo': tipo, 'curada': True, 'contexto': contexto(area, tema, tipo), 'frente': f, 'reverso': r,
                     'explicacion': por, 'dificultad': 'basica' if tipo == 'teoria' else 'intermedia', 'tags': ['Curada', ETIQ[tipo].replace('ó', 'o')],
                     'origen': 'generada', 'fuente': 'Lecciones de la app (guía Ceneval, apuntes y Maestro)'}
            nuevas.append(nueva)
        for k, q in enumerate(probs[(area, tema)], 7):
            assert q['clave'] in q['opciones'], q['id']
            nuevas.append(tarjeta_problema(area, tema, q, f'cur-{n:02d}-{k:02d}'))
    c = sqlite3.connect(f'file:{db}?mode=ro', uri=True)
    filas = c.execute('select formula_id,area,title,expression,meaning,conditions,scope from formulas order by rowid').fetchall()
    for fid, area, titulo, expr, sig, cond, scope in filas:
        met = area in ('Metodología cuantitativa', 'Estadística y metodología cuantitativa')
        a, t = ('metodologia', 'Método') if met else ('matematico', TEMA_FORMULA[area])
        nuevas.append(formula_card(f'form-{fid}', a, t, titulo, expr, sig, cond, 'complementario' if scope != 'core' else ''))
    for i, (area, titulo, expr, sig, cond) in enumerate(EXTRA_FORMULAS, 1):
        nuevas.append(formula_card(f'form-x{i:02d}', 'matematico', TEMA_FORMULA[area], titulo, expr, sig, cond, 'complemento'))
    save('tarjetas', tarj + nuevas)
    por_tipo = {t: sum(1 for x in nuevas if x['tipo'] == t) for t in ETIQ}
    print('tarjetas curadas:', por_tipo, '· total en el mazo:', len(tarj) + len(nuevas))


def formula_card(ident, area, tema, titulo, expr, sig, cond, nota):
    marca = {'complementario': ' (contenido complementario: no es del temario base)', 'complemento': ' (fórmula complementaria añadida)'}.get(nota, '')
    return {'id': ident, 'area': area, 'tema': tema, 'subtema': titulo, 'tipo': 'formula', 'curada': True, 'contexto': contexto(area, tema, 'formula'),
            'frente': f'Fórmula: {titulo}{marca}. ¿Cuál es y qué significa cada parte?', 'reverso': expr, 'explicacion': (sig + ' ' + (('Condiciones: ' + cond) if cond else '')).strip(),
            'dificultad': 'basica', 'tags': ['Curada', 'Formula'], 'origen': 'generada', 'fuente': 'MAESTRO_EXANI_III.sqlite v2.3.0' if ident.startswith('form-') and not ident.startswith('form-x') else 'Complemento: Formulario PAEP, cuadernos de ejercicios y práctica'}


if __name__ == '__main__':
    main(sys.argv[1])
