<div align="center">

<a href="https://github.com/YosyGIT/pulso-yt">
  <img src="https://raw.githubusercontent.com/YosyGIT/pulso-yt/main//src/assets/pulso.svg" width="96" height="96" alt="Pulso Logo">
</a>

# Pulso

### Audita y limpia suscripciones inactivas de YouTube desde tu navegador

<p>
  <img src="https://img.shields.io/badge/Versi%C3%B3n-v1.5.8-a32946?style=for-the-badge" alt="Versión v1.5.8">
  <img src="https://img.shields.io/badge/JavaScript-ES2022-ff4d6d?style=for-the-badge&logo=javascript&logoColor=1a080d" alt="JavaScript">
  <img src="https://img.shields.io/badge/Interfaz-Shadow%20DOM-2d0c14?style=for-the-badge" alt="Shadow DOM">
  <img src="https://img.shields.io/badge/Autor-YosyGIT-181717?style=for-the-badge&logo=github&logoColor=white" alt="Autor YosyGIT">
</p>

<a href="#cómo-empezar">
  <img src="https://img.shields.io/badge/%E2%96%B6%20Empezar%20en%204%20pasos-ff4d6d?style=for-the-badge" alt="Empezar en 4 pasos">
</a>
<a href="./CHANGELOG.md">
  <img src="https://img.shields.io/badge/Historial-CHANGELOG.md-2d0c14?style=for-the-badge" alt="Changelog">
</a>

</div>

---

## ¿Qué hace Pulso?

**Pulso** es una herramienta en JavaScript que se ejecuta en la consola del navegador sobre **`https://www.youtube.com/feed/channels`** para ayudarte a detectar canales sin actividad reciente, revisar resultados y dar de baja de forma gradual y controlada.

| Característica | Qué aporta |
| :--- | :--- |
| **Filtro por tiempo** | Define un umbral en **meses** o **años** y recalcula al instante qué canales quedan marcados. |
| **Lectura de actividad** | Consulta `ytInitialData`, localiza vídeos recientes e interpreta fechas relativas (incluyendo formatos cortos como `hace 2 d`). |
| **Baja con pausas** | Permite seleccionar o desmarcar canales, detener el proceso en cualquier momento y aplicar pausas entre bajas. |
| **Panel aislado** | Se monta en un **Shadow DOM** para no interferir con los estilos de YouTube. |

---

## Cómo empezar

1. **Abre tu lista de suscripciones:** Inicia sesión en YouTube y ve a **`https://www.youtube.com/feed/channels`**.
2. **Carga los canales:** Haz *scroll* hacia abajo para que YouTube cargue los canales y avatares en pantalla.
3. **Pega el script:** Abre las **DevTools** (`F12` → pestaña **Console**), pega `dist/pulso.v1.5.8.js` y pulsa **Enter**.
4. **Analiza y decide:** Elige **meses** o **años**, pulsa **Analizar canales**, revisa los resultados y da de baja solo a los que quieras.

```text
  [1] [https://www.youtube.com/feed/channels](https://www.youtube.com/feed/channels)  (hacer scroll)
                          │
                          ▼
  [2] Pegar dist/pulso.v1.5.8.js en Console (F12)
                          │
                          ▼
  [3] Configurar meses/años ──► [4] Analizar ──► Revisar y dar de baja