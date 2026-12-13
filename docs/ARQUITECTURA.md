# Arquitectura y Diseño Técnico (Fase 2) — GeoAlerta Escolar Cajamarca

> Nota: Este documento detalla la arquitectura técnica consolidada en [PLAN.md](file:///C:/Proyectos/geoalerta-escolar-cajamarca/docs/PLAN.md) junto con las decisiones registradas en [docs/adr/](file:///C:/Proyectos/geoalerta-escolar-cajamarca/docs/adr/).

---

## 1. Principio Rector: Geoprocesamiento Offline, Cliente Ligero

El cálculo espacial costoso (proyección métrica `EPSG:32717`, unión espacial al río más cercano sobre `325,999` vértices, disolución de buffers múltiples y muestreo raster de elevaciones DEM para `12,124` puntos) se ejecuta **una sola vez offline en Python** (`scripts/prepare_geojson.py`). El navegador recibe únicamente **GeoJSON optimizado (`12.67 MB` totales)** y ejecuta operaciones vectoriales acotadas (`O(N)` en memoria y `@turf/line-intersect` filtrado por `bbox`).

---

## 2. Diagrama de Arquitectura

```mermaid
flowchart TB
  subgraph Offline["Pipeline SIG Offline (Python 3.12 · Solo Lectura)"]
    RAW["C:\SIG_Cajamarca_Riesgo (Shapefiles + CSV HeiGIT)"]
    DEM["AWS Terrarium DEM Tiles (z=12)"]
    OSM["Overpass API (Parques, Plazas, Estadios, Losas)"]
    PY["scripts/prepare_geojson.py + pytest (9 tests)"]
    RAW --> PY
    DEM --> PY
    OSM --> PY
  end

  subgraph Static["Activos Estáticos Versionados (public/data/ <= 15 MB)"]
    GJ["distritos · colegios · rios · fajas · zonas_seguras (.geojson)"]
    CACHE["demo_routes.json (Caché Plan B Offline)"]
    PY --> GJ
  end

  subgraph Server["Next.js 16 App Router (Route Handlers Server-Side)"]
    API_W["GET /api/weather (4 lotes x 32 distritos · Caché 30 min)"]
    API_R["GET /api/route (Cascada ORS -> FOSSGIS -> Caché Plan B -> Straight)"]
    CACHE --> API_R
  end

  subgraph External["Servicios Externos Gratuitos ($0)"]
    OM["Open-Meteo Forecast API"]
    ORS["HeiGIT OpenRouteService (opcional con ORS_API_KEY)"]
    FOSS["FOSSGIS routed-foot (OSM Peatonal sin key)"]
    TILES["CARTO / Esri Imagery / AWS Terrarium 3D"]
    API_W --> OM
    API_R --> ORS
    API_R --> FOSS
  end

  subgraph Client["Centro de Comando WebGIS (React 19 + MapLibre GL 6.22 + Turf modular)"]
    HUD["TopHudBar (KPIs reconciliados + Selector 2D/3D/Base)"]
    SIM["ControlSidebar (floodSimulator < 15 ms + Buscador)"]
    MAP["MapCanvas (WebGL + Clústeres + Worker local)"]
    INSP["SchoolInspector (evacuationEngine 3 reglas + RainSemaphoreCard)"]
    PRT["EvacuationSheet (@media print A4 + QRCodeSVG)"]
    REP["ReportModal -> ReportRepository (localStorage / futuro Supabase)"]
  end

  GJ --> Client
  TILES --> MAP
  INSP --> API_W
  INSP --> API_R
  INSP --> PRT
```

---

## 3. Estructura Modular y Separación de Responsabilidades

- **`src/config/`**: Constantes inmutables (`constants.ts`), reglas físicas y velocidades (`evacuation.ts`), umbrales heurísticos de precipitación (`thresholds.ts`) y definiciones de capas MapLibre (`mapStyles.ts`).
- **`src/services/`**: Lógica de dominio pura con **inyección de dependencias** (`FetchLike`, `RouteProvider`) para testeo unitario 100% determinista sin red:
  - `evacuationEngine.ts`: `indexRivers`, `rankCandidates`, `crossesRiver`, `walkMinutes`, `planEvacuation`.
  - `routingService.ts`: validación Zod de respuestas GeoJSON, control geométrico `0.85 × recta ≤ ruta ≤ 3.0 × recta` y degradación transparente a `straight`.
  - `weatherService.ts`: partición en lotes (`chunkArray`), resumen horario `72 h / 24 h / 48 h` y clasificador seguro (`null` → `'sin_datos'`).
  - `floodSimulator.ts`: filtrado sin acentos y agregación distrital en memoria en `~15 ms`.
- **`src/repositories/`**: Contrato `ReportRepository` + `LocalStorageReportRepository` desacoplado de React.
- **`src/components/`**: Componentes accesibles divididos por rol (`hud`, `map`, `sidebar`, `inspector`, `modals`, `print`).

---

## 4. Tokens de Diseño, Estados de Interfaz y Accesibilidad

- **Estética Centro de Comando:** Fondo `#060b14` (`--bg-command`), paneles glassmorphism `rgba(11, 17, 32, 0.88)` con `backdrop-blur-md`, acento táctico cian `#06b6d4`, semántica cartográfica de exposición (`#ef4444` Muy Alto, `#f97316` Alto, `#eab308` Medio, `#10b981` Bajo/Seguro) y tipografía numérica `tabular-nums`.
- **Estados explícitos por componente:**
  - *Carga:* indicadores no bloqueantes (`"Cargando capas SIG..."`, `"Consultando..."`, spinner en botón de ruteo).
  - *Vacío:* `"Sin colegios que coincidan con el filtro actual"`, `"Sin zona segura registrada en ≤ 3 km"`.
  - *Error / Degradación:* banner de teselas offline con capas vectoriales activas, `"Sin datos meteorológicos"`, `"Ruta referencial (zona sin red vial mapeada)"`.
- **Accesibilidad verificada (`96/100` en Lighthouse móvil):** `<html lang="es">`, contraste WCAG AA (`≥ 4.5:1`), foco visible `:focus-visible`, cierre con `Escape` en modales, `aria-live="polite"` en contadores dinámicos y respeto a `prefers-reduced-motion`.

---

## 5. Registro de Decisiones de Arquitectura (ADRs)

1. [ADR-001: GeoJSON simplificado estático frente a PMTiles](file:///C:/Proyectos/geoalerta-escolar-cajamarca/docs/adr/001-capas-geojson-simplificado-vs-pmtiles.md)
2. [ADR-002: Muestreo offline de cotas sobre DEM AWS Terrarium](file:///C:/Proyectos/geoalerta-escolar-cajamarca/docs/adr/002-calculo-cotas-offline-terrarium-dem.md)
3. [ADR-003: Cascada multicapa de ruteo peatonal (HeiGIT ORS → FOSSGIS → Referencial)](file:///C:/Proyectos/geoalerta-escolar-cajamarca/docs/adr/003-ruteo-peatonal-multicapa.md)
4. [ADR-004: Ficha de evacuación A4 mediante CSS `@media print` y QR SVG local](file:///C:/Proyectos/geoalerta-escolar-cajamarca/docs/adr/004-ficha-imprimible-css-print.md)
