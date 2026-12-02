<img src="https://capsule-render.vercel.app/api?type=waving&color=0:2d0c14,100:ff2a4b&height=175&section=header&text=Changelog&fontSize=48&fontColor=ffffff&animation=fadeIn&fontAlignY=40&desc=Historial%20de%20versiones%20y%20mejoras%20de%20Pulso&descAlignY=65&descSize=17" width="100%" />

<div align="center">

  <p>
    <a href="./README.md">
      <img src="https://img.shields.io/badge/Volver_al-README.md-2d0c14?style=for-the-badge" alt="Volver al README" />
    </a>
    <a href="./dist/pulso.v1.5.41.js">
      <img src="https://img.shields.io/badge/Script_actual-v1.5.41-10b981?style=for-the-badge" alt="Script actual v1.5.41" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/A%C3%B1adido-16a34a?style=flat-square" alt="Añadido">
    <img src="https://img.shields.io/badge/Mejorado-2563eb?style=flat-square" alt="Mejorado">
    <img src="https://img.shields.io/badge/Cambiado-d97706?style=flat-square" alt="Cambiado">
    <img src="https://img.shields.io/badge/Corregido-dc2626?style=flat-square" alt="Corregido">
    <img src="https://img.shields.io/badge/Eliminado-475569?style=flat-square" alt="Eliminado">
  </p>

</div>

Todos los cambios notables de **Pulso** se documentan en este archivo.

---

## [1.5.41] - 2026-12-02

<img src="https://img.shields.io/badge/Cambiado-d97706?style=flat-square" alt="Cambiado">

- Actualizado el botón de salto rápido correspondiente a los canales en rojo de `Rojos 404` a **URL no encontradas** para mantener coherencia directa con el encabezado de su sección.

---

## [1.5.40] - 2026-12-02

<img src="https://img.shields.io/badge/Cambiado-d97706?style=flat-square" alt="Cambiado">

- Unificada la denominación de los canales en amarillo como **Canales sin vídeos** en el botón de salto rápido, encabezado de bloque, etiqueta de tarjeta, botón de selección y resumen del escaneo.

---

## [1.5.39] - 2026-12-02

<img src="https://img.shields.io/badge/A%C3%B1adido-16a34a?style=flat-square" alt="Añadido">

- Añadida barra de salto rápido bajo el estado del escaneo con botones de desplazamiento suave hacia **URL no encontradas**, **Canales sin vídeos** e **Inactivos**.

<img src="https://img.shields.io/badge/Cambiado-d97706?style=flat-square" alt="Cambiado">

- Reordenado el listado vertical para mostrar primero los canales con **URL no encontrada (404)**, debajo **Canales sin vídeos** y al final **Canales inactivos**.

---

## [1.5.27] - 2026-12-02

<img src="https://img.shields.io/badge/Corregido-dc2626?style=flat-square" alt="Corregido">

- Ampliada la profundidad de recorrido en `collectStrings` y `findVideoNodesDeep` dentro de la pestaña **Vídeos** (`/videos`), evitando cortes prematuros en estructuras anidadas de YouTube (`lockupViewModel`, `contentMetadataViewModel`, etc.) y falsos positivos de inactividad en canales con actividad reciente.
- Simplificada la comprobación de nodos de *playlist* para evitar llamadas pesadas a `JSON.stringify` durante el rastreo de vídeos.

---

## [1.5.26] - 2026-12-02

<img src="https://img.shields.io/badge/Cambiado-d97706?style=flat-square" alt="Cambiado">

- Priorizada la lectura estricta en la pestaña **Vídeos** (`/videos`) evitando caer en el árbol completo de `browseRoot` o leer bloques destacados, listas o vídeos antiguos de la pestaña de **Inicio**.
- Refinado el filtrado de nodos de *playlist* y la extracción de la primera fecha válida dentro del ámbito de la pestaña de subidas.

---

## [1.5.25] - 2026-12-02

<img src="https://img.shields.io/badge/Mejorado-2563eb?style=flat-square" alt="Mejorado">

- Reforzada la localización específica de la pestaña de vídeos (`findVideosTab`) y la delimitación del ámbito de análisis (`videosScope`) para obtener el último vídeo publicado directamente desde **Vídeos**.

---

## [1.5.24] - 2026-12-01

<img src="https://img.shields.io/badge/Corregido-dc2626?style=flat-square" alt="Corregido">

- Acotada la búsqueda del botón de confirmación dentro de los diálogos de YouTube (`yt-confirm-dialog-renderer` / `tp-yt-paper-dialog`), apuntando al botón interno de confirmar y evitando quedarse con contenedores o nodos padres que no disparan la acción.
- Añadida una secuencia completa de eventos de puntero y ratón (`pointerdown`, `mousedown`, `pointerup`, `mouseup`, `click`) para activar correctamente los controles modernos de la interfaz de YouTube y confirmar la baja real de suscripciones.

---

## [1.5.23] - 2026-12-01

<img src="https://img.shields.io/badge/A%C3%B1adido-16a34a?style=flat-square" alt="Añadido">

- Restaurado el flujo de baja de suscripciones desde el panel tras el cambio temporal de `v1.5.22`, recorriendo nodos descendientes y `shadowRoot` en el renderer del canal y en los diálogos de confirmación.

---

## [1.5.22] - 2026-12-01

<img src="https://img.shields.io/badge/Cambiado-d97706?style=flat-square" alt="Cambiado">

- Sustituida temporalmente la acción de baja por el marcado de canales seleccionados como revisados en la sesión actual, manteniendo la detección de inactividad, avatares y enlaces directos.

---

## [1.5.21] - 2026-12-01

<img src="https://img.shields.io/badge/Mejorado-2563eb?style=flat-square" alt="Mejorado">

- Ampliada la inspección de diálogos de confirmación (`yt-confirm-dialog-renderer` y `tp-yt-paper-dialog`) recorriendo elementos interactivos y `shadowRoot` para localizar el botón de anular suscripción.

---

## [1.5.20] - 2026-12-01

<img src="https://img.shields.io/badge/Corregido-dc2626?style=flat-square" alt="Corregido">

- Mejorada la localización del `ytd-channel-renderer` correspondiente a cada canal comparando rutas normalizadas en minúsculas y el nombre del canal en el DOM cuando la ruta canónica difiere del enlace mostrado en `/feed/channels`.

---

## [1.5.19] - 2026-12-01

<img src="https://img.shields.io/badge/Corregido-dc2626?style=flat-square" alt="Corregido">

- Sustituida la baja directa por petición `fetch` hacia `subscription/unsubscribe` (que devolvía error `400` en YouTube) por la interacción directa sobre el botón del canal en `/feed/channels` y su confirmación en interfaz.
- Validado el cambio de estado del botón tras pulsar para marcar la baja únicamente cuando se confirma en la vista, evitando falsos positivos.

---

## [1.5.8] - 2026-12-01

<img src="https://img.shields.io/badge/Cambiado-d97706?style=flat-square" alt="Cambiado">

- El panel de **Pulso** se muestra abierto por defecto (`startMinimized: false`) al ejecutar el script en lugar de iniciarse minimizado.
- Simplificación del flujo de navegación: se elimina la redirección automática hacia `/feed/channels` y se indica en la documentación la ruta exacta (`https://www.youtube.com/feed/channels`) donde debe ejecutarse el script.

---

## [1.5.7] - 2026-12-01

<img src="https://img.shields.io/badge/Corregido-dc2626?style=flat-square" alt="Corregido">

- Conservación estricta de la ruta original del canal extraída del enlace en `/feed/channels` (evitando reescribir nombres visibles o añadir `/` o `/@` inventados que provocaban `404` en canales como *Superiority* / `@Superyeitv`) y resolución de URL canónica desde `ytInitialData`.
- Ampliación de la extracción y normalización de fechas relativas (`hace X ...`, `X ... atrás`, `X ... ago`) en nodos de vídeo.

<img src="https://img.shields.io/badge/A%C3%B1adido-16a34a?style=flat-square" alt="Añadido">

- Método `window.__PULSO__.debugDomSample(limit)` para inspeccionar en tabla el nombre, `href` original y ruta extraída de los elementos del DOM.

---

## [1.5.6] - 2026-12-01

<img src="https://img.shields.io/badge/A%C3%B1adido-16a34a?style=flat-square" alt="Añadido">

- Método `window.__PULSO__.inspectChannel(query)` para inspeccionar en consola los datos parseados de un canal concreto (`publishedText`, `monthsAgo`, estado y errores).

<img src="https://img.shields.io/badge/Mejorado-2563eb?style=flat-square" alt="Mejorado">

- Distinción más precisa en etiquetas y estados de tarjetas cuando no hay fecha confirmada o el canal requiere revisión, evitando marcar canales como inactivos sin confirmación.

---

## [1.5.5] - 2026-12-01

<img src="https://img.shields.io/badge/Corregido-dc2626?style=flat-square" alt="Corregido">

- Búsqueda recursiva de nodos de vídeo en `ytInitialData` (`videoRenderer`, `gridVideoRenderer`, `lockupViewModel`, etc.) para adaptarse a estructuras actualizadas de YouTube que antes hacían que canales activos aparecieran como sin vídeos.
- Soporte para formatos abreviados de fecha relativa (como `hace 2 d`, `hace 3 sem`, etc.) en `parseRelativeMonths`.

---

## [1.5.4] - 2026-12-01

<img src="https://img.shields.io/badge/A%C3%B1adido-16a34a?style=flat-square" alt="Añadido">

- Banner de aviso destacado (`alert-banner`) cuando no hay canales cargados en pantalla o no hay selección, con acceso directo a `https://www.youtube.com/feed/channels` si estás en otra ruta.

---

## [1.5.3] - 2026-12-01

<img src="https://img.shields.io/badge/Corregido-dc2626?style=flat-square" alt="Corregido">

- Normalización de rutas de un solo segmento sin `@` hacia `/@slug` (con reintento de respaldo) para evitar errores `404` al consultar `/videos` o resolver el ID del canal.

---

## [1.5.2] - 2026-12-01

<img src="https://img.shields.io/badge/Mejorado-2563eb?style=flat-square" alt="Mejorado">

- Búsqueda ampliada de avatares (`currentSrc`, `src`, `data-src`, `dataset.src`), recuperación en vivo durante el escaneo y reemplazo limpio a inicial si falla la carga de una imagen.

---

## [1.5.1] - 2026-12-01

<img src="https://img.shields.io/badge/Corregido-dc2626?style=flat-square" alt="Corregido">

- Evitado que fechas no reconocidas pasaran como `Infinity` y marcaran por error canales activos como inactivos; pasan a estado de revisión y se registra el texto en `console.debug`.

---

## [1.5.0] - 2026-12-01

<img src="https://img.shields.io/badge/A%C3%B1adido-16a34a?style=flat-square" alt="Añadido">

- Selector de unidad de tiempo (**meses** / **años**) junto al umbral de inactividad, con conversión a meses y recálculo inmediato al cambiar el valor o la unidad.

---

## [1.4.2] - 2026-12-01

<img src="https://img.shields.io/badge/Corregido-dc2626?style=flat-square" alt="Corregido">

- Marcado explícito de canales no analizados (`scanned: false`) al pulsar **Detener**, mostrándolos como *Pendiente* sin incluirlos como inactivos ni marcarlos por defecto para dar de baja.

---

## [v1.2.0] - 2026-11-22

<img src="https://img.shields.io/badge/A%C3%B1adido-16a34a?style=flat-square" alt="Añadido">

- Encapsulación completa de la interfaz mediante **Shadow DOM** (`#pulso-yt-host`) para evitar colisiones de estilos con YouTube.
- Botón **Minimizar** y pestaña inferior flotante (`dock-tab`) con indicador de progreso en vivo para ocultar y restaurar el panel sin perder el estado.

---

## [v1.0.0] - 2026-11-20

<img src="https://img.shields.io/badge/A%C3%B1adido-16a34a?style=flat-square" alt="Añadido">

- Versión inicial de **Pulso** ejecutable desde la consola del navegador en `https://www.youtube.com/feed/channels`.
- Lectura de canales cargados en pantalla (`ytd-channel-renderer`), análisis de la fecha relativa de publicación en `ytInitialData` y selección múltiple para dar de baja suscripciones inactivas.