# Auditoría académica de las lecciones (2026)

## Alcance

| Área | Temas | Lecciones | Con apartados nuevos | Apartados de contenido añadidos |
|---|---|---|---|---|
| Comprensión lectora | 3 | 9 | 6 | 7 |
| Redacción indirecta | 3 | 10 | 5 | 15 |
| Pensamiento matemático | 8 | 45 | 29 | 40 |
| Metodología | 5 | 20 | 15 | 31 |
| Inglés | 2 | 9 | 4 | 8 |
| Extra (vocabulario y analítico) | 2 | 4 | 3 | 3 |
| **Total** | **23** | **97** | **62** | **104** |

Además, las 97 lecciones ganaron **Objetivo**, **Antes necesitas** y **Lo que debes dominar**.

**Cómo se comparó:** lectura por área de las lecciones frente al temario oficial, los temas de las preguntas y tarjetas y tus guías. No se revisaron una por una las 2580 preguntas contra la teoría.

## Qué estaba completo y qué se amplió

- 35 lecciones no necesitaron apartados nuevos de contenido; solo objetivo, previos y resumen.
- 62 se ampliaron. Lo principal:
  - **Matemáticas:** reglas, procedimientos, fórmulas y ejemplos que se usaban sin explicarse; división de polinomios, suma de radicales y racionalización.
  - **Metodología:** tipos de conocimiento, posturas, etapas, fuentes, variables, hipótesis, validez, diseños, ética, muestreo, sesgos, rigor cualitativo, pruebas no paramétricas, fichas, gráficas, informe.
  - **Lectura y redacción:** tipos de texto, argumentos y falacias, registro, reseña y editorial, concordancia, cohesión, grafías, acentos, puntuación, oración y párrafo, redundancia, homófonos.
  - **Inglés:** paráfrasis y registro, falsos amigos, lectura rápida, pronombres, comparativos, adverbios de frecuencia, cláusulas relativas.

## Errores corregidos

- «Raíz positiva» → «raíz no negativa» (radicales).
- El ejemplo «La mayoría de los estudiantes entregaron…» marcaba como error una forma que la RAE admite (lección y tarjeta).
- Frases de Ortografía, Gerundio y Anfibología que remitían a páginas de un PDF.

## Tus PDFs

Se usaron para detectar temas que faltaban (apuntes de Metodología y «Explicación y ejemplos»). La redacción es propia y cada apartado indica que no es material oficial de Ceneval. No se copiaron afirmaciones dudosas de las guías, por ejemplo que los adverbios de frecuencia nunca van al final de la oración, o que «medidas adecuadas» es redundante.

Quedó fuera a propósito: física y química de tu cuaderno de ejercicios (no está en el temario EXANI-III).

## Qué todavía necesita material

- **Inglés «Leer para orientarse» y «Escritura creativa»** están en el temario oficial, pero no tienen preguntas propias; su teoría va dentro de otras lecciones.
- Los PDF de formularios e imágenes solo se conocen por las transcripciones que ya tenía la biblioteca.
- Cálculo y trigonometría se conservan como apoyo: no aparecen explícitos en el temario.
- Hay lecciones con temas muy parecidos (porcentajes, exponentes, conteo, probabilidad condicional). No se fusionaron para no perder progreso guardado.
- El temario usado es la guía oficial 2025; no se encontró una de 2026. Confírmalo en ceneval.edu.mx.

## Qué es oficial y qué no

Cada apartado nuevo lleva su fuente: tema del temario oficial (redacción propia), complementario, o basado en tus guías. Las preguntas y ejercicios son de la plataforma o de tus materiales, nunca claves oficiales.

## Fuentes

- [Guía EXANI-III 2025](https://www.uanl.mx/wp-content/uploads/2019/02/03_EXANI-III_Guia-para-el-sustentante_6JUN25.pdf) (copia en `documents/referencias/`).
- Tus guías compradas (carpeta «EXANI III»).
- OpenStax: [ley de senos](https://openstax.org/books/algebra-and-trigonometry-2e/pages/10-1-non-right-triangles-law-of-sines), [dispersión](https://openstax.org/books/introductory-statistics-2e/pages/2-7-measures-of-the-spread-of-the-data), [normal estándar](https://openstax.org/books/statistics/pages/6-1-the-standard-normal-distribution).
- RAE: [tilde](https://www.rae.es/dpd/tilde), [concordancia](https://www.rae.es/dpd/concordancia), [«solo» sin tilde](https://www.rae.es/espanol-al-dia/el-adverbio-solo-y-los-pronombres-demostrativos-sin-tilde), [partitivos](https://www.rae.es/gtg/estructura-partitiva).
- [LFPDPPP](https://www.diputados.gob.mx/LeyesBiblio/ref/lfpdppp.htm).
- Rigor cualitativo: [Hernández-Sampieri, cap. 10](https://highered.mheducation.com/sites/dl/free/1456223968/1058642/CAPITULO10.pdf); [Redalyc](https://www.redalyc.org/journal/349/34962082004/34962082004.pdf). Maxwell (1992), *Harvard Educational Review* (citado de memoria, no consultado).

## Archivos modificados

`data/lecciones.json`, `data/tarjetas.json`, `src/ui/estudio.js`, `tests/explicaciones.test.js`, `index.html`, `tools/completa_*.py` y este informe. El contenido nuevo se regenera con `python tools/completa_lecciones.py`.

## Comprobación

243 pruebas pasan. En el navegador se abrió una lección de Metodología con objetivo, previos y apartados nuevos, sin errores en consola. No se revisó visualmente cada lección ni se recorrieron de nuevo videos, evaluaciones y progreso a mano.
