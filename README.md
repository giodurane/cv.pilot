# cv.pilot — Editor de CV Aeronáutico ATS para Pilotos

Editor web 100% frontend (Vite + React + TypeScript) para crear currículums de **pilotos comerciales y de línea aérea** con código HTML limpio y exportación a **PDF vectorial 100% seleccionable y compatible con sistemas ATS** (Workday, Taleo, Greenhouse y portales de aerolíneas).

## Funcionalidades principales

- **Modo dual sincronizado**:
  - **Formulario Piloto**: Campos específicos de aviación (Licencias EASA/FAA/OACI, Type Ratings con validez LPC/OPC, Certificado Médico Clase 1, Nivel de Inglés OACI, Horas de Vuelo TT/PIC/PICUS/SIC/ME/MPA/Jet/IFR/Simulador + desglose por flota, Experiencia en aerolínea, Formación ATO/MCC/UPRT y Certificaciones).
  - **Editor HTML con CodeMirror 6**: Edición directa del HTML/CSS con resaltado de sintaxis, autocompletado de etiquetas y barra de inserción rápida de bloques aeronáuticos ATS-safe.
- **3 Plantillas aeronáuticas ATS-safe**:
  - **EASA Airline Classic** (A4 — Europa / Internacional)
  - **FAA US Major Standard** (US Letter — EE. UU. / Norteamérica)
  - **Cadet / Frozen ATPL** (A4 — Primer empleo / ATO / APS MCC)
- **Validador ATS en vivo**:
  - Puntuación en tiempo real (0–100) analizando imágenes/SVG, tablas anidadas o `colspan`/`rowspan`, layouts multi-columna (`grid`, `float`, `position: absolute`), fuentes no estándar, etiquetas `<header>`/`<footer>`, emojis y checklist de palabras clave aeronáuticas.
  - **Vista "Así lo lee un ATS"**: Muestra la extracción exacta en texto plano en orden DOM lineal.
- **Exportación a PDF Vectorial (`@media print` aislado)**:
  - Imprime únicamente el documento del CV desde un `iframe` aislado (sin interfaz del editor), generando texto vectorial nativo y seleccionable en A4 o US Letter.
- **Persistencia local e importación/exportación `.html`**:
  - Guardado automático en `localStorage`, descarga de archivo `.html` y carga de cualquier `.html` propio para auditarlo contra ATS y exportarlo a PDF.

## Desarrollo local

```bash
npm install
npm run dev
```

## Compilación para producción

```bash
npm run build
npm run preview
```
