<img src="https://capsule-render.vercel.app/api?type=waving&color=0:2d0c14,100:ff2a4b&height=210&section=header&text=Pulso&fontSize=56&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Auditor%C3%ADa%20y%20limpieza%20de%20suscripciones%20inactivas%20en%20YouTube&descAlignY=62&descSize=18" width="100%" />

<div align="center">
  <img src="./src/assets/pulso.svg" alt="Pulso logo" width="84" />
  <br><br>
  <a href="https://git.io/typing-svg">
    <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=20&pause=1200&color=FF4D6A&center=true&vCenter=true&width=760&lines=Detecta+canales+sin+subir+v%C3%ADdeos+en+meses+o+a%C3%B1os;Sin+instalaciones+ni+configuraciones+complejas;Pensado+para+que+cualquiera+pueda+usarlo+en+minutos" alt="Typing SVG" />
  </a>

  <p>
    <img src="https://img.shields.io/badge/Versi%C3%B3n-v1.5.27-a32946?style=for-the-badge" alt="Versión v1.5.27">
    <img src="https://img.shields.io/badge/JavaScript-ES2022-ff4d6d?style=for-the-badge&logo=javascript&logoColor=1a080d" alt="JavaScript">
    <img src="https://img.shields.io/badge/Interfaz-Shadow%20DOM-2d0c14?style=for-the-badge" alt="Shadow DOM">
    <a href="https://github.com/YosyGIT">
      <img src="https://img.shields.io/badge/Autor-YosyGIT-181717?style=for-the-badge&logo=github&logoColor=white" alt="Autor YosyGIT">
    </a>
  </p>

  <p>
    <a href="./dist/pulso.v1.5.27.js">
      <img src="https://img.shields.io/badge/Ir_al_Script-dist%2Fpulso.v1.5.27.js-10b981?style=for-the-badge" alt="Ir al Script v1.5.27" />
    </a>
    <a href="#manual-de-uso-rápido">
      <img src="https://img.shields.io/badge/%E2%96%B6%20Manual_R%C3%A1pido-6_Pasos-ff2a4b?style=for-the-badge" alt="Manual Rápido" />
    </a>
    <a href="./CHANGELOG.md">
      <img src="https://img.shields.io/badge/Ver_Changelog-v1.5.27-2d0c14?style=for-the-badge" alt="Ver Changelog" />
    </a>
  </p>
</div>

---

## ¿Qué es Pulso y en qué se diferencia?

**Pulso** es un script ligero que se ejecuta directamente desde la consola del navegador en YouTube para detectar qué canales de tu lista de suscripciones llevan meses o años sin subir vídeos y darlos de baja en lote con confirmación real en la interfaz.

Existen alternativas más pesadas o con más opciones avanzadas, pero suelen exigir instalaciones previas, entornos de ejecución o ajustes técnicos que echan atrás a muchos usuarios. **Pulso** prioriza la simplicidad y la accesibilidad para cualquier persona:

| Aspecto | Pulso | Alternativas con instalación |
| :--- | :--- | :--- |
| **Instalación previa** | **Ninguna** — se pega directo en la consola del navegador | Requieren instalar runtimes, dependencias o extensiones |
| **Configuración inicial** | **Lista para usar** — eliges meses o años y pulsas analizar | A veces piden claves, archivos de entorno o ajustes previos |
| **Curva de aprendizaje** | **Sencilla y visual** — panel claro con botones directos y progreso | Suele orientarse a usuarios más técnicos o de terminal |
| **Privacidad y sesión** | **100 % local** en tu sesión activa de YouTube | Puede depender de herramientas externas o pasos adicionales |

---

## Manual de uso rápido

<div align="center">
  <img src="./src/assets/ejemplo-pulso.gif" alt="Demostración de uso de Pulso en YouTube" width="820" />
</div>

<br>

1. **Abre tu lista de suscripciones:** entra en [`https://www.youtube.com/feed/channels`](https://www.youtube.com/feed/channels) con tu sesión iniciada.
2. **Carga todos tus canales:** haz *scroll* hacia abajo en la página para que YouTube cargue todas tus suscripciones en pantalla.
3. **Abre la consola del navegador:** pulsa `F12` (o `Ctrl + Shift + J` en Windows/Linux, `Cmd + Option + J` en Mac) y ve a la pestaña **Consola**.
4. **Copia y ejecuta Pulso:** abre el archivo del script, copia todo su contenido, pégalo en la consola y pulsa `Enter`.

   <a href="./dist/pulso.v1.5.27.js">
     <img src="https://img.shields.io/badge/Abrir_script_para_copiar-dist%2Fpulso.v1.5.27.js-10b981?style=for-the-badge" alt="Abrir script dist/pulso.v1.5.27.js" />
   </a>

5. **Configura y analiza:** elige el tiempo mínimo de inactividad (en **meses** o **años**) y pulsa **Analizar canales**.
6. **Limpia tu lista:** revisa los canales detectados, desmarca los que quieras conservar y pulsa **Dar de baja**.

> [!TIP]
> **¿Es la primera vez que pegas código en la consola?**
> Chrome y Edge bloquean el pegado por seguridad hasta que escribes `allow pasting` (o `permitir pegar`) en la consola y pulsas `Enter`. Después ya podrás pegar el script con normalidad.

---

## Últimas novedades añadidas (`v1.5.27`)

<samp>
  <img src="https://img.shields.io/badge/RELEASE-v1.5.27-ff2a4b?style=for-the-badge" alt="Release v1.5.27"><br>
  <b>Lectura centrada en la pestaña Vídeos y confirmación real de bajas</b>
</samp>

- **Consulta enfocada en la pestaña Vídeos (`v1.5.27`):** se analiza el contenido de la pestaña `/videos` evitando confundirse con bloques destacados, listas o vídeos antiguos mostrados en la pestaña de Inicio.
- **Baja real confirmada en la interfaz (`v1.5.24`):** simulación completa de eventos de puntero y ratón (`pointerdown`, `mousedown`, `pointerup`, `mouseup`, `click`) sobre el botón exacto dentro del diálogo de confirmación de YouTube.
- **Localización precisa del canal en el DOM (`v1.5.20`):** emparejamiento robusto por ruta normalizada y nombre del canal para evitar desajustes cuando YouTube usa URLs canónicas.
- **Selector flexible de inactividad (`v1.5.0`):** permite filtrar tanto por **meses** como por **años** con recálculo instantáneo sobre los resultados ya escaneados.

<p>
  <a href="./CHANGELOG.md">
    <img src="https://img.shields.io/badge/Historial_completo-CHANGELOG.md-2d0c14?style=for-the-badge" alt="Ir a Changelog completo" />
  </a>
</p>

---

## Estructura y diagnóstico

<details>
  <summary style="cursor: pointer;"><b>Ver estructura del repositorio y utilidades de consola</b></summary>
  <br>

```text
pulso-yt/
├── dist/
│   └── pulso.v1.5.27.js    # Script listo para ejecutar en consola
├── src/
│   └── assets/
│       ├── ejemplo-pulso.gif # Demostración visual del flujo de uso
│       └── pulso.svg       # Logotipo vectorial del proyecto
├── CHANGELOG.md            # Historial detallado de versiones
└── README.md               # Documentación y guía de uso