# Transcripción manual (leída de la imagen de cada página) de las diapositivas de «EXPLICACIONEEJEMPLOS TEMASEXANIIII.pdf» que no tienen capa de texto.
# Parte A: páginas 20-39. Las erratas de la diapositiva original se conservan y se marcan con [nota].
A = {
20: """c. 12 / (√6 − √2)
Procedimiento de solución:
12 / (√6 − √2) = [12 / (√6 − √2)] · [(√6 + √2) / (√6 + √2)] = 12(√6 + √2) / [(√6)² − (√2)²] = 12(√6 + √2) / (6 − 2) = 12(√6 + √2) / 4 = 3(√6 + √2)

d. 2·∛(4a²b) · 4·∛(2a²b²)
Procedimiento de solución:
2·∛(4a²b) · 4·∛(2a²b²) = 8·∛(4a²b · 2a²b²) = 8·∛(8a⁴b³) = 8·∛(8a³·a·b³) = 8·∛8 · ∛a³ · ∛a · ∛b³ = 8 · 2 · a · ∛a · b = 16ab·∛a

Problema: Encontrar la longitud del lado de un cuadrado sabiendo que si se aumenta ésta en 4 m su área se incrementa en 64 m².
Sea x = lado del cuadrado; x + 4 = lado del nuevo cuadrado.
Área nueva = área del cuadrado original + 64 m²
(x + 4)² = x² + 64
x² + 8x + 16 = x² + 64
8x = 64 − 16""",
22: """Método de reducción
Resuelve: 2x + 3y = 3 ; −6x + 6y = 1
Procedimiento de solución:
1. Multiplicamos la primera ecuación por el número 3 y obtenemos 6x + 9y = 9. Luego, nuestro sistema de ecuaciones es: 6x + 9y = 9 ; −6x + 6y = 1.
2. Sumamos las dos ecuaciones y se cancela la variable x y el sistema nos queda en la variable y de la siguiente forma: 9y = 9 ; 6y = 1. [nota: así aparece en la diapositiva; la suma correcta es 15y = 10]
3. De donde obtenemos que la variable y toma el valor y = 10/15 = 2/3. Sustituimos este valor de y = 2/3 en la primera ecuación y obtenemos el valor de la variable x: 2x + 3(2/3) = 3, de donde x = 1/2.

Problema de planteamiento:
1. Encuentra una fracción sabiendo que si el numerador se aumenta en 2 y el denominador en 1 obtenemos el valor de 1/2, y que si el numerador se aumenta en 1 y el denominador se disminuye en 2, obtenemos 3/5.
2. Sea x = numerador, y = denominador y x/y la fracción pedida.
3. Entonces: (x + 2)/(y + 1) = 1/2 y la ecuación lineal es 2x − y = −3; y (x + 1)/(y − 2) = 3/5 y la ecuación lineal es 5x − 3y = −11.
4. El sistema de ecuaciones lineales es: 2x − y = −3 ; 5x − 3y = −11.""",
23: """Continuación del problema de la fracción:
1. Multiplicamos la segunda ecuación por el número −3 y el sistema se convierte en: −6x + 3y = 9 ; 5x − 3y = −11.
2. Al sumar las dos ecuaciones se cancela la variable y y el sistema nos queda: −6x = 9 ; 5x = −11, de donde obtenemos que la variable x toma el valor x = −2/−1 = 2. [nota: así aparece en la diapositiva; la suma correcta es −x = −2, de donde x = 2]
3. Sustituimos este valor de x = 2 en la primera ecuación y obtenemos el valor de la variable y: 2(2) − y = −3, de donde y = 7.
4. Entonces la fracción solicitada es 2/7.

Observa la resolución de estos ejercicios por el método de sustitución
Resuelve: 2x + 5y = 3 ; 3x − 2y = 1
1. De la primera ecuación despejamos la variable y y nos queda y = (3 − 2x)/5.
2. Luego, sustituimos este valor en la segunda ecuación y obtenemos 3x − 2·[(3 − 2x)/5] = 1.
3. Hacemos operaciones para determinar el valor de la variable x:
3x − 6/5 + 4x/5 = 1 ; 3x + 4x/5 = 1 + 6/5 ; (15x + 4x)/5 = (5 + 6)/5 ; 19x/5 = 11/5.
4. Eliminando los denominadores tenemos que 19x = 11, de donde x = 11/19.
5. Ahora, sustituimos este valor de x en la ecuación y = (3 − 2x)/5 para obtener el valor de la variable y:
y = [3 − 2(11/19)]/5 = (3 − 22/19)/5 = [(57 − 22)/19]/5 = (35/19)/5 = 35/95 = 7/19.""",
30: """Permutación
1. ¿De cuántas formas pueden diez personas estar sentadas en un banco, con capacidad para cuatro personas?
Procedimiento de solución: P(10,4) = 5040

2. Si no se permiten repeticiones:
a. ¿Cuántos números de tres dígitos se pueden formar con los 6 dígitos 2, 3, 5, 6, 7 y 9?
Procedimiento de solución: P(6,3) = 120

b. ¿Cuántos de estos números son menores que 600?
Procedimiento de solución: La característica de estos números menores que 600 es que deben empezar con cualquiera de los tres dígitos 2, 3 y 5. De esta forma la respuesta es 3 · 5 · 4 = 60 números menores que 600. Cada número colocado arriba de la línea representa el número de formas en la que puede ser llenado el espacio. Así, el número 3 representa el número de formas en que puede ser llenado el primer dígito del número de tres cifras. Luego, 5 representa el número de formas en que puede ser llenado el segundo dígito del número de tres cifras. Por último, 4 representa el número de formas en que puede ser llenado el tercer dígito del número de tres cifras. Se hace uso de la regla general de conteo para encontrar el número total de números menores que 600.

c. ¿Cuántos son pares?
Procedimiento de solución: la condición está sobre el último dígito: 5 · 4 · 2 = 40

d. ¿Cuántos son impares?
Procedimiento de solución: la condición está sobre el último dígito: 5 · 4 · 4 = 80

e. ¿Cuántos son múltiplos de 5?
Procedimiento de solución: la condición está sobre el último dígito: 5 · 4 · 1 = 20""",
31: """Combinación
Observa el procedimiento empleado para solucionar estos problemas.
1. Una señora tiene once amigos de confianza.
a. ¿De cuántas maneras puede invitar a cinco de ellos a comer?
Procedimiento de solución: C(11,5) = 462
b. ¿De cuántas formas puede invitar a cinco de ellos a comer si dos no van separados?
Procedimiento de solución: C(9,3) + C(9,5) = 210
c. ¿De cuántas formas puede invitar a cinco de ellos si dos no van juntos?
Procedimiento de solución: C(9,5) + C(9,4) + C(9,4) = 378

Combinación
2. Se desea escoger un comité de cinco personas entre ocho senadores del partido político PRI y cuatro del PAN. ¿De cuántas formas se puede escoger el comité si debe contener:
a. Exactamente tres del PAN?
Procedimiento de solución: C(4,3) · C(8,2) = 4 · 28 = 112
b. Al menos tres del PRI?
Procedimiento de solución: C(8,3) · C(4,2) + C(8,4) · C(4,1) + C(8,5) = 56 · 6 + 70 · 4 + 56 = 672
c. Dos del PAN y tres del PRI?
Procedimiento de solución: C(4,2) · C(8,3) = 6 · 56 = 336""",
}
