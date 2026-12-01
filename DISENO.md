# CENEVAL LAB — diseño (borrador para aprobar)

## Intención
Prepararte para el EXANI-III con una app personal: simulacros, práctica por tema y repaso de errores. Hoy tienes 8 PDFs (mayormente PAEP) y la guía oficial del sustentante (jun 2025).

## Estructura oficial (guía Ceneval)
150 reactivos: Metodología de la investigación 30 · Comprensión lectora 30 · Redacción indirecta 30 · Pensamiento matemático 30 (las 4 forman el puntaje global, 120) · Inglés B2, 30, solo diagnóstico. Se añade 10 % de reactivos piloto y 2 de control que no cuentan.
Metodología: Fundamentos de la investigación 10 + Proceso de la investigación 20.

## Metas
- Simulacro con la estructura oficial (4 áreas + inglés aparte), cronometrado.
- Práctica por área/tema, con explicación de cada opción.
- Laboratorio de errores con repaso espaciado (1, 3, 7, 14 días).
- Estadísticas por área. Biblioteca de estudio con tus PDFs.

## Alcance añadido (aprobado)
- **Aula de estudio**: por tema, Aprender → Comprender → Practicar → Comprobar → Reforzar. Cada tema tiene indicador de dominio: no se marca aprendido solo por leerlo, hay que contestar preguntas.
- **Exportar a Anki (.txt)** por tema: tipos Pregunta/Respuesta, Cloze o combinadas; 10/20/30/50 tarjetas; etiquetas (EXANI-III, área, tema, nivel, fuente) y distinción oficial vs. apuntes. Revisar/editar antes de exportar.
  - Sin IA no hay "análisis" en vivo: las tarjetas se redactan al construir el contenido (por Claude, desde tus apuntes y la guía) y se guardan en `data/`. La app solo filtra, edita y exporta. Se marcan como generadas.
- Banco estructurado (área, subtema, enunciado, opciones, clave, explicación, fuente, clasificación, imagen). Las preguntas con figuras se conservan como imagen.
- Errores: se registra acierto, tiempo e intentos; lo muy fallado sale más seguido. Respaldo JSON exportar/importar.
- Simulacros: EXANI-III oficial (estructura 30×4 + inglés), Entrenamiento PAEP, por área (30), personalizado. Nunca se muestra una puntuación estimada como oficial.
- Fases: 1 dashboard/arquitectura · 2 banco y simulacros · 3 práctica por área · 4 errores · 5 biblioteca, formularios, estadísticas. Antes de programar: inventario maestro de reactivos.

## No metas (fase 1)
Tutor IA, flashcards, planificador, modo concentración, calculadora, sincronización entre dispositivos.

## Anti-meta
Nunca presentar una pregunta PAEP o generada como si fuera oficial.

## Origen de cada pregunta (etiqueta obligatoria)
- **Oficial**: ejemplos de la guía Ceneval (pocos, con argumentación por opción).
- **Adaptado**: preguntas del examen PAEP (con clave del Anexo 1) mapeadas a un área EXANI-III.
- **Generado**: escritas por Claude desde tus apuntes (sobre todo Metodología, que hoy tiene 0 preguntas). Claves no oficiales; se marcan y tú las puedes corregir.

## Mapa de tus materiales
| Área EXANI-III | Material | Preguntas con clave |
|---|---|---|
| Metodología | investgacion1, investigacion2 | 0 → generadas |
| Comprensión lectora | PAEP partes I-II, teoría verbal | ~52 adaptables |
| Redacción indirecta | PAEP parte VI, teoría redacción | 25 |
| Pensamiento matemático | PAEP partes III-IV, consejos | ~40 (algunas con figuras) |
| Inglés | PAEP parte VII, teoría inglés | 25 |
| Extra | PAEP parte V (hab. cognitiva), guía de lógica, 2 formularios (imágenes) | práctica complementaria |

## Enfoques considerados
1. **Un solo HTML + JS simple, progreso en el navegador (recomendado).** Rápido, sin instalar, offline en PC. Se escribe para poder volverse PWA.
2. PWA alojada gratis: PC y celular, más setup, progreso por dispositivo.
3. Servidor con cuentas: excesivo para un usuario.

## Decisiones asumidas (corrígelas)
- Solo computadora al inicio. Sin IA. Prioridad: simulacro + errores.
- Datos: JSON de preguntas + IndexedDB para progreso.
- Carpeta del proyecto: `EXANI III\CENEVAL-LAB`.

## Pendiente del constructor
Extraer y limpiar preguntas del PAEP (figuras como imagen), OCR/imágenes de formularios, escribir preguntas de Metodología, tablas de conversión de puntaje (el EXANI-III usa su propia escala, no la de la PAEP).
