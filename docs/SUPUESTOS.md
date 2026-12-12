# Registro de Supuestos Técnicos (`GeoAlerta Escolar Cajamarca`)

Cada decisión no bloqueante adoptada durante el proyecto se documenta aquí con su motivo empírico, impacto y procedimiento de reversión (Regla de Oro #4).

---

## SUP-01 · Normalización de Nivel Educativo y Velocidad de Marcha
- **Supuesto:** Los registros con `amenity = 'kindergarten'` (`2,625`) se mapean a `Inicial` (`2.5 km/h`); los registros con `amenity = 'school'` cuyo `name` contenga indicadores explícitos de secundaria (`secundaria`, `colegio`, `i.e.s.`, `c.e.s.`) se mapean a `Secundaria` (`4.5 km/h`), y el resto de `amenity = 'school'` se mapea a `Primaria` (`3.5 km/h`, velocidad conservadora por defecto también para `Otro`). Las velocidades peatonales grupales en evacuación escolar se basan en literatura de evacuación peatonal con menores (Fruin / guías escolares INDECI: marcha infantil asistida `0.7–1.0 m/s` ≈ `2.5–3.5 km/h`).
- **Motivo:** En `caj_iiee_utm17s.shp`, `amenity` solo distingue `kindergarten` y `school`, sin columna separada de nivel MINEDU. Asumir `3.5 km/h` por defecto cuando no consta que sea solo secundaria evita subestimar tiempos de evacuación de niños pequeños (Regla de Oro #5).
- **Impacto:** Tiempos estimados de caminata prudentes y cero valores `NaN`.
- **Cómo revertirlo:** Ajustar el mapa `SPEED_KMH` en `src/config/evacuation.ts` o cruzar en el futuro con el padrón modular ESCALE por código de local.

## SUP-02 · Tratamiento Honesto de `4,522` Menores Expuestos (`RP100_U15`)
- **Supuesto:** La métrica `4,522 menores expuestos en RP100` se muestra en el HUD superior y desglose provincial como **indicador fijo departamental/provincial RP100 (fuente: HeiGIT)**, mientras que el Simulador de Crecida (`100 / 250 / 500 m`) recalcula en vivo **colegios afectados**, **colegios de Inicial en riesgo** y **ranking distrital**, indicando explícitamente `"Matrícula por local: sin dato en fuente MINEDU/OSM"`.
- **Motivo:** La auditoría comprobó que `capacity_p` es `100.00 %` nulo en los `7,134` colegios y que `4,522` proviene de `caj_flood_adm2.csv` (`RP100_U15` provincial). Estimar o prorratear alumnos por colegio violaría la Regla de Oro #1.
- **Impacto:** Rigor total frente al jurado y reconciliación exacta con el informe SIG previo.
- **Cómo revertirlo:** Si el equipo incorpora una tabla oficial ESCALE con matrícula por código modular, unirla en `scripts/prepare_geojson.py` y activar la suma dinámica en el simulador.

## SUP-03 · Uso de `EPSG:32717` (WGS 84 / UTM Zone 17S) para Toda Cajamarca
- **Supuesto:** Todos los cálculos métricos offline (`dist_rio_m`, simplificación de buffers) utilizan `EPSG:32717`.
- **Motivo:** Aunque el borde oriental de Cajamarca llega a `-77.7413°` (`0.26°` al este del meridiano `-78°`), la distorsión lineal es `< 0.12 %` (`< 30 cm` en `250 m`) y mantiene compatibilidad 1:1 con los `NEAR_DIST` validados en ArcGIS 10.8.
- **Impacto:** Cero discrepancias respecto a las cifras `1,426`, `470` y `158`.
- **Cómo revertirlo:** Calcular distancias geodésicas sobre el elipsoide WGS84 (`pyproj.Geod`) si algún día se expande el sistema a departamentos amazónicos de Zona 18S.

## SUP-04 · Red Hidrográfica Completa (`4,689` cauces) para Detección de Cruce de Ruta
- **Supuesto:** Se exportará `caj_rios_proj.shp` (`4,689` tramos: `471` ríos + `4,218` quebradas) simplificado (`tolerance = 8 m`) en lugar de solo `caj_rios_princ.shp` (`470` ríos), diferenciando visualmente ríos y quebradas por grosor/zoom en MapLibre.
- **Motivo:** En los Andes de Cajamarca las emergencias escolares ocurren frecuentemente por activación de **quebradas (`stream`)**. Si `crossesRiver()` solo verificara los 470 ríos principales, aprobaría rutas que cruzan quebradas activas.
- **Impacto:** Mayor seguridad de vida en F2 manteniendo `rios.geojson` dentro del límite de `≤5 MB`.
- **Cómo revertirlo:** Filtrar `waterway == 'river'` en `prepare_geojson.py` si se deseara limitar solo a ríos principales.

## SUP-05 · Cadena de Proveedores de Ruteo Peatonal (`FOSSGIS` → `HeiGIT ORS` → `Recta Referencial`)
- **Supuesto:** El Route Handler del servidor consultará por defecto `routing.openstreetmap.de/routed-foot` (enviando `User-Agent` explícito); si el usuario configura `ORS_API_KEY` en `.env.local`, usará primero el nuevo endpoint `https://api.heigit.org/openrouteservice/v2/directions/foot-walking` (ya que `api.openrouteservice.org` responde `410 Gone` desde el `2026-11-24`); si ambos fallan o devuelven rodeos `> 3×` la distancia recta, devolverá línea recta etiquetada visiblemente como `"Ruta referencial (zona sin red vial mapeada)"`.
- **Motivo:** Verificado empíricamente en vivo durante la Fase 0.
- **Impacto:** Funciona con `$0` y cero bloqueo de API keys desde el primer minuto, con degradación segura.
- **Cómo revertirlo:** Agregar `ORS_API_KEY` en `.env.local` o sustituir por instancia propia de OSRM/Valhalla.

## SUP-06 · Entorno Python 3.12 para el Pipeline Offline
- **Supuesto:** El entorno virtual `.venv` de `scripts/` se creará con `Python 3.12` (`AppData\Local\Programs\Python\Python312\python.exe`) en lugar de `Python 3.15` pre-release.
- **Motivo:** `geopandas`, `pyogrio` y `shapely>=2` publican ruedas binarias estables para Python 3.12 en Windows, evitando fallos de compilación C/GDAL.
- **Impacto:** Instalación determinista en segundos y ejecución limpia de `pytest`.
- **Cómo revertirlo:** Recrear `.venv` con cualquier versión de Python 3.11+ que disponga de binarios GDAL/pyogrio.

## SUP-07 · Conciliación Distrital Tabular (`7,134`) vs. Intersección Poligonal (`7,104`) y Precisión `10^-6` en Ríos
- **Supuesto:** En `distritos.geojson` se publican los conteos `tot_iiee`, `exp_100m`, `exp_250m` y `exp_500m` agrupados por el atributo oficial `adm3_pcode` de los `7,134` colegios (cuya suma departamental reconcilia exactamente `7,134`, `470`, `1,426` y `2,807`), conservando además `tot_iiee_poly` (`7,104`), `exp_250m_poly` (`1,421`) y `pct_exp` originales del `Spatial Join` de ArcGIS para paridad cartográfica exacta con el PDF (`Chilete 66.67 %`, `Llacanora 60.00 %`, `Pomahuaca 56.92 %`). Asimismo, `rios.geojson` se exporta con `COORDINATE_PRECISION=6` (`~0.11 m`) en vez de `5` (`~1.1 m`).
- **Motivo:** `pytest` detectó dos hechos empíricos: (1) `30` colegios fronterizos con `adm1_pcode = 'PE06'` y `adm3_pcode` válido caen a pocos metros fuera del borde generalizado OCHA al hacer `Spatial Join (INTERSECT)`; y (2) dos quebradas sub-métricas (`way/1239547299` de `0.98 m` y `way/1249304338` de `0.65 m`) colapsaban a `LINESTRING EMPTY` al redondear a 5 decimales.
- **Impacto:** `0` geometrías vacías en las `4,689` vías fluviales y reconciliación matemática exacta tanto a nivel departamental (`7,134 / 1,426 / 470`) como en la coropleta distrital.
- **Cómo revertirlo:** Usar `tot_iiee_poly` / `exp_250m_poly` si se prefiere conteo estrictamente geométrico sobre polígonos OCHA sin borde elástico.
