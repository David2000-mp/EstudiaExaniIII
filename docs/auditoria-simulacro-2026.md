# Auditoría de `EXANI-III-2026simuladoryreactivos.pdf`

**Qué es:** guía de una estructura **anterior** del EXANI-III (162 reactivos, 6 áreas: Pensamiento matemático, Pensamiento analítico, Estructura de la lengua, Comprensión lectora, Metodología de proyectos, Inglés) más cuatro prácticas con tabla de respuestas. No es la estructura vigente (150 reactivos: Metodología, Lectura, Redacción indirecta, Pensamiento matemático + Inglés diagnóstico).

| Práctica | Páginas | Preguntas | Claves | Estado |
|---|---|---|---|---|
| 1 | 17-62 (claves p. 63) | 160, formato A)-D) | 160 (la tabla repite las filas 36 y 110 con la misma letra) | **Importada** |
| 2 | 64-108 (claves p. 109) | 160, formato A)-D) | 160 | **Importada** |
| 3 | 110-151 (claves p. 152) | numeración por secciones, opciones a-e en minúscula, tareas de relacionar con letras A-J | tabla con varios formatos | **No importada** (formato distinto) |
| 4 | 153-179 (claves p. 180) | incluye pasajes largos en inglés, ejercicios de reescritura de respuesta abierta y ~15 reactivos de gestión de proyectos (PMI) ajenos al EXANI-III | tabla con claves hasta 80 y ejemplos de respuesta abierta | **No importada** |

## Claves
Las claves de las prácticas 1 y 2 son por número explícito, no por posición, así que no sufren el desfase que tenía el PAEP. Se comprobaron a mano contra el cálculo o el sentido (por ejemplo P1: #1 = A, #2 = B, #3 = C, #39 = C, #111 = B, #112 = C; y en inglés/lengua #61, #146, P2 #160) y coinciden. Quedan en `tests/simulacro.test.js`.

## Importación (prácticas 1 y 2)
- **Importadas: 260**, con origen «De tus materiales · no oficial» y su procedencia (práctica, número y página).
  Por área: Matemáticas 70 · Inglés 76 · Redacción 35 · Metodología 32 · Lectura 24 · Práctica extra (pensamiento analítico) 23.
- **Omitidas: 60.** 50 dependen de figura, tabla o texto resaltado en negrita que el PDF no conserva; 10 tienen opciones que no son texto.
- Los pasajes de lectura se asocian a las preguntas de su grupo; ninguna pregunta cita un texto que no esté en la app.
- Con esto el simulacro de 150 reactivos ya se puede armar completo en las cinco secciones.

## Pendiente
- Prácticas 3 y 4 (requieren un importador propio; en la 4 hay que excluir la gestión de proyectos y las respuestas abiertas).
- Las preguntas de pensamiento analítico (series de figuras) casi siempre dependen de dibujos: solo 23 quedaron.
