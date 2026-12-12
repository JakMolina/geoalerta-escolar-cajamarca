# Plan de Ingeniería Unificado (Fases 1 y 2) — `GeoAlerta Escolar Cajamarca`

> Este documento consolida la **Fase 1 (Requisitos)** y la **Fase 2 (Arquitectura y Diseño)** conforme a los Ajustes Operativos para la entrega del prototipo funcional el **miércoles 16-dic-2026**.

---

## 1. Historias de Usuario

- **HU-01 · Director de local educativo crítico:** *Como* director de una escuela ubicada a `≤ 250 m` de un río o quebrada, *quiero* buscar mi colegio, conocer su exposición exacta y obtener una ruta peatonal hacia una zona segura más alta que evite cruzar cauces, además de imprimir una ficha A4 con QR y teléfonos de emergencia, *para* ejecutar un protocolo de evacuación claro con mis docentes y alumnos.
- **HU-02 · Docente / Comunidad educativa:** *Como* docente o padre de familia, *quiero* consultar el semáforo local de lluvia (saturación de 72 h + pronóstico de 48 h) y registrar reportes geolocalizados de ríos crecidos o puentes bloqueados, *para* anticipar suspensiones preventivas o alertar a escuelas aguas abajo.
- **HU-03 · Especialista UGEL / DRE / COER Cajamarca:** *Como* tomador de decisiones regional, *quiero* filtrar colegios por provincia, distrito y nivel educativo, y simular crecidas de `100 / 250 / 500 m` con actualización inmediata del ranking distrital, *para* priorizar inspecciones, simulacros y defensas ribereñas (empezando por los `158` locales de Inicial a `≤ 100 m`).
- **HU-04 · Docente Evaluador SIG:** *Como* evaluador académico, *quiero* verificar elementos cartográficos formales (escala gráfica, norte, leyenda, coordenadas del cursor, atribuciones, relieve 3D), reconciliación exacta de cifras base y una declaración explícita de alcance y limitaciones técnicas, *para* auditar el rigor geomático y ético de la herramienta.

---

## 2. Requisitos y Criterios de Aceptación

### 2.1. Requisitos Funcionales (MVP Miércoles)
- **RF-01 (Mapa WebGIS 2D/3D):** Lienzo MapLibre GL JS a pantalla completa con conmutador 2D/3D (terreno `raster-dem` AWS Terrarium), 3 mapas base (Oscura CARTO Dark Matter, Satelital Esri World Imagery, Topográfica clara CARTO Positron + sombreado de relieve), capas interactivas (`distritos`, `rios`, `fajas` 100/250/500 m, `colegios` con clustering, `zonas_seguras`, `reportes`) y elementos cartográficos obligatorios: escala gráfica, norte interactivo, leyenda, coordenadas dinámicas del cursor (`lat, lon`) y atribuciones visibles.
- **RF-02 (Motor de Evacuación Segura):** Dado un colegio seleccionado, evalúa candidatos precalculados que cumplan: (a) `dist_rio_m >= 250`, (b) `cota_m - school.cota_m >= 5`, (c) infraestructura real (`park`, `pitch`, `stadium`, `sports_centre`, `community_centre`, `square` o `colegio_seguro` con `dist_rio_m > 500`). Verifica intersección contra los `4,689` cauces (`@turf/line-intersect` con `bbox` precalculados), priorizando rutas en la misma margen sin cruce; calcula distancia, ganancia de altura (`+m`) y tiempo según nivel normalizado (`Inicial: 2.5`, `Primaria: 3.5`, `Secundaria: 4.5`, `Otro: 3.5 km/h`).
- **RF-03 (Semáforo Hidrometeorológico):** Route Handler `GET /api/weather` que consulta Open-Meteo (`past_days=3`, `forecast_days=3`, `hourly=precipitation`, `timeformat=unixtime`) para los `127` centroides distritales divididos en **4 lotes de 32 coordenadas**, con caché en servidor de **30 minutos**. Clasifica en `normal`, `vigilancia`, `alerta`, `evacuar` o `sin_datos` según `src/config/thresholds.ts` (explícitamente rotulados como **HEURÍSTICOS**).
- **RF-04 (Simulador de Crecida):** Control `100 m / 250 m / 500 m` que filtra en memoria sobre `dist_rio_m` de los `7,134` colegios sin recalcular buffers geométricos, actualizando en `< 300 ms`: colegios afectados (`470 / 1,426 / 2,807`), Inicial en riesgo (`158 / 540 / ...`) y ranking distrital dinámico, manteniendo `4,522 menores RP100` como indicador provincial fijo documentado.
- **RF-05 (Ficha de Evacuación A4):** Vista/modal imprimible con `@media print` en 1 página A4 vertical (sin librerías de PDF), incluyendo datos del colegio, distancia al río, zona segura, mapa/resumen de ruta, protocolo de 5 pasos, teléfonos de emergencia verificados de Cajamarca y QR SVG (`qrcode.react`) que abre la ruta peatonal en Google Maps.
- **RF-06 (Reporte Ciudadano + Honestidad Técnica):** Modal validado con Zod (tipo de evento, severidad, coordenadas por clic en mapa o GPS del navegador, descripción) persistido mediante interfaz `ReportRepository` (`LocalStorageReportRepository` en MVP) y renderizado como capa puntual; más modal/sección accesible **"Alcance y limitaciones"**.

### 2.2. Requisitos No Funcionales
- **RNF-01 (Seguridad de vida):** Ante error de red, timeout o ausencia de datos, la interfaz jamás muestra `"Normal"` ni `"Seguro"`; exhibe `"Sin datos meteorológicos"` o `"Ruta referencial (zona sin red vial mapeada)"` con alerta visual clara.
- **RNF-02 (Presupuesto de datos):** Cada archivo en `public/data/*.geojson` pesa `≤ 5 MB` y la suma total `≤ 15 MB` sin comprimir; `cota_m` y `dist_rio_m` viajan precalculados (cero llamadas de elevación en vivo).
- **RNF-03 (Calidad de código):** `TypeScript strict`, cero `any`, módulos Turf individuales (`@turf/distance`, `@turf/bbox`, `@turf/line-intersect`, `@turf/helpers`), inyección de dependencias en servicios y validación Zod de respuestas externas.
- **RNF-04 (Seguridad de secretos):** Variables sensibles solo en `.env.local` (`.env.example` versionado); llamadas a proveedores externos de ruteo/clima pasan por Route Handlers de Next.js.
- **RNF-05 (Accesibilidad y Móvil):** Contraste WCAG 2.1 AA (`≥ 4.5:1`), navegación por teclado, foco visible, `aria-live` para cambios de alerta/KPIs y diseño adaptable desde `360 px` de ancho sin scroll horizontal.

### 2.3. Criterios de Aceptación (Dado / Cuando / Entonces)
- **AC1 (Evacuación):** **Dado** un colegio crítico seleccionado en el mapa o buscador, **cuando** el usuario pulsa `"Calcular ruta de evacuación"`, **entonces** en `≤ 5 s` se resalta una zona segura con `dist_rio_m >= 250` y `Δcota >= +5 m`, se traza la polilínea con distancia, desnivel y minutos según nivel educativo, y se muestra advertencia crítica si todas las rutas candidatas cruzan un cauce o etiqueta `"Ruta referencial"` si se usó el fallback recto.
- **AC2 (Simulador):** **Dado** el visor cargado con los `7,134` colegios, **cuando** el usuario cambia el umbral entre `100 m`, `250 m` y `500 m`, **entonces** los KPIs y el ranking distrital se actualizan en `< 300 ms` mostrando `470` (`158` Inicial) en `100 m` y `1,426` (`540` Inicial) en `250 m`.
- **AC3 (Fallo climático seguro):** **Dado** un fallo HTTP, timeout o desconexión hacia `/api/weather` / Open-Meteo, **cuando** se consulta un distrito o colegio, **entonces** el semáforo muestra estado `"Sin datos meteorológicos"` con estilo neutro/preventivo y nunca `"Normal"`.
- **AC4 (Ficha A4 + QR):** **Dado** un colegio con plan de evacuación calculado, **cuando** el usuario activa `"Imprimir Ficha A4"`, **entonces** la vista `@media print` cabe en **1 página A4** sin recortes e incluye un QR SVG válido hacia `https://www.google.com/maps/dir/?api=1&...&travelmode=walking`.
- **AC5 (Reconciliación HUD):** **Dado** el estado inicial del dashboard (`umbral = 250 m`, sin filtros), **cuando** se renderiza el HUD superior, **entonces** muestra exactamente: `7,134` colegios evaluados (`4,689` cauces), `1,426` críticos (`≤250 m`), `470` riesgo Muy Alto (`≤100 m`), `158` Inicial (`≤100 m`), `127` distritos y `4,522` menores RP100.
- **AC6 (Móvil 360 px):** **Dado** un viewport móvil de `360 × 800 px`, **cuando** el usuario interactúa con mapa, buscador, inspector y modal de reporte, **entonces** `document.documentElement.scrollWidth <= 360` (cero scroll horizontal) y los paneles colapsan en *bottom sheets* accesibles.

---

## 3. Alcance MVP (Miércoles 16-dic) vs. Entrega Final y Riesgos

| Módulo / Capacidad | MVP Miércoles 16-dic-2026 | Entrega Final Curso |
| :--- | :--- | :--- |
| Mapa 2D/3D, 3 bases, 5 capas reales, controles cartográficos | ✅ Incluido al 100 % | Refinamiento de estilos por zoom y modo offline PWA |
| Evacuación segura (3 reglas + cruce de 4,689 cauces + ruteo FOSSGIS/HeiGIT) | ✅ Incluido + caché de 6 colegios de demo | Isócronas peatonales precalculadas |
| Semáforo de lluvia 127 distritos (4 lotes, caché 30 min, umbrales heurísticos) | ✅ Incluido + fallback `Sin datos` | Contraste documental con percentiles SENAMHI |
| Simulador 100/250/500 m + Ficha A4 `@media print` con QR | ✅ Incluido al 100 % | Exportación masiva por UGEL |
| Reporte ciudadano (`ReportRepository`) | ✅ `LocalStorageReportRepository` | `SupabasePostgisReportRepository` compartido en tiempo real |

### Matriz de Riesgos (Técnicos, de Datos y de Demo)

| Tipo | Riesgo | Prob. / Impacto | Mitigación Concreta |
| :--- | :--- | :---: | :--- |
| **Datos** | `fajas.geojson` o `rios.geojson` exceden `5 MB`. | Media / Alta | Simplificación topológica en `EPSG:32717` (`15 m` fajas, `8 m` ríos) + precisión 5 decimales + test automático de peso en `pytest` (ADR-001). |
| **Datos** | Colegios rurales lejanos sin parques/losas OSM a `≤ 3 km`. | Alta / Media | Incluir los `4,327` colegios con `dist_rio_m > 500 m` como `colegio_seguro` y mostrar estado explícito `"Sin zona segura registrada en radio de 3 km"` con orientación hacia ladera alta si aún no hay candidato. |
| **Técnico** | Caída o rate-limit de `FOSSGIS` u `Open-Meteo` en plena exposición. | Media / Alta | Caché de 30 min en `/api/weather`, rutas pre-cacheadas en `public/data/demo_routes.json` para los 6 colegios del guion y degradación limpia a `"Ruta referencial"` / `"Sin datos meteorológicos"`. |
| **Demo** | Aula de la UNC sin internet el miércoles 16-dic. | Media / Crítica | **Plan B local:** `npm run build && npm start` probado sin red usando GeoJSON locales + `demo_routes.json` + QR SVG local + mapa base vectorial/fallback con grilla cartográfica propia. |

---

## 4. Arquitectura del Sistema y Stack Verificado

### 4.1. Diagrama de Arquitectura
```mermaid
flowchart LR
    subgraph Offline["Pipeline Offline (Python 3.12 - Una sola vez)"]
        SHP["C:\SIG_Cajamarca_Riesgo (Solo lectura)"] --> PREP["scripts/prepare_geojson.py"]
        OVP["Overpass API (PE-CAJ + place=square)"] --> PREP
        DEM["AWS Terrarium DEM z=12 (Cache local)"] --> PREP
        PREP --> DATA["public/data/*.geojson (<=5MB c/u, <=15MB total)"]
    end

    subgraph NextApp["Next.js 16 App Router (TypeScript strict)"]
        subgraph Client["Cliente WebGIS (Navegador)"]
            UI["HUD + Paneles Glassmorphism + Ficha A4 Print"]
            MAP["MapLibre GL JS 2D/3D + Terreno Terrarium"]
            ENG["evacuationEngine.ts (@turf/distance, bbox, line-intersect)"]
            SIM["floodSimulator.ts (<300ms sobre dist_rio_m)"]
            REP["ReportRepository (localStorage -> Supabase futuro)"]
        end
        subgraph Server["Route Handlers (Servidor Next.js)"]
            APIR["GET /api/route (Timeout 6s + User-Agent)"]
            APIW["GET /api/weather (4 lotes x ~32 distritos, Cache 30m)"]
        end
    end

    DATA --> MAP
    DATA --> ENG
    DATA --> SIM
    ENG --> APIR
    APIR -->|"1. Si hay ORS_API_KEY"| HEI["api.heigit.org/openrouteservice"]
    APIR -->|"2. Gratis sin key"| FOS["routing.openstreetmap.de/routed-foot"]
    APIR -->|"3. Fallback seguro"| STR["Linea recta ('Ruta referencial')"]
    UI --> APIW --> OME["api.open-meteo.com/v1/forecast"]
```

### 4.2. Versiones Verificadas en Vivo (`npm view` / `pip index` al `2026-12-12`)
- **Frontend & UI:** `next@16.5.1`, `react@19.3.1`, `react-dom@19.3.1`, `typescript` (versión fijada por `create-next-app@16` compatible con strict mode), `tailwindcss@4.3.5`, `lucide-react@1.91.0`, `framer-motion@15.0.2`, `recharts@3.11.3`, `qrcode.react@4.2.0`, `zod@4.6.7`.
- **WebGIS:** `maplibre-gl@6.22.0`, `react-map-gl@8.1.3` (subpath `react-map-gl/maplibre`), `@turf/distance@7.5.1`, `@turf/bbox@7.5.1`, `@turf/line-intersect@7.5.1`, `@turf/helpers@7.5.1`.
- **QA & Tooling:** `vitest@5.1.2`, `@testing-library/react@16.3.3`, `@playwright/test@1.66.0`, `eslint` (config oficial Next 16), `prettier@3.10.2`.
- **Pipeline Python 3.12 (`.venv`):** `geopandas==1.2.1`, `pyogrio==0.13.0`, `shapely==2.2.0`, `pandas==3.1.2`, `requests==2.34.2`, `Pillow==13.0.0` y `pytest==9.2.0`.

### 4.3. Estructura Limpia del Repositorio
```text
C:\Proyectos\geoalerta-escolar-cajamarca\
├── docs/                         # AUDITORIA, DICCIONARIO_DATOS, SUPUESTOS, PLAN, adr/, INFORME_PRUEBAS, GUION_DEMO, PREGUNTAS_PROFESOR
├── scripts/
│   ├── prepare_geojson.py        # Pipeline offline idempotente con caché en scripts/.cache/
│   ├── requirements.txt          # Versiones fijadas
│   └── tests/test_data.py        # Suite pytest (CRS=4326, nulos=0, KPIs exactos, peso <=5MB/15MB)
├── public/data/                  # distritos.geojson, colegios.geojson, rios.geojson, fajas.geojson, zonas_seguras.geojson, demo_routes.json
└── src/
    ├── app/                      # layout.tsx, page.tsx, globals.css (@media print A4), api/route/route.ts, api/weather/route.ts
    ├── config/                   # constants.ts (KPIs base, proveedores, teléfonos verificados), thresholds.ts (umbrales heurísticos), evacuation.ts
    ├── types/                    # gis.ts, weather.ts, reports.ts
    ├── services/                 # evacuationEngine.ts, routingService.ts, weatherService.ts, floodSimulator.ts
    ├── repositories/             # reportRepository.ts (interfaz + LocalStorageReportRepository)
    └── components/               # map/, hud/, sidebar/, inspector/, print/, modals/ (ReportModal, LimitationsModal)
```

### 4.4. Registro de ADRs (`docs/adr/`)
- [001-capas-geojson-simplificado-vs-pmtiles.md](./adr/001-capas-geojson-simplificado-vs-pmtiles.md)
- [002-calculo-cotas-offline-terrarium-dem.md](./adr/002-calculo-cotas-offline-terrarium-dem.md)
- [003-ruteo-peatonal-multicapa.md](./adr/003-ruteo-peatonal-multicapa.md)
- [004-ficha-imprimible-css-print.md](./adr/004-ficha-imprimible-css-print.md)

---

## 5. Diseño UI ("Centro de Comando Táctico") y Accesibilidad AA

### 5.1. Tokens de Diseño (Contraste WCAG AA Verificado ≥ 4.5:1)
- **Superficies Glassmorphism:** Fondo base `#060B14`; paneles flotantes `rgba(11, 17, 32, 0.88)` con `backdrop-filter: blur(14px)` y borde `1px solid rgba(148, 163, 184, 0.22)`.
- **Tipografía:** UI en `Geist Sans` / `Inter`; métricas, coordenadas y distancias en `Geist Mono` / `JetBrains Mono` (`font-variant-numeric: tabular-nums`).
- **Texto sobre panel oscuro (`#0B1120`):** Primario `#F8FAFC` (`ratio 17.4:1`), Secundario `#CBD5E1` (`ratio 11.8:1`), Atenuado `#94A3B8` (`ratio 6.4:1` — cumple AA holgadamente).
- **Semántica Cartográfica y de Alerta (siempre acompañada de icono + etiqueta textual, nunca solo color):**
  - *Muy Alto (`≤100 m`) / Evacuar:* `#EF4444` (badge fondo `#450A0A`, texto `#FCA5A5`, ratio `8.1:1`).
  - *Alto (`100–250 m`) / Alerta:* `#F97316` (badge fondo `#431407`, texto `#FDBA74`, ratio `8.6:1`).
  - *Medio (`250–500 m`) / Vigilancia:* `#EAB308` (badge fondo `#422006`, texto `#FDE047`, ratio `10.9:1`).
  - *Zona Segura / Ruta Óptima sin cruce:* `#10B981` (esmeralda brillante) + línea punteada animada; si hay cruce o es referencial cambia a `#F59E0B` con trazo discontinuo y banner de advertencia.
  - *Red Hidrográfica:* `#06B6D4` (cian táctico para ríos principales, `#0EA5E9` translúcido para quebradas).
  - *Sin Datos / Falla de API:* `#64748B` con borde punteado e icono `AlertTriangle` (`"Sin datos meteorológicos"`).

### 5.2. Estados de Interfaz por Componente
| Componente | Estado Vacío | Estado Carga | Estado Error / Degradación Segura |
| :--- | :--- | :--- | :--- |
| **Lienzo Mapa** | Vista departamental centrada en Cajamarca con KPIs globales. | Skeleton translúcido + barra de progreso de carga de capas. | Si falla tile externo, conserva capas GeoJSON propias sobre fondo oscuro con grilla y aviso de red. |
| **Inspector de Evacuación** | *"Selecciona o busca un colegio para calcular su ruta segura."* | Spinner táctico + *"Evaluando zonas altas y cruces de cauce..."* | Si no hay red vial: dibuja recta amarilla con badge **"Ruta referencial (zona sin red vial mapeada)"**. Si no hay zona en 3 km: alerta roja **"Sin zona segura registrada ≤3 km — evacuar hacia ladera alta"**. |
| **Semáforo de Lluvia** | Muestra resumen distrital al elegir distrito/colegio. | Skeleton de barras 48 h. | Badge gris/ámbar **"Sin datos meteorológicos"** (prohibido mostrar `"Normal"`). |
| **Ficha A4 Print** | Botón deshabilitado hasta seleccionar un colegio. | Instantáneo (`window.print()`). | Si la ruta es referencial, imprime marca de agua preventiva *"RUTA REFERENCIAL EN LÍNEA RECTA — VERIFICAR SENDERO EN CAMPO"*. |
| **Reporte Ciudadano** | Lista *"Aún no hay reportes locales registrados."* | Validación instantánea Zod. | Si el navegador deniega GPS, habilita selección manual haciendo clic en el mapa con mensaje claro. |

### 5.3. Accesibilidad (WCAG 2.1 AA)
- Todos los botones de icono poseen `aria-label` descriptivo en español (`"Alternar relieve 3D"`, `"Cambiar mapa base"`, `"Cerrar panel"`).
- Foco de teclado visible (`outline: 2px solid #38BDF8; outline-offset: 2px`), orden de tabulación lógico, cierre de modales con `Escape` y regiones `aria-live="polite"` al recalcular KPIs del simulador o rutas de evacuación.
- Respeto a `prefers-reduced-motion: reduce` desactivando pulsos y transiciones de cámara bruscas (`flyTo` instantáneo).
