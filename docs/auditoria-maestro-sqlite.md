# Auditoría de `MAESTRO_EXANI_III.sqlite` (v2.3.0)

Contenido del archivo: 12 documentos (629 páginas, 12 PDF embebidos, 85 imágenes de página), 64 temas didácticos, 115 ejemplos resueltos, 136 ejercicios con solución, 90 fórmulas (75 vínculos a 24 fuentes), 13 advertencias de calidad y la estructura vigente de Ceneval.

| Contenido | Estado en la app |
|---|---|
| 64 temas didácticos | **Incorporados** en la pestaña «Profundizar» de su lección (explicación, pasos, fórmulas, errores, ejemplos y ejercicios con respuesta). Los 4 de cálculo avisan que son complementarios. |
| 115 ejemplos + 136 ejercicios | **251 tarjetas Anki** (origen «generada»: no son reactivos oficiales). |
| 90 fórmulas, 24 fuentes, 13 advertencias, estructura vigente | **Biblioteca**: «Fórmulas verificadas (Maestro)» y «Estructura vigente, advertencias y fuentes (Maestro)». La estructura coincide con la de la app (4×30 + inglés 30 = 150). |
| Razonamiento matemático PAA (100 reactivos, clave en la última página) | **21 importados** (origen «De tus materiales»). Los otros 79 dependen de ecuaciones o figuras que el PDF no conserva como texto. |
| 8 PDF originales anteriores y 4 añadidos | Ya estaban incorporados antes (reactivos PAEP, banco de 60, lectura transversal, simulacro 1-2, biblioteca). El simulacro 3-4: ver `auditoria-simulacro-2026.md`. |
| 33 páginas solo imagen de «Explicación y ejemplos» (20, 22-23, 30-31, 33, 35-37, 39, 41, 43, 48, 53, 63-66, 71-79, 82, 86-88, 152, 154) | **Transcritas a mano** al documento «Páginas transcritas de Explicación y ejemplos (solo imagen)» de la Biblioteca (`tools/paginas_imagen_*.py` + `ingest_paginas_imagen.py`). Cuentas de las diapositivas comprobadas (P(10,4), combinaciones, media). Dos diapositivas traen erratas del original (págs. 22 y 23: sumas de ecuaciones) y están marcadas con [nota]. Los esquemas con flechas y colores se describen en palabras. |
| Formularios manuscritos (OCR del SQLite) | No se usa el OCR (ilegible); la app conserva sus transcripciones propias y el Maestro aporta las fórmulas normalizadas. |

Reproducible con `python -I tools/ingest_maestro.py <ruta al .sqlite>` (idempotente).
