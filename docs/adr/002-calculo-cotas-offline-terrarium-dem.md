# ADR-002: Muestreo Offline de Elevación desde Teselas AWS Terrarium DEM Cacheadas

- **Estado:** Aceptado (2026-12-12)
- **Contexto:** `C:\SIG_Cajamarca_Riesgo` no contiene un DEM ráster local (`*.tif`/`*.img`), y debemos precalcular `cota_m` para `7,134` colegios + `~982` zonas Overpass (`~8,116` puntos). La auditoría en vivo demostró que `api.open-meteo.com/v1/elevation` cobra `1.0` crédito por coordenada sobre un límite de `600 créditos/minuto` (`HTTP 429` si se consulta masivamente sin pausas largas).
- **Opciones:**
  1. **Descarga y caché en disco de las teselas PNG AWS Terrarium DEM (`z=12`, ~38 m/píxel)** que cubren Cajamarca (`elevation = (R*256 + G + B/256) - 32768`), validando precisión contra un lote testigo de Open-Meteo Elevation en `pytest`.
  2. **Consulta por lotes a Open-Meteo Elevation con *throttling* de ~16 minutos** y caché JSON.
- **Decisión:** Elegimos **Opción 1 (Muestreo offline sobre teselas AWS Terrarium `z=12` cacheadas en `scripts/.cache/terrarium/`)**, con validación cruzada contra Open-Meteo Elevation.
- **Motivo:** Es determinista, tarda `< 15 s`, no sufre bloqueos `HTTP 429`, cuesta `$0` y utiliza exactamente la misma fuente DEM (`terrarium`) que renderiza el relieve 3D en MapLibre GL JS, evitando discrepancias entre la cota numérica y el terreno 3D visual.
