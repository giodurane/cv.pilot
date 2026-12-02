# cv.pilot — Editor de CV Aeronáutico ATS para Pilotos

> **App en vivo (GitHub Pages):** https://giodurane.github.io/cv.pilot/

Editor web 100% frontend (Vite + React + TypeScript) adaptado a **móvil, tablet y escritorio** para crear currículums de **pilotos comerciales y de línea aérea** con código HTML limpio y exportación a **PDF vectorial 100% seleccionable y compatible con sistemas ATS** (Workday, Taleo, Greenhouse y portales de aerolíneas).

## Funcionalidades principales

- **Soporte bilingüe `EN | ES` (Inglés por defecto, Español secundario)**:
  - Selector instantáneo en la barra superior para cambiar entre **Inglés** (idioma nativo por defecto en aviación) y **Español** toda la interfaz, los encabezados y etiquetas de las 3 plantillas ATS, los perfiles de ejemplo, los bloques HTML y el validador ATS (conservando siempre tus datos personalizados al cambiar de idioma).
- **Modo dual sincronizado**:
  - **Formulario Piloto**: Campos específicos de aviación (Licencias EASA/FAA/OACI, Type Ratings con validez LPC/OPC, Certificado Médico Clase 1, Nivel de Inglés OACI, Horas de Vuelo TT/PIC/PICUS/SIC/ME/MPA/Jet/IFR/Simulador + desglose por flota, Experiencia en aerolínea y puestos **no relacionados con la aviación** en sección separada, Formación ATO/MCC/UPRT y Certificaciones).
  - **Importador de Logbook CSV**: Carga archivos CSV exportados de **PilotLog, LogTen Pro o ForeFlight** para rellenar automáticamente totales de horas y el desglose por flota.
  - **Diseño y Orden de Secciones + Ajuste a 1 Página**: Reordena u oculta secciones sin perder datos y cambia entre densidad **Compacto / Estándar / Amplio** (con botón rápido *Ajustar a 1 pág.* en la vista previa).
  - **Editor HTML con CodeMirror 6**: Edición directa del HTML/CSS con resaltado de sintaxis, cierre automático de etiquetas y barra de inserción rápida de bloques aeronáuticos ATS-safe.
- **3 Plantillas aeronáuticas ATS-safe y 5 perfiles de ejemplo (ES y EN)**:
  - **EASA Airline Classic** (A4 — Europa / Internacional)
  - **FAA US Major Standard** (US Letter — EE. UU. / Norteamérica)
  - **Cadet / Frozen ATPL** (A4 — Primer empleo / ATO / APS MCC)
  - Perfiles precargados: **First Officer A320**, **Captain B737**, **Cadet / Frozen ATPL**, **Instructor de Vuelo/Simulador (TRI / TRE / FI)** y **Business Jet Captain (G650 / Global)**.
- **Validador ATS en vivo y vista *"Así lo lee un ATS"***:
  - Puntuación en tiempo real (0–100) analizando imágenes/SVG, tablas anidadas o `colspan`/`rowspan`, layouts multi-columna (`grid`, `float`, `position: absolute`), fuentes no estándar, etiquetas `<header>`/`<footer>`, emojis y checklist de palabras clave aeronáuticas en español e inglés.
  - Extracción exacta en texto plano en orden DOM lineal.
- **Exportación a PDF Vectorial (`@media print` aislado)**:
  - Imprime únicamente el documento del CV desde un `iframe` aislado (sin interfaz del editor), generando texto vectorial nativo y seleccionable en A4 o US Letter.
- **Persistencia local e importación/exportación `.html`**:
  - Guardado automático en `localStorage`, descarga de archivo `.html` y carga de cualquier `.html` propio para auditarlo contra ATS y exportarlo a PDF.

## Despliegue en GitHub Pages

Cada push a `main` ejecuta automáticamente el workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) y publica la versión actualizada en:

- https://giodurane.github.io/cv.pilot/

## Desarrollo local

```bash
npm install
npm run dev
```

## Compilación y verificación

```bash
npm run build
npm run lint
npm run preview
```

## Autoría y Licencia

Desarrollado por Giovanny Durán ([@giodurane](https://github.com/giodurane)).

Este programa es software libre: puedes redistribuirlo y/o modificarlo bajo los términos de la GNU General Public License v3.0 (GPL-3.0) publicada por la Free Software Foundation. Consulta el archivo [LICENSE](https://github.com/giodurane/cv.pilot/blob/main/LICENSE) para más detalles.

