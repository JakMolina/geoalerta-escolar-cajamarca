# Informe de Pruebas y Calidad (Fase 5) — GeoAlerta Escolar Cajamarca

**Fecha de ejecución:** 2026-12-12  
**Entorno real verificado:** Windows PowerShell 5.1 · Node.js `v24.22.0` · npm `11.19.1` · Python `3.12.10` · Next.js `16.5.1` (Turbopack) · Vitest `5.1.2` · pytest `9.2.0` · Playwright `1.66.0` (Chromium `160.0.8195.19`) · Lighthouse `13.8.0`.

---

## 1. Resumen Ejecutivo de Puertas de Calidad

| Puerta de calidad | Herramienta / Comando | Meta exigida | Resultado real medido | Estado |
| :--- | :--- | :--- | :--- | :---: |
| Tipado estático estricto | `npm run typecheck` (`tsc --noEmit`) | 0 errores (`strict`, sin `any`) | **0 errores** | ✅ |
| Linter React 19 / Next 16 | `npm run lint` (`eslint src e2e`) | 0 errores / 0 warnings | **0 errores, 0 warnings** | ✅ |
| Formato de código | `npm run format:check` (`prettier`) | 100% conforme | **100% conforme** | ✅ |
| Pruebas unitarias | `npm run test` (`vitest run`) | Motor, clima, ruteo, KPIs, ficha, reportes | **10 archivos / 27 tests aprobados** | ✅ |
| Integridad de datos SIG | `.venv\Scripts\pytest -v` | CRS 4326, 0 vacíos, 0 nulos, KPIs, ≤15 MB | **9 / 9 tests aprobados (4.95 s)** | ✅ |
| E2E Escritorio + Móvil 360 px | `npm run test:e2e` (`playwright test`) | AC1–AC6 + fallos + APIs en vivo | **12 ejecuciones (6 escenarios × 2 proyectos): 11 aprobadas + 1 omitida intencionalmente en móvil** | ✅ |
| Build de producción | `npm run build` (`next build`) | Compilación limpia | **Exitoso (1.22 s compile + 2.1 s TS)** | ✅ |
| Lighthouse Móvil — Performance | `npx lighthouse@13.8.0` (`next start`) | **≥ 80** | **83 / 100** (`FCP 0.9 s`, `TBT 50 ms`, `CLS 0`) | ✅ |
| Lighthouse Móvil — Accesibilidad | `npx lighthouse@13.8.0` (`next start`) | **≥ 90** | **96 / 100** | ✅ |
| Seguridad de dependencias | `npm audit` | 0 vulnerabilidades altas/críticas | **0 vulnerabilidades totales** | ✅ |

---

## 2. Validación de Datos Espaciales (`pytest`)

Comando ejecutado: `.\.venv\Scripts\pytest.exe -v`

```text
platform win32 -- Python 3.12.10, pytest-9.2.0, pluggy-1.7.0
collected 9 items

scripts/tests/test_data.py::test_size_budget PASSED                                              [ 11%]
scripts/tests/test_data.py::test_crs_and_valid_geometries[distritos] PASSED                      [ 22%]
scripts/tests/test_data.py::test_crs_and_valid_geometries[colegios] PASSED                       [ 33%]
scripts/tests/test_data.py::test_crs_and_valid_geometries[rios] PASSED                           [ 44%]
scripts/tests/test_data.py::test_crs_and_valid_geometries[fajas] PASSED                          [ 55%]
scripts/tests/test_data.py::test_crs_and_valid_geometries[zonas_seguras] PASSED                  [ 66%]
scripts/tests/test_data.py::test_reconciled_context_kpis PASSED                                  [ 77%]
scripts/tests/test_data.py::test_precomputed_cota_and_dist_non_null PASSED                       [ 88%]
scripts/tests/test_data.py::test_terrarium_cota_cross_validation_against_open_meteo PASSED       [100%]

============================== 9 passed in 4.95s ==============================
```

- **Reconciliación 100% exacta verificada:** `7,134` colegios · `4,689` ríos/quebradas · `1,426` colegios críticos (`≤250 m`) · `470` riesgo Muy Alto (`≤100 m`) · `158` Inicial en Muy Alto · `127` distritos · `4,522` menores expuestos en RP100.
- **Presupuesto de peso:** `12.67 MB` totales (`≤ 15.00 MB`), mayor archivo individual `rios.geojson` con `3.70 MB` (`≤ 5.00 MB`).

---

## 3. Pruebas Unitarias y de Componentes (`Vitest`)

Comando ejecutado: `npm run test`

| Suite | N.° tests | Cobertura verificada |
| :--- | :---: | :--- |
| `src/config/__tests__/constants.test.ts` | 3 | KPIs base, 5 contactos oficiales verificados de Cajamarca y protocolo de 5 pasos. |
| `src/config/__tests__/mapStyles.test.ts` | 2 | Estilos MapLibre (Oscuro, Satélite, Topo), teselas Terrarium DEM y atribuciones. |
| `src/services/__tests__/evacuationEngine.test.ts` | 4 | Filtro de 3 reglas (`≥250 m`, `Δcota ≥ +5 m`, `≤3 km`), intersección con cauce (`lineIntersect` + `bbox`), elección en misma margen, alerta `only_with_river_crossing` y velocidades por nivel sin `NaN`. |
| `src/services/__tests__/routingService.test.ts` | 4 | Cascada HeiGIT ORS → FOSSGIS con `User-Agent` explícito → fallback geodésico `'straight'` y descarte de rodeos `> 3×`. |
| `src/services/__tests__/weatherService.test.ts` | 3 | Agregación horaria `72 h` / `24 h` / `48 h`, lotes de 32 distritos, clasificador heurístico y regla de seguridad (`null` → `'sin_datos'`, nunca `'normal'`). |
| `src/services/__tests__/floodSimulator.test.ts` | 3 | Conteo exacto sobre los 7,134 colegios reales (`470`/`158` a 100 m, `1,426` a 250 m, `2,807` a 500 m) en **~15 ms** (`< 300 ms`) y búsqueda sin tildes. |
| `src/components/print/__tests__/EvacuationSheet.test.tsx` | 2 | Renderizado A4 `@media print`, URL Google Maps `travelmode=walking`, SVG QR, teléfonos verificados y avisos críticos de ruta referencial / cruce fluvial. |
| `src/repositories/__tests__/reportRepository.test.ts` | 2 | Validación Zod de coordenadas dentro de Cajamarca, comentario `5..280` caracteres, alta/listado/borrado sobre `ReportRepository`. |
| `src/components/__tests__/LimitationsAndInspector.test.tsx` | 2 | Honestidad técnica visible (índice heurístico vs. modelo hidráulico, DEM ~30–90 m, vacíos viales OSM, RP100 4,522) y degradación `"Sin datos meteorológicos"`. |
| `src/utils/__tests__/esriTileProtocol.test.ts` | 2 | Protocolo de teselas satelitales Esri (overzoom z17 GPU + fallback a tesela padre) para eliminar huecos grises sin datos. |

*Total actualizado (2026-12-16): `10` suites / `27` pruebas unitarias aprobadas.*

---

## 4. Pruebas End-to-End y de Fallo (`Playwright`: Escritorio + Móvil `360 px`)

Comando ejecutado: `npm run test:e2e` (proyectos `desktop-chromium` `1366×820` y `mobile-360` `360×780` sobre `next start -p 3105`).

```text
Running 12 tests using 1 worker

  ok  1 [desktop-chromium] › AC5 & AC2: reconcilia KPIs oficiales en HUD y recalcula simulador 100/250/500 m en <300 ms (1.0s)
  ok  2 [desktop-chromium] › AC1 & AC4: calcula zona segura (3 reglas) en <=5 s y genera ficha imprimible A4 con QR (1.8s)
  ok  3 [desktop-chromium] › AC3 & Pruebas de fallo: API de clima caída, ruteo caído y colegio sin candidatos degradan con seguridad (1.2s)
  ok  4 [desktop-chromium] › Prueba de fallo: colegio sin candidatos en <=3 km informa explícitamente sin inventar zona segura (1.1s)
  ok  5 [desktop-chromium] › AC6, F6 & Regla #6: usabilidad sin scroll horizontal (incl. 360 px), reporte ciudadano y limitaciones (1.4s)
  ok  6 [desktop-chromium] › Integración en vivo (APIs reales Open-Meteo + FOSSGIS) sobre colegio crítico de Cajamarca (3.0s)
  ok  7 [mobile-360] › AC5 & AC2: reconcilia KPIs oficiales en HUD y recalcula simulador 100/250/500 m en <300 ms (1.6s)
  ok  8 [mobile-360] › AC1 & AC4: calcula zona segura (3 reglas) en <=5 s y genera ficha imprimible A4 con QR (2.7s)
  ok  9 [mobile-360] › AC3 & Pruebas de fallo: API de clima caída, ruteo caído y colegio sin candidatos degradan con seguridad (2.4s)
  ok 10 [mobile-360] › Prueba de fallo: colegio sin candidatos en <=3 km informa explícitamente sin inventar zona segura (2.1s)
  ok 11 [mobile-360] › AC6, F6 & Regla #6: usabilidad sin scroll horizontal (incl. 360 px), reporte ciudadano y limitaciones (1.6s)
  -  12 [mobile-360] › Integración en vivo (omitida intencionalmente en 2.° viewport para respetar rate-limit público de FOSSGIS)

  1 skipped
  11 passed (22.2s)
```

### Escenarios de fallo verificados (Regla de Oro #5 — Seguridad de vida)
1. **Open-Meteo / `/api/weather` caído (`HTTP 503`):** el inspector muestra `"Sin datos meteorológicos"` con icono de advertencia; jamás muestra `"Normal"`.
2. **Proveedor de ruteo / `/api/route` abortado o sin red:** el motor traza el vector geodésico hacia la zona segura validada y exhibe alerta explícita `"Ruta referencial (zona sin red vial mapeada)"`.
3. **Colegio aislado sin zonas seguras en `≤ 3 km`:** el inspector informa `"Sin zona segura registrada en ≤ 3 km"` con instrucción preventiva de ascenso a ladera estable en la misma margen, sin fabricar destinos inseguros.

---

## 5. Auditoría Real de Lighthouse Móvil

Comando ejecutado contra build de producción (`next start -p 3108`):
`npx lighthouse@13.8.0 http://127.0.0.1:3108 --only-categories=performance,accessibility --output=json`

- **Performance Móvil:** **`83 / 100`** *(requisito `≥ 80` cumplido)*
  - First Contentful Paint (`FCP`): **`0.9 s`**
  - Speed Index (`SI`): **`1.2 s`**
  - Total Blocking Time (`TBT`): **`50 ms`**
  - Cumulative Layout Shift (`CLS`): **`0`**
  - Largest Contentful Paint (`LCP`): **`4.8 s`** (carga inicial asíncrona de WebGL MapLibre + capas GeoJSON bajo estrangulamiento móvil simulado 4G de Lighthouse)
- **Accesibilidad Móvil:** **`96 / 100`** *(requisito `≥ 90` cumplido)*
  - Contraste AA superado al 100%, `<html lang="es">`, roles ARIA, `aria-live="polite"`, nombres accesibles en botones compactos móviles y navegación por teclado (`Escape`, `:focus-visible`).

---

## 6. Defectos Detectados Durante las Pruebas y Resueltos en Fase 5

1. **Guarda temprana con lista vacía de zonas seguras (`CommandCenterApp.tsx`):** `if (safeZoneList.length === 0) return;` impedía renderizar el estado `no_candidates` cuando el dataset de zonas seguras venía vacío. Se eliminó la guarda para delegar siempre en `planEvacuation`.
2. **Carga del Web Worker de MapLibre GL v6.22.0 en producción Turbopack (`MapCanvas.tsx`):** el worker relativo devolvía MIME `text/html` en `next start`. Se configuró `setWorkerUrl('/maplibre-gl-worker.js')` sincronizado automáticamente mediante `postinstall`, eliminando por completo el error de worker en consola.
3. **Solapamiento vertical del HUD sobre el acordeón lateral en `360 px` y `1366 px` (`CommandCenterApp.tsx` / `ControlSidebar.tsx`):** se reemplazaron desplazamientos fijos (`top-[84px]`, `md:top-16`) por un contenedor `flex-col` fluido sin solapamiento en ningún ancho de pantalla.
4. **Accesibilidad móvil en botón compacto `"Reportar"` (`TopHudBar.tsx`):** en `< 640 px` el texto se ocultaba dejando solo el ícono; se añadió `aria-label="Reportar incidencia en campo"` y se elevó el contraste de subtítulos secundarios a `text-slate-300`.
