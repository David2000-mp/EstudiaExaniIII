# Explicaciones ampliadas («por qué se resuelve así») de los problemas que van a las tarjetas curadas.
# Sustituyen a la explicación corta del banco solo dentro de la tarjeta. id -> texto.
EXPL = {
 # Pensamiento matemático
 'mae-05-1': 'Factoriza: 24 = 2³·3 y 36 = 2²·3². El MCD toma los factores comunes con el menor exponente: 2²·3 = 12. No es 72: ese es el mcm (mayor exponente: 2³·3² = 72). 24 no divide a 36 y 6 sí es divisor común, pero no el mayor.',
 'mae-62-1': '5 − x < 2. Resta 5: −x < −3. Al multiplicar o dividir por −1 la desigualdad se invierte: x > 3. El error típico es olvidar invertir el signo. Verifica con x = 4: 5 − 4 = 1 < 2.',
 'mae-14-3': 'Los ángulos colaterales internos están entre las paralelas y del mismo lado de la transversal: son suplementarios (suman 180°). 180° − 124° = 56°. Que fueran iguales (124°) ocurre con los alternos internos o los correspondientes.',
 'mae-53-1': 'Regla de la potencia término por término: la derivada de 5x³ es 5·3x² = 15x², y la de 2x es 2. Resultado: 15x² + 2. Errores comunes: dejar el exponente 3 (15x³) o no derivar el segundo término.',
 'mae-63-1': 'f′(x) = 3x² vale 0 en x = 0, así que x = 0 es un punto crítico. Pero 3x² ≥ 0 a ambos lados: la función crece antes y después, no cambia de creciente a decreciente. Por eso no es máximo ni mínimo local (es un punto de inflexión). Que f′ = 0 no basta para tener un extremo.',
 'mae-64-2': 'El área geométrica se obtiene integrando (curva superior − curva inferior). Si las curvas se cruzan, cambia cuál está arriba; por eso se hallan las intersecciones y se divide el intervalo en tramos. Con una sola integral, las partes positivas y negativas se cancelarían y no darían el área.',
 'mae-20-1': 'Unión: 20 + 12 − 5 = 27. Se resta la intersección porque los 5 que juegan ambos deportes se contaron dos veces. 32 resultaría de sumar sin restar.',
 'mae-56-2': 'En un grupo el orden no importa: son combinaciones. C(6,3) = 6!/(3!·3!) = 720/36 = 20. El 120 (6·5·4) cuenta permutaciones, y cada grupo se repetiría 3! = 6 veces; al dividir 120/6 también obtienes 20.',
 'mae-22-1': 'Ambos conjuntos tienen media 5, pero 1, 5, 9 se alejan más de ella (desviaciones −4, 0, 4 frente a −1, 0, 1). Mayor dispersión equivale a mayor desviación estándar.',
 'mae-57-1': 'Q3 es el valor por debajo del cual queda aproximadamente 75 % de los datos ordenados. Q1 deja 25 % y Q2 es la mediana (50 %). Los cuartiles dividen los datos en cuatro partes.',
 'mat-009': 'cos 60° = 1/2 es un valor notable (igual que sen 30°). Los valores de 60° son sen 60° = √3/2 y cos 60° = 1/2; √3/2 sería el coseno de 30°.',
 'sim1-043': 'Cada muchacha baila con una más: María con 9, Olga con 10, …, la k-ésima con 8 + k. Guillermina, la última, bailó con todos los muchachos. Si hay g muchachas y b muchachos, g + b = 20 y b = 8 + g. Entonces 2g + 8 = 20, g = 6 y b = 14.',
 # Pensamiento analítico y vocabulario (Práctica extra)
 'mae-25-1': 'Se suman cantidades crecientes: 1 + 2 = 3, 3 + 3 = 6, 6 + 4 = 10, 10 + 5 = 15; después se suma 6: 15 + 6 = 21. Son los números triangulares.',
 'mae-58-1': 'La relación es profesión → lugar habitual de trabajo: el médico trabaja en el hospital y el maestro en la escuela. Estudiante, pizarra y libro son personas o herramientas, no el lugar.',
 'mae-58-2': 'Se aplican las dos operaciones en orden: duplicar 4 da 8 y sumar 1 da 9.',
 'mae-26-1': 'Efímero significa de muy corta duración; su antónimo es duradero. Fugaz, breve y pasajero son sinónimos: es la trampa clásica de los antónimos. Piensa el opuesto antes de ver las opciones.',
 'mae-26-2': 'Elocuente es quien se expresa con claridad y eficacia; su sinónimo es expresivo. Callado, torpe y confuso expresan lo contrario.',
 'mae-59-1': 'La segunda parte explica la razón del primer enunciado: fue exploratorio porque no había antecedentes suficientes. «Aunque» y «sin embargo» marcan contraste, que aquí no hay; «por lo tanto» invertiría causa y efecto.',
 'sim2-054': 'Indulgente (que perdona con facilidad) e intransigente (que no cede) son opuestos. Recalcitrante-contumaz, dúctil-dócil y condescendiente-tolerante son pares casi sinónimos.',
 # Redacción
 'mae-60-1': '«Como llovía, se canceló el evento» expresa la misma causa con menos palabras. «En virtud de que», «debido a la circunstancia de que» y «dado el hecho de que» son rodeos innecesarios: la precisión y la economía expresiva piden la forma más directa.',
 # Metodología
 'mae-35-2': 'Una hipótesis es falsable cuando se puede especificar qué evidencia posible la contradiría. No significa que sea falsa ni que ya esté refutada: significa que puede someterse a prueba (criterio de Popper, racionalismo crítico).',
 'mae-34-1': 'El conocimiento es científico por su sistematicidad, su contrastación y su apoyo en evidencia. No basta con que lo afirme una autoridad, sea popular o se transmita por tradición.',
 # Inglés
 'mae-51-1': '«Yesterday» marca un tiempo definido en el pasado, por eso se usa el simple past: conducted. Conduct y conducts son presente; conducting necesitaría un auxiliar (was conducting).',
 'mae-51-2': 'La segunda cláusula es una consecuencia de la limitación de los datos, por eso el conector es therefore (por lo tanto). However marca contraste; although, concesión; because, causa, pero aquí la causa es la primera cláusula.',
 'paep-VII-01': 'Es un hecho habitual del presente: present simple. Con he/she/it el verbo lleva -s: speaks. «is speak» y «speaking» sin auxiliar son incorrectas; «spoken» es participio y necesita have/has o be.',
 'paep-VII-02': '«All this week» indica una acción en curso en el periodo actual: present continuous. Sujeto plural (Tim and Don) → are staying. «are stayed» mezcla la pasiva; «is staying» no concuerda; «could stayed» es incorrecto.',
 'mae-50-1': '«Therefore» introduce una conclusión o consecuencia que se desprende de lo anterior (por lo tanto). Un contraste usaría however; un ejemplo, for example; una condición, if o unless.',
 'mae-52-1': '«Consistent with» significa en concordancia con: los hallazgos son compatibles con investigaciones previas. No significa «en desacuerdo».',
 'mae-50-2': '«May» expresa posibilidad, no certeza: «may indicate» = posiblemente indica. En escritura académica se usa para no sobreafirmar. «Proves» o «definitely» expresarían certeza.',
 'mae-52-2': '«Address» como verbo en contexto académico significa abordar o tratar: los autores abordan una limitación. No significa ignorar ni ocultar; «enviar una carta» (dirigir) no encaja en el contexto.',
}
