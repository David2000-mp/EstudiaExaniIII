# Lecciones y tarjetas de Comprensión lectora (+ Vocabulario PAEP). Redactadas por Claude desde la Guía EXANI-III 2025,
# EXPLICACIONEEJEMPLOS TEMASEXANIIII.pdf y COMPRENSIÓN LECTORA Sección Transversal.pdf. No es material oficial.
G = 'Guía EXANI-III 2025 (Ceneval), págs. 14-20'
T = 'EXPLICACIONEEJEMPLOS TEMASEXANIIII.pdf'
X = 'COMPRENSIÓN LECTORA Sección Transversal.pdf'
IDE, INT, EVA = 'Identificación de información', 'Interpretación', 'Evaluación de la forma y el contenido'
VOC = 'Vocabulario'

# (clave 'area|tema' -> [(título, texto, [ejemplos], fuente)])
LESSONS = {
 'lectora|' + IDE: [
  ('Información explícita e implícita',
   'Identificar información es localizar un dato con distintos criterios de búsqueda, aunque el texto traiga elementos que dificulten la tarea (otros datos parecidos, cifras, nombres). La información explícita está escrita tal cual (un dato, una fecha, un requisito); la implícita se deduce de lo escrito.\n\n'
   'Método: lee la pregunta antes que el texto, subraya mentalmente las palabras clave y vuelve al texto a comprobar. Desconfía de las opciones verdaderas pero que no responden lo que se pregunta, y de las que cambian un detalle (una cifra, una condición, un sujeto).',
   ['Ejemplo oficial: «De acuerdo con el párrafo III, ¿cuál es la actitud de Carlos durante la función?». El párrafo repite que «esperaba a los payasos», por eso la respuesta es expectación, no curiosidad ni aburrimiento.'],
   f'{G}; {T}, págs. 9-10'),
  ('Ideas principales y secundarias',
   'La idea principal es lo que sostiene todo el texto; las secundarias la apoyan con ejemplos, datos o explicaciones. Distingue el tema (de qué trata) de la idea central (qué se afirma sobre ese tema).\n\n'
   'La mejor respuesta a «¿cuál es la idea central?» abarca todo el texto: ni tan general que sirva para cualquier texto, ni tan particular que solo cubra un párrafo o un ejemplo.',
   ['En el texto sobre el cáncer de mama, la idea central es que la resiliencia contribuye a una mejor evolución de la enfermedad; «el optimismo determina la evolución» exagera lo que el texto dice.'],
   f'{G}; {X}, págs. 4-8 (texto de práctica)'),
  ('Textos de participación social: convocatorias y notas informativas',
   'La guía evalúa en este ámbito la convocatoria y la noticia. Una convocatoria se organiza en bloques: objetivo, perfil de quien puede participar, montos o plazos (a menudo en tabla), requisitos, forma de pago y datos de contacto. Una nota informativa combina cifras, comparaciones y gráficos.\n\n'
   'Para los reactivos con tablas: ubica la fila (etapa, vacuna, país) y la columna que pide la pregunta, y no mezcles datos de dos filas.',
   ['En el programa «Morelos Contigo», la segunda etapa ofrece de $5,500 a $8,000; por eso el monto máximo de esa etapa es $8,000.'],
   f'{G}, págs. 14-16; {X}, págs. 15-21'),
 ],
 'lectora|' + INT: [
  ('Inferencias',
   'Una inferencia es una conclusión que no está escrita, pero que se desprende de lo que el texto sí dice. Una inferencia válida se apoya en dos o más datos del texto y no necesita información de afuera.\n\n'
   'Descarta las opciones que generalizan («siempre», «todos»), que atribuyen al texto datos que no trae o que describen un método distinto al usado.',
   ['En el estudio de las pacientes, la conclusión que se sostiene es la basada en autorreportes (cuestionarios): ayudan a sobrellevar la enfermedad. La opción que habla de «métodos de observación de comportamiento» describe algo que el estudio no hizo.'],
   f'{G}, págs. 14-15; {X}, págs. 4-8'),
  ('Tema, mensaje y relación con el título',
   'El tema es de qué trata; el mensaje es lo que el autor quiere comunicar. En el cuento, el tema suele ser una idea sobre la experiencia humana (la frustración, la pérdida). El título cumple una función: puede nombrar el detonante de la historia, un símbolo o la tesis del ensayo.',
   ['Ejemplo oficial: en el relato «Esa boca» el tema central es la frustración por las ilusiones rotas, no la curiosidad insatisfecha, porque Carlos sí llega a ver a los payasos.',
    'En «La mancha de humedad», el título se relaciona con la imaginación de la niña porque la mancha detona sus fantasías.'],
   f'{G}, pág. 19; {X}, págs. 12-14'),
  ('Intención, propósito y postura del autor',
   'El propósito es para qué escribe el autor: informar, explicar, convencer, narrar o convocar. La postura es su actitud hacia el asunto (favorable, crítica, neutral). Se infiere de los adjetivos valorativos, del orden de los argumentos y de lo que enfatiza.\n\n'
   'En una reseña, los adjetivos de elogio («vasta panorámica», «extenso análisis») revelan una postura favorable aunque el texto sea expositivo. No confundas la postura del autor del texto con la del autor del libro reseñado.',
   [], f'{T}, págs. 9-12; {X}, págs. 1-3'),
  ('Significado contextual y causa-consecuencia',
   'El significado de una palabra o frase depende del contexto, no solo del diccionario. Pregúntate qué quiere decir ahí, qué rasgo del personaje o la situación la explica.\n\n'
   'En las relaciones causa-consecuencia, busca conectores («porque», «por eso», «de ahí que») y verifica que la causa sea anterior a la consecuencia en la historia.',
   ['Ejemplo oficial: «pobre diablo» no significa carecer de recursos; aquí es el payaso que finge una alegría que no siente.'],
   f'{G}, pág. 20'),
 ],
 'lectora|' + EVA: [
  ('Valorar la explicación de una idea y su aplicación',
   'En estos reactivos eliges la explicación adecuada de una idea del texto, o su valoración fuera del texto (extratextual): para qué sirve el contenido, a quién interesa, en qué ámbito se aplica. La respuesta debe estar justificada por lo que el texto dice, no solo ser razonable.',
   ['Un texto sobre factores que ayudan a las pacientes a afrontar el cáncer tiene aplicación en el ámbito sanitario, porque considera lo emocional en el tratamiento de las enfermedades.',
    'Una reseña de un libro sobre música y cerebro interesa sobre todo a personas que quieren conocer esa relación, no solo a especialistas.'],
   f'{G}, pág. 15; {X}, págs. 1-8'),
  ('Función de elementos del texto',
   'Evaluar la forma es explicar por qué el autor eligió un elemento: un ejemplo, una cifra, una metáfora, la voz del narrador, la ficción. Pregunta: ¿qué función cumple aquí? Por ejemplo, las fantasías de la niña hacen comprensible el relato porque la narradora recrea el mundo infantil a partir de ellas.',
   [], f'{G}, págs. 15-16; {X}, págs. 12-14'),
  ('Argumentos y textos comparados',
   'Con dos pasajes (A y B), aplica a cada uno las estrategias anteriores y concéntrate en semejanzas y diferencias. Pregunta si son equivalentes, similares, complementarios o contrastantes.\n\n'
   'Para evaluar un argumento, identifica la tesis, las razones que la apoyan y si la conclusión se sigue de ellas. Las expresiones despectivas («ideas ridículas») muestran desacuerdo con una teoría o una mirada del pasado desde el presente, según el contexto.',
   ['En el ejercicio de tu PDF, las líneas 21 a 28 del pasaje B buscan limitar la validez de la medida del cociente intelectual.'],
   f'{T}, págs. 10-12'),
 ],
 'extra|' + VOC: [
  ('Antónimos',
   'Los antónimos expresan ideas opuestas. Estrategias de tu PDF: 1) piensa un antónimo antes de ver las opciones; 2) cuidado con las palabras familiares que atraen la vista y parecen correctas; 3) si no reconoces la palabra, piensa en una frase donde la hayas oído; 4) considera también los significados secundarios; 5) clasifica gramaticalmente la palabra y descarta las opciones de otra clase (verbo, adjetivo, sustantivo); 6) lee todas las opciones antes de decidir.',
   ['LUMINOSIDAD → oscuridad. DERROTA → victoria (ganar es verbo y no sirve). EXAGERAR → reducir (de «ayuda exagerada», engrandecer).'],
   f'{T}, págs. 1-3'),
  ('Completar oraciones',
   'Busca claves de significado (el sentido lógico de la frase) y claves gramaticales (género, número, nexos como «del»). Las pistas del contexto, como lo que viene después del punto y coma o de una coma, suelen definir la palabra. Antes de ver las opciones, piensa una palabra que complete el sentido.\n\n'
   'En oraciones de dos espacios: prueba la primera palabra de cada opción y descarta los pares que no tienen sentido; si hay un contraste («aún», «sin embargo»), el par debe contrastar.',
   ['«Si alguien ______ sin gracia una anécdota jocosa, ______ a sus oyentes en lugar de divertirlos»: narra – aburrirá.', '«…probar la ______ de la rata; qué tan bien se ajustaba…»: adaptabilidad.'],
   f'{T}, págs. 3-6'),
  ('Analogías',
   'Identifica la relación entre el par inicial y busca el par con la misma relación, respetando el orden de los conceptos. Tipos: sinonimia, contraste (antónimos), categorización (misma categoría), predicación (A causa/hace/produce B), subordinación (A es un elemento de la clase B), parte-todo y todo-parte, y necesidad o función.',
   ['penuria : prosperidad → miseria : abundancia (contraste).', 'diluvio : inundación → terremoto : desastre se invierte; la relación correcta conserva el orden causa-efecto.', 'ratón : ratonera → conejo : madriguera (vive en).'],
   f'{T}, págs. 6-9'),
 ],
}

# (clave 'area|tema', subtema, dificultad, frente, reverso, cloze o None)
CARDS = [
 ('lectora|' + IDE, 'Explícita', 'basica', '¿Qué es la información explícita?', 'La que está escrita en el texto tal cual (dato, fecha, requisito).', None),
 ('lectora|' + IDE, 'Implícita', 'basica', '¿Qué es la información implícita?', 'La que no está escrita pero se deduce de lo que el texto dice.', None),
 ('lectora|' + IDE, 'Método', 'basica', '¿Qué conviene hacer antes de leer el texto en un reactivo?', 'Leer la pregunta y ubicar sus palabras clave.', None),
 ('lectora|' + IDE, 'Método', 'intermedia', '¿Qué trampa tienen las opciones que cambian un detalle?', 'Son parecidas a lo que dice el texto pero alteran una cifra, condición o sujeto.', None),
 ('lectora|' + IDE, 'Ideas', 'basica', '¿Qué diferencia hay entre tema e idea central?', 'El tema es de qué trata; la idea central es lo que se afirma sobre ese tema.', None),
 ('lectora|' + IDE, 'Ideas', 'basica', '', 'La idea principal sostiene el texto; las ideas secundarias la apoyan.', 'La idea {{c1::principal}} sostiene el texto; las ideas {{c2::secundarias}} la apoyan.'),
 ('lectora|' + IDE, 'Ideas', 'intermedia', '¿Cómo debe ser la mejor opción de idea central?', 'Que abarque todo el texto, sin ser demasiado general ni demasiado particular.', None),
 ('lectora|' + IDE, 'Convocatoria', 'basica', '¿Qué bloques suele tener una convocatoria?', 'Objetivo, perfil, montos o plazos, requisitos, forma de pago y contacto.', None),
 ('lectora|' + IDE, 'Tablas', 'intermedia', '¿Cómo se lee un dato en una tabla?', 'Ubicando la fila y la columna que pide la pregunta, sin mezclar filas.', None),
 ('lectora|' + IDE, 'Textos oficiales', 'basica', '¿Qué textos del ámbito de participación social evalúa el EXANI-III?', 'Convocatoria y noticia.', None),
 ('lectora|' + IDE, 'Textos oficiales', 'basica', '¿Qué textos del ámbito de estudio evalúa?', 'Artículo de investigación y ensayo académico.', None),
 ('lectora|' + IDE, 'Textos oficiales', 'basica', '¿Qué textos del ámbito literario evalúa?', 'Cuento y ensayo literario.', None),

 ('lectora|' + INT, 'Inferencia', 'basica', '¿Qué es una inferencia?', 'Una conclusión que no está escrita pero se desprende de lo que el texto dice.', None),
 ('lectora|' + INT, 'Inferencia', 'intermedia', '¿En qué debe apoyarse una inferencia válida?', 'En dos o más datos del texto, sin información externa.', None),
 ('lectora|' + INT, 'Inferencia', 'intermedia', '¿Qué opciones suelen ser incorrectas en una inferencia?', 'Las que generalizan («siempre», «todos») o atribuyen al texto datos que no trae.', None),
 ('lectora|' + INT, 'Propósito', 'basica', '¿Qué es el propósito del autor?', 'Para qué escribe: informar, explicar, convencer, narrar o convocar.', None),
 ('lectora|' + INT, 'Postura', 'basica', '¿Cómo se reconoce la postura del autor?', 'Por los adjetivos valorativos, el orden de los argumentos y lo que enfatiza.', None),
 ('lectora|' + INT, 'Postura', 'intermedia', '¿Qué revelan adjetivos como «vasta panorámica» en una reseña?', 'Una postura favorable del autor hacia el libro.', None),
 ('lectora|' + INT, 'Tema', 'basica', '', 'El mensaje es lo que el autor quiere comunicar con el texto.', 'El {{c1::mensaje}} es lo que el autor quiere comunicar con el texto.'),
 ('lectora|' + INT, 'Tema', 'intermedia', '¿Cuál es el tema del relato «Esa boca» (guía oficial)?', 'La frustración por las ilusiones rotas.', None),
 ('lectora|' + INT, 'Título', 'intermedia', '¿Qué funciones puede cumplir el título?', 'Nombrar el detonante de la historia, ser un símbolo o expresar la tesis.', None),
 ('lectora|' + INT, 'Contexto', 'intermedia', '¿Qué significa «pobre diablo» en «Esa boca»?', 'El payaso que finge una felicidad que no siente.', None),
 ('lectora|' + INT, 'Contexto', 'basica', '¿De qué depende el significado de una palabra en un texto?', 'Del contexto en que aparece.', None),
 ('lectora|' + INT, 'Causa-consecuencia', 'intermedia', '¿Qué conectores señalan causa-consecuencia?', '«Porque», «por eso», «de ahí que».', None),

 ('lectora|' + EVA, 'Valoración', 'basica', '¿Qué es una valoración extratextual?', 'Juzgar el texto fuera de él: su utilidad, a quién interesa o en qué ámbito se aplica.', None),
 ('lectora|' + EVA, 'Valoración', 'intermedia', 'Si un texto considera lo emocional en el tratamiento de enfermedades, ¿en qué ámbito se aplica?', 'En el ámbito sanitario.', None),
 ('lectora|' + EVA, 'Forma', 'basica', '¿Qué se evalúa en la forma de un texto?', 'Por qué el autor eligió un recurso (ejemplo, cifra, metáfora, narrador).', None),
 ('lectora|' + EVA, 'Forma', 'intermedia', '¿Para qué sirven las fantasías de la niña en «La mancha de humedad»?', 'Para que la narradora recree el mundo infantil y se entienda el relato.', None),
 ('lectora|' + EVA, 'Textos comparados', 'basica', '¿Qué relaciones se buscan entre los pasajes A y B?', 'Equivalencia, similitud, complemento o contraste.', None),
 ('lectora|' + EVA, 'Textos comparados', 'intermedia', '¿En qué debes concentrarte al comparar dos pasajes?', 'En sus semejanzas y diferencias.', None),
 ('lectora|' + EVA, 'Argumentos', 'basica', '¿Cuáles son las partes de un argumento?', 'Tesis, razones que la apoyan y conclusión.', None),
 ('lectora|' + EVA, 'Argumentos', 'avanzada', '¿Qué indican expresiones como «ideas ridículas» sobre el autor?', 'Su desacuerdo con una teoría o una mirada del pasado desde el presente, según el contexto.', None),
 ('lectora|' + EVA, 'Método', 'intermedia', '¿Qué debe cumplir la respuesta a una pregunta de valoración?', 'Estar justificada por lo que dice el texto, no solo ser razonable.', None),
 ('lectora|' + EVA, 'Método', 'basica', '¿Qué pregunta ayuda a evaluar un elemento del texto?', '¿Qué función cumple aquí?', None),

 ('extra|' + VOC, 'Antónimos', 'basica', '¿Qué conviene hacer antes de ver las opciones de un antónimo?', 'Pensar un antónimo propio de la palabra.', None),
 ('extra|' + VOC, 'Antónimos', 'basica', 'Antónimo de LUMINOSIDAD', 'Oscuridad.', None),
 ('extra|' + VOC, 'Antónimos', 'intermedia', '¿Por qué conviene clasificar gramaticalmente la palabra?', 'Para descartar opciones de otra clase (verbos, adjetivos, sustantivos).', None),
 ('extra|' + VOC, 'Antónimos', 'intermedia', '¿Qué trampa tienen las palabras familiares entre las opciones?', 'Atraen la atención y parecen correctas, pero con una segunda mirada no lo son.', None),
 ('extra|' + VOC, 'Oraciones', 'basica', '¿Qué dos tipos de claves ayudan a completar oraciones?', 'De significado (sentido lógico) y gramaticales (género, número, nexos).', None),
 ('extra|' + VOC, 'Oraciones', 'intermedia', 'En oraciones de dos espacios, ¿qué se hace primero?', 'Probar la primera palabra de cada opción y descartar los pares sin sentido.', None),
 ('extra|' + VOC, 'Oraciones', 'intermedia', 'Si la oración tiene un contraste («aún»), ¿cómo debe ser el par de palabras?', 'Debe contrastar también.', None),
 ('extra|' + VOC, 'Analogías', 'basica', '¿Qué se hace primero en una analogía?', 'Identificar la relación entre el par inicial.', None),
 ('extra|' + VOC, 'Analogías', 'intermedia', 'penuria : prosperidad →', 'miseria : abundancia (relación de contraste).', None),
 ('extra|' + VOC, 'Analogías', 'intermedia', '¿Por qué importa el orden de los conceptos?', 'Invertirlo cambia la relación (A causa B no es B causa A).', None),
 ('extra|' + VOC, 'Analogías', 'basica', '', 'Tipos de analogía: sinonimia, contraste, categorización, predicación, subordinación y parte-todo.', 'Tipos de analogía: sinonimia, {{c1::contraste}}, categorización, predicación, subordinación y parte-todo.'),
 ('extra|' + VOC, 'Analogías', 'avanzada', 'ratón : ratonera →', 'conejo : madriguera (vive en).', None),
]
