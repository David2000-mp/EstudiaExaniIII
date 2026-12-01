# Auditoría de `EXANI-III-2026simuladoryreactivos.pdf`

**Qué es:** guía de una estructura **anterior** del EXANI-III (162 reactivos, 6 áreas: Pensamiento matemático, Pensamiento analítico, Estructura de la lengua, Comprensión lectora, Metodología de proyectos, Inglés) más cuatro prácticas con tabla de respuestas. No es la estructura vigente (150 reactivos: Metodología, Lectura, Redacción indirecta, Pensamiento matemático + Inglés diagnóstico).

| Práctica | Páginas | Preguntas | Claves | Estado |
|---|---|---|---|---|
| 1 | 17-62 (claves p. 63) | 160, formato A)-D) | 160 (la tabla repite las filas 36 y 110 con la misma letra) | **Importada** |
| 2 | 64-108 (claves p. 109) | 160, formato A)-D) | 160 | **Importada** |
| 3 | 110-151 (claves p. 152) | 1-76 matemáticas y series (a-e), 77-107 lógica en inglés y conteo de figuras, 108-137 juicio crítico (a-d) | tabla por número | **Importada en parte**: 1-76 y 108-137 (77 reactivos), con `tools/ingest_simulacro34.py` |
| 4 | 153-179 (claves p. 180) | 1-49 lengua española, 50-70 gestión de proyectos (PMI), 71-80 observación estructurada, luego pasajes en inglés y ejercicios abiertos | claves 1-80 | **Importada en parte**: 1-49 y 71-80 (58 reactivos); se excluyen PMI, pasajes en inglés y ejercicios abiertos |

## Claves
Las claves de las prácticas 1 y 2 son por número explícito, no por posición, así que no sufren el desfase que tenía el PAEP. Se comprobaron a mano contra el cálculo o el sentido (por ejemplo P1: #1 = A, #2 = B, #3 = C, #39 = C, #111 = B, #112 = C; y en inglés/lengua #61, #146, P2 #160) y coinciden. Quedan en `tests/simulacro.test.js`.

## Importación (prácticas 1 y 2)
- **Importadas: 260**, con origen «De tus materiales · no oficial» y su procedencia (práctica, número y página).
  Por área: Matemáticas 70 · Inglés 76 · Redacción 35 · Metodología 32 · Lectura 24 · Práctica extra (pensamiento analítico) 23.
- **Omitidas: 60.** 50 dependen de figura, tabla o texto resaltado en negrita que el PDF no conserva; 10 tienen opciones que no son texto.
- Los pasajes de lectura se asocian a las preguntas de su grupo; ninguna pregunta cita un texto que no esté en la app.
- Con esto el simulacro de 150 reactivos ya se puede armar completo en las cinco secciones.

## Prácticas 3 y 4
- Importadas 135 (origen «De tus materiales»). Claves comprobadas a mano en las matemáticas de la 3 y en los primeros reactivos de la 4: salen de la tabla de respuestas, y **tres no se importan** porque no resisten la cuenta (3.6 ambigua, 3.22 con exponentes perdidos, 3.71 con clave que no coincide: el caracol sale el día 3, no el 5).
- Los 30 reactivos de juicio crítico (3.108-3.137) y los de la 4 no tienen cálculo verificable: llevan la clave del PDF.
- Pendiente: pasajes en inglés de la 4 (págs. 170-179, numeración propia) y las 77-107 de la 3.
- Las preguntas de pensamiento analítico (series de figuras) casi siempre dependen de dibujos: solo 23 quedaron.
