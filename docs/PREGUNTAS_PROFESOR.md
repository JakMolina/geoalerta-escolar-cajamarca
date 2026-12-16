# 20 Preguntas Técnicas Probables del Profesor / Jurado (con Respuestas Honestas)

---

### Bloque A — Sistemas de Información Geográfica (SIG) y Geoprocesamiento

**1. ¿En qué sistema de coordenadas calcularon las distancias río–colegio y los buffers de 100, 250 y 500 m? ¿Por qué no usar EPSG:4326 directamente?**  
Todas las distancias métricas (`sjoin_nearest`) y los anillos de inundación se calcularon offline en **WGS 84 / UTM Zona 17S (`EPSG:32717`)**, donde la unidad es el metro real sobre proyección conforme transversal de Mercator. Calcular buffers en grados geográficos (`EPSG:4326`) introduce distorsiones anisotrópicas latitud-longitud. Solo tras calcular `dist_rio_m` y disolver los polígonos se reproyectó a `EPSG:4326` porque la especificación GeoJSON (RFC 7946) y MapLibre GL exigen coordenadas geográficas en la web.

**2. Cajamarca tiene sectores orientales cercanos al meridiano 78° W (límite con UTM 18S). ¿Afecta eso la precisión en UTM 17S?**  
UTM Zona 17S cubre formalmente de `84° W` a `78° W`, y el extremo oriental de Cajamarca llega a `~77.6° W` (~40 km fuera del borde de huso). La deformación lineal de escala apenas varía alrededor de `0.04%` (`~10 cm` en `250 m`), muy por debajo de la incertidumbre horizontal de OpenStreetMap/MINEDU (`±5–15 m`), manteniendo continuidad métrica sin partir la región en dos husos.

**3. En su shapefile original `caj_dist_riesgo.shp`, la suma de `TOT_IIEE` daba `7,104`, pero ustedes reportan `7,134` colegios. ¿Por qué había una diferencia de 30 locales?**  
Lo auditamos en la Fase 0 (`SUP-07`): los `7,134` colegios tienen código distrital tabular `adm3_pcode` perteneciente a Cajamarca, pero `30` puntos ubicados sobre bordes fronterizos interdepartamentales caían ligeramente fuera del polígono distrital simplificado del `Spatial Join` original en ArcMap (`7,134 - 30 = 7,104`). En `distritos.geojson` publicamos ambos conteos (`tot_iiee = 7,134` tabular reconciliado y `tot_iiee_poly = 7,104` geométrico) sin forzar ni ocultar el hallazgo.

**4. ¿De dónde provienen las cotas de elevación (`cota_m`) si no tenían un archivo `.tif` DEM local en `C:\SIG_Cajamarca_Riesgo`?**  
Muestreamos offline en Python las teselas de elevación **AWS Terrain Tiles en formato Terrarium** (mosaico SRTM / GMTED2010 a zoom 12, resolución `~30–38 m/píxel` en latitud `-7°`), que es exactamente la misma fuente `raster-dem` del visor 3D. Validamos las cotas contra la API `elevation` de Open-Meteo (Copernicus GLO-90) con correlación consistente (`test_terrarium_cota_cross_validation_against_open_meteo` en `pytest`).

**5. ¿Una diferencia de `+5 m` en un DEM de ~30–90 m garantiza que un punto no se inunde?**  
No por sí sola a escala microtopográfica, y lo declaramos explícitamente en *"Alcance y limitaciones"*. El DEM tiene un error vertical relativo típico de varios metros en laderas abruptas o cañones urbanos. Por eso combinamos **tres barreras simultáneas**: retiro horizontal `≥ 250 m` fuera del cauce, ganancia altimétrica `Δcota ≥ +5 m` para descartar fondos planos de terraza baja, e infraestructura pública verificable, indicando validación física por la brigada escolar.

**6. ¿Cómo lograron que 7,134 colegios, 4,689 ríos, 127 distritos, 4,990 zonas seguras y 3 buffers pesen menos de 15 MB sin usar GeoServer ni PostGIS?**  
Aplicamos el principio de geoprocesamiento pesado offline (`ADR-001`): disolvimos los buffers en 3 anillos únicos (`dist_m` ∈ `{100, 250, 500}`), simplificamos topológicamente polígonos (`15 m`) y fajas (`25 m`), eliminamos columnas nulas/redundantes y truncamos coordenadas a 5 decimales (`~1.1 m`, y 6 decimales en `rios.geojson` para evitar colapso de 2 quebradas sub-métricas). El peso total quedó en **`12.67 MB`** sin comprimir (~2.5 MB con gzip/brotli).

---

### Bloque B — Algoritmos de Evacuación, Topología y Ruteo

**7. ¿Por qué no usaron el servidor público `router.project-osrm.org` con perfil `foot` para las rutas a pie?**  
Porque lo probamos en vivo en la Fase 0 sobre las escalinatas peatonales del Cerro Santa Apolonia en Cajamarca: el demo público de OSRM solo tiene cargado el grafo vehicular y **rutea en automóvil aunque la URL diga `/foot/`** (dando un rodeo vehicular de `749.8 m` en vez de subir las gradas peatonales). En cambio, el servidor peatonal de **FOSSGIS (`routing.openstreetmap.de/routed-foot`)** sí ruteó por las escalinatas peatonales (`431.0 m`).

**8. ¿Qué pasó con `api.openrouteservice.org` que aparecía en muchos tutoriales antiguos?**  
En la auditoría en vivo comprobamos que `api.openrouteservice.org` devuelve **`HTTP 410 Gone`** porque HeiGIT dio de baja ese dominio el `24/11/2026` y migró el servicio a `https://api.heigit.org/openrouteservice/v2/directions/foot-walking`. Nuestro `routingService.ts` ya apunta al nuevo dominio de HeiGIT si se configura `ORS_API_KEY`, y usa FOSSGIS sin clave por defecto.

**9. ¿Qué ocurre si FOSSGIS devuelve una ruta absurda en una zona rural sin caminos mapeados?**  
Al probar colegios rurales en Contumazá detectamos dos anomalías clásicas de grafos viales incompletos: rodeos gigantescos (`> 3×` la distancia recta) y artefactos de *road-snapping* donde origen y destino lejanos se proyectan al mismo vértice carretero devolviendo un tramo ficticio de `16 m`. Por ello exigimos **`0.85 × recta ≤ ruta ≤ 3.0 × recta`**; si no cumple, el motor descarta el artefacto y muestra transparentemente **"Ruta referencial (zona sin red vial mapeada)"**.

**10. ¿Cómo detectan si la ruta peatonal cruza un río o quebrada sin congelar el navegador al comparar contra 4,689 cauces?**  
Al cargar `rios.geojson` precalculamos una sola vez la caja envolvente (`bbox = [minX, minY, maxX, maxY]`) de cada uno de los `4,689` cauces. Al evaluar una ruta, filtramos en `O(N)` aritmético simple solo los pocos cauces cuyo `bbox` intersecta el `bbox` de la ruta, y únicamente sobre esos ejecutamos `@turf/line-intersect`. La verificación tarda `< 5 ms`.

**11. Un puente peatonal seguro también intersecta geométricamente la línea del río en 2D. ¿No están penalizando puentes válidos?**  
Exactamente, en geometría 2D un puente legítimo cruza el eje del río. Nuestra política prioriza **seguridad de vida**: si existe una zona segura equivalente en la **misma margen** (sin cruzar ningún cauce), siempre es preferible ante un desborde súbito que puede socavar estribos o cubrir tableros de puentes. Si **todos** los candidatos viables obligan a cruzar el cauce (`only_with_river_crossing`), el sistema no bloquea la ruta: selecciona la más corta y despliega una alerta crítica indicando usarla solo si existe puente peatonal estructuralmente seguro.

**12. ¿De dónde salen las velocidades de caminata `2.5 km/h` (Inicial), `3.5 km/h` (Primaria) y `4.5 km/h` (Secundaria)?**  
Están registradas en `docs/SUPUESTOS.md` (`SUP-01`) basadas en literatura de evacuación peatonal grupal asistida (Fruin / guías de simulacros escolares INDECI: `~0.70 m/s` para preescolares en fila asistida y `0.97–1.25 m/s` para escolares mayores), considerando además pendiente ascendente. Además normalizamos el campo `amenity` de MINEDU/OSM para que ningún valor atípico produzca `NaN`.

---

### Bloque C — Hidrometeorología, Datos Sociales y Seguridad de Vida

**13. ¿El semáforo de lluvia predice inundaciones como un modelo hidráulico?**  
No, y la interfaz lo advierte de forma permanente. Un pronóstico de desborde fluvial real requiere modelamiento hidrológico-hidráulico (cuenca aportante, curva número, hidrograma e hidráulica 1D/2D tipo HEC-RAS) más aforos hidrométricos de **SENAMHI**. Nuestro semáforo es un **índice heurístico preventivo** que cruza lluvia pronosticada a `24 h` + saturación antecedente de `72 h` (Open-Meteo) con la vulnerabilidad por distancia al cauce del colegio.

**14. ¿Cómo consultan el clima de los 127 distritos sin saturar ni ser bloqueados por Open-Meteo?**  
Auditamos las cabeceras `x-ratelimit-*` de Open-Meteo: su cuota gratuita es de `600` créditos por minuto (1 coordenada = 1 crédito). En el Route Handler `/api/weather` agrupamos los centroides de los `127` distritos en **4 lotes de 32 coordenadas** y cacheamos la respuesta **30 minutos** en el servidor (`s-maxage=1800`), consumiendo apenas `127` créditos cada media hora independientemente de cuántos usuarios abran la web.

**15. ¿Qué muestra la aplicación si se cae Open-Meteo o se corta el internet en pleno temporal?**  
Por la Regla de Oro #5 (seguridad de vida), `classifyWeatherAlert(null, ...)` devuelve siempre `'sin_datos'`. La tarjeta muestra **"Sin datos meteorológicos — Por seguridad no se asume condición normal; verifique avisos SENAMHI/COER"**. Jamás muestra verde ni *"Normal"* por defecto.

**16. ¿Por qué el número de menores expuestos (`4,522`) no cambia por colegio al mover el slider de 100 a 500 m?**  
Porque en la auditoría de datos comprobamos que la columna de matrícula `capacity_p` del shapefile educativo tiene **`100%` de valores nulos** en los `7,134` registros, mientras que `4,522` proviene del agregado provincial `RP100_U15` de HeiGIT (`caj_flood_adm2.csv`). Inventar o prorratear alumnos ficticios por colegio sería falsear datos oficiales; por ello actualizamos dinámicamente colegios afectados, jardines Iniciales y ranking distrital, manteniendo `4,522` etiquetado con precisión como referente regional RP100.

---

### Bloque D — Arquitectura de Software, Calidad y Gestión del Proyecto

**17. ¿Por qué eligieron Next.js + MapLibre GL JS + Turf modular en vez de ArcGIS Online o Mapbox?**  
Por tres razones de ingeniería y gestión de proyectos: (1) **Presupuesto \$0 sostenible** sin licencias comerciales ni tarjetas de crédito para MapLibre GL + CARTO/Esri/AWS Terrarium; (2) **Control algorítmico total** en TypeScript estricto con pruebas unitarias deterministas (`Vitest`) y E2E (`Playwright`); y (3) **Rendimiento ligero** importando solo submódulos `@turf/distance`, `@turf/bbox` y `@turf/line-intersect` en vez del paquete monolítico.

**18. ¿Cómo generaron la ficha de evacuación A4 con código QR sin instalar pesadas librerías de PDF como `jspdf` o `puppeteer`?**  
Mediante hojas de estilo nativas `@media print` y `@page { size: A4 portrait; margin: 12mm; }` (`ADR-004`). Al pulsar *"Imprimir ficha A4"*, las clases `.no-print` ocultan el mapa WebGL y el HUD oscuro, dejando visible únicamente el componente `<EvacuationSheet />` en alto contraste blanco/negro con un `<QRCodeSVG />` vectorial que abre directamente las indicaciones peatonales en Google Maps.

**19. Los reportes ciudadanos se guardan hoy en `localStorage`. ¿Cómo escalaría esto para que la UGEL o el COER Cajamarca vea los reportes de todos los directores en tiempo real?**  
Diseñamos la persistencia detrás de la interfaz `ReportRepository` (`list`, `create`, `remove`, `clearAll`) con validación Zod estricta. Para pasar a producción multiusuario en la entrega final basta implementar `SupabaseReportRepository` sobre una tabla PostGIS con autenticación institucional de directores, sin tocar un solo componente React de la interfaz.

**20. ¿Qué pruebas reales respaldan que este prototipo es confiable y accesible en celulares de docentes rurales?**  
Contamos con **48 verificaciones automatizadas reales** documentadas en `docs/INFORME_PRUEBAS.md`: `9` pruebas espaciales en `pytest`, `27` pruebas unitarias en `Vitest` (10 suites), `12` ejecuciones E2E en `Playwright` (6 escenarios × 2 proyectos: escritorio y móvil `360 × 780 px`, incluyendo pruebas con APIs caídas; la integración en vivo se omite en móvil por rate-limit de FOSSGIS), `0` vulnerabilidades en `npm audit`, y una medición real en **Lighthouse móvil** de **Performance `83/100`** y **Accesibilidad `96/100`**.
