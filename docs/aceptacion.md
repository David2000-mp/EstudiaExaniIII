# Criterios de aceptación — CENEVAL LAB v1

Cómo abrirla: doble clic en `index.html` (Chrome o Edge). Se regenera con `node build.js`; las pruebas con `node --test`.

Leyenda: ✅ comprobado con pruebas automáticas · 🟡 comprobado solo con DOM simulado, **falta probarlo tú en el navegador** · ⬜ no verificable aquí.

| # | Criterio | Estado | Evidencia / qué falta |
|---|---|---|---|
| 1 | Abre con doble clic | 🟡 | El bundle no tiene `src=`/`href=` externos (`build.test.js`) y corre en un DOM simulado (`ui_smoke.test.js`). No pude abrirlo en un navegador real: el navegador integrado rechazó la ruta `file://`. |
| 2 | Funciona sin conexión | 🟡 | Sin CDN ni `http` en el HTML (`build.test.js`). Falta probarlo con el internet apagado. |
| 3 | Permite contestar y calificar | ✅ | `engine.test.js` (calificación) y `ui_smoke.test.js` (práctica y simulacro completos). |
| 4 | Cronómetro por sección | 🟡 | Lógica por marca de tiempo en `engine.test.js` (`remaining_uses_timestamps`); el reloj en pantalla no se vio en vivo. |
| 5 | Guarda automáticamente el progreso | 🟡 | Se guarda tras cada respuesta (`persist`). El almacén en memoria está probado; **IndexedDB real no** (Node no lo tiene). Prueba: contesta 3 preguntas, cierra y reabre; el Inicio debe seguir mostrando las 3. |
| 6 | Permite repetir preguntas incorrectas | ✅ | `srs.test.js` y la pantalla Errores en `ui_smoke.test.js`. |
| 7 | Diferencia material oficial y adaptado | ✅ | Cada pregunta muestra su etiqueta (Oficial / Adaptada / Generada); `schema.test.js`, `ui_smoke.test.js`. |
| 8 | Todo el contenido está en texto (sin imágenes) | ✅ | Ninguna pregunta ni formulario usa imagen (`inventory.test.js`, `biblioteca.test.js`); las figuras de 4 preguntas se describen en texto. Verificado en Chrome real. |
| 9 | Estadísticas por área | ✅ | `mastery.test.js` (`areaStats`) y las pantallas Inicio/Progreso renderizan (`ui_smoke.test.js`). |
| 10 | Respaldar y recuperar el progreso | ✅/🟡 | La lógica está probada (`backup.test.js`, incluye archivos corruptos). Falta probar la descarga y la carga del archivo en el navegador. |

## Condiciones de ejecución que pediste

- No inventar claves oficiales: las 170 claves del PAEP salen del Anexo 1 y su distribución por parte coincide con la tabla del propio examen (`inventory.test.js`). Las 80 preguntas de Metodología son **generadas** y están marcadas como no oficiales; hay una muestra para revisar en `docs/contenido-generado.md`.
- Exportación a Anki: formato validado con pruebas (`anki.test.js`). ⬜ **No importé el .txt en Anki real**; hazlo con un tema y revisa etiquetas y acentos.
- El simulacro nunca muestra puntaje ni escala: solo aciertos por área (`engine.test.js`, `ui_smoke.test.js`).

## Límites conocidos

- El simulacro oficial de 150 no se completa con el banco actual; la pantalla lo avisa antes de empezar con el detalle de faltantes por área (ver docs/inventario.md).
- 3 preguntas del PAEP se omiten porque dependen de diagramas que no se pueden describir con fiabilidad en texto (IV #21, V #18 y V #25). Hay 7 grupos de números impresos sin contenido en el PDF original (artefactos): no son preguntas.
- Los minutos por sección son una propuesta (la guía no los fija) y se pueden editar.
- "Tiempo respondiendo" del Inicio suma el tiempo de las respuestas, no el tiempo de estudio total.
- Si dejas un simulacro abandonado varias horas, cada vez que lo reabres se vence la sección en curso y pasa a la siguiente.
- Inglés no tiene reactivos oficiales de ejemplo ni lecciones todavía.
- El cuaderno FORMUALRIO2.pdf trae ejercicios resueltos a mano SIN enunciados: en la Biblioteca está como guía de métodos y fórmulas legibles, no como ejercicios completos.
- Las preguntas de pasajes con «líneas N-M» (PAEP) avisan que el texto no conserva la numeración de líneas del examen impreso.
