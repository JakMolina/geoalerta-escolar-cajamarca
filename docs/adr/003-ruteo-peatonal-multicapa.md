# ADR-003: Estrategia Multicapa de Ruteo Peatonal y Degradación Segura

- **Estado:** Aceptado (2026-12-12)
- **Contexto:** La Fase 0 probó empíricamente que: (a) `router.project-osrm.org` ignora el perfil `foot` y rutea en automóvil (`749.8 m` vs `431.0 m` por escalinatas reales); (b) `api.openrouteservice.org` devuelve `HTTP 410 Gone` desde el `2026-11-24`, habiendo migrado a `api.heigit.org/openrouteservice`; y (c) `routing.openstreetmap.de/routed-foot` (FOSSGIS) calcula rutas peatonales reales sin API key exigiendo `User-Agent` explícito.
- **Decisión:** Centralizar el ruteo en un Next.js Route Handler (`GET /api/route`) con la cadena:
  1. **HeiGIT OpenRouteService** (`https://api.heigit.org/openrouteservice/v2/directions/foot-walking`) **solo si** `ORS_API_KEY` está definida en `.env.local` (la clave nunca sale al navegador).
  2. **FOSSGIS OSRM Foot** (`https://routing.openstreetmap.de/routed-foot/route/v1/foot/...`) con `User-Agent` institucional y timeout de `6 s`, descartando rodeos `> 3×` la distancia recta.
  3. **Fallback geométrico transparente (`provider: 'straight'`):** línea recta etiquetada obligatoriamente en la UI como `"Ruta referencial (zona sin red vial mapeada)"` (Regla de Oro #5).
