"""Contenido añadido por la auditoría académica: Pensamiento matemático.
Formato: titulo de lección -> (objetivo, previos, [(titulo, texto, 'O'|'C')], dominar). Lo aplica completa_lecciones.py."""

CORRECCIONES = [
    ('Radicales y exponentes fraccionarios', 'de un número no negativo es la raíz positiva', 'de un número no negativo es la raíz no negativa'),
]

D = {
'Jerarquía de operaciones y números enteros': (
'Resolver operaciones combinadas con enteros respetando signos y jerarquía.', 'Tablas de multiplicar y las cuatro operaciones.',
[('Números enteros: signos, valor absoluto y paridad', """Los enteros son los positivos, los negativos y el cero. El valor absoluto es la distancia al cero: |−7| = 7.

Signos al sumar: si son iguales, se suman y se conserva el signo (−4 + (−3) = −7); si son distintos, se restan y queda el signo del de mayor valor absoluto (−9 + 5 = −4).
Restar es sumar el opuesto: 6 − (−2) = 6 + 2 = 8.
Signos al multiplicar o dividir: iguales dan positivo, distintos dan negativo.

Paridad: un par se escribe 2n y un impar 2n + 1, con n entero. Par ± par = par; impar ± impar = par; par ± impar = impar. Un producto es impar solo si todos sus factores son impares. Para saber qué expresión es siempre impar, sustituye n por dos valores (uno par y uno impar) y compara.""", 'C')],
"""• Aplicar el orden: agrupadores, potencias, multiplicación y división, suma y resta.
• Distinguir −3² (= −9) de (−3)² (= 9).
• Predecir el signo y la paridad de un resultado."""),

'Divisibilidad, números primos, MCD y MCM': (
'Factorizar números y decidir cuándo un problema pide MCD y cuándo MCM.', 'Multiplicación, división y potencias.',
[('Criterios de divisibilidad y residuos', """Un número es divisible entre:
• 2 si termina en cifra par.
• 3 si la suma de sus cifras es múltiplo de 3 (471: 4+7+1 = 12, sí).
• 4 si sus dos últimas cifras forman un múltiplo de 4.
• 5 si termina en 0 o 5.
• 6 si es divisible entre 2 y entre 3.
• 9 si la suma de sus cifras es múltiplo de 9.
• 10 si termina en 0.

En una división: dividendo = divisor × cociente + residuo, con el residuo menor que el divisor. Si al dividir entre 3 y entre 5 el residuo es 2, el número es un múltiplo de 15 más 2 (17, 32, 47, 62…).

Además, para dos números a y b: a × b = MCD(a, b) × MCM(a, b).""", 'O')],
"""• Descomponer en factores primos y aplicar los criterios de divisibilidad.
• MCD: repartir o cortar en partes iguales lo más grandes posible. MCM: volver a coincidir."""),

'Fracciones: simplificar, sumar, restar, multiplicar y dividir': (
'Operar con fracciones y números mixtos y compararlas.', 'MCD y MCM.',
[('Comparar fracciones, números mixtos y recta numérica', """Para comparar a/b con c/d (denominadores positivos) multiplica en cruz: compara a×d con b×c. Ejemplo: 5/8 y 3/5 → 25 > 24, así que 5/8 es mayor.

Número mixto a fracción: 3 2/5 = (3×5 + 2)/5 = 17/5. De fracción a mixto: divide; 17/5 = 3 y sobran 2 → 3 2/5.

En una recta numérica, si el tramo de 1 a 2 está dividido en 5 partes iguales, cada marca vale 1/5: la tercera marca después del 1 es 1 3/5 = 8/5.

«La fracción de» significa multiplicar: 2/5 de 40 = 40 × 2 / 5 = 16. Si de un tanque lleno a 3/4 se usa 1/3 de lo que tiene, se gasta 1/4 de la capacidad y queda 1/2.""", 'O')],
"""• Sumar, restar, multiplicar y dividir fracciones y mixtos, y simplificar.
• Ubicar y comparar fracciones en la recta.
• Calcular una fracción de una cantidad y lo que queda."""),

'Fracciones, razones y proporcionalidad': (
'Relacionar fracciones, razones y reglas de tres directas e inversas.', 'Operaciones con fracciones.',
[], """• Simplificar, operar y convertir fracciones.
• Plantear una proporción y decidir si es directa o inversa antes de calcular."""),

'Razones, tasas y proporcionalidad': (
'Usar tasas, unidades y proporciones simples y compuestas en problemas.', 'Fracciones y ecuaciones sencillas.',
[('Unidades, velocidad y razón de cambio promedio', """Para convertir unidades multiplica por fracciones que valen 1. Ejemplo: 75 km/h = 75 km / 60 min = 1.25 km/min. De m/s a km/h se multiplica por 3.6.

Velocidad media = distancia total / tiempo total. No es el promedio de las velocidades salvo que los tiempos sean iguales: 2 h a 70 km/h y 5 h a 60 km/h → (140 + 300)/7 ≈ 62.9 km/h.

Razón de cambio promedio = (valor final − valor inicial) / (tiempo final − tiempo inicial). Si un tanque pasa de 200 a 125 L en 5 h: (125 − 200)/5 = −15 L/h; el signo negativo indica disminución.

La distancia recorrida suma todos los tramos; el desplazamiento solo compara posición final e inicial (3 m al este y 3 m al oeste: distancia 6 m, desplazamiento 0). En movimiento rectilíneo uniforme la velocidad es constante y d = v × t.""", 'O'),
('Proporcionalidad compuesta', """Cuando intervienen tres magnitudes, calcula primero el rendimiento unitario. Ejemplo: 3 personas arman 10 sillas en 72 h → cada persona-hora produce 10/(3×72) sillas. Para 30 sillas con 6 personas: horas = 30 / (6 × 10/216) = 108 h.

Comprueba el sentido: más trabajo pide más horas (directa); más personas piden menos horas (inversa).""", 'C')],
"""• Convertir unidades y calcular velocidad media y razón de cambio promedio.
• Resolver proporciones directas, inversas y compuestas."""),

'Porcentajes y variaciones sucesivas': (
'Calcular porcentajes, descuentos, recargos e interés.', 'Fracciones y decimales.',
[('Precio original, ganancia, IVA e interés', """Hallar la base: si tras 20 % de descuento se pagan $660, entonces 0.80 × original = 660 → original = 825. No se suma 20 % a 660.
Si 48 es el 39 % de una cantidad, el 26 % es 48 × 26/39 = 32.

Ganancia sobre el costo: venta = costo × (1 + g). Con 35 % de ganancia y venta de $1 340: costo = 1340/1.35 ≈ 992.6.
IVA: precio con IVA = precio × 1.16 (o × 1.15 si el problema usa 15 %).

Interés simple: I = C × r × t (siempre sobre el capital inicial).
Interés compuesto: M = C(1 + r)ⁿ (cada periodo se calcula sobre el nuevo total). 2 000 habitantes que crecen 5 % anual serán 2000 × 1.05² = 2 205 en dos años.

Un porcentaje que pasa de 20 % a 25 % subió 5 puntos porcentuales, que equivalen a un 25 % de aumento.""", 'C')],
"""• Obtener la parte, el porcentaje o la base.
• Multiplicar factores en cambios sucesivos.
• Distinguir puntos porcentuales de porcentaje, e interés simple de compuesto."""),

'Porcentajes: variación porcentual y aumentos sucesivos': (
'Comparar valores con variación porcentual y encadenar aumentos y descuentos.', 'Porcentaje como parte de cien.',
[], """• Calcular variación con el valor inicial como denominador.
• Hallar el factor total y el descuento único equivalente (30 % y 10 % → 37 %)."""),

'Exponentes y radicales': (
'Aplicar las leyes de exponentes y simplificar radicales.', 'Multiplicación repetida y raíz cuadrada.',
[], """• Usar las leyes de exponentes solo con bases iguales.
• Simplificar radicales antes de sumarlos."""),

'Potencias y leyes de exponentes': (
'Simplificar expresiones con potencias.', 'Exponentes enteros.',
[], """• Sumar, restar o multiplicar exponentes según la operación.
• Recordar a⁰ = 1 y a⁻ⁿ = 1/aⁿ (a ≠ 0).
• Comparar potencias igualando bases: 4⁵ = 2¹⁰."""),

'Radicales y exponentes fraccionarios': (
'Pasar de radical a exponente fraccionario y simplificar.', 'Leyes de exponentes.',
[], """• a^(m/n) es la raíz n-ésima de aᵐ.
• No separar raíces sobre sumas; √(x²) = |x|."""),

'Expresiones algebraicas y propiedad distributiva': (
'Simplificar expresiones y traducir enunciados al lenguaje algebraico.', 'Operaciones con signos.',
[('Del lenguaje común al algebraico', """• «Un número aumentado en 5»: x + 5.
• «El doble de un número disminuido en 3»: 2x − 3; «el doble de la diferencia»: 2(x − 3).
• «La mitad del triple»: 3x/2.
• «A es cuatro veces B»: A = 4B (B es la cantidad menor).
• Enteros consecutivos: n, n + 1; impares consecutivos: n, n + 2.

Traduce por partes, en el orden en que se agrupan las ideas, y comprueba con un número concreto.""", 'O'),
('Representación algebraica del área', """El área de una figura compuesta se escribe sumando o restando áreas conocidas.
Ejemplo: un rectángulo de base (x + 5) y altura x tiene área x(x + 5) = x² + 5x. Si se recorta un cuadrado de lado 2, queda x² + 5x − 4.
Ejemplo: un marco de ancho 1 alrededor de un cuadrado de lado x tiene área (x + 2)² − x² = 4x + 4.""", 'O')],
"""• Sumar solo términos semejantes y distribuir con su signo.
• Traducir un enunciado a una expresión, incluida el área de una figura."""),

'Productos notables y factorización': (
'Reconocer productos notables en ambos sentidos.', 'Distributiva y exponentes.',
[('Cubos, binomio al cubo y fracciones algebraicas', """• Diferencia de cubos: a³ − b³ = (a − b)(a² + ab + b²).
• Suma de cubos: a³ + b³ = (a + b)(a² − ab + b²).
• Binomio al cubo: (a ± b)³ = a³ ± 3a²b + 3ab² ± b³.
• Binomios con un término común: (x + a)(x + b) = x² + (a + b)x + ab.

Para simplificar una fracción algebraica, factoriza arriba y abajo y cancela factores, nunca sumandos: (x² − 9)/(x + 3) = x − 3, con x ≠ −3.

Para (x + y)ⁿ, el desarrollo tiene n + 1 términos.""", 'O')],
"""• Desarrollar y factorizar cuadrados, diferencia de cuadrados y cubos.
• Simplificar fracciones algebraicas cancelando factores comunes."""),

'Factorización de trinomios y método de “tijera”': (
'Factorizar trinomios x² + bx + c y ax² + bx + c.', 'Productos notables y factor común.',
[], """• Buscar los dos números por su producto y su suma.
• Comprobar siempre multiplicando."""),

'Ecuaciones lineales de una incógnita': (
'Plantear y resolver ecuaciones de primer grado.', 'Operaciones con signos y distributiva.',
[('Cómo plantear un problema', """1. Define la incógnita con sus unidades (x = edad actual de Ana).
2. Escribe las demás cantidades en función de x.
3. Traduce la condición del enunciado a una igualdad.
4. Resuelve y comprueba en el enunciado, no solo en la ecuación.

Ejemplo: dos impares consecutivos suman 104 → x + (x + 2) = 104 → x = 51; los números son 51 y 53.
Ejemplo de promedio: tres de cuatro números son 45, 30 y 25 y el promedio es 30 → (45 + 30 + 25 + x)/4 = 30 → x = 20.""", 'O')],
"""• Despejar haciendo la misma operación en ambos lados.
• Convertir un problema verbal en una ecuación y verificar la respuesta."""),

'Sistemas de ecuaciones lineales 2×2': (
'Resolver sistemas y problemas con dos incógnitas.', 'Ecuaciones lineales.',
[('Igualación y planteamiento', """Igualación: despeja la misma variable en las dos ecuaciones e iguala. Con y = 2x + 1 y y = 10 − x: 2x + 1 = 10 − x → x = 3, y = 7.

Para problemas, asigna una letra a cada incógnita y escribe una ecuación por cada dato independiente. Ejemplo: 36 frutas y 12 manzanas más que naranjas → m + n = 36 y m − n = 12 → m = 24, n = 12.

Gráficamente la solución es el punto donde se cruzan las dos rectas.""", 'O')],
"""• Sustitución, eliminación e igualación.
• Reconocer una, ninguna o infinitas soluciones."""),

'Ecuaciones cuadráticas y discriminante': (
'Resolver ecuaciones de segundo grado e interpretar sus raíces.', 'Factorización y radicales.',
[('Raíces, factores y grado de un polinomio', """El grado de un polinomio es su mayor exponente. Una raíz es un valor r con P(r) = 0; entonces (x − r) es factor de P(x). Un polinomio de grado n tiene como máximo n raíces reales.
Ejemplo: si 2 y 3 son raíces de una cuadrática con a = 1, es (x − 2)(x − 3) = x² − 5x + 6.
En ax² + bx + c las raíces suman −b/a y su producto es c/a.""", 'C')],
"""• Resolver por factorización o fórmula general.
• Leer el discriminante: dos, una o ninguna raíz real."""),

'Ecuaciones cuadráticas y sistemas con casos especiales': (
'Clasificar soluciones de ecuaciones y sistemas.', 'Fórmula general y sistemas 2×2.',
[], """• Aplicar la fórmula general con sus signos.
• Decidir por los coeficientes si un sistema tiene una, ninguna o infinitas soluciones."""),

'Sucesiones numéricas y término general': (
'Descubrir la regla de una sucesión y predecir términos.', 'Potencias y ecuaciones.',
[('Sucesión geométrica y patrones mixtos', """Geométrica: cada término se multiplica por la misma razón r; aₙ = a₁ · r^(n−1). En 2, 6, 18, 54 la razón es 3.
Si las diferencias no son constantes, prueba cocientes, dos sucesiones intercaladas (posiciones pares e impares) o cuadrados y cubos desplazados (n² + 1, n³ − 1).""", 'C')],
"""• Distinguir sucesión aritmética, geométrica y cuadrática.
• Probar la regla con todos los términos dados."""),

'Desigualdades e intervalos': (
'Resolver inecuaciones y reconocer la región solución en el plano.', 'Ecuaciones lineales y graficar rectas.',
[('Sistemas de inecuaciones: la región solución', """Una inecuación con dos variables, como y ≤ 2x + 1, representa medio plano.
1. Grafica la recta y = 2x + 1. Línea continua con ≤ o ≥ (la recta sí cuenta); punteada con < o >.
2. Prueba un punto que no esté en la recta, casi siempre (0, 0): 0 ≤ 1 es cierto, así que se sombrea el lado del origen.
3. En un sistema, la solución es la zona donde se traslapan todas las regiones.

Ejemplo: x ≥ 0, y ≥ 0 y x + y ≤ 4 forman el triángulo con vértices (0, 0), (4, 0) y (0, 4), de área 8. El punto (1, 2) pertenece; (3, 3) no.

Atajo: con la variable y despejada, «y >» o «y ≥» sombrea arriba de la recta; «y <» o «y ≤», abajo.""", 'O')],
"""• Invertir el signo al multiplicar o dividir por un negativo.
• Escribir intervalos con corchetes (incluye) y paréntesis (excluye).
• Identificar la región de un sistema de inecuaciones."""),

'Ángulos, rectas paralelas y polígonos': (
'Calcular ángulos usando relaciones entre rectas y polígonos.', 'Ecuaciones lineales.',
[('Triángulos, ángulo exterior y polígonos regulares', """Tipos de triángulo: equilátero (3 lados y ángulos de 60°), isósceles (2 lados y 2 ángulos iguales), escaleno (ninguno igual).
Un ángulo exterior de un triángulo es la suma de los dos interiores no adyacentes.
En un polígono regular de n lados cada ángulo interior mide (n − 2)·180°/n (hexágono: 120°).
En cuadriláteros los interiores suman 360°.""", 'C')],
"""• Relacionar ángulos: complementarios, suplementarios, opuestos y entre paralelas.
• Usar 180° en triángulos y (n − 2)·180° en polígonos."""),

'Teorema de Pitágoras y triángulos rectángulos': (
'Hallar lados y distancias en triángulos rectángulos.', 'Potencias y raíces.',
[('Ternas, recíproco y distancias perpendiculares', """Ternas comunes: 3-4-5, 6-8-10, 9-12-15, 12-16-20 y 5-12-13; reconocerlas ahorra cálculos.
Recíproco: si c² = a² + b² (c el lado mayor), el triángulo es rectángulo. 7, 24, 25 sí lo es; 5, 6, 8 no.
La diagonal de un rectángulo de lados a y b es √(a² + b²).
Dos móviles que salen juntos en direcciones perpendiculares (norte y este, oeste y sur) están separados por la hipotenusa: con 72 y 96 km/h, al cabo de 1 h la distancia es √(72² + 96²) = 120 km.
En el triángulo 45°-45°-90° la hipotenusa es cateto × √2.""", 'O')],
"""• Identificar la hipotenusa y despejar el lado que falta.
• Aplicar el teorema a escaleras, diagonales y distancias."""),

'Semejanza de triángulos, escalas y proporciones': (
'Usar la semejanza y las escalas para hallar medidas.', 'Proporciones.',
[('Teorema de Tales y sombras', """Si varias paralelas cortan dos rectas transversales, los segmentos que forman son proporcionales: AB/BC = DE/EF.
Con sombras medidas a la misma hora los triángulos son semejantes: altura₁/sombra₁ = altura₂/sombra₂. Una persona de 1.6 m con sombra de 2 m y un árbol con sombra de 15 m → altura = 15 × 1.6/2 = 12 m.
Para comparar dos mapas, pasa primero la medida a distancia real y después a la otra escala: 3.2 cm en 1:5000 son 16 000 cm reales, que en 1:2000 miden 8 cm.""", 'O')],
"""• Emparejar lados correspondientes.
• Longitudes y perímetros cambian por k, áreas por k², volúmenes por k³."""),

'Perímetros y áreas de figuras planas': (
'Calcular perímetros y áreas, también de figuras compuestas.', 'Unidades y operaciones.',
[('Relaciones entre área y perímetro', """Dos figuras pueden tener el mismo perímetro y áreas distintas: con perímetro 20, un 9×1 tiene área 9 y un 5×5 área 25. Entre los rectángulos de igual perímetro, el cuadrado encierra la mayor área.
Si todos los lados se multiplican por k, el perímetro se multiplica por k y el área por k². Si el perímetro de un cuadrado es 5 veces el de otro, su área es 25 veces mayor.
Rombo: A = diagonal mayor × diagonal menor / 2. Polígono regular: A = perímetro × apotema / 2.
Para saber cuántas losetas cubren un piso, usa las mismas unidades: 16 m² / (0.2 m × 0.2 m) = 400.""", 'O')],
"""• Fórmulas de rectángulo, triángulo, paralelogramo, trapecio y rombo.
• Obtener una medida a partir del área o del perímetro."""),

'Circunferencia, círculo y sector circular': (
'Medir circunferencias, arcos y sectores, y reconocer tangentes y cuerdas.', 'Perímetro, área y plano cartesiano.',
[('Recta tangente y ángulos en la circunferencia', """Una recta secante corta la circunferencia en dos puntos; una tangente la toca en uno solo, el punto de tangencia.
Propiedad clave: el radio que llega al punto de tangencia es perpendicular a la tangente. Por eso se forman triángulos rectángulos: si desde P, a distancia d del centro, se traza una tangente a una circunferencia de radio r, la longitud hasta el punto de tangencia es √(d² − r²). Con d = 13 y r = 5 mide 12.
Desde un punto exterior salen dos tangentes de igual longitud.

Ángulo central: vértice en el centro, mide lo mismo que su arco. Ángulo inscrito: vértice en la circunferencia, mide la mitad del arco. Por eso un ángulo inscrito que abarca un diámetro mide 90°.""", 'O'),
('Ecuación de la circunferencia', """Con centro (h, k) y radio r: (x − h)² + (y − k)² = r².
(x − 2)² + (y + 1)² = 9 tiene centro (2, −1) y radio 3.
Si el centro es el origen: x² + y² = r².
Una recta es tangente si su distancia al centro es igual al radio.""", 'C')],
"""• C = 2πr, A = πr², y sus fracciones θ/360 para arcos y sectores.
• El radio es perpendicular a la tangente en el punto de contacto."""),

'Geometría: semejanza, áreas compuestas y sectores': (
'Resolver figuras compuestas combinando áreas conocidas.', 'Áreas básicas y semejanza.',
[], """• Dividir o restar figuras para hallar áreas compuestas.
• Calcular sector y arco con θ/360.
• Aplicar k² a las áreas de figuras semejantes."""),

'Volumen y área superficial de sólidos': (
'Calcular volúmenes y superficies y reconocer sólidos generados por rotación.', 'Áreas de figuras planas.',
[('Área superficial', """Es la suma del área de todas las caras.
• Cubo de arista a: 6a².
• Prisma rectangular: 2(ab + ac + bc).
• Cilindro: lateral 2πrh; total 2πrh + 2πr².
• Cono: lateral πrg, donde g = √(r² + h²) es la generatriz; total πrg + πr².
• Esfera: 4πr².""", 'O'),
('Cuerpos de revolución (rotación)', """Al girar una figura plana alrededor de un eje se genera un sólido.
• Rectángulo alrededor de un lado → cilindro (ese lado es la altura y el otro, el radio).
• Triángulo rectángulo alrededor de un cateto → cono (ese cateto es la altura, el otro el radio y la hipotenusa la generatriz).
• Semicírculo alrededor de su diámetro → esfera.
La generatriz es la línea que, al girar, forma la superficie.

Ejemplo: un triángulo rectángulo de base 5 y altura 8 que gira sobre su base forma un cono de altura 5 y radio 8: V = π(8²)(5)/3 = 320π/3.

Para girar un objeto (un dado, un libro), sigue una cara a la vez: en un giro de 90° alrededor de un eje, las dos caras que atraviesa el eje giran sin cambiar de lugar y las otras cuatro pasan a la posición siguiente.""", 'O')],
"""• Volumen (unidades cúbicas) de prisma, cilindro, cono y esfera; superficie (cuadradas).
• Saber qué sólido genera cada giro y cuál es su radio y su altura."""),

'Seno, coseno, tangente y ángulos notables': (
'Usar las razones trigonométricas para hallar lados y ángulos.', 'Pitágoras y semejanza.',
[('Tabla de ángulos notables', """θ = 30°: sen = 1/2, cos = √3/2, tan = √3/3.
θ = 45°: sen = √2/2, cos = √2/2, tan = 1.
θ = 60°: sen = √3/2, cos = 1/2, tan = √3.

Observa que sen 30° = cos 60° y que, en general, sen θ = cos(90° − θ).""", 'C'),
('Ley de senos y de cosenos', """Sirven en triángulos que no tienen ángulo recto. Cada lado se nombra como el ángulo opuesto (a frente a A).
• Senos: a/sen A = b/sen B = c/sen C. Úsala si conoces un lado y su ángulo opuesto.
• Cosenos: c² = a² + b² − 2ab·cos C. Úsala con dos lados y el ángulo entre ellos, o con los tres lados.
Si C = 90°, cos C = 0 y queda Pitágoras.""", 'C')],
"""• Elegir la razón según los lados que hay respecto al ángulo.
• Recordar los valores de 30°, 45° y 60°."""),

'Trigonometría: ángulo de referencia e identidades': (
'Hallar razones de ángulos en cualquier cuadrante.', 'Razones trigonométricas y ángulos notables.',
[], """• Calcular el ángulo de referencia y poner el signo del cuadrante.
• Usar sen²θ + cos²θ = 1 y tan θ = sen θ / cos θ."""),

'Plano cartesiano, pendiente y distancia': (
'Ubicar puntos, analizar rectas y funciones lineales, y transformar figuras en el plano.', 'Pitágoras y ecuaciones lineales.',
[('Punto medio de un segmento', """El punto medio está a la misma distancia de los dos extremos; sus coordenadas son los promedios:
M = ((x₁ + x₂)/2, (y₁ + y₂)/2).
Ejemplo: de A(2, 8) a B(10, 4), M = (6, 6).
Si conoces A y M, el otro extremo es B = 2M − A. Si M es el punto medio, AM = MB = AB/2.""", 'O'),
('Ecuación de la recta y funciones lineales', """y = mx + b: m es la pendiente y b la ordenada al origen (donde corta el eje y).
Paralelas: misma pendiente. Perpendiculares: m₁·m₂ = −1 (la perpendicular a y = 2x + 1 tiene pendiente −1/2).
Recta por (0, 5) paralela a y = 3x − 2: y = 3x + 5.

Una función asigna a cada valor de x un solo valor f(x). La función lineal f(x) = mx + b tiene razón de cambio constante m: por cada unidad que aumenta x, f(x) cambia m. Si un taxi cobra $12 más $8 por km, f(x) = 8x + 12; m = 8 es el costo por km y b = 12 el cobro inicial.
En una gráfica de distancia contra tiempo, la pendiente es la velocidad; un tramo horizontal significa que el objeto está detenido.""", 'O'),
('Rotación en el plano', """Girar un punto alrededor del origen conserva su distancia al centro. En sentido antihorario (contrario a las manecillas):
• 90°: (x, y) → (−y, x).
• 180°: (x, y) → (−x, −y).
• 270° (o 90° horario): (x, y) → (y, −x).
Ejemplos: A(4, 2) girado 90° antihorario queda en (−2, 4); D(−4, −1) girado 90° horario queda en (−1, 4).
Para girar un segmento o una figura, gira cada vértice. Si el giro es alrededor de otro punto C, resta C, gira y vuelve a sumar C.""", 'O')],
"""• Distancia, punto medio y pendiente.
• Escribir la recta y = mx + b e interpretar m y b.
• Girar puntos 90°, 180° y 270°."""),

'Derivadas: tasa de cambio y reglas básicas': (
'Derivar polinomios e interpretar el resultado como tasa de cambio.', 'Funciones y exponentes. Ampliación: no está en el temario publicado.',
[('Posición, velocidad y otras derivadas', """Si x(t) es la posición, x′(t) es la velocidad y x″(t) la aceleración. Con x(t) = t³, v(2) = 3·2² = 12.
La derivada en un punto es la pendiente de la recta tangente a la curva en ese punto.
Exponencial: (eˣ)′ = eˣ y, por la regla de la cadena, (e^(2x))′ = 2e^(2x).""", 'C')],
"""• Aplicar la regla de la potencia término a término.
• Interpretar la derivada como velocidad o pendiente."""),

'Máximos, mínimos y puntos críticos': (
'Localizar máximos y mínimos de una función.', 'Derivadas. Ampliación: no está en el temario publicado.',
[('Vértice de una parábola sin derivar', """f(x) = ax² + bx + c tiene su vértice en x = −b/(2a). Si a > 0 es un mínimo; si a < 0, un máximo.
f(x) = x² − 8x + 1 tiene el mínimo en x = 4.""", 'C')],
"""• Igualar la derivada a cero y clasificar el punto.
• Revisar los extremos en intervalos cerrados."""),

'Cálculo: derivadas, optimización y razones de cambio': (
'Resolver problemas de optimización y razones de cambio.', 'Derivadas. Ampliación: no está en el temario publicado.',
[], """• Escribir la cantidad en una sola variable, derivar e igualar a cero.
• Usar la regla de la cadena en razones relacionadas."""),

'Integrales inmediatas y área bajo la curva': (
'Calcular integrales sencillas e interpretarlas como área.', 'Derivadas. Ampliación: no está en el temario publicado.',
[], """• ∫xⁿ dx = xⁿ⁺¹/(n + 1) + C (n ≠ −1).
• Teorema fundamental: la integral definida es F(b) − F(a)."""),

'Área entre curvas': (
'Calcular el área encerrada entre dos funciones.', 'Integral definida.',
[], """• Integrar «la de arriba menos la de abajo».
• Buscar los cruces para fijar los límites."""),

'Unión, intersección, complemento y diagramas de Venn': (
'Operar con conjuntos y contar con diagramas de Venn.', 'Sumas y restas.',
[('Diferencia y leyes de De Morgan', """Diferencia A − B: lo que está en A y no en B; |A − B| = |A| − |A ∩ B|.
Complemento A′: lo del universo que no está en A.
Leyes de De Morgan: (A ∪ B)′ = A′ ∩ B′ («ni A ni B») y (A ∩ B)′ = A′ ∪ B′ («no ambos»).
Para saber cuántos hay en ambos: |A ∩ B| = |A| + |B| − |A ∪ B|. Si de 30 personas 5 no leen ninguno, la unión es 25; con 18 de A y 15 de B, ambos = 8.""", 'O')],
"""• Unión, intersección, diferencia y complemento.
• Llenar el diagrama desde la intersección y comprobar el total."""),

'Diagramas de venn de tres conjuntos': (
'Resolver problemas de tres conjuntos.', 'Venn de dos conjuntos.',
[], """• Llenar primero el centro, después las parejas y al final las zonas solas.
• Distinguir «al menos uno», «exactamente uno» y «ninguno»."""),

'Principio multiplicativo, factoriales, permutaciones y combinaciones': (
'Contar posibilidades sin enumerarlas.', 'Multiplicación y factorial.',
[('Repetición, círculos y saludos', """• Con repetición, cada posición tiene todas las opciones: claves de 2 dígitos con 4 dígitos → 4² = 16.
• Objetos repetidos: n!/(a!·b!…). Las letras de CASA se ordenan de 4!/2! = 12 formas.
• En una mesa redonda, n personas se acomodan de (n − 1)! formas.
• Saludos o partidos entre n participantes (cada par una vez): C(n, 2) = n(n − 1)/2. Con 10 personas, 45.""", 'C')],
"""• Decidir si importa el orden y si se permite repetir.
• Multiplicar opciones de etapas independientes."""),

'Conteo: permutaciones y combinaciones': (
'Elegir entre permutación y combinación.', 'Principio multiplicativo.',
[], """• Cargos o lugares distintos: permutación. Grupos: combinación.
• C(n, r) = P(n, r)/r!."""),

'Media, mediana, moda y rango': (
'Resumir datos y leer tablas y gráficas.', 'Suma, división y porcentajes.',
[('Medias con condiciones', """Dato faltante: la suma total es media × n. Si 4 números promedian 30, suman 120.
Media de dos grupos: no promedies las medias si los tamaños difieren. 4 números con media 9 y 5 con media 8 → (36 + 40)/9 = 8.44.
Media ponderada: multiplica cada valor por su peso y divide entre la suma de los pesos.
Datos agrupados: usa el punto medio de cada intervalo como valor y su frecuencia como peso.
Con valores extremos (10, 11 y 100) la mediana representa mejor que la media.""", 'O'),
('Variables, tablas y gráficas', """Variable discreta: se cuenta (hijos, aciertos). Continua: se mide y admite intermedios (estatura, tiempo).
Frecuencia absoluta: cuántas veces aparece un valor. Relativa: frecuencia / total (10 de 40 = 0.25 = 25 %). Acumulada: la suma hasta ese valor.

Qué gráfica usar:
• Barras (separadas): comparar categorías o datos discretos.
• Histograma (barras pegadas): distribución de una variable continua en intervalos; el área refleja la frecuencia.
• Circular: partes de un todo; el ángulo de cada sector es porcentaje × 360° (25 % = 90°).
• Líneas: tendencia a lo largo del tiempo.
• Dispersión: relación entre dos variables numéricas.""", 'O'),
('Cómo sacar conclusiones de una gráfica', """1. Lee título, ejes, unidades, escala y leyenda.
2. Comprueba si el eje empieza en cero: un eje cortado exagera las diferencias.
3. Distingue valor de cambio: una barra más alta indica más cantidad; una línea que sube indica aumento.
4. Calcula diferencias (mayor − menor) o porcentajes antes de comparar.
5. Concluye solo lo que los datos muestran: una tendencia no prueba la causa ni garantiza lo que pasará fuera del periodo.""", 'O')],
"""• Calcular media, mediana, moda y rango, y despejar un dato faltante.
• Elegir la gráfica adecuada y leer conclusiones sin exagerar."""),

'Varianza y desviación estándar': (
'Medir la dispersión de un conjunto de datos.', 'Media y raíces.',
[('Qué pasa al transformar los datos', """• Sumar o restar la misma constante a todos los datos cambia la media, pero no la desviación ni la varianza.
• Multiplicar todos por k multiplica la media y la desviación por |k|, y la varianza por k².
• Si todos los datos son iguales, la desviación es 0.""", 'O')],
"""• Calcular varianza y desviación de población (÷N) y de muestra (÷(n − 1)).
• Comparar dispersión entre grupos."""),

'Cuartiles, percentiles y posición relativa': (
'Interpretar la posición de un dato dentro de un grupo.', 'Mediana y porcentajes.',
[], """• Ordenar antes de calcular.
• Q1, Q2 y Q3 equivalen a los percentiles 25, 50 y 75."""),

'Estadística: desviación estándar, cuartiles y diagrama de cajas': (
'Leer diagramas de caja y detectar valores atípicos.', 'Mediana, cuartiles y desviación.',
[('Distribución normal y regla 68-95-99.7', """La distribución normal tiene forma de campana, simétrica: media, mediana y moda coinciden.
Aproximadamente:
• 68 % de los datos está entre μ − σ y μ + σ.
• 95 % entre μ − 2σ y μ + 2σ.
• 99.7 % entre μ − 3σ y μ + 3σ.
Con media 70 y desviación 5, cerca de 95 % está entre 60 y 80, y alrededor de 2.5 % queda por encima de 80.
Si la distribución tiene una cola larga a la derecha, la media suele quedar por encima de la mediana.""", 'O')],
"""• Obtener RIC y los límites 1.5 × RIC.
• Interpretar el diagrama de caja y la regla 68-95-99.7."""),

'Probabilidad clásica, complemento y unión': (
'Calcular probabilidades a partir del espacio muestral.', 'Fracciones y conteo.',
[('Espacio muestral', """Es el conjunto de todos los resultados posibles; un evento es una parte de él. Las probabilidades de todos los resultados suman 1.
• Una moneda: {cara, cruz}. Tres monedas: 2³ = 8 resultados.
• Un dado: 6. Dos dados: 36 pares; suman 7 los pares (1,6), (2,5), (3,4), (4,3), (5,2), (6,1): 6/36 = 1/6.
Haz una lista, tabla o diagrama de árbol para no omitir ni repetir casos.
Eventos mutuamente excluyentes no ocurren a la vez: P(A o B) = P(A) + P(B).
Para «al menos uno», suele ser más fácil 1 − P(ninguno).""", 'O'),
('Distribuciones de probabilidad', """Una distribución indica qué valores toma una variable y con qué probabilidad.
• Discreta: valores que se cuentan; las probabilidades suman 1.
• Uniforme: todos los resultados valen lo mismo (un dado justo).
• Binomial: número de éxitos en n ensayos independientes con la misma probabilidad p; P(k) = C(n, k)·pᵏ·(1 − p)ⁿ⁻ᵏ. La media es np. En 3 monedas, P(2 caras) = 3 × 1/8 = 3/8.
• Continua (como la normal): la probabilidad es el área bajo la curva; la de un valor exacto es 0.""", 'O')],
"""• Listar el espacio muestral y contar casos favorables.
• Usar complemento y regla de la suma.
• Distinguir distribución discreta y continua."""),

'Probabilidad condicional: idea y ejemplos': (
'Recalcular una probabilidad cuando ya se sabe algo.', 'Probabilidad clásica.',
[], """• Reducir el total a los casos que cumplen la condición.
• Ajustar el total en extracciones sin reemplazo."""),

'Probabilidad condicional e independencia': (
'Aplicar la regla de multiplicación y probar independencia.', 'Probabilidad condicional.',
[], """• P(A|B) = P(A y B)/P(B).
• Independientes: P(A y B) = P(A)·P(B)."""),
}
