# ADR-004: Ficha de Evacuación Imprimible con `@media print` y QR Vectorial Local

- **Estado:** Aceptado (2026-12-12)
- **Contexto:** El requisito **F5 / AC4** exige generar una ficha de evacuación en una página A4 con código QR funcional hacia Google Maps sin añadir librerías pesadas de generación de PDF.
- **Opciones:**
  1. **Ruta/vista dedicada con hojas de estilo CSS `@media print` (`@page { size: A4 portrait; margin: 12mm; }`) + componente SVG `qrcode.react` generado 100 % en cliente.**
  2. **Generación de PDF en cliente con `jsPDF` + `html2canvas`.**
- **Decisión:** Elegimos **Opción 1 (`@media print` nativo + QR SVG local)**.
- **Motivo:** Cumple explícitamente la restricción de F5 (*"No añadas librerías de PDF"*), mantiene texto vectorial nítido y accesible, funciona incluso sin conexión a internet y produce exactamente 1 página A4 al pulsar `window.print()`.
