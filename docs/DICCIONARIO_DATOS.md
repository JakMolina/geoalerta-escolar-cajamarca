# Diccionario de Datos — `C:\SIG_Cajamarca_Riesgo` (Auditoría Fase 0)

> **Modo de acceso:** `C:\SIG_Cajamarca_Riesgo` fue auditado en modo **estrictamente solo lectura**. No se creó, editó ni eliminó ningún archivo en dicho directorio.

---

## 1. Resumen de Archivos por Extensión

| Extensión | Cantidad | Descripción |
| :--- | ---: | :--- |
| `.shp` / `.dbf` / `.shx` / `.prj` / `.cpg` | 26 | Capas vectoriales ESRI Shapefile (11 nacionales en `01_Raw`, 10 departamentales en `02_UTM17S`, 5 analíticas en `03_Resultados`). *Nota:* existe además una carpeta llamada `01_Raw\per_admin_boundaries.shp\` que agrupa 6 shapefiles administrativos. |
| `.sbn` / `.sbx` | 15 | Índices espaciales ESRI generados por ArcMap 10.8. |
| `.xml` | 14 | Metadatos ISO/FGDC generados por ArcGIS. |
| `.csv` | 2 | Indicadores provinciales de exposición a inundación fluvial RP100/RP500 de HeiGIT (`PER_ADM2_flood_exposure.csv` y `caj_flood_adm2.csv`). |
| `.mxd` | 2 | Documentos cartográficos de ArcMap 10.8. |
| `.pdf` / `.pptx` / `.docx` | 7 | Entregables documentales y láminas cartográficas en `04_Salida_PDF`. |
| `.json` / `.yaml` / `.txt` | 6 | Metadatos de exportación HOT-OSM (`metadata.json`, `config.yaml`, `README.txt`). |
| `.tif` / `.img` / `.dem` / `.hgt` / `.gpkg` / `.gdb` | **0** | **No existe ningún Modelo Digital de Elevación (DEM) ráster ni GeoPackage/FileGDB local en `C:\SIG_Cajamarca_Riesgo`.** |

---

## 2. Inventario General de Capas Vectoriales y Tabulares

| Carpeta / Capa | Formato | Tipo Geom. | CRS (`.prj`) | Codif. | Registros (`n`) | Peso `.shp` + `.dbf` | Nulas / Inválidas / Duplicadas | Rol en GeoAlerta Escolar |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: | :--- | :--- |
| `01_Raw\...\education_facilities_points.shp` | Shapefile | `Point` | `EPSG:4326` (`GCS_WGS_1984`) | UTF-8 | 72,321 | 129.8 MB | n/a (raw nacional) | Fuente nacional cruda HOT-OSM/MINEDU. |
| `01_Raw\...\education_facilities_polygons.shp` | Shapefile | `Polygon` | `EPSG:4326` | UTF-8 | 19,070 | 39.2 MB | n/a (raw nacional) | Predios escolares poligonales nacionales. |
| `01_Raw\...\waterways_lines.shp` | Shapefile | `PolyLine` | `EPSG:4326` | UTF-8 | 56,002 | 200.7 MB | n/a (raw nacional) | Red hidrográfica nacional HOT-OSM. |
| `01_Raw\...\waterways_points.shp` | Shapefile | `Point` | `EPSG:4326` | UTF-8 | 596 | 1.16 MB | n/a (raw nacional) | Nodos hidrográficos puntuales. |
| `01_Raw\...\waterways_polygons.shp` | Shapefile | `Polygon` | `EPSG:4326` | UTF-8 | 34,594 | 97.5 MB | n/a (raw nacional) | Cuerpos de agua poligonales nacionales. |
| `01_Raw\per_admin_boundaries.shp\per_admin0.shp` | Shapefile | `Polygon` | `EPSG:4326` | UTF-8 | 1 | 1.63 MB | n/a | Límite nacional del Perú. |
| `01_Raw\per_admin_boundaries.shp\per_admin1.shp` | Shapefile | `Polygon` | `EPSG:4326` | UTF-8 | 25 | 4.90 MB | n/a | Departamentos del Perú (`PE06` = Cajamarca). |
| `01_Raw\per_admin_boundaries.shp\per_admin2.shp` | Shapefile | `Polygon` | `EPSG:4326` | UTF-8 | 196 | 11.43 MB | `dup_adm2_pcode=0` | Provincias del Perú. |
| `01_Raw\per_admin_boundaries.shp\per_admin3.shp` | Shapefile | `Polygon` | `EPSG:4326` | UTF-8 | 1,873 | 29.89 MB | `dup_adm3_pcode=0` | Distritos del Perú. |
| `01_Raw\per_admin_boundaries.shp\per_adminlines.shp` | Shapefile | `PolyLine` | `EPSG:4326` | UTF-8 | 5,532 | 15.93 MB | n/a | Líneas limítrofes administrativas. |
| `01_Raw\per_admin_boundaries.shp\per_adminpoints.shp` | Shapefile | `Point` | `EPSG:4326` | UTF-8 | 2,095 | 5.91 MB | `dup_adm3_pcode=0` | Centroides administrativos. |
| `01_Raw\caj_flood_adm2.csv` | CSV (`;`) | Tabular | Sin geometría (`PE0601`–`PE0613`) | UTF-8 | 13 | 0.58 KB | 0 nulos, 0 dups | **Fuente oficial RP100 provincial (`RP100_U15 = 4,522`).** |
| `01_Raw\PER_ADM2_flood_exposure.csv` | CSV | Tabular | Nacional provincial | UTF-8 | 196 | 48.2 KB | n/a | Tabla nacional HeiGIT RP100/RP500. |
| `02_UTM17S\caj_dist_wgs.shp` | Shapefile | `Polygon` | `EPSG:4326` | UTF-8 | 127 | 1.77 MB | `0 / 0 / 0` | Distritos de Cajamarca en WGS84. |
| `02_UTM17S\caj_dist_utm17s.shp` | Shapefile | `Polygon` | `EPSG:32717` (`UTM 17S`) | UTF-8 | 127 | 1.77 MB | `0 / 0 / 0` | Distritos de Cajamarca proyectados (32 cols limpias). |
| `02_UTM17S\caj_prov_wgs.shp` | Shapefile | `Polygon` | `EPSG:4326` | UTF-8 | 13 | 0.51 MB | `0 / 0 / 0` | Provincias de Cajamarca en WGS84. |
| `02_UTM17S\caj_prov_utm17s.shp` | Shapefile | `Polygon` | `EPSG:32717` | UTF-8 | 13 | 0.51 MB | `0 / 0 / 0` | Provincias de Cajamarca en UTM 17S. |
| `02_UTM17S\caj_iiee_wgs.shp` | Shapefile | `Point` | `EPSG:4326` | UTF-8 | 7,134 | 12.81 MB | `0 / 0 / 0` (`dup_id=0`) | Locales educativos de Cajamarca antes de `Near`. |
| **`02_UTM17S\caj_iiee_utm17s.shp`** | Shapefile | `Point` | **`EPSG:32717`** | UTF-8 | **7,134** | 13.16 MB | **`0 / 0 / 0`** (`dup_id=0`, 0 pts co-localizados ≤0.1 m) | **Fuente maestra de los 7,134 colegios (incluye `NEAR_DIST` y `NIVEL_EXP` para simulador 100/250/500 m y colegios seguros >500 m).** |
| `02_UTM17S\caj_rios_wgs.shp` | Shapefile | `PolyLine` | `EPSG:4326` | UTF-8 | 4,689 | 15.19 MB | `0 / 0 / 0` (`dup_id=0`) | Ríos y quebradas seleccionados para Cajamarca en WGS84. |
| **`02_UTM17S\caj_rios_proj.shp`** | Shapefile | `PolyLine` | **`EPSG:32717`** | UTF-8 | **4,689** | 15.19 MB | **`0 / 0 / 0`** (`dup_id=0`) | **Red hidrográfica completa (471 `river` + 4,218 `stream`) usada para calcular `NEAR_DIST` y recomendada para `crossesRiver`.** |
| `02_UTM17S\caj_rios_utm17s.shp` | Shapefile | `PolyLine` | `EPSG:32717` | UTF-8 | 4,675 | 15.11 MB | `0 / 0 / 0` | Versión recortada (`Clip`) al borde departamental (excluye 14 tramos limítrofes externos). |
| **`02_UTM17S\caj_rios_princ.shp`** | Shapefile | `PolyLine` | **`EPSG:32717`** | UTF-8 | **470** | 2.26 MB | **`0 / 0 / 0`** (`dup_id=0`) | **Cauces principales (`waterway = 'river'`) para renderizado cartográfico primario.** |
| **`03_Resultados\caj_dist_riesgo.shp`** | Shapefile | `Polygon` | **`EPSG:32717`** | UTF-8 | **127** | 2.24 MB | **`0 / 0 / 0`** (`dup_adm3_pcode=0`) | **Capa coroplética distrital con `TOT_IIEE`, `EXP_250M` y `PCT_EXP` (tiene 50+ columnas basura de Spatial Join a descartar).** |
| **`03_Resultados\caj_iiee_crit250.shp`** | Shapefile | `Point` | **`EPSG:32717`** | UTF-8 | **1,426** | 2.63 MB | **`0 / 0 / 0`** (`dup_id=0`) | Subconjunto exacto de `caj_iiee_utm17s` con `NEAR_DIST <= 250 m`. |
| **`03_Resultados\caj_fajas_rios.shp`** | Shapefile | `Polygon` | **`EPSG:32717`** | UTF-8 | **3** | **31.51 MB** | **`0 / 0 / 0`** | **Buffers múltiples disueltos (`DIST_M` = 100, 250, 500 m). Requiere simplificación geométrica en Fase 3 para cumplir ≤5 MB.** |
| `03_Resultados\caj_prov_flood.shp` | Shapefile | `Polygon` | `EPSG:32717` | UTF-8 | 13 | 0.53 MB | `0 / 0 / 0` | Provincias unidas con `caj_flood_adm2.csv` (columnas duplicadas `*_1` por doble Join). |
| `03_Resultados\dist_tot_temp.shp` | Shapefile | `Polygon` | `EPSG:32717` | UTF-8 | 127 | 2.01 MB | `0 / 0 / 0` | Capa temporal intermedia del Spatial Join. |

---

## 3. Diccionario Detallado de las Capas Operativas del Proyecto

### 3.1. Locales Educativos: `02_UTM17S\caj_iiee_utm17s.shp` (`n = 7,134`) y `03_Resultados\caj_iiee_crit250.shp` (`n = 1,426`)
- **CRS:** `WGS_1984_UTM_Zone_17S` (`EPSG:32717`) · **BBox UTM 17S:** `[672150.61, 9142755.90, 849671.87, 9485520.32]`

| Columna | Tipo DBF | % Nulos (`7,134`) | Valores / Rango Verificado | Decisión Fase 3 |
| :--- | :--- | ---: | :--- | :--- |
| `id` | `C(80)` | `0.00 %` | ID único OSM (`node/5574749189`...); 0 duplicados. | **CONSERVAR** |
| `name` | `C(97)` | `0.01 %` | Nombre del local escolar (1 registro sin nombre de 7,134 → usar fallback `"I.E. sin nombre (<id>)"`). | **CONSERVAR** |
| `amenity` | `C(80)` | `0.00 %` | Solo 2 categorías reales: `'school'` (`4,509`) y `'kindergarten'` (`2,625`). | **CONSERVAR** (normalizar a `nivel`) |
| `addr_full` | `C(88)` | `0.35 %` | Centro poblado o dirección (`'Tamborapa Pueblo'`, `'Limon Chiquito'`). | **CONSERVAR** |
| `source` | `C(126)` | `0.29 %` | `minedu.gob.pe` en `7,112` registros (`99.69 %`), `21` nulos, `1` `'Bing'`. | **CONSERVAR** |
| `adm2_pcode` / `adm2_name` | `C(80)` | `0.00 %` | Código (`PE0601`–`PE0613`) y nombre de las 13 provincias. | **CONSERVAR** |
| `adm3_pcode` / `adm3_name` | `C(80)` | `0.00 %` | Código (`PE060101`...) y nombre de los 127 distritos. | **CONSERVAR** |
| `NEAR_FID` | `N(10,0)` | `0.00 %` | Índice FID del tramo fluvial más cercano en `caj_rios_proj.shp`. | DESCARTAR en web |
| `NEAR_DIST` | `F(19,11)` | `0.00 %` | Distancia euclidiana exacta en metros al cauce más cercano (`<=100 m`: **470**; `<=250 m`: **1,426**; `<=500 m`: **2,807**; `>500 m`: **4,327**). | **CONSERVAR** como `dist_rio_m` |
| `NIVEL_EXP` | `C(20)` | `0.00 %` | `'1. Muy Alta (<=100m)'` (470), `'2. Alta (100-250m)'` (956), `'3. Media (250-500m)'` (1,381), `'4. Baja (>500m)'` (4,327). | **CONSERVAR** (normalizar enum) |
| `capacity_p` | `C(80)` | **`100.00 %`** | **Completamente vacío en los 7,134 colegios (no existe matrícula por colegio).** | DESCARTAR |
| `name_en`, `name_es`, `name_qu`, `building`, `operator_t`, `addr_city`, `adm0_*`, `adm1_*`, `name_latin` | `C(80–95)` | `0 %` – `100 %` | Columnas redundantes o >99.8 % vacías. | DESCARTAR |

### 3.2. Exposición Distrital: `03_Resultados\caj_dist_riesgo.shp` (`n = 127`, 85 columnas)
- **CRS:** `EPSG:32717` · **Hallazgo de auditoría:** Contiene **85 columnas** porque fue creada mediante dos `Spatial Join` consecutivos (`JOIN_ONE_TO_ONE`) en ArcMap, arrastrando atributos del primer colegio coincidente (`id`..`NIVEL_EXP` y `id_1`..`NIVEL_EX_1`, con `17.32 %` de nulos en aquellos distritos sin colegios a ≤250 m).

| Columna | Tipo DBF | % Nulos | Descripción y Valores Verificados | Decisión Fase 3 |
| :--- | :--- | ---: | :--- | :--- |
| `adm3_pcode` | `C(80)` | `0.00 %` | UBIGEO / código OCHA único del distrito (`PE060101`..`PE061311`; 0 duplicados). | **CONSERVAR** |
| `adm3_name` | `C(80)` | `0.00 %` | Nombre del distrito (`'Chilete'`, `'Llacanora'`, `'Pomahuaca'`, `'Cajamarca'`...). | **CONSERVAR** |
| `adm2_pcode` / `adm2_name` | `C(80)` | `0.00 %` | Código y nombre de la provincia a la que pertenece el distrito. | **CONSERVAR** |
| `area_sqkm` | `N(19,15)` | `0.00 %` | Superficie distrital en km² (`min = 8.62`, `max = 1,359.08`, `suma = 32,833.80 km²`). | **CONSERVAR** |
| `center_lat` / `center_lon` | `N(19,15)` | `0.00 %` | Coordenadas WGS84 del centroide distrital (útiles para consulta meteorológica Open-Meteo por distrito). | **CONSERVAR** |
| `TOT_IIEE` | `N(10,0)` | `0.00 %` | Total de locales educativos en el distrito (`suma = 7,134`; máx. Cajamarca = `405`). | **CONSERVAR** |
| `EXP_250M` *(igual a `Join_Count`)* | `N(10,0)` | `0.00 %` | Cantidad de colegios críticos (`≤250 m`) en el distrito (`suma = 1,426`; máx. Cajamarca = `130`, Encañada = `62`). | **CONSERVAR** |
| `PCT_EXP` | `F(19,11)` | `0.00 %` | `%` de colegios expuestos (`EXP_250M / TOT_IIEE * 100`). Top 3: **Chilete (`66.67 %`)**, **Llacanora (`60.00 %`)**, **Pomahuaca (`56.92 %`)**. | **CONSERVAR** |
| Resto de 75 columnas (`TARGET_FID`, `adm*_name1..3`, `id`..`NIVEL_EXP`, `id_1`..`NIVEL_EX_1`) | Varios | `0 %` – `100 %` | Residuos de `Spatial Join` de un único punto arbitrario por polígono. | **DESCARTAR** |

### 3.3. Red Hidrográfica: `02_UTM17S\caj_rios_proj.shp` (`n = 4,689`) y `02_UTM17S\caj_rios_princ.shp` (`n = 470`)
- **CRS:** `EPSG:32717`

| Columna | Tipo DBF | % Nulos (`4,689`) | Descripción | Decisión Fase 3 |
| :--- | :--- | ---: | :--- | :--- |
| `id` | `C(80)` | `0.00 %` | ID único de vía fluvial OSM (`way/1237330863`...). | **CONSERVAR** |
| `name` | `C(80)` | `63.13 %` (`22.34 %` en `rios_princ`) | Nombre del río o quebrada (`'Río Marañón'`, `'Río Chamaya'`, `'Quebrada Corral Quemado'`). | **CONSERVAR** |
| `waterway` | `C(80)` | `0.00 %` | Tipo de cauce: `'river'` (`471` en `rios_proj`; `470` en `rios_princ`) y `'stream'` (`4,218` quebradas). | **CONSERVAR** |
| `adm2_pcode` / `adm3_pcode` | `C(80)` | `0.00 %` | Provincia y distrito de referencia. | OPCIONAL |
| Resto de 19 columnas (`covered`, `width`, `depth`, `tunnel`, etc.) | `C(80–247)` | `86 %` – `100 %` | Sin cobertura útil para el modelo. | DESCARTAR |

### 3.4. Fajas Fluviales: `03_Resultados\caj_fajas_rios.shp` (`n = 3`)
- **CRS:** `EPSG:32717` · **Tamaño bruto `.shp`:** `31,510,936 bytes` (~30.05 MB).
- **Columnas:** Únicamente `DIST_M` (`F(19,11)`, `0.00 %` nulos) con 3 anillos disueltos exactos: `100.0`, `250.0` y `500.0` metros.

### 3.5. Exposición Provincial RP100 (HeiGIT): `01_Raw\caj_flood_adm2.csv` (`n = 13`)
- **Separador:** `;` · **Decimal:** coma `,` en `RP100_DEP`.

| Columna | Tipo | % Nulos | Suma / Rango Departamental | Descripción |
| :--- | :--- | ---: | :--- | :--- |
| `ADM2_PCODE` | Texto | `0.00 %` | `PE0601` a `PE0613` | Código provincial OCHA/INEI. |
| `PROVINCIA` | Texto | `0.00 %` | 13 provincias | Nombre de provincia. |
| `RP100_U15` | Entero | `0.00 %` | **Suma = `4,522`** (Jaén = `1,454`; Contumazá = `780`; San Ignacio = `470`) | Menores de 15 años expuestos a llanura de inundación con periodo de retorno de 100 años (RP100). |
| `RP100_ADMA` | Entero | `0.00 %` | Suma = `1,944` | Adultos mayores expuestos en RP100. |
| `RP100_FEM` | Entero | `0.00 %` | Suma = `8,765` | Población femenina expuesta en RP100. |
| `RP100_DEP` | Decimal | `0.00 %` | `56.54 %` – `69.01 %` | Razón de dependencia demográfica en zona RP100. |
| `RP100_EDU` / `RP500_EDU` | Entero | `0.00 %` | Suma = `27` / `29` | Infraestructura educativa dentro de la mancha hidráulica global HeiGIT RP100/RP500. |
