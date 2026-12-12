# ADR-001: GeoJSON Estático Simplificado frente a PMTiles para el MVP

- **Estado:** Aceptado (2026-12-12)
- **Contexto:** Necesitamos servir 5 capas (`distritos`, `colegios`, `rios`, `fajas`, `zonas_seguras`) con presupuesto estricto (`≤ 5 MB` por archivo, `≤ 15 MB` total sin comprimir) y soportar filtrado/simulación en `< 300 ms` (AC2) e intersección de rutas con los `4,689` cauces (`crossesRiver` en F2).
- **Opciones:**
  1. **GeoJSON estático simplificado y podado de columnas en `public/data/`** (servido con Brotli/Gzip automático por Next.js/Vercel).
  2. **PMTiles / teselas vectoriales MVT.**
- **Decisión:** Elegimos **Opción 1 (GeoJSON estático simplificado)**.
- **Motivo:** Elimina las 75 columnas basura de `caj_dist_riesgo.shp` y simplifica `caj_fajas_rios.shp` (`31.5 MB` → `< 3 MB` con `tolerance = 15 m` en `EPSG:32717`) y `caj_rios_proj.shp` (`tolerance = 8 m`), permitiendo que el cliente disponga en memoria de las geometrías completas para `crossesRiver()` y recálculo instantáneo de KPIs sin depender de decodificadores de teselas para consultas espaciales.
- **Condición de reversión:** Si `pytest` en Fase 3 detecta que cualquier GeoJSON supera `5 MB` o el total supera `15 MB` tras simplificar, migraremos `fajas` y `rios` a `PMTiles` (`pmtiles` protocol en MapLibre).
