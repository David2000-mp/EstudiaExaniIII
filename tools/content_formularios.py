# Transcripción a texto de los dos formularios manuscritos (antes eran imágenes). Se leyeron página por página.
# FORMULARIOEXANIIII.pdf es una hoja de fórmulas: la transcripción es fiel.
# FORMUALRIO2.pdf es un cuaderno de ejercicios resueltos a mano SIN los enunciados: aquí solo se conservan los métodos, consejos y
# fórmulas legibles; no es una transcripción completa (los dibujos y los enunciados no están en el original).
F1 = 'FORMULARIOEXANIIII.pdf'
F2 = 'FORMUALRIO2.pdf'

SECCIONES = [
 ('Formulario PAEP (1/3): números, fracciones, geometría básica',
  'Divisibilidad: ÷2 si termina en par; ÷5 si termina en 5 o 0; ÷3 si la suma de sus dígitos es múltiplo de 3.\n\n'
  'Comparación de fracciones: se multiplican en cruz.\n'
  'Suma y resta de fracciones: a/b ± c/d = (ad ± bc)/bd (denominador común).\n'
  'Multiplicación: a/b × c/d = ac/bd. División: (a/b) ÷ (c/d) = ad/bc (arriba por abajo, en cruz).\n\n'
  'Porcentajes: la cantidad original es el 100 %. 50 % = 1/2; 25 % = 1/4; 20 % = 1/5.\n'
  'Jerarquía de operaciones: 1.º potencias y raíces; 2.º multiplicación y división; 3.º suma y resta.\n\n'
  'Teorema de Pitágoras: c² = a² + b²; c = √(a² + b²); a = √(c² − b²); b = √(c² − a²). Ternas: 3-4-5, 6-8-10, 9-12-15, 12-16-20. '
  'Si el triángulo es de 45°: c² = a² + a² = 2a².\n\n'
  'Circunferencia: área A = πr²; perímetro P = 2πr = πd. Un arco es una fracción de la circunferencia: 180° → 1/2; 90° → 1/4; 60° → 1/6; 45° → 1/8 (longitud de arco).\n\n'
  'Ángulos opuestos por el vértice: a = b. Entre dos paralelas cortadas por una transversal: los ángulos chicos son iguales entre sí (b = c = f = g), '
  'los grandes también (a = d = e = h) y chico + grande = 180°.', F1 + ', pág. 2'),
 ('Formulario PAEP (2/3): geometría analítica, álgebra, exponentes, estadística, probabilidad',
  'Distancia entre 2 puntos: se obtiene con Pitágoras, d = √((x₂ − x₁)² + (y₂ − y₁)²).\n'
  'Pendiente: m = (y₂ − y₁)/(x₂ − x₁) = pasos en y / pasos en x. m positiva sube; m negativa baja.\n'
  'Rectas paralelas: m₂ = m₁. Perpendiculares: m₁·m₂ = −1; m₂ = −1/m₁ (se invierte la fracción y se cambia el signo).\n\n'
  'Binomio al cuadrado: (a ± b)² = a² ± 2ab + b².\n\n'
  'Sistemas de ecuaciones: tiene infinitas soluciones cuando una ecuación es múltiplo de la otra (2x + 3y = 1 y 4x + 6y = 2, la segunda es la primera × 2); '
  'no tiene solución cuando las pendientes son iguales y el término independiente distinto (−3x + 2y = 5 y −6x + 4y = −1); '
  'si son homogéneas (x − 3y = 0 y −2x + 5y = 0) la solución es x = 0, y = 0.\n\n'
  'Leyes de exponentes (misma base): al multiplicar se suman exponentes, al dividir se restan, la potencia de una potencia multiplica y la raíz divide. '
  'Ejemplos: (3x²)(2x⁵) = 6x⁷; (2x³)² = 4x⁶; √(16x⁸) = 4x⁴; 9x⁷ / 3x² = 3x⁵. Mismo exponente: x²y² = (xy)²; 10² = (2·5)² = 2²·5². '
  'En cada término hay coeficiente, base y exponente.\n\n'
  'Estadística: moda = la que más se repite; mediana = la de en medio (de menor a mayor); media = promedio.\n'
  'Probabilidad: con 2 dados, P = # favorables / 36; con 3 monedas, P = # favorables / 8 (se listan los casos: CCC, CCX, …).', F1 + ', pág. 3'),
 ('Formulario PAEP (3/3): conjuntos, factorización, trigonometría, cálculo',
  'Conjuntos: unión A ∪ B (la «o»): todo lo de A y todo lo de B. Intersección A ∩ B (la «y»): donde se junta A con B. Resta A − B: a A se le quita B. '
  'Complemento A′ o Aᶜ: lo que le falta a A para llegar al universo U.\n\n'
  'Factorizaciones: factor común (algo en común); diferencia de cuadrados a² − b² = (a + b)(a − b); diferencia de cubos a³ − b³ = (a − b)(a² + ab + b²); '
  'suma de cubos a³ + b³ = (a + b)(a² − ab + b²); trinomio x² + bx + c = (x + m)(x + n) con m + n = b y m·n = c; para Ax² + Bx + C se usa «tijera».\n\n'
  'Funciones trigonométricas: sen θ = cateto opuesto / hipotenusa; cos θ = cateto adyacente / hipotenusa; tan θ = cateto opuesto / cateto adyacente. '
  'Signos por cuadrante: I todas positivas; II solo el seno; III solo la tangente; IV solo el coseno.\n\n'
  'Cálculo diferencial: (uⁿ)′ = n·uⁿ⁻¹·u′. Si x es la posición: la 1.ª derivada es la velocidad (dy/dt) y la 2.ª la aceleración (d²y/dt²). '
  'Cada derivada baja un grado: x⁴ (4.º grado) → #x³ (3.er grado) → #x² (2.º) → #x (1.º) → constante → 0.\n'
  'Máximos y mínimos: y′ = 0 da x; si y″ es positiva es mínimo, si es negativa es máximo.\n\n'
  'Cálculo integral: ∫uⁿ du = uⁿ⁺¹/(n + 1) + C. ∫ₐᵇ f(x)dx = F(b) − F(a). Área bajo la curva: lo que queda bajo el eje se resta (−∫ₐᵇ f + ∫ᵇᶜ f). '
  'Área entre curvas: ∫ₐᵇ [f(x) − g(x)]dx; para hallar a y b se igualan las ecuaciones.', F1 + ', pág. 4'),

 ('Cuaderno de ejercicios resueltos: aviso',
  'Este cuaderno manuscrito tiene ejercicios resueltos de matemáticas SIN sus enunciados, con dibujos y la letra de la respuesta. '
  'Aquí se conservan en texto los métodos, consejos y fórmulas que se leen con claridad; no sustituye a los ejercicios. '
  'Algunas anotaciones del autor señalan errores del libro de origen («falta un dato», «la ilustración es incorrecta», «mal planteado»).', F2),
 ('Cuaderno: operaciones numéricas',
  'Consejos anotados: cuidado con las aproximaciones (1/6 = 0.1666… y 0.166 ≠ 0.167); compara fracciones multiplicando en cruz; simplifica antes de multiplicar '
  '(7/5 · (3/7 − 2/5) = 7/5 · (15 − 14)/35 = 1/25); para ordenar fracciones pásalas a decimal (1/3 ≈ .33, 1/2 = .5, 4/9 ≈ .44, 3/8 = .375, 5/9 ≈ .55); '
  'reemplaza por valores más familiares; busca la opción con mayor número de multiplicaciones al aplicar la propiedad distributiva.\n\n'
  'Ejemplos de método: 36/45 = 12/15 = 4/5 (simplifica dividiendo entre factores comunes). Paréntesis anidados: se resuelven de adentro hacia afuera cuidando los signos: '
  '[(12 − 11) − (10 − 9)] − [(12 − 11 − 10) − 9] = 0 − (−18) = 18.', F2 + ', págs. 1-2'),
 ('Cuaderno: porcentajes',
  'Método: porcentaje = parte / total × 100 (48 de 60 → 12 desaciertos de 60 = 1/5 = 20 %). Variación porcentual: Δ% = Δq / q₀ (por ejemplo (84 − 72)/72 = 12/72 = 1/6 ≈ 16.67 %). '
  'Plantea ecuaciones con el enunciado (0.6W = 0.2T → 3W = T). Para hallar la cantidad original: 0.65x = 195 → x = 300. '
  'Precio con 25 % de ganancia sobre el costo c: p = 1.25c y la ganancia es 0.25c, así que g/p = 0.25/1.25 = 1/5 = 20 %.\n\n'
  'Consejos anotados: cuidado con el enunciado; cuidado con la interpretación; sustituye valores para comprobar; la multiplicación conmuta.', F2 + ', págs. 3-4'),
 ('Cuaderno: geometría euclidiana',
  'Pitágoras para hallar lados (25 = 9 + c²); área del triángulo bh/2; área del círculo πr²; un arco de 45° es 1/8 del círculo (360/45 = 8) y su longitud '
  'se obtiene de P = 2πr (5π = 2πr/4 → r = 10); en un cuadrado de lado 6 la diagonal mide 6√2; el área de un sector es el área del círculo dividida entre el número de sectores.\n\n'
  'Consejos anotados: el diámetro no es el radio, lee bien; el lado es el menor y la diagonal el mayor.', F2 + ', pág. 5'),
 ('Cuaderno: trigonometría y ángulos',
  'Los ángulos alternos internos son iguales; los ángulos alrededor de un punto suman 360°; los de un triángulo, 180° (x + y + 90 = 180); '
  'ángulos suplementarios: x + 105 = 180 → x = 75. Triángulos semejantes: 24/12 = 26/a → a = 13. Ejemplo: 180 − 40 = x + 90 → x = 50.\n\n'
  'Consejos anotados: ve bien la figura; los ángulos alternos internos son iguales.', F2 + ', pág. 6'),
 ('Cuaderno: geometría analítica',
  'Distancia entre A(1, 2) y B(9, 8): √(8² + 6²) = √100 = 10. Pendiente m = (y₂ − y₁)/(x₂ − x₁); ecuación punto-pendiente: y − y₁ = m(x − x₁). '
  'Rectas paralelas: igual pendiente (5/4 y 5/4); perpendiculares: m₁·m₂ = −1. Simplificación de radicales: √18 = 3√2. Área del triángulo A = bh/2: con A = 24 y h = 6, b = 8.\n\n'
  'Consejo anotado: cuidado al leer la figura.', F2 + ', pág. 7'),
 ('Cuaderno: teoría de conjuntos',
  'Ley de De Morgan: A′ ∪ B′ = (A ∩ B)′. Si A ∩ B = ∅, los conjuntos son disjuntos. Ejemplo con U = {1, …, 15}: C′ − (A − B). '
  'Con dos conjuntos: U − [G + B − (G ∩ B)] = 50 − (35 + 27 − 15) = 3. En un diagrama de Venn de tres conjuntos se empieza por la intersección triple, '
  'luego las intersecciones dobles y al final las regiones de un solo conjunto restando; «ninguno» = U − «al menos uno»; «máximo dos» = U − «los tres».\n\n'
  'Consejos anotados: cuidado con el enunciado; mal planteado: error en el libro.', F2 + ', págs. 8-9'),
 ('Cuaderno: cálculo',
  'Derivadas: y = 3x² − 2x − 1 → y′ = 6x − 2 (se evalúa en el punto pedido). Posición x(t) = −4t³ + 20t² + 80t + 100: velocidad −12t² + 40t + 80 y aceleración −24t + 40. '
  'Optimización: si el costo es C = 800 − 10x + x²/4, C′ = −10 + x/2 = 0 → x = 20. Con perímetro 200 m: x = 100 − y y el área A = y(100 − y). '
  'Cilindro de volumen V = πr²h = 16π: h = 16/r², A = 2πr² + 2πrh y dA/dr = 4πr − 32π/r² = 0.\n\n'
  'Integrales: ∫₀² x² dx = x³/3 |₀² = 8/3. Para el área entre curvas se resta la de abajo de la de arriba para obtener áreas positivas.', F2 + ', pág. 10'),
 ('Cuaderno: potencias y raíces',
  'Propiedades: 2⁴ × 4³ = 2⁴ × (2²)³ = 2¹⁰; 8⁵ = (2³)⁵ = 2¹⁵; 1ⁿ = 1; una potencia par hace positivo ((−9)² = 9²); xᵃ⁺ᵇ = xᵃ·xᵇ; '
  'para comparar potencias reescribe con la misma base (n⁵ = 81 = 3⁴ → n = 3^(4/5)). Factoriza antes de operar; con 5ⁿ > 10 000, 5⁶ = 15 625.\n\n'
  'Consejo anotado: lee bien la pregunta.', F2 + ', pág. 11'),
 ('Cuaderno: álgebra',
  'Consejos anotados: cuidado con los signos; usa productos notables (x² + 6x + 9 = (x + 3)²); factoriza; sustituye por valores numéricos para comprobar; simplifica antes de operar; '
  'considera la opción negativa; haz cálculo mental cuando se pueda; en límites piensa en lo que pasa cuando n → ∞.\n\n'
  'Ejemplos: (a² + b)² − (a² − b)² = 4a²b; 3/(x − 1) = 6 → x = 3/2; si (m + n)² = (m − n)², entonces 4mn = 0 y mn = 0; '
  'abc ≠ 0: (a²bc + ab²c + abc²)/abc = a + b + c; 3x² + 18x + 27 = 3(x + 3)².', F2 + ', págs. 12-13'),
 ('Cuaderno: probabilidad y estadística',
  'Media: x̄ = suma de valores / n. Si se conoce la media y falta un dato: x̄ = (suma + a)/n → se despeja a. Media ponderada: x̄ = (n₁x̄₁ + n₂x̄₂)/(n₁ + n₂). '
  'Suma de consecutivos: a + (a + 1) + … + (a + k). Mediana: el valor central de los datos ordenados; moda: el que más se repite (ejemplo: 10, 8, 8, 8, 8, 7, 7, 7, 7, 7 → moda 7).\n\n'
  'Probabilidad = favorables / total: con N = 50 y P(A) = 0.24, n_A = 12. Tres monedas: 8 casos. s = desviación estándar.', F2 + ', págs. 14-15'),
 ('Cuaderno: polinomios',
  'Despeje: s = v₀t + ½at² → a = 2(s − v₀t)/t². Sistema x + y = 4 y x − y = 2 → x = 3, y = 1. Evaluar un polinomio factorizando por x (x⁵ − 5x⁴ + 3x³ − 2x² + 7 en x = 4). '
  'Raíces reales de 2x² − 4x + c = 0: se requiere 16 − 8c ≥ 0, es decir c ≤ 2.', F2 + ', pág. 16'),
 ('Cuaderno: física y química',
  'Resistencia: R = ρL/A (directa a la longitud e inversa al área; si el área se duplica, R₂/R₁ = 1/2). Primera ley de la termodinámica. '
  'Calores específicos anotados: Al 0.91, Cu 0.39, Fe 0.46, Ag 0.23 y otro metal 0.49 (menor calor específico: absorbe menos calor). '
  'Números cuánticos: definen las propiedades de un electrón y dos electrones no pueden compartir las mismas propiedades (principio de exclusión de Pauli).', F2 + ', pág. 17'),
]
