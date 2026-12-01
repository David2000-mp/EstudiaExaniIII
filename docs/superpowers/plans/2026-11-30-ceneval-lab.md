# CENEVAL LAB Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App de estudio EXANI-III de un solo HTML, offline, con Aula de estudio, práctica, simulacros, laboratorio de errores, estadísticas y exportación a Anki.

**Architecture:** Lógica pura en módulos ES (`src/*.js`) probados con `node --test`; UI delgada en `src/ui/*.js`; progreso en IndexedDB detrás de una interfaz `Store`. `node build.js` incrusta JS, CSS, JSON e imágenes (data URI) en un único `index.html` que abre con doble clic (`file://`).

**Tech Stack:** JavaScript vanilla (ES modules en desarrollo, bundle sin dependencias), IndexedDB, Node ≥ 20 (`node:test`) solo para pruebas/build, Python 3 + pymupdf solo para extraer PDFs.

**Spec:** `C:\Users\SPARTAN PC\Downloads\EXANI III\CENEVAL-LAB\DISENO.md`

## Global Constraints

- Se abre con doble clic (`file://`), sin internet, sin CDN ni librerías externas, sin IA ni API.
- Estructura oficial: 150 reactivos = Metodología de la investigación 30, Comprensión lectora 30, Redacción indirecta 30, Pensamiento matemático 30 (puntúan, 120) + Inglés 30 (solo diagnóstico, no entra en el global). Metodología: Fundamentos 10 + Proceso 20.
- Toda pregunta lleva `origen` ∈ {`oficial`, `adaptada`, `generada`} y la UI lo muestra siempre. Nunca se muestra un puntaje estimado como calificación oficial de Ceneval: solo aciertos por área.
- Repaso espaciado: intervalos 1, 3, 7, 14 días; fallar vuelve al intervalo 1.
- Un tema solo es "dominado" si el usuario contestó preguntas de él (no basta con leerlo).
- Anki: archivo `.txt` UTF-8, separador tab, con encabezados `#separator:tab`, `#html:true`, `#tags column:3`.
- Respaldo: exportar/importar JSON de todo el progreso.
- Los PDFs originales no se modifican; la salida va a `data/` y `assets/`.

## Review Focus

1. Pregunta cuya `clave` no está entre sus opciones, u opciones duplicadas → el validador la rechaza y el build falla.
2. Simulacro de un área con menos de 30 preguntas en el banco → avisa cuántas hay; no entrega uno "oficial" más corto en silencio.
3. Cerrar o recargar la pestaña durante un simulacro → se reanuda con el tiempo restante calculado por marca de tiempo, no por contador en memoria.
4. Importar un respaldo corrupto, vacío o de otra versión → se rechaza sin tocar el progreso actual.
5. Texto de tarjetas Anki con tabuladores, saltos de línea, `<`/`&` o acentos → se escapa y el archivo se lee bien en Anki.
6. IndexedDB no disponible (modo privado) → mensaje claro y modo sin guardado, sin romper la app.

---

### Task 1: Esqueleto, build y pruebas

**Files:** Create `build.js`, `src/main.js`, `src/styles.css`, `src/index.template.html`, `package.json`, `tests/build.test.js`; carpetas `data/`, `assets/images/`, `backups/`. Ejecutar `git init`.

**Interfaces:**
- Produces: `node build.js` → `index.html` autocontenido (sin `src=`/`href=` externos). `build.js` exporta `inline(templateHtml, {js, css, json:{name:obj}}) -> string`.

- [ ] **Step 1:** Prueba `inline_produces_self_contained_html`: el resultado no contiene `<script src=`, `<link href=` ni `http`; contiene los datos JSON dentro de `window.__DATA__`.
- [ ] **Step 2:** `node --test` → FALLA.
- [ ] **Step 3:** Implementar `inline` y el CLI; `main.js` pinta "CENEVAL LAB" en `#app`.
- [ ] **Step 4:** `node --test` → PASA; abrir `index.html` con `file://` y ver el título.
- [ ] **Step 5:** Commit.

### Task 2: Esquema del banco y temario

**Files:** Create `src/schema.js`, `data/temario.json`, `tests/schema.test.js`.

**Interfaces:**
- Produces: `validateQuestion(q) -> string[]` (lista de errores, vacía si es válida). Pregunta: `{id, area, subarea, tema, enunciado, opciones:{A..E|A..D}, clave, explicacion, fuente, origen, dificultad:'basica'|'intermedia'|'avanzada', imagen?}`. `validateBank(qs) -> string[]` (ids únicos + cada pregunta). `data/temario.json`: `[{area, subarea, tema, reactivosOficiales}]` copiado de la guía (págs. 8-35), incluyendo Inglés marcado `diagnostico:true`.

- [ ] **Step 1:** Pruebas: `rejects_key_not_in_options`, `rejects_duplicate_options`, `rejects_unknown_origen`, `rejects_missing_image_file` (imagen declarada que no existe en `assets/images/`), `accepts_valid_question`, `bank_rejects_duplicate_ids`; y `temario_areas_sum_to_120_plus_30` (30×4 + inglés 30).
- [ ] **Step 2-4:** Falla → implementar → pasa.
- [ ] **Step 5:** `build.js` ejecuta `validateBank` y aborta con el listado de errores. Commit.

### Task 3: Extracción del PAEP e inventario maestro

**Files:** Create `tools/extract_paep.py`, `data/preguntas.json` (origen `adaptada`), `assets/images/paep-*.png`, `docs/inventario.md`, `tests/inventory.test.js`.

**Interfaces:**
- Consumes: `validateBank`. Produces: `preguntas.json` con las preguntas del examen PAEP + clave del Anexo 1 (pág. 38 del PDF), mapeadas: Partes I-II → Comprensión lectora, VI → Redacción indirecta, III-IV → Pensamiento matemático, VII → Inglés, V → área `extra-habilidad-cognitiva`. Las que dependen de figuras (matemáticas) se guardan con `imagen` = recorte PNG de la página. Pasajes de lectura compartidos se guardan como `contexto` de cada pregunta.

- [ ] **Step 1:** Pruebas sobre `preguntas.json`: `total_adaptadas_matches_key` (cada pregunta tiene clave y coincide con el Anexo 1), `every_question_valid`, `math_figure_questions_have_image`.
- [ ] **Step 2:** Falla (no hay datos).
- [ ] **Step 3:** Extractor con pymupdf; si no se puede separar una pregunta limpiamente, la deja con `imagen` de la página y `enunciado: "(ver imagen)"`, no la descarta. Fuente: `EXAMENEXANNI-III.pdf`, página.
- [ ] **Step 4:** Pasa. Generar `docs/inventario.md`: cuántas preguntas por área/origen, cuántas con imagen, huecos vs. 30 por área.
- [ ] **Step 5:** Revisión manual de 10 preguntas al azar contra el PDF. Commit.

### Task 4: Motor de sesiones y calificación

**Files:** Create `src/engine.js`, `tests/engine.test.js`.

**Interfaces:**
- Produces: `buildExam(bank, blueprint, seed) -> {secciones:[{area, preguntas, minutos}], faltantes:{area:n}}`; `blueprint` oficial = 30 por área (inglés aparte). `grade(exam, respuestas) -> {porArea:{area:{aciertos,total}}, global:{aciertos,total}}` (el global excluye inglés). `remainingMs(startedAt, durationMs, now) -> number`.

- [ ] **Step 1:** Pruebas: `official_blueprint_has_30_per_area`, `reports_shortfall_when_bank_small` (devuelve `faltantes`, no relleno silencioso), `grade_excludes_english_from_global`, `no_estimated_official_score_field` (el resultado no contiene claves tipo `escala`/`puntaje`), `remaining_uses_timestamps`, `buildExam_same_seed_same_order`.
- [ ] **Step 2-4:** Falla → implementar → pasa. Minutos por sección: constantes en `engine.js` con comentario `shortcut:` indicando que son una propuesta (la guía revisada no fija tiempos por sección) y editable.
- [ ] **Step 5:** Commit.

### Task 5: Persistencia y respaldos

**Files:** Create `src/store.js`, `src/backup.js`, `tests/backup.test.js`.

**Interfaces:**
- Produces: `Store` con `get(key)`, `put(key, value)`, `all(storeName)`; `createIdbStore() -> Promise<Store>` (rechaza con `Error('IDB_UNAVAILABLE')`), `createMemoryStore() -> Store` (pruebas y modo sin guardado). `exportBackup(store) -> Promise<string>` (JSON con `{version:1, exportedAt, data}`); `importBackup(store, json) -> Promise<{ok:true}|{ok:false,error}>`.

- [ ] **Step 1:** Pruebas con `createMemoryStore`: `roundtrip_restores_all_data`, `import_rejects_corrupt_json_without_changes`, `import_rejects_wrong_version_without_changes`, `import_rejects_empty_string`.
- [ ] **Step 2-4:** Falla → implementar (importar valida primero, escribe después, en una sola operación) → pasa.
- [ ] **Step 5:** `main.js`: si `createIdbStore` falla, usar `createMemoryStore` y mostrar aviso "el progreso no se guardará". Verificar en navegador con `file://`. Commit.

### Task 6: Laboratorio de errores (repaso espaciado)

**Files:** Create `src/srs.js`, `tests/srs.test.js`.

**Interfaces:**
- Produces: `recordAttempt(state, {preguntaId, correcta, ms, now}) -> state` (guarda intentos, errores, tiempo, `nivel`, `proximoRepaso`); `dueQuestions(state, now) -> id[]` ordenadas por prioridad (más fallos y más vencidas primero).

- [ ] **Step 1:** Pruebas: `first_miss_due_in_1_day`, `correct_review_advances_1_3_7_14`, `fourteen_then_graduated`, `miss_resets_to_level_1`, `more_misses_higher_priority`, `never_attempted_not_due`.
- [ ] **Step 2-4:** Falla → implementar → pasa.
- [ ] **Step 5:** Commit.

### Task 7: Dominio de temas y estadísticas

**Files:** Create `src/mastery.js`, `tests/mastery.test.js`.

**Interfaces:**
- Produces: `topicMastery(state, bank, area, tema) -> {estado:'sin-iniciar'|'en-progreso'|'dominado', respondidas, precision}`; `areaStats(state, bank) -> {area:{respondidas, precision}}`; `studyRecommendation(state, bank, now) -> {area, tema, motivo}`.

- [ ] **Step 1:** Pruebas: `reading_alone_never_masters` (marcar leído no cambia estado), `mastered_needs_min_5_answers_and_80_percent` (decisión mía, constante editable), `recommendation_picks_weakest_with_enough_data`, `recommendation_when_no_data_returns_diagnostic`.
- [ ] **Step 2-4:** Falla → implementar → pasa. Commit.

### Task 8: Exportación a Anki

**Files:** Create `src/anki.js`, `data/tarjetas.json`, `tests/anki.test.js`.

**Interfaces:**
- Produces: `toAnkiTxt(cards, {tipo:'qa'|'cloze'|'mixto', cantidad, dificultad:'basica'|'avanzada'|'progresiva', incluirExplicacion}) -> string`. Tarjeta: `{id, tema, frente, reverso, cloze?, dificultad, tags:string[], origen}`. Columnas: frente, reverso, tags (`#tags column:3`). Tags siempre incluyen `EXANI-III`, el área, el tema, `Nivel_<dificultad>`, `Fuente_guia_oficial|Fuente_apuntes`.

- [ ] **Step 1:** Pruebas: `header_has_separator_html_tags_lines`, `escapes_tab_newline_and_html` (entrada con `\t`, `\n`, `<`, `&` y acentos), `respects_cantidad`, `cloze_format_uses_double_braces`, `progressive_orders_basic_to_advanced`, `tags_distinguish_official_vs_notes`.
- [ ] **Step 2-4:** Falla → implementar → pasa.
- [ ] **Step 5:** Commit.

### Task 9: UI — Dashboard, Práctica y Simulacro

**Files:** Create `src/ui/dashboard.js`, `src/ui/practice.js`, `src/ui/exam.js`, `src/ui/common.js`; Modify `src/main.js`, `src/styles.css`.

**Interfaces:**
- Consumes: `engine`, `srs`, `mastery`, `Store`, banco. Produces: rutas `#/`, `#/practica`, `#/simulacro`, `#/errores`.

- [ ] **Step 1:** Dashboard: progreso general, recomendación del día, errores vencidos, accesos. Etiqueta de origen visible en cada pregunta; imagen si existe; explicación tras responder.
- [ ] **Step 2:** Práctica por área/tema/dificultad; modo "intensivo" = vencidas del laboratorio.
- [ ] **Step 3:** Simulacro: cronómetro por sección (reanudable), marcar para revisar, barra de avance, aviso de tiempo, entrega automática, resultado por área con el texto fijo "No es una calificación oficial de Ceneval". Si hay `faltantes`, mostrarlo antes de empezar.
- [ ] **Step 4:** Verificación en navegador (`preview` / `file://`): contestar 5 preguntas, recargar, ver que el progreso persiste; iniciar simulacro, recargar a mitad y comprobar el tiempo restante. Commit.

### Task 10: UI — Aula de estudio y Anki

**Files:** Create `src/ui/study.js`, `src/ui/anki.js`, `data/lecciones.json`; Modify `src/main.js`.

**Interfaces:**
- Consumes: `mastery`, `anki`. Produces: ruta `#/aula/:tema` con pasos Aprender → Comprender → Practicar → Comprobar (5 preguntas sin teoría) → Reforzar; ruta `#/anki`: elegir tema, cantidad (10/20/30/50), tipo, dificultad, "incluir explicaciones", revisar/editar tarjetas, descargar `.txt`.

- [ ] **Step 1:** Implementar el flujo; "Comprobar" actualiza el dominio; si falla, reprograma el tema.
- [ ] **Step 2:** Descarga con `Blob` y nombre `<tema>.txt`. Importar uno a Anki real y comprobar tags y acentos (manual).
- [ ] **Step 3:** Commit.

### Task 11: Contenido — Metodología y lecciones (generado)

**Files:** Modify `data/preguntas.json`, `data/tarjetas.json`, `data/lecciones.json`; Create `docs/contenido-generado.md`.

- [ ] **Step 1:** Redactar a partir de `investgacion1/2` y la guía oficial **≥ 60 preguntas de Metodología** (cubriendo todos los temas del temario, 10 de fundamentos + 20 de proceso como proporción) con `origen:'generada'`, explicación por opción y `fuente` con archivo y página. Incluir los ejemplos de la guía oficial como `origen:'oficial'`.
- [ ] **Step 2:** ≥ 15 tarjetas por tema de Metodología, y una lección por tema (Aprender/Comprender).
- [ ] **Step 3:** `validateBank` pasa. Tú revisas una muestra de 15 preguntas contra tus apuntes en `docs/contenido-generado.md` antes de darlas por buenas (las claves no son oficiales).
- [ ] **Step 4:** Commit.

### Task 12: Biblioteca, formularios y criterios de aceptación

**Files:** Create `src/ui/library.js`, `assets/formulas/*.png` (páginas de `FORMULARIOEXANIIII.pdf` y `FORMUALRIO2.pdf` renderizadas), `docs/aceptacion.md`.

- [ ] **Step 1:** Biblioteca: teoría por área (de los PDFs, organizada por tema) y visor de imágenes de formularios; la calculadora queda fuera.
- [ ] **Step 2:** Recorrer los 10 criterios del DISENO/aprobación (abre con doble clic, sin conexión, califica, cronómetro por sección, guarda solo, repite incorrectas, distingue origen, conserva imágenes, estadísticas por área, respaldo y restauración) y marcar cada uno en `docs/aceptacion.md` con la evidencia. Probar sin conexión.
- [ ] **Step 3:** `node build.js` final; confirmar que `index.html` funciona al copiarlo solo a otra carpeta (todo incrustado). Commit.

---

## Self-review

- Cobertura: dashboard, banco, simulacros (oficial/PAEP/área/personalizado vía `buildExam` y filtros de Task 9), errores, estadísticas, Aula de estudio, Anki, respaldos, imágenes, etiquetas de origen, aceptación. Cubiertos.
- Tipos: `Store`, `recordAttempt`, `topicMastery`, `toAnkiTxt`, `buildExam` y `grade` se usan con las mismas firmas en las Tasks 9-10.
- Decisiones mías para que corrijas: minutos por sección, umbral de dominio (5 respuestas y 80 %), mínimo de 60 preguntas de Metodología.
