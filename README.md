<div align="center">
  <img src="./src/assets/pulso.svg" alt="Pulso logo" width="88" />
  <h1>Pulso</h1>
  <p><strong>Auditoría y limpieza rápida de suscripciones inactivas en YouTube</strong></p>
  <p>Creado por <strong>YosyGIT</strong> · Versión actual: <code>v1.5.24</code></p>
  <p>
    <a href="./dist/pulso.v1.5.24.js">
      <img src="https://img.shields.io/badge/Ir_al_Script-v1.5.24-10b981?style=for-the-badge" alt="Ir al Script v1.5.24" />
    </a>
    <a href="./CHANGELOG.md">
      <img src="https://img.shields.io/badge/Ver_Changelog-v1.5.24-ff2a4b?style=for-the-badge" alt="Ver Changelog" />
    </a>
  </p>
</div>

---

## ¿Qué es Pulso?

**Pulso** es un script ligero que se ejecuta directamente desde la consola del navegador en YouTube para detectar qué canales de tu lista de suscripciones llevan meses o años sin subir vídeos y darlos de baja en lote con confirmación real en la interfaz.

- **Sin instalaciones ni extensiones:** funciona pegando el script en las DevTools de tu navegador.
- **100 % local en tu sesión:** no envía tus datos a servidores externos.
- **Confirmación real:** interactúa directamente con la interfaz de YouTube para evitar falsos positivos.

---

## Manual de uso rápido

1. **Abre tu lista de suscripciones:** entra en [`https://www.youtube.com/feed/channels`](https://www.youtube.com/feed/channels) con tu sesión iniciada.
2. **Carga todos tus canales:** haz scroll hasta abajo en la página para que YouTube cargue todas tus suscripciones en pantalla.
3. **Abre la consola del navegador:** pulsa `F12` (o `Ctrl + Shift + J` en Windows/Linux, `Cmd + Option + J` en Mac) y ve a la pestaña **Consola**.
4. **Ejecuta Pulso:** abre [`dist/pulso.v1.5.24.js`](./dist/pulso.v1.5.24.js), copia su contenido, pégalo en la consola y pulsa `Enter`.

   <a href="./dist/pulso.v1.5.24.js">
     <img src="https://img.shields.io/badge/Abrir_script-dist%2Fpulso.v1.5.24.js-10b981?style=for-the-badge" alt="Abrir script dist/pulso.v1.5.24.js" />
   </a>

5. **Configura y analiza:** elige el tiempo mínimo de inactividad (en **meses** o **años**) y pulsa **Analizar canales**.
6. **Limpia tu lista:** revisa los canales detectados, desmarca los que quieras conservar y pulsa **Dar de baja**.

> **Nota:** Si es la primera vez que pegas código en la consola de Chrome/Edge, el navegador te pedirá escribir `allow pasting` (o `permitir pegar`) antes de dejar pegar el script.

---

## Últimas novedades añadidas (`v1.5.24`)

- **Baja real confirmada en la interfaz (`v1.5.24`):** simulación completa de eventos de puntero y ratón (`pointerdown`, `mousedown`, `pointerup`, `mouseup`, `click`) sobre el botón exacto dentro del diálogo de confirmación de YouTube.
- **Localización precisa del canal en el DOM (`v1.5.20`):** emparejamiento robusto por ruta normalizada y nombre del canal para evitar desajustes cuando YouTube usa URLs canónicas.
- **Selector flexible de inactividad (`v1.5.0`):** permite filtrar tanto por **meses** como por **años** con recálculo instantáneo sobre los resultados ya escaneados.
- **Identificación visual mejorada (`v1.5.2`):** carga de avatares de cada canal con respaldo automático a inicial si falla la imagen.

<p>
  <a href="./CHANGELOG.md">
    <img src="https://img.shields.io/badge/Historial_completo-CHANGELOG.md-1e2535?style=for-the-badge" alt="Ir a Changelog completo" />
  </a>
</p>

---

## Estructura del proyecto

```text
pulso-yt/
├── dist/
│   └── pulso.v1.5.24.js    # Script listo para ejecutar en consola
├── src/
│   └── assets/
│       └── pulso.svg       # Logotipo vectorial del proyecto
├── CHANGELOG.md            # Historial detallado de versiones
└── README.md               # Documentación y guía de uso