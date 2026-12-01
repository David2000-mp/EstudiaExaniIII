# Estudia Exani III

App de estudio **sin IA y sin servidor**: un solo `index.html` que guarda tu progreso en el navegador (IndexedDB).
Estudiar (Plan · Aprender · Practicar), práctica por tema, simulacros global y por sección, laboratorio de errores con repaso espaciado,
estadísticas, respaldo JSON, exportación a Anki (.txt) y Biblioteca de teoría.

> Material de estudio personal, **no oficial**. Cada pregunta muestra su origen (oficial, adaptada, de tus materiales o generada) y
> el puntaje de un simulacro nunca es una calificación de Ceneval.

## Usar
- Abre `index.html` (doble clic) o sírvelo como sitio estático. Recomendado: Chrome o Edge en una ventana normal.
- Reconstruir tras cambiar `src/` o `data/`: `node build.js` · Pruebas: `node --test`

## Celular y sin conexión
Es una app instalable (PWA): en el celular abre la URL desplegada y usa *Agregar a la pantalla de inicio*. Tras la primera carga funciona sin conexión.
Cada versión nueva usa otra caché (`sw.js` lleva un hash del build); al detectarla aparece el aviso «Hay una versión nueva» con el botón Actualizar.
El progreso vive en IndexedDB y no se pierde al actualizar; la app pide almacenamiento persistente para que el móvil no lo borre.

## Despliegue en Vercel
`vercel.json` ya define todo: el build ejecuta `node build.js --dist` y publica solo `dist/` (`index.html`, `sw.js`, manifest e iconos)
(sin PDFs, herramientas ni pruebas; `.vercelignore` los excluye) con cabeceras de seguridad y `noindex`.
1. En Vercel: *Add New → Project* → importa este repositorio. No cambies el preset (queda en «Other»).
2. **Activa *Deployment Protection* (Vercel Authentication)** en *Settings → Deployment Protection*: la app contiene reactivos
   y textos de materiales con derechos de terceros y no debería ser pública.

## Estructura
`src/` (módulos), `data/` (preguntas, lecciones, tarjetas, biblioteca, temario), `tools/` (importadores de PDF y SQLite),
`tests/`, `docs/` (auditorías y criterios de aceptación), `DISENO.md`.
