# Informe de Auditoría Técnica — Fase 0 (`GeoAlerta Escolar Cajamarca`)

**Fecha de auditoría:** 2026-12-12  
**Repositorio destino:** `C:\Proyectos\geoalerta-escolar-cajamarca`  
**Fuente auditada (solo lectura):** `C:\SIG_Cajamarca_Riesgo`

---

## 1. Reconciliación de Cifras del Contexto contra Datos Reales

Todas las cifras declaradas en el bloque `CONTEXTO` fueron verificadas programáticamente leyendo los binarios `.shp`/`.dbf` y `.csv` originales. **Las 7 cifras reconcilian al 100 % sin discrepancias numéricas:**

| Indicador en `CONTEXTO` | Valor Esperado | Valor Real Auditado | Fuente Exacta y Regla de Cálculo | Estado |
| :--- | ---: | ---: | :--- | :---: |
| Colegios MINEDU en Cajamarca | `7,134` | **`7,134`** | `02_UTM17S\caj_iiee_utm17s.shp` (`7,112` con `source` `minedu.gob.pe` = `99.69 %`, `21` sin fuente explícita, `1` `Bing`). | ✅ Exacto |
| Ríos y quebradas | `4,689` | **`4,689`** | `02_UTM17S\caj_rios_proj.shp` (`471` `river` + `4,218` `stream`), capa contra la que se ejecutó `Near`. *(Nota: `caj_rios_utm17s.shp` tiene `4,675` por recorte exacto al borde departamental; `caj_rios_princ.shp` contiene `470` ríos principales).* | ✅ Exacto |
| Colegios críticos (`≤250 m`) | `1,426` | **`1,426`** | `03_Resultados\caj_iiee_crit250.shp` (`n = 1,426`) y filtro `NEAR_DIST <= 250.0` en `caj_iiee_utm17s.shp` (`886` `school` + `540` `kindergarten`). | ✅ Exacto |
| Riesgo Muy Alto (`≤100 m`) | `470` | **`470`** | Filtro `NEAR_DIST <= 100.0` en `caj_iiee_utm17s.shp` y `NIVEL_EXP == '1. Muy Alta (<=100m)'` (`312` `school` + `158` `kindergarten`). | ✅ Exacto |
| Nivel Inicial en Riesgo Muy Alto | `158` | **`158`** | Filtro `NEAR_DIST <= 100.0` y `amenity == 'kindergarten'` en `caj_iiee_utm17s.shp` (y en `caj_iiee_crit250.shp`). | ✅ Exacto |
| Distritos de Cajamarca | `127` | **`127`** | `03_Resultados\caj_dist_riesgo.shp` (`127` polígonos únicos con `adm3_pcode`, `suma(TOT_IIEE) = 7,134`, `suma(EXP_250M) = 1,426`). | ✅ Exacto |
| Menores expuestos en RP100 | `4,522` | **`4,522`** | `01_Raw\caj_flood_adm2.csv` y `03_Resultados\caj_prov_flood.shp`: `sum(RP100_U15) = 4,522` en las 13 provincias (Jaén = `1,454`, Contumazá = `780`, San Ignacio = `470`, Cajabamba = `460`, Cutervo = `421`...). | ✅ Exacto |

### Hallazgos Semánticos Críticos en los Datos Locales (Regla de Oro #1)
1. **No existe matrícula por colegio (`capacity_p` es `100.00 %` nulo):** Los `4,522` menores expuestos provienen del indicador demográfico **provincial** `RP100_U15` (HeiGIT), no de un atributo por colegio. En consecuencia, el **Simulador de crecida (F4)** actualizará dinámicamente colegios afectados, colegios de Inicial en riesgo y el ranking de los 127 distritos (`100 / 250 / 500 m` usando `NEAR_DIST` de los `7,134` colegios: `470 → 1,426 → 2,807`), mientras que la cifra `4,522` se presentará honestamente como **indicador fijo departamental/provincial RP100**, sin inventar alumnos por escuela.
2. **Clasificación de nivel educativo (`amenity`):** La fuente HOT-OSM/MINEDU solo codifica `'kindergarten'` (`2,625`, correspondiente a **Inicial**) y `'school'` (`4,509`, que agrupa **Primaria y Secundaria**; apenas 16 nombres contienen texto explícito `"primaria"` o `"secundaria"`). Se normalizará `'kindergarten' -> 'Inicial'` (`2.5 km/h`), nombres explícitos de secundaria a `'Secundaria'` (`4.5 km/h`) y el resto de `'school'` a `'Primaria'` / velocidad conservadora por defecto de **`3.5 km/h`** (evitando sobreestimar la velocidad de evacuación cuando hay niños de primaria).
3. **Ausencia de DEM local:** Se verificó que no existe ningún archivo `*.tif`, `*.img`, `*.hgt` ni `*.asc` en `C:\SIG_Cajamarca_Riesgo`. Las cotas (`cota_m`) deben precalcularse offline en la Fase 3.
4. **Calidad geométrica impecable, pero tablas con ruido de Join:** En las capas de Cajamarca (`02_UTM17S` y `03_Resultados`) hay **0 geometrías nulas, 0 geometrías inválidas, 0 IDs duplicados y 0 colegios co-localizados (`≤0.1 m`)**. Sin embargo, `caj_dist_riesgo.shp` arrastra **75 columnas residuales** de dos `Spatial Join` y `caj_fajas_rios.shp` pesa **31.51 MB** sin simplificar.

---

## 2. Verificación de Cobertura Métrica (`EPSG:32717`)

- **Extensión geográfica real de Cajamarca (`caj_dist_wgs.shp`):** Longitud `[-79.458451°, -77.741302°]`, Latitud `[-7.763461°, -4.623873°]`.
- La Zona UTM 17S nominal cubre `[-84°, -78°]`. El extremo oriental de Cajamarca (provincias de Cajabamba, San Marcos y Celendín hacia el río Marañón) rebasa el meridiano `-78°` en solo **`0.2587°` (~28.5 km)**.
- A `3.26°` del meridiano central (`-81°`), el factor de escala transversal de Mercator introduce una distorsión lineal **`< 0.12 %`** (`< 0.30 m` en `250 m`), totalmente despreciable frente a la resolución de OSM y consistente con los `NEAR_DIST` ya calculados en `EPSG:32717`. **Se confirma `EPSG:32717` como CRS métrico único del pipeline.**

---

## 3. Auditoría en Vivo de APIs Externas y Proveedores de Teselas

Todas las pruebas se ejecutaron el `2026-12-12` desde el entorno local con peticiones HTTP reales sobre coordenadas de Cajamarca:

| Servicio / Endpoint Probado | Estado HTTP | Latencia | Tamaño | CORS | Hallazgo Empírico y Veredicto |
| :--- | :---: | ---: | ---: | :---: | :--- |
| **Open-Meteo Forecast** (`batch=35` distritos, `past_days=3`, `forecast_days=3`) | `200 OK` | `1,627.9 ms` | `90.6 KB` | Sin header (usar vía Route Handler) | Devuelve array JSON de 35 objetos con `144` horas sin nulos. Headers reales: `x-ratelimit-cost: 35.0`, `x-ratelimit-limit: 600.0` por `60 s`. Dividir 127 distritos en **4 lotes de 32** en un Route Handler cacheado 30 min consume `127/600` créditos (`21 %` de la cuota de 1 minuto). **APROBADO.** |
| **Open-Meteo Elevation** (`batch=50`) | `200 OK` | `808.2 ms` | `412 B` | Sin header | Devuelve `{"elevation": [2499.0, 1838.0, ...]}`. **ALERTA DE CUOTA:** Cobra `1.0` crédito por coordenada (`x-ratelimit-limit: 600/min`). Consultar `7,134` colegios + `~982` zonas seguras (`~8,116` puntos) sin pausa dispararía `HTTP 429` al 7.° lote. Ver mitigación en Sección 5. |
| **OSRM Demo Público** (`router.project-osrm.org/.../foot/...` vs `/driving/`) | `200 OK` | `683.0 ms` | `1,271 B` | `*` | **SOSPECHA CONFIRMADA:** Entre Plaza de Armas y el mirador Santa Apolonia (unidos por escalinatas peatonales en Jr. Dos de Mayo), `/foot/` y `/driving/` devuelven **exactamente los mismos `1,271 bytes`: `749.8 m` y `118.3 s` (22.8 km/h, rodeo vehicular)**. **DESCARTADO.** |
| **FOSSGIS OSRM Foot** (`routing.openstreetmap.de/routed-foot/route/v1/foot/...`) | `200 OK` | `904.6 ms` | `1,128 B` | `*` | **RUTEO PEATONAL REAL CONFIRMADO:** En el mismo par Plaza de Armas → Santa Apolonia sube por las escalinatas peatonales con **`431.0 m` y `344.7 s` (~4.5 km/h)** frente a los `749.8 m` de `routed-car`. No requiere API key; exige `User-Agent` identificable. **PROVEEDOR PRIMARIO GRATUITO.** |
| **OpenRouteService Legacy** (`api.openrouteservice.org/v2/directions/foot-walking`) | **`410 Gone`** | `917.0 ms` | HTML | — | **HALLAZGO CRÍTICO (Regla #3):** HeiGIT **dio de baja definitivamente** `api.openrouteservice.org` el **`2026-11-24`** (`Deprecated HeiGIT API URL`). El snippet de referencia fallaría si usa ese dominio. |
| **OpenRouteService Nuevo Dominio HeiGIT** (`api.heigit.org/openrouteservice/v2/directions/foot-walking`) | `403` *(sin key válida)* | `~420 ms` | JSON | — | Endpoint activo verificado (`{"error": "Access to this API has been disallowed"}` al probar key ficticia). **APROBADO como proveedor opcional si se configura `ORS_API_KEY` usando el nuevo dominio `api.heigit.org/openrouteservice`.** |
| **Overpass API** (`ISO3166-2="PE-CAJ"`, incluyendo `place="square"`) | `200 OK` | `37,645.1 ms` | `162.8 KB` | Sin header | Devuelve **`982` infraestructuras reales** en Cajamarca: `483` losas/canchas (`pitch`), `401` parques (`park`), `40` estadios (`stadium`), `30` centros deportivos (`sports_centre`), `26` plazas (`square`) y `2` centros comunitarios (`community_centre`). Por su latencia (~38 s), **solo se ejecutará offline en Fase 3 con caché en disco**. |
| **CARTO Dark Matter & Positron GL Styles** | `200 OK` | `137–300 ms` | `67 KB` | `*` | Estilos vectoriales MapLibre GL listos para modo oscuro táctico y base clara. **APROBADOS.** |
| **Esri World Imagery** (`MapServer/tile/{z}/{y}/{x}`) | `200 OK` | `234.7 ms` | `17.5 KB` | `*` | Teselas satelitales JPEG con CORS abierto y baja latencia. **APROBADO.** |
| **OSM Standard / OpenTopoMap** | `200 OK` | `152 ms` / `1,615 ms` | `30–55 KB` | `*` | OpenTopoMap presenta mayor latencia (>1.6 s); conviene CARTO Positron + curvas/relieve Terrarium `hillshade` en MapLibre para base topográfica clara fluida. |
| **AWS Terrain Tiles (Terrarium DEM)** (`s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`) | `200 OK` | `586.1 ms` | `47.5 KB` | **`*`** *(verificado enviando header `Origin`)* | **APROBADO PARA TERRENO 3D WEBGL** en MapLibre (`encoding: "terrarium"`) y apto como fuente DEM local cacheable para muestreo rápido de cotas. |

---

## 4. Auditoría del Entorno de Desarrollo y Credenciales

- **Sistema Operativo / Shell:** Windows + Windows PowerShell 5.1.
- **Node.js / npm / Git:** `Node v24.22.0`, `npm 11.19.1`, `git 2.56.0.windows.2` operativos.
- **Intérpretes Python detectados:**
  - `Python 3.12` (`C:\Users\steve_0r3pq2d\AppData\Local\Programs\Python\Python312\python.exe`) → **Seleccionado para crear `.venv` en Fase 3** porque garantiza ruedas binarias (`wheels`) precompiladas en Windows para `geopandas`, `pyogrio` y `shapely>=2` (a diferencia de Python 3.15 pre-release).
  - `Python 3.14` y `Python 3.15` también presentes en el sistema.
- **CLIs de despliegue (`gh` y `vercel`):** No instalados actualmente en `PATH` (`where.exe gh vercel` sin resultados). En Fase 6 se podrá usar `npx vercel` tras iniciar sesión o desplegar conectando el repositorio Git, manteniendo siempre el build local funcional como Plan B.

---

## 5. Matriz de Riesgos Detectados en Fase 0 y Mitigaciones

| ID | Riesgo Detectado | Severidad | Mitigación Técnica para Fases 2–4 |
| :--- | :--- | :---: | :--- |
| **R-01** | `caj_fajas_rios.shp` pesa **31.51 MB** (supera el límite de `≤5 MB` por archivo GeoJSON). | Alta | En `prepare_geojson.py`, simplificar topológicamente en `EPSG:32717` (`tolerance = 15 m`) y exportar a `EPSG:4326` con `COORDINATE_PRECISION=5` (reducción estimada a `< 2.5 MB`). |
| **R-02** | Cuota de **Open-Meteo Elevation (`600 coords/min`)** frente a `~8,116` puntos (7,134 colegios + 982 zonas Overpass). | Media | Muestrear elevación directamente de las teselas PNG **AWS Terrarium DEM (`z=12`, resolución ~38 m)** descargadas y cacheadas localmente para el bbox de Cajamarca (tarda `< 15 s`, costo 0 y sin rate-limit) o aplicar *throttling* de `10.5 s` por lote de 100 en Open-Meteo con caché JSON en disco. Validaremos contra Open-Meteo Elevation en `pytest`. |
| **R-03** | Cobertura desigual de Overpass (`982` puntos concentrados en capitales urbanas) y vacíos viales rurales en OSM. | Alta | (1) Incorporar los **`4,327` colegios seguros (`NEAR_DIST > 500 m`)** como zonas candidatas tipo `colegio_seguro` en áreas rurales. (2) Cuando FOSSGIS no encuentre red vial o supere `3×` la distancia recta, degradar explícitamente a `"Ruta referencial (zona sin red vial mapeada)"` (Regla de Oro #5). |
| **R-04** | Dominio `api.openrouteservice.org` dado de baja (`410 Gone` desde `2026-11-24`). | Alta *(resuelto)* | Configurar `https://api.heigit.org/openrouteservice/v2/directions/foot-walking` como endpoint ORS opcional y `FOSSGIS routed-foot` con `User-Agent` explícito en Route Handler como proveedor primario sin API key. |
| **R-05** | `caj_rios_princ.shp` solo tiene `470` ríos, pero el peligro local incluye `4,218` quebradas (`stream`) de `caj_rios_proj.shp`. | Alta | Exportar `rios.geojson` a partir de **`caj_rios_proj.shp` (`4,689` cauces)** simplificando geometría (`tolerance = 8 m`) y conservando solo `id`, `name`, `waterway` para que `crossesRiver()` detecte cruces tanto de ríos como de quebradas dentro del presupuesto `≤5 MB`. |

---

## 6. Preguntas Bloqueantes

**Ninguna pregunta bloqueante (0).**  
Todos los datos locales reconcilian al 100 %, las APIs gratuitas sin clave (`FOSSGIS routed-foot`, `Open-Meteo`, `Overpass`, `CARTO`, `Esri`, `AWS Terrarium`) fueron verificadas en vivo y las decisiones operativas iniciales quedaron registradas y reversibles en `docs/SUPUESTOS.md`.
