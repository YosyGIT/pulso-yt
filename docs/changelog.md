# Changelog

Todos los cambios notables de **Pulso** se documentan en este archivo.

## [1.5.6] - 2026-12-01

### Añadido
* Método `window.__PULSO__.inspectChannel(query)` para inspeccionar en consola los datos parseados de un canal concreto (`publishedText`, `monthsAgo`, estado y errores).

### Mejorado
* Distinción más precisa en etiquetas y estados de tarjetas cuando no hay fecha confirmada o el canal requiere revisión, evitando marcar canales como inactivos sin confirmación.

## [1.5.5] - 2026-12-01

### Corregido
* Búsqueda recursiva de nodos de vídeo en `ytInitialData` (`videoRenderer`, `gridVideoRenderer`, `lockupViewModel`, etc.) para adaptarse a estructuras actualizadas de YouTube que antes hacían que canales activos aparecieran como sin vídeos.
* Soporte para formatos abreviados de fecha relativa (como `hace 2 d`, `hace 3 sem`, etc.) en `parseRelativeMonths`.

## [1.5.4] - 2026-12-01

### Añadido
* Banner de aviso destacado (`alert-banner`) cuando no hay canales cargados en pantalla o no hay selección, con acceso directo a `https://www.youtube.com/feed/channels` si estás en otra ruta.

## [1.5.3] - 2026-12-01

### Corregido
* Normalización de rutas de un solo segmento sin `@` hacia `/@slug` (con reintento de respaldo) para evitar errores `404` al consultar `/videos` o resolver el ID del canal.

## [1.5.2] - 2026-12-01

### Mejorado
* Búsqueda ampliada de avatares (`currentSrc`, `src`, `data-src`, `dataset.src`), recuperación en vivo durante el escaneo y reemplazo limpio a inicial si falla la carga de una imagen.

## [1.5.1] - 2026-12-01

### Corregido
* Evitado que fechas no reconocidas pasaran como `Infinity` y marcaran por error canales activos como inactivos; pasan a estado de revisión y se registra el texto en `console.debug`.

## [1.5.0] - 2026-12-01

### Añadido
* Selector de unidad de tiempo (**meses** / **años**) junto al umbral de inactividad, con conversión a meses y recálculo inmediato al cambiar el valor o la unidad.

## [1.4.2] - 2026-12-01

### Corregido
* Marcado explícito de canales no analizados (`scanned: false`) al pulsar **Detener**, mostrándolos como *Pendiente* sin incluirlos como inactivos ni marcarlos por defecto para dar de baja.