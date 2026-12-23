"""Temas que traen las guías compradas por el usuario y que faltaban en las lecciones.
Redacción propia: no copia las guías ni repite sus errores. {título de lección: (guía, [(apartado, texto)])}"""

APUNTES = 'los apuntes de Metodología'
TEORIA = '«Explicación y ejemplos»'

D = {
'Concordancia, categorías gramaticales y estructura oracional': (TEORIA, [
('Oración completa e incompleta',
"""Una oración completa necesita un predicado con verbo conjugado (dijimos, estudiará). El sujeto puede estar escrito o sobrentendido: «Lo dijimos claro» tiene sujeto tácito (nosotros).
Las formas no personales no bastan por sí solas: infinitivo (-ar, -er, -ir), gerundio (-ando, -iendo) y participio (-ado, -ido, dicho, escrito). «Tratar de atender sus necesidades» o «Permaneciendo callados» son fragmentos.
Tampoco basta una cláusula que empieza con cuando, porque, aunque, si o que: «Cuando pasen cinco años» queda suspendida hasta que se añade la idea principal («…podremos renovar el contrato»).
Oración simple: un solo verbo conjugado. Oración compuesta: dos o más. Una perífrasis como «voy a estudiar» cuenta como un solo verbo."""),
('Referentes: a quién señala cada pronombre',
"""Cada pronombre debe concordar con aquello que sustituye. «Marcelo tomó el libro y se los entregó a sus hijos» es incorrecto en la lengua culta: lo entregado es un libro, así que corresponde «se lo entregó»; el plural de «hijos» ya lo recoge «se».
Si un pronombre o «su» puede señalar a dos personas («Rosario ofreció una fiesta a Carolina en su casa»), hay anfibología: nombra al poseedor («en casa de Carolina»)."""),
]),
'Orden lógico, precisión y economía expresiva': (TEORIA, [
('El párrafo y el orden de sus oraciones',
"""Un párrafo desarrolla una sola idea principal, apoyada por datos, ejemplos o explicaciones. Un texto suele avanzar en introducción (presenta el tema y la tesis), desarrollo (la sostiene) y conclusión (cierra).
Para ordenar oraciones: 1) la primera presenta el tema y no depende de nada anterior (no empieza con «esto», «sin embargo» o «además»); 2) sigue las pistas de tiempo, causa o de lo general a lo particular; 3) comprueba que cada pronombre tenga antes su referente; 4) deja al final la consecuencia o el cierre."""),
('Cualidades y elección de palabras',
"""Un buen texto es claro (sin dobles sentidos), concreto (sin relleno), sencillo, ordenado, adecuado al lector y a la situación, y original.
Al revisar: evita repetir la misma palabra (usa sinónimo o pronombre); quita muletillas («o sea», «pues bueno»); cambia las palabras comodín (cosa, algo, hacer, tener) por términos precisos; prefiere la palabra usual a la rebuscada; no abuses de los adverbios en -mente."""),
('Redundancia y extranjerismos',
"""Redundancia: repetir un significado que ya está dicho: «subir arriba», «colaborar conjuntamente», «lapso de tiempo», «totalmente gratis». Basta «subir», «colaborar», «lapso», «gratis».
Extranjerismos y calcos con equivalente en español: attachment → archivo adjunto; accesar → acceder; printear → imprimir. Ojo con «eventualmente»: en español culto significa «posiblemente», no «finalmente»."""),
('Proceso de escritura',
"""Tres momentos: planificar (lluvia de ideas, delimitar tema, propósito y lector, hacer un esquema), redactar (desarrollar el esquema en párrafos) y revisar (contenido primero; después cohesión, ortografía y puntuación)."""),
]),
'Ortografía: b/v, g/j, c/s/z y h': (TEORIA, [
('Homófonos y parónimos',
"""Homófonos: suenan igual y se escriben distinto. Parónimos: se parecen, pero no significan lo mismo. Decide por el significado dentro de la oración.
vasto (extenso) / basto (tosco); tubo (cilindro) / tuvo (de tener); revelar (descubrir) / rebelar (sublevar); absolver (declarar inocente) / absorber (retener un líquido, incorporar); hibernar (pasar el invierno aletargado) / invernar (pasarlo en un lugar).
hecho (de hacer) / echo (de echar; «echo de menos»); a ver (mirar) / haber (verbo); hallar (encontrar) / haya (de haber o árbol); ahí (lugar) / hay (existe) / ¡ay! (queja); honda (profunda) / onda (curva); desecho (residuo) / deshecho (de deshacer); aprehender (capturar) / aprender; azar (casualidad) / azahar (flor); ingerir (tragar) / injerirse (entrometerse)."""),
]),
'Conocimiento, ciencia y método científico': (APUNTES, [
('Sujeto, objeto y dos posturas',
"""En el conocimiento hay un sujeto cognoscente (quien busca conocer), un objeto de conocimiento (lo que se estudia) y el resultado de su relación: el conocimiento.
Materialismo: el objeto existe aunque nadie lo piense; se enfatiza el objeto. Idealismo: el objeto se construye a partir de las ideas del sujeto; se enfatiza el sujeto."""),
('Ciencias formales y fácticas',
"""Formales (lógica, matemática): estudian entes ideales y símbolos; validan sus enunciados por demostración.
Fácticas o empíricas (naturales y sociales): estudian hechos; necesitan contrastar sus enunciados con la observación o el experimento."""),
]),
'Positivismo, interpretativismo, dialéctica y racionalismo crítico': (APUNTES, [
('Otros nombres con los que aparecen',
"""Positivismo y neopositivismo: el conocimiento viene de la experiencia observable; se mide y cuantifica.
Hermenéutica (Dilthey): base de lo interpretativo; todo dato se comprende interpretándolo en su contexto.
Dialéctica (Marx, Engels): la realidad es una totalidad en cambio y la práctica es criterio de verdad; es raíz del enfoque sociocrítico.
Racionalismo crítico (Popper): la ciencia propone hipótesis e intenta refutarlas; lo que resiste se acepta de forma provisional."""),
]),
'Cuestionarios, entrevistas, observación y escalas': (APUNTES, [
('Investigación documental, de campo y fichas',
"""Documental: la información sale de documentos (libros, artículos, archivos). De campo: se recoge en contacto directo con personas o fenómenos.
Ficha bibliográfica: datos para localizar un libro (autor, título, editorial, lugar, año). Hemerográfica: publicación periódica. De trabajo: la cita textual (entre comillas, con página), el resumen o el comentario sobre un tema.
Censo: se mide a toda la población. Encuesta: a una muestra. Registro: se anota de forma continua conforme ocurren los hechos."""),
('Preparar una entrevista y un cuestionario',
"""Entrevista: planear (propósito y guía), ejecutar (presentarse, escuchar, no sugerir respuestas), controlar (que no queden preguntas sin respuesta ni contradicciones) y cerrar.
Cuestionario: preguntas claras, de un solo aspecto cada una y sin inducir la respuesta; cerradas (opciones fijas, fáciles de codificar) o abiertas. Antes de aplicarlo se hace una prueba piloto."""),
]),
'Descriptivos, tablas, porcentajes y correlación': (APUNTES, [
('Qué gráfica usar y cómo titular',
"""Barras separadas: comparar categorías (nominales u ordinales). Histograma: distribución de una variable continua, con barras juntas. Polígono de frecuencias: la misma distribución con puntos unidos. Sectores: partes de un total. Dispersión: relación entre dos variables numéricas.
Un buen título de tabla o gráfica dice qué se muestra, de quién, dónde y cuándo, e indica la fuente.
Razón: una categoría entre otra (30 mujeres / 20 hombres = 1,5). Proporción: una categoría entre el total (30/50 = 0,6). Porcentaje: proporción × 100 (60 %)."""),
]),
'Revisión de literatura, citas, referencias y resultados': (APUNTES, [
('Abreviaturas en notas y partes del informe',
"""ibíd.: misma obra que la nota anterior. op. cit.: obra ya citada. loc. cit.: misma obra y página. apud: citado en otra fuente. sic: así aparece en el original. et al.: y otros. véase (vid.), supra (arriba), infra (abajo). APA actual ya no usa ibíd. ni op. cit.
El informe suele tener: parte preliminar (portada, índice, resumen), cuerpo (introducción, marco teórico, método, resultados, conclusiones) y parte final (referencias, apéndices y anexos). Apéndice: material elaborado por quien investiga. Anexo: material de terceros."""),
]),
'Marco teórico, hipótesis, variables e indicadores': (APUNTES, [
('Para qué sirve el marco teórico',
"""Evita repetir errores de estudios previos, orienta cómo hacer el estudio, mantiene el foco en el problema, sustenta las hipótesis, sugiere nuevas líneas y da el marco para interpretar los resultados.
Se construye revisando la literatura y adoptando una teoría o desarrollando una perspectiva teórica."""),
]),
'Diseños de investigación: experimental, cuasiexperimental y no experimental': (APUNTES, [
('Dos amenazas más a la validez interna',
"""Inestabilidad: las mediciones son poco confiables y varían sin que intervenga el tratamiento.
Administración de pruebas: haber contestado la primera prueba cambia las respuestas de la segunda.
Control: grupos de comparación equivalentes en todo salvo en la variable independiente (lo mejor es la asignación al azar)."""),
]),
'Expresiones algebraicas y propiedad distributiva': (TEORIA, [
('Multiplicar y dividir polinomios',
"""Multiplicar: cada término de uno por cada término del otro y después sumar semejantes. (x + 2)(x² − 3x + 1) = x³ − x² − 5x + 2.
Dividir (división larga): ordena por potencias decrecientes (con 0 en las que falten); divide el primer término del dividendo entre el primero del divisor; multiplica ese resultado por todo el divisor y réstalo; repite hasta que el grado del residuo sea menor que el del divisor.
(x² + 5x + 7) ÷ (x + 2) = x + 3 con residuo 1. Comprobación: (x + 2)(x + 3) + 1 = x² + 5x + 7."""),
]),
'Radicales y exponentes fraccionarios': (TEORIA, [
('Sumar radicales y racionalizar',
"""Solo se suman radicales semejantes (mismo índice y mismo radicando, ya simplificados): √12 + √27 = 2√3 + 3√3 = 5√3.
Racionalizar es quitar el radical del denominador. Un solo término: 6/√3 = 6√3/3 = 2√3. Binomio: multiplica arriba y abajo por el conjugado: 12/(√6 − √2) = 12(√6 + √2)/(6 − 2) = 3(√6 + √2)."""),
]),
'English grammar: tense, agreement and connectors': (TEORIA, [
('Pronouns',
"""Sujeto: I, you, he, she, it, we, they. Objeto (después de verbo o preposición): me, you, him, her, it, us, them.
Posesivos antes del sustantivo: my, your, his, her, its, our, their. Posesivos solos: mine, yours, his, hers, ours, theirs. Reflexivos: myself, yourself, himself, herself, itself, ourselves, yourselves, themselves.
Ejemplos: between you and me (no «you and I»); The book is hers; She taught herself."""),
('Adjectives, adverbs and comparisons',
"""El adjetivo describe un sustantivo (a careful reader) y va antes de él o después de be; el adverbio describe un verbo, adjetivo u otro adverbio (she reads carefully).
Comparativo: adjetivos cortos + -er than (older than; happy → happier); largos con more ... than (more useful than). Superlativo: the + -est / the most (the oldest, the most useful). Irregulares: good–better–best, bad–worse–worst, far–farther/further.
Igualdad: as ... as."""),
('Adverbs of frequency, present simple and continuous',
"""always, usually, often, sometimes, seldom, never van antes del verbo principal (she often studies) y después de be (he is always late).
Present simple: hábitos, horarios y verdades generales (water boils at 100 °C). Present continuous: algo en curso o temporal (she is studying this week) o un plan ya acordado (we are meeting tomorrow). «always» con continuous expresa queja: he is always interrupting."""),
]),
'Cláusulas adverbiales': (TEORIA, [
('Relative (adjective) clauses and noun clauses',
"""Cláusula adjetiva o relativa: describe un sustantivo. who (personas), which (cosas), that (personas o cosas en cláusulas especificativas), whose (posesión), where (lugar), when (tiempo). The student who passed is my friend. Entre comas añade información extra y no admite that: My car, which is old, still runs.
Cláusula sustantiva: funciona como sujeto u objeto. I think that it works; I don't know where she lives. Dentro de ella el orden es de afirmación (where she lives, no where does she live)."""),
]),
'Sinónimos, antónimos y matices léxicos': (TEORIA, [
('Cómo descartar opciones',
"""Piensa el antónimo antes de leer las opciones. Elimina las que no tengan la misma categoría gramatical. Si la palabra es positiva, su antónimo suele ser negativo (y al revés). Una palabra desconocida puede entenderse por sus partes o por una frase donde la hayas oído. Cuidado: una opción familiar o un sinónimo de la palabra dada son los distractores habituales."""),
]),
}
