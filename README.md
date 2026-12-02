<img src="https://capsule-render.vercel.app/api?type=waving&color=0:2d0c14,100:ff2a4b&height=210&section=header&text=Pulso&fontSize=56&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Auditor%C3%ADa%20y%20limpieza%20de%20suscripciones%20inactivas%20en%20YouTube&descAlignY=62&descSize=18" width="100%" />

<div align="center">
  <img src="./src/assets/pulso.svg" alt="Pulso logo" width="84" />
  <br><br>
  <a href="https://git.io/typing-svg">
    <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=20&pause=1200&color=FF4D6A&center=true&vCenter=true&width=760&lines=Detecta+canales+sin+subir+v%C3%ADdeos+en+meses+o+a%C3%B1os;Sin+instalaciones+ni+configuraciones+complejas;Pensado+para+que+cualquiera+pueda+usarlo+en+minutos" alt="Typing SVG" />
  </a>

  <p>
    <img src="https://img.shields.io/badge/Versi%C3%B3n-v1.5.41-a32946?style=for-the-badge" alt="Versión v1.5.41">
    <img src="https://img.shields.io/badge/JavaScript-ES2022-ff4d6d?style=for-the-badge&logo=javascript&logoColor=1a080d" alt="JavaScript">
    <img src="https://img.shields.io/badge/Interfaz-Shadow%20DOM-2d0c14?style=for-the-badge" alt="Shadow DOM">
    <a href="https://github.com/YosyGIT">
      <img src="https://img.shields.io/badge/Autor-YosyGIT-181717?style=for-the-badge&logo=github&logoColor=white" alt="Autor YosyGIT">
    </a>
  </p>

  <p>
    <a href="./dist/pulso.v1.5.41.js">
      <img src="https://img.shields.io/badge/Ir_al_Script-dist%2Fpulso.v1.5.41.js-10b981?style=for-the-badge" alt="Ir al Script v1.5.41" />
    </a>
    <a href="#manual-de-uso-rápido">
      <img src="https://img.shields.io/badge/%E2%96%B6%20Manual_R%C3%A1pido-6_Pasos-ff2a4b?style=for-the-badge" alt="Manual Rápido" />
    </a>
    <a href="./CHANGELOG.md">
      <img src="https://img.shields.io/badge/Ver_Changelog-v1.5.41-2d0c14?style=for-the-badge" alt="Ver Changelog" />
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

   <a href="./dist/pulso.v1.5.41.js">
     <img src="https://img.shields.io/badge/Abrir_script_para_copiar-dist%2Fpulso.v1.5.41.js-10b981?style=for-the-badge" alt="Abrir script dist/pulso.v1.5.41.js" />
   </a>

5. **Configura y analiza:** elige el tiempo mínimo de inactividad (en **meses** o **años**), la velocidad y si quieres mostrar canales sin vídeos, y pulsa **Analizar canales**.
6. **Limpia tu lista:** revisa los canales detectados, desmarca los que quieras conservar y pulsa **Dar de baja**.

> [!TIP]
> **¿Es la primera vez que pegas código en la consola?**
> Chrome y Edge bloquean el pegado por seguridad hasta que escribes `allow pasting` (o `permitir pegar`) en la consola y pulsas `Enter`. Después ya podrás pegar el script con normalidad.

### Revisión tras el escaneo: secciones, filtros, búsqueda y canales concretos

Al terminar el análisis, los resultados se organizan en **secciones diferenciadas** (**URL no encontrada (404)**, **Canales sin vídeos** e **Inactivos**) junto con botones de salto rápido para ir directo a lo que buscas sin perder tiempo desplazándote por toda la lista:

* **Por qué hay secciones separadas y qué ocurre en "URL no encontrada (404)":** en este bloque aparecen canales cuyo enlace o ruta consultada no coincide con el nombre original o cuya URL no se encuentra disponible para abrir directamente (devolviendo un `404`). Aunque la URL para acceder o abrir el canal no se encuentre, **la baja de la suscripción sí se ejecuta y se confirma correctamente en la interfaz** si decides darlo de baja.
* **Canales sin vídeos e Inactivos:** separa los canales sin vídeos públicos visibles, sin fecha disponible o con algún corte temporal de red/ritmo de aquellos cuyo último vídeo supera el límite de inactividad configurado.
* **Búsqueda, ordenación y selección:** puedes buscar un canal concreto para revisarlo o conservarlo, cambiar el orden de la lista y marcar o desmarcar por sección o de forma individual antes de confirmar.

<div align="center">
  <img src="./src/assets/uso-pulso.gif" alt="Probando filtros, búsqueda y revisión tras el escaneo en Pulso" width="820" />
</div>

---

## Últimas novedades añadidas (`v1.5.41`)

<samp>
  <img src="https://img.shields.io/badge/RELEASE-v1.5.41-ff2a4b?style=for-the-badge" alt="Release v1.5.41"><br>
  <b>Clasificación por URL no encontradas y canales sin vídeos, salto rápido y perfiles de velocidad</b>
</samp>

- **Separación de URL no encontradas y canales sin vídeos (`v1.5.40–v1.5.41`):** distingue los canales con **URL no encontrada (404)** de los **canales sin vídeos** (sin vídeos públicos, sin fecha visible o con corte temporal), con opción previa para mostrarlos u ocultarlos.
- **Barra de salto rápido por secciones (`v1.5.35+`):** accede en un clic a **URL no encontradas**, **Canales sin vídeos** e **Inactivos** con sus contadores actualizados.
- **Perfiles de velocidad ajustables (`v1.5.30+`):** elige entre **Lenta (1 a la vez)**, **Rápida (2 en paralelo)** o **Muy rápida (3 en paralelo)** según el tamaño de tu lista y el ritmo de red.
- **Búsqueda, ordenación y baja confirmada (`v1.5.24+`):** filtra por nombre o ruta, ordena por inactividad o alfabéticamente y ejecuta bajas reales en la interfaz con confirmación previa.

<p>
  <a href="./CHANGELOG.md">
    <img src="https://img.shields.io/badge/Historial_completo-CHANGELOG.md-2d0c14?style=for-the-badge" alt="Ir a Changelog completo" />
  </a>
</p>

---

## Compartir Pulso

¿Te ha resultado útil o quieres recomendarlo a alguien que tenga cientos de suscripciones acumuladas?

<div align="center">
  <a href="https://twitter.com/intent/tweet?text=Probando%20Pulso%2C%20un%20script%20para%20auditar%20y%20limpiar%20suscripciones%20inactivas%20en%20YouTube%20desde%20el%20navegador.">
    <img src="https://img.shields.io/badge/Compartir_en-X-181717?style=for-the-badge&logo=x&logoColor=white" alt="Compartir en X" />
  </a>
  <a href="https://github.com/YosyGIT">
    <img src="https://img.shields.io/badge/M%C3%A1s_proyectos_de-YosyGIT-2d0c14?style=for-the-badge&logo=github&logoColor=white" alt="GitHub de YosyGIT" />
  </a>
</div>

---

## Preguntas frecuentes (FAQ)

### ¿El script envía mis datos, cookies o lista de canales a algún servidor externo?

**No.** Pulso se ejecuta íntegramente en tu navegador dentro de `https://www.youtube.com` usando tu propia sesión activa. No envía información ni datos de tu cuenta a servidores externos.


### ¿Da de baja canales automáticamente sin que yo pueda revisarlos?

**No.** Tras el escaneo se marcan los canales inactivos como referencia, pero puedes desmarcar cualquiera, buscar un canal concreto para conservarlo o elegir solo los bloques que quieras antes de pulsar **Dar de baja** y confirmar el aviso.


### Si un canal sale en "URL no encontrada (404)", ¿se elimina bien la suscripción?

**Sí.** Este bloque reúne canales con enlaces que no coinciden con el nombre original o cuya URL no se encuentra para abrir directamente (devolviendo un `404`). Aunque esa URL no cargue, **la suscripción se elimina correctamente** al confirmar la baja desde la lista.


### ¿Qué diferencia hay entre "Canales sin vídeos" e "Inactivos"?

* **Canales sin vídeos:** agrupa canales sin vídeos públicos listados, sin fecha visible o donde se produjo un corte temporal de red o limitación de ritmo (*rate limit*).
* **Inactivos:** incluye los canales confirmados cuyo último vídeo supera el límite de meses o años indicado (o que no tienen vídeos publicados confirmados).


### ¿Por qué aparecen a veces cortes temporales o "rate limit"?

Si se hacen muchas peticiones seguidas, YouTube puede limitar temporalmente las respuestas o mostrar avisos de control (`google.com/sorry`). Si notas cortes, selecciona **Lenta (1 a la vez)** o **Rápida (2 en paralelo)** y evita encadenar escaneos sin pausas.


### ¿Por qué no analiza todos mis canales suscritos si tengo muchos?

Pulso lee los canales que están cargados en la vista de `https://www.youtube.com/feed/channels`. Si tu lista es larga, haz *scroll* hacia abajo hasta cargar los canales que quieras revisar antes de pulsar **Analizar canales**.


### ¿Puedo detener el proceso en cualquier momento o minimizar el panel?

**Sí.** Puedes pulsar **Detener** para frenar tras completar la acción en curso y **Minimizar** para ocultar el panel temporalmente y volver a abrirlo desde la pestaña inferior de **Pulso**.

---

## Estructura y diagnóstico

<details>
  <summary style="cursor: pointer;"><b>Ver estructura del repositorio y utilidades de consola</b></summary>
  <br>

```text
pulso-yt/
├── dist/
│   └── pulso.v1.5.41.js        # Script listo para ejecutar en consola
├── src/
│   └── assets/
│       ├── ejemplo-pulso.gif     # Demostración visual del flujo de uso
│       ├── uso-pulso.gif         # Demostración de filtros y búsqueda tras el escaneo
│       └── pulso.svg           # Logotipo vectorial del proyecto
├── CHANGELOG.md                # Historial detallado de versiones
└── README.md                   # Documentación y guía de uso
```

</details>