# Pulso

Herramienta en JavaScript para auditar suscripciones de YouTube y detectar canales inactivos o sin actividad reciente directamente desde el navegador, con selección y baja controlada.

**Autor:** YosyGIT

---

## Requisitos y uso

1. Inicia sesión en **YouTube** y abre `https://www.youtube.com/feed/channels`.
2. Haz *scroll* hacia abajo para cargar en el DOM la lista de suscripciones (y facilitar la carga de avatares).
3. Abre las **DevTools** del navegador (`F12` o `Ctrl+Shift+I` / `Cmd+Option+I`) y ve a la pestaña **Console**.
4. Pega el contenido del script (por ejemplo, `dist/pulso.v1.5.6.js`) y pulsa **Enter**.
5. Abre el panel flotante **Pulso** (o pulsa la pestaña acoplada en la esquina inferior derecha), configura el periodo en **meses** o **años** y pulsa **Analizar canales**.

---

## Características principales

* **Filtro por periodo configurable:** Permite indicar un valor numérico y elegir entre **meses** o **años** (convertido internamente a meses para evaluar la antigüedad del último vídeo).
* **Detección de actividad en canales:** Consulta las páginas de canal/vídeos, extrae `ytInitialData`, interpreta fechas relativas (incluyendo formatos cortos como `hace 2 d`) y distingue entre canales inactivos, canales que requieren revisión y canales pendientes si se detiene el escaneo.
* **Normalización de rutas de canal:** Adapta rutas sin `@` hacia `/@handle` cuando corresponde, con respaldo a rutas alternativas y detección de canales `404`.
* **Control de escaneo y baja:** Permite detener el proceso en cualquier momento, marcar/desmarcar canales y dar de baja de forma progresiva con pausas de seguridad.
* **Interfaz aislada en Shadow DOM:** Evita choques de estilos con la interfaz de YouTube e incluye modo minimizado/expandido.

---

## API en `window.__PULSO__`

Desde la consola puedes ejecutar utilidades básicas de inspección y control:

* `window.__PULSO__.show()` / `window.__PULSO__.hide()` — Muestra u oculta el panel.
* `window.__PULSO__.diagnose()` — Imprime un informe de diagnóstico del entorno, adaptador y muestra del primer canal.
* `window.__PULSO__.inspectChannel("texto")` — Busca un canal en el escaneo actual por nombre o ruta y muestra su estado en consola.
* `window.__PULSO__.useAdapter(key)` / `window.__PULSO__.registerAdapter(key, obj)` — Gestiona adaptadores registrados.

---

## Notas y limitaciones

* Al depender de la estructura web de YouTube (`ytInitialData` y endpoints internos de la sesión web), cambios en el marcado o en los textos de fecha de YouTube pueden requerir ajustes en el adaptador.
* Haz *scroll* completo en `/feed/channels` antes de analizar si quieres incluir todas tus suscripciones cargadas.