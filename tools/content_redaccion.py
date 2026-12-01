# Lecciones y tarjetas de Redacción indirecta. Redactadas por Claude a partir de EXPLICACIONEEJEMPLOS TEMASEXANIIII.pdf
# (págs. indicadas en cada sección). Lo que el PDF no cubre se marca "conocimiento general". No es material oficial.
T = 'EXPLICACIONEEJEMPLOS TEMASEXANIIII.pdf'
COM, GRA, ORT = 'Comunicativa', 'Gramatical y semántica', 'Ortográfica'
GEN = 'Conocimiento general (no está en tus PDFs); el temario oficial lo incluye'

# (tema, [(título, texto, [ejemplos], fuente)])
LESSONS = {
 COM: [
  ('La oración y sus partes',
   'Una oración comunica algo acerca de una entidad. Tiene sujeto (de quién se dice algo) y predicado (lo que se dice), y el predicado necesita un verbo conjugado.\n\n'
   'Los verboides no son verbos conjugados: el participio (-ado, -ido, -to, -so, -cho), el gerundio (-ando, -iendo, -yendo) y el infinitivo (-ar, -er, -ir). Un enunciado que solo trae verboides es un fragmento, no una oración completa.\n\n'
   'Hay oraciones simples (un solo verbo conjugado) y compuestas (varias). El sujeto puede estar implícito.',
   ['«Lo dijimos muy claro»: oración completa (sujeto implícito «nosotros» + verbo conjugado «dijimos»).',
    '«Permaneciendo callados»: fragmento (gerundio y participio, sin verbo conjugado).',
    '«Tratar de atender a sus necesidades»: fragmento (infinitivos).',
    '«Cuando transcurran cinco años»: fragmento; el verbo va introducido por «cuando» y falta la oración principal. Completa: «Cuando transcurran cinco años, podremos realizar un nuevo contrato».'],
   f'{T}, págs. 34-41'),
  ('El párrafo',
   'El párrafo es un conjunto de frases relacionadas que desarrollan un único tema. Está entre la oración y el apartado. Se distingue porque empieza con mayúscula en línea nueva y termina en punto y aparte; puede tener varios periodos separados por puntos, comas o punto y coma.\n\n'
   'Para ordenar oraciones (reactivo típico): busca la que introduce el tema sin depender de otra; sigue los conectores y pronombres que remiten a lo ya dicho; la conclusión suele ir al final.',
   [], f'{T}, págs. 61-66 (la parte de ordenar oraciones es consejo general)'),
  ('Enlaces entre oraciones y párrafos',
   'Los enlaces guían al lector y dan orden al texto. Conviene ponerlos en posiciones importantes (inicio de frase o párrafo) y no abusar de ellos.\n\n'
   'Tipos frecuentes: adición (además, también), contraste (sin embargo, no obstante), causa (porque, ya que), consecuencia (por lo tanto, en consecuencia), orden (primero, finalmente), ejemplo (por ejemplo) y conclusión (en resumen).',
   [], f'{T}, págs. 80-83 (la clasificación de enlaces es resumen general)'),
  ('Cómo escoger las palabras',
   'Recomendaciones de tu PDF: 1) no repetir palabras: sustituye por sinónimos o pronombres; 2) evitar muletillas (expresiones que se repiten por costumbre); 3) eliminar comodines (palabras muy genéricas como «cosa» o «hacer»); 4) preferir palabras cortas y sencillas; 5) preferir las formas más populares; 6) evitar verbos fáciles; 7) usar enlaces.',
   ['Evita: «hace cosas importantes». Mejor: «realiza investigaciones relevantes».'], f'{T}, pág. 83'),
  ('Cualidades de la redacción y registro',
   'El texto debe ser claro (sin dudas ni equívocos), concreto (abreviar a lo esencial, sin párrafos de relleno) y sencillo. En un contexto académico se usa un registro formal, sucinto e impersonal, sin exageraciones ni tono coloquial.\n\n'
   'Ejemplo oficial de la guía Ceneval: para el objetivo de un proyecto de investigación es adecuada la versión formal y sucinta («En el presente trabajo, analizaremos…»); no el estilo pretencioso ni el informal descuidado.',
   [], f'{T}, pág. 84; Guía EXANI-III 2025, págs. 23-24'),
  ('La composición (PAEP)',
   'La composición del PAEP pide unas 300 palabras (una cuartilla y media). Tres pasos: preescritura (preparar, planear, documentarse), escritura (organizar definitivamente las ideas y redactar) y revisión (lectura crítica y corrección).\n\n'
   'Nota: el EXANI-III de Ceneval evalúa la redacción de forma indirecta (eliges fragmentos bien escritos); no pide escribir una composición.',
   [], f'{T}, págs. 70-80'),
 ],
 GRA: [
  ('Concordancia',
   'Concordancia verbal: el verbo coincide con su sujeto en número y persona (el sujeto puede ser implícito). Concordancia nominal: artículo, sustantivo y adjetivo coinciden en género y número. Los pronombres deben remitir sin duda a su referente.\n\n'
   'Regla de la guía oficial: dos sustantivos singulares de distinto género van en plural masculino y cada uno lleva su determinante.',
   ['Correcto: «El vestido y la chamarra nuevos son regalos de mi madre».',
    'Incorrecto: «Las autoridades y comerciantes se enfrentaron…» (falta el determinante «los» para «comerciantes»).',
    '«Marcelo tomó la llave y el libro y se los llevó»: «los» remite a la llave y el libro, por eso es plural.'],
   f'{T}, págs. 40-45; Guía EXANI-III 2025, pág. 25'),
  ('Ambigüedad (anfibología)',
   'Hay anfibología cuando la construcción permite dos interpretaciones, casi siempre por la colocación de un modificador o por un pronombre posesivo poco claro. Se corrige reordenando o nombrando al referente.',
   ['«Rosario ofreció una fiesta a Carolina en su casa»: ¿de quién es la casa?',
    '«Compró un juguete para el niño que estaba en oferta»: parece que el niño estaba en oferta. Mejor: «Compró el juguete que estaba en oferta para el niño».',
    '«En esa tienda venden ropa a personas de segunda»: ¿quién es de segunda?'],
   f'{T}, págs. 44-46'),
  ('Redundancia',
   'La redundancia es usar ideas o palabras inútiles porque ya están implicadas en el significado de otras. Algunas son obvias («subir para arriba») y otras se disfrazan de lenguaje técnico.',
   ['«Dos especies diferentes»: «diferentes» sobra, dos especies no pueden ser iguales.',
    '«Hasta el presente se conocen…»: «hasta el presente» es redundante.',
    '«Resultados estadísticamente significativos»: «significativos» ya implica análisis estadístico.'],
   f'{T}, págs. 46-48'),
  ('Uso del gerundio',
   'El gerundio expresa un complemento circunstancial, como un adverbio. Reglas de tu PDF:\n\n'
   '1) Referido a un verbo personal, su acción debe ser simultánea o anterior a la del verbo, nunca posterior (error típico: «gerundio de posterioridad»).\n\n'
   '2) Después de «estar», expresa acción continuada o durativa; no sirve para actos instantáneos.\n\n'
   '3) No debe usarse como adjetivo, por su carácter adverbial (excepciones: «hirviendo» y «ardiendo»).',
   ['Correcto: «Estudia escuchando música» (simultáneo).', 'Incorrecto: «Salió de casa llegando a la escuela» (acción posterior).',
    'Incorrecto: «Una caja conteniendo libros» (como adjetivo). Mejor: «una caja que contiene libros».'],
   f'{T}, págs. 49-53'),
  ('Barbarismos y vocablos innecesarios',
   'Importar palabras para sustituir otras bien conocidas no enriquece el idioma. En la escritura formal se prefieren las formas españolas.',
   ['mouse → ratón; printer → impresora; email → correo electrónico; attachment → anexo.', 'accesar → acceder; data → datos; sobrelapar → sobreponer; monitorear → controlar, seguir o verificar.'],
   f'{T}, págs. 54-55'),
  ('Uso de preposiciones y sus errores',
   'Tu PDF lista las preposiciones (a, ante, bajo, con, contra, de, desde, durante, en, entre, hacia, hasta, para, por, según, sin, sobre, tras…) y clasifica los errores: por sustitución (se usa una en lugar de otra), por aumento (sobra una), por omisión (falta una), por dislocación (mal colocada), aísmo y dequeísmo.\n\n'
   'Dequeísmo: usar «de que» donde no corresponde. Queísmo: omitir «de» cuando sí corresponde. Truco: convierte la oración en pregunta. «Pienso que…» → ¿qué pienso? (sin «de»). «Me alegro de que…» → ¿de qué me alegro? (con «de»).\n\n'
   'Los ejemplos de aísmo y de los demás errores están como imagen en las págs. 57-59; revísalos ahí.',
   ['Correcto: «Estoy seguro de que triunfará». Incorrecto: «Se puede tener confianza que esa proposición es buena» (queísmo: falta «de»).'],
   f'{T}, págs. 55-61'),
 ],
 ORT: [
  ('Homófonos y parónimos',
   'Homófonos: suenan igual pero se escriben distinto y significan distinto. Parónimos: son semejantes en casi todas sus letras pero tienen significados diferentes. Las grafías en juego son b/v, g/j, c/s/z/x y la h.\n\n'
   'Elige la palabra según el sentido de la frase, no por cómo suena.',
   ['vasto (amplio) / basto (tosco); bienes (posesiones) / vienes (de venir).', 'tuvo (de tener) / tubo (conducto); revelar (descubrir) / rebelar (sublevar).',
    'gira (viaje) / jira (trozo de tela o merienda campestre); haber (verbo) / a ver (preposición + ver).', 'hecho (de hacer) / echo (de echar); honda (profunda) / onda; hatajo (grupo) / atajo (camino corto).',
    'aprehender (capturar) / aprender; aprehensión (captura) / aprensión (temor); hayas (de haber) / hallas (de hallar).', 'consejo (recomendación) / concejo (ayuntamiento); perjuicio (daño) / prejuicio (juicio previo).',
    'abajo (adverbio) / a bajo (preposición + adjetivo); vez (ocasión) / ves (de ver).'],
   f'{T}, págs. 67-69; Guía EXANI-III 2025, pág. 26 (ejemplo de b/v)'),
  ('Acentuación',
   'Palabras agudas (acento en la última sílaba) llevan tilde si terminan en n, s o vocal. Graves (penúltima) llevan tilde si NO terminan en n, s o vocal. Esdrújulas y sobresdrújulas siempre llevan tilde.\n\n'
   'Tilde diacrítica en monosílabos: tú/tu, él/el, mí/mi, sí/si, té/te, dé/de, sé/se, más/mas. El hiato con vocal cerrada tónica lleva tilde (día, país).',
   ['canción (aguda en n), árbol (grave que no termina en n, s ni vocal), cámara (esdrújula).'], f'{GEN} (el PDF no desarrolla acentuación)'),
  ('Puntuación',
   'La coma separa enumeraciones, vocativos, incisos y suele ir después de un conector inicial; nunca separa el sujeto de su verbo. El punto y coma separa elementos largos o con comas internas. Los dos puntos anuncian una enumeración, una cita o una explicación.',
   ['Incorrecto: «Los alumnos de la escuela, aprobaron el examen» (coma entre sujeto y verbo).'], f'{GEN} (el PDF no desarrolla puntuación)'),
 ],
}

# (tema, subtema, dificultad, frente, reverso, cloze o None)
CARDS = [
 (COM, 'Oración', 'basica', '¿Qué elementos tiene una oración completa?', 'Sujeto (puede ser implícito) y predicado con verbo conjugado.', None),
 (COM, 'Oración', 'basica', '¿Cuáles son los verboides?', 'Participio (-ado, -ido…), gerundio (-ando, -iendo) e infinitivo (-ar, -er, -ir). No son verbos conjugados.', None),
 (COM, 'Oración', 'intermedia', '', 'Una oración sin verbo conjugado es un fragmento.', 'Una oración sin verbo {{c1::conjugado}} es un fragmento.'),
 (COM, 'Oración', 'intermedia', '¿Por qué «Cuando transcurran cinco años» no es una oración completa?', 'Porque el verbo va introducido por «cuando» y falta la oración principal.', None),
 (COM, 'Oración', 'basica', '¿Es «Lo dijimos muy claro» una oración completa?', 'Sí: sujeto implícito «nosotros» y verbo conjugado «dijimos».', None),
 (COM, 'Párrafo', 'basica', '¿Qué es un párrafo?', 'Conjunto de frases relacionadas que desarrollan un único tema; empieza con mayúscula en línea nueva y termina en punto y aparte.', None),
 (COM, 'Párrafo', 'intermedia', 'Al ordenar oraciones, ¿cuál se busca primero?', 'La que introduce el tema sin depender de otra oración.', None),
 (COM, 'Enlaces', 'basica', '¿Dónde conviene colocar los enlaces?', 'En posiciones importantes: inicio de frase o de párrafo. Sin abusar de ellos.', None),
 (COM, 'Enlaces', 'basica', '¿Qué expresan «sin embargo» y «no obstante»?', 'Contraste.', None),
 (COM, 'Enlaces', 'intermedia', '¿Qué expresan «por lo tanto» y «en consecuencia»?', 'Consecuencia.', None),
 (COM, 'Palabras', 'basica', '¿Qué es una muletilla?', 'Expresión que se repite por costumbre y llena vacíos de contenido.', None),
 (COM, 'Palabras', 'basica', '¿Qué es una palabra comodín?', 'Un nombre, verbo o adjetivo muy genérico («cosa», «hacer») que conviene sustituir por una palabra precisa.', None),
 (COM, 'Cualidades', 'basica', '', 'El texto debe ser claro, concreto y sencillo.', 'El texto debe ser {{c1::claro}}, concreto y sencillo.'),
 (COM, 'Registro', 'intermedia', '¿Qué registro corresponde a un proyecto de investigación?', 'Formal, sucinto e impersonal; sin exageración ni tono coloquial.', None),
 (COM, 'Composición', 'basica', '¿Cuáles son los tres pasos de la escritura eficiente?', 'Preescritura, escritura y revisión.', None),
 (COM, 'Composición', 'basica', '¿Cuántas palabras tiene la composición del PAEP?', 'Unas 300 (cuartilla y media).', None),

 (GRA, 'Concordancia', 'basica', '¿Cómo concuerdan dos sustantivos singulares de distinto género?', 'En plural masculino, y cada uno lleva su determinante.', None),
 (GRA, 'Concordancia', 'basica', '¿Con qué debe concordar el verbo?', 'Con su sujeto, en número y persona (aunque sea implícito).', None),
 (GRA, 'Ambigüedad', 'basica', '¿Qué es la anfibología?', 'Construcción que permite dos interpretaciones, casi siempre por la colocación de un modificador.', None),
 (GRA, 'Ambigüedad', 'intermedia', '¿Cómo se corrige una oración ambigua?', 'Reordenando los elementos o nombrando claramente al referente.', None),
 (GRA, 'Redundancia', 'basica', '¿Qué es la redundancia?', 'Usar ideas o palabras inútiles porque ya están implicadas en otras.', None),
 (GRA, 'Redundancia', 'intermedia', '¿Qué sobra en «dos especies diferentes»?', 'La palabra «diferentes»: dos especies no pueden ser iguales.', None),
 (GRA, 'Redundancia', 'intermedia', '¿Por qué «resultados estadísticamente significativos» es redundante?', '«Significativos» ya implica un análisis estadístico.', None),
 (GRA, 'Gerundio', 'basica', '¿Qué tiempo debe tener la acción del gerundio respecto al verbo principal?', 'Simultánea o anterior, nunca posterior.', None),
 (GRA, 'Gerundio', 'intermedia', '', 'El gerundio no debe usarse como adjetivo; las excepciones son hirviendo y ardiendo.', 'El gerundio no debe usarse como {{c1::adjetivo}}; las excepciones son hirviendo y ardiendo.'),
 (GRA, 'Gerundio', 'intermedia', '¿Qué expresa el gerundio después de «estar»?', 'Acción continuada, repetida o durativa (no actos instantáneos).', None),
 (GRA, 'Gerundio', 'avanzada', '¿Qué error es «Salió de casa llegando a la escuela»?', 'Gerundio de posterioridad: la acción del gerundio es posterior a la del verbo.', None),
 (GRA, 'Barbarismos', 'basica', '¿Cuál es la forma española de «mouse», «printer» y «email»?', 'Ratón, impresora y correo electrónico.', None),
 (GRA, 'Barbarismos', 'intermedia', '¿Qué se usa en lugar de «accesar» y «data»?', 'Acceder y datos.', None),
 (GRA, 'Preposiciones', 'intermedia', '¿Cuáles son los errores en el uso de preposiciones según tu PDF?', 'Sustitución, aumento, omisión, dislocación, aísmo y dequeísmo.', None),
 (GRA, 'Preposiciones', 'intermedia', '¿Qué es el dequeísmo?', 'Usar «de que» donde no corresponde («Pienso de que…»).', None),
 (GRA, 'Preposiciones', 'avanzada', '¿Qué es el queísmo?', 'Omitir «de» cuando corresponde («Tengo confianza que…» en lugar de «de que»).', None),
 (GRA, 'Preposiciones', 'avanzada', '¿Qué truco sirve para detectar el dequeísmo?', 'Convertir la oración en pregunta: «¿qué pienso?» (sin «de»); «¿de qué me alegro?» (con «de»).', None),

 (ORT, 'Homófonos', 'basica', '¿Qué son los homófonos?', 'Palabras que suenan igual pero se escriben distinto y significan algo diferente.', None),
 (ORT, 'Parónimos', 'basica', '¿Qué son los parónimos?', 'Palabras casi iguales en su escritura pero con significados diferentes.', None),
 (ORT, 'Pares', 'basica', 'vasto / basto', 'vasto = amplio; basto = tosco.', None),
 (ORT, 'Pares', 'basica', 'bienes / vienes', 'bienes = posesiones; vienes = verbo venir.', None),
 (ORT, 'Pares', 'basica', 'tuvo / tubo', 'tuvo = verbo tener; tubo = conducto.', None),
 (ORT, 'Pares', 'basica', 'revelar / rebelar', 'revelar = descubrir; rebelar = sublevar.', None),
 (ORT, 'Pares', 'intermedia', 'aprehender / aprender', 'aprehender = capturar; aprender = adquirir conocimiento.', None),
 (ORT, 'Pares', 'intermedia', 'aprehensión / aprensión', 'aprehensión = captura; aprensión = temor o recelo.', None),
 (ORT, 'Pares', 'intermedia', 'hayas / hallas', 'hayas = subjuntivo de haber; hallas = verbo hallar.', None),
 (ORT, 'Pares', 'intermedia', 'consejo / concejo', 'consejo = recomendación (u órgano); concejo = ayuntamiento.', None),
 (ORT, 'Pares', 'intermedia', 'perjuicio / prejuicio', 'perjuicio = daño; prejuicio = juicio previo.', None),
 (ORT, 'Pares', 'intermedia', 'hecho / echo', 'hecho = verbo hacer; echo = verbo echar.', None),
 (ORT, 'Pares', 'basica', '', 'Abajo es adverbio; a bajo precio se escribe separado.', 'Se escribe {{c1::abajo}} (junto) como adverbio de lugar; «a bajo precio» va separado.'),
 (ORT, 'Grafías', 'basica', '¿Qué grafías provocan más homófonos?', 'b/v, g/j, c/s/z/x y la h.', None),
 (ORT, 'Acentuación', 'intermedia', '¿Cuándo llevan tilde las palabras graves?', 'Cuando NO terminan en n, s ni vocal (árbol, lápiz).', None),
 (ORT, 'Acentuación', 'intermedia', '¿Cuándo llevan tilde las palabras agudas?', 'Cuando terminan en n, s o vocal (canción, café).', None),
 (ORT, 'Acentuación', 'basica', '¿Cuándo llevan tilde las esdrújulas?', 'Siempre (cámara, teléfono).', None),
 (ORT, 'Acentuación', 'intermedia', 'tu / tú', 'tu = posesivo; tú = pronombre personal.', None),
 (ORT, 'Puntuación', 'basica', '¿Se puede poner coma entre el sujeto y el verbo?', 'No: la coma no separa el sujeto de su verbo.', None),
 (ORT, 'Puntuación', 'intermedia', '¿Para qué sirve el punto y coma?', 'Para separar elementos largos o que ya llevan comas.', None),
]
