# Orden de estudio

Es el orden pedagógico de la app. **No** es el orden de presentación del EXANI-III: los simulacros y el examen final no cambian.

## Qué estaba mal

- Las áreas empezaban por Metodología, que pide leer textos densos y usar estadística antes de haber visto ninguna de las dos cosas.
- En Matemáticas, conteo y probabilidad quedaban después de toda la geometría, y cálculo separado de las funciones de las que parte.
- En Redacción se trabajaba el texto completo antes que la palabra y la oración.
- En Metodología se empezaba por los paradigmas (lo más abstracto) antes de saber qué es el conocimiento científico.
- Dentro de varios temas, lo general o lo avanzado salía antes que su base (p. ej. factorizar antes de repasar potencias).

## Orden nuevo

| # | Área | Temas, en orden |
|---|------|-----------------|
| 1 | Comprensión lectora | Identificación de información → Interpretación → Evaluación de la forma y el contenido |
| 2 | Redacción indirecta | Ortográfica → Gramatical y semántica → Comunicativa |
| 3 | Pensamiento matemático | Aritmética → Álgebra → Conjuntos y conteo → Probabilidad y estadística → Geometría → Trigonometría → Geometría analítica y funciones → Cálculo |
| 4 | Metodología | Construcción del conocimiento científico → Paradigmas → Planteamiento del problema → Método → Resultados |
| 5 | Inglés (diagnóstico) | Redacción de reportes y ensayos (gramática) → Leer para orientarse → Leer en busca de información y argumento → Escritura creativa |
| 6 | Práctica extra | Vocabulario → Pensamiento analítico |

## Por qué

- **Lectura primero:** todas las demás áreas se leen.
- **Matemáticas antes que Metodología:** Método y Resultados usan estadística (media, correlación, pruebas de hipótesis).
- **Matemáticas, frente a la secuencia propuesta** (… Geometría → Geometría analítica → Trigonometría → Probabilidad → Cálculo):
  - Probabilidad va pegada a conteo, porque lo usa directamente; ambas solo piden aritmética y álgebra.
  - Trigonometría va justo después de Geometría: usa triángulos rectángulos y Pitágoras.
  - Geometría analítica y funciones queda al final, junto a Cálculo, que trabaja sobre funciones.
- **Lecciones dentro de cada tema:** enfoques y alcance antes que diseños; niveles de medición e instrumentos antes que validez; potencias antes que factorización; áreas y círculo antes que figuras compuestas; razones trigonométricas antes que identidades; vocabulario antes que lectura académica; argumentación antes que textos comparados.

## Lo que no cambió

Nombres, identificadores, preguntas, videos, resultados e historial. Las dos partes del diagnóstico de Matemáticas cubren los mismos temas que antes y el examen final reparte sus preguntas igual.

«Mi ruta» sigue ordenando las áreas según lo que pesa cada tema y lo que te falta; el orden pedagógico manda dentro de cada área.

## Archivos

`src/ui/study.js` (áreas, temas y textos «por qué este tema»), `data/lecciones.json` (orden de las lecciones; mismo contenido), `src/ui/exam.js` (mitades del diagnóstico y reparto del examen final), `tests/ui_smoke.test.js`.

## Pruebas

`node --test`, incluida una que vigila que las partes del diagnóstico no cambien, y una comparación que confirma que las lecciones son las mismas.
