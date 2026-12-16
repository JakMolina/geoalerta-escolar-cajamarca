# Plan de Cierre Profesional (100% Seguridad de Vida y Producción) — Equipo de 5 Integrantes

**Proyecto:** GeoAlerta Escolar Cajamarca  
**Objetivo de esta etapa:** Llevar el MVP validado a un **sistema de grado institucional para seguridad de vida**, cerrando brechas reales de seguridad física en rutas, ciberseguridad, persistencia multiusuario, calibración hidrometeorológica por piso altitudinal y operación rural sin cobertura celular (PWA), trabajando **en paralelo en 5 ramas Git sin conflictos de archivos**.

---

## 1. Diagnóstico Honesto: ¿Qué falta hoy para que sea 100% confiable para salvar vidas?

| # | Brecha actual en el prototipo | Riesgo real en una emergencia | Solución definitiva a implementar |
| :---: | :--- | :--- | :--- |
| **1** | La ruta solo valida si *cruza* el eje del río, no si camina paralela pegada a la orilla ni si pasa por un puente reportado como caído. | Una ruta podría guiar a escolares 300 m paralelos al cauce dentro de la faja de 50 m o hacia una vía recién bloqueada. | **Validador de Corredor Seguro:** penalizar tramos intermedios `< 100 m` del cauce, bloquear vados inundables (`ford=yes`) y desviar rutas a `< 80 m` de reportes críticos activos. |
| **2** | Los reportes ciudadanos viven solo en `localStorage` del navegador local y no caducan. | Si un docente reporta un puente colapsado, nadie más lo ve; o un reporte viejo confunde meses después. | **Backend Multiusuario (`Supabase`):** tabla `citizen_reports` con RLS, Route Handler `/api/reports`, expiración automática (`TTL 24 h`) y etiqueta *"No verificado / Verificado COER"*. |
| **3** | Faltan cabeceras HTTP de seguridad (CSP), *rate-limiting* por IP y geocerca estricta en `/api/route`. | Un bot podría saturar `/api/route` y provocar que FOSSGIS u Open-Meteo bloqueen la IP del proyecto en plena lluvia. | **Hardening & Ciberseguridad:** `Content-Security-Policy`, `X-Frame-Options`, *rate-limiter* por IP (`30 req/min`) y geocerca estricta al bbox de Cajamarca. |
| **4** | El semáforo usa un solo umbral plano (`25 mm/24h`) para toda la región y si cae el 4G rural no recarga la web en el celular. | `25 mm` en selva alta (Jaén/San Ignacio) es lluvia frecuente, pero en quebrada seca (Chilete) genera huayco; además las zonas rurales pierden señal en tormenta. | **Calibración Altitudinal + PWA Offline:** diferenciar umbrales por piso altitudinal (`<1,200 m` yunga/selva, `1,200–2,800 m` quechua, `>2,800 m` jalca) + Service Worker offline. |
| **5** | La ficha A4 imprime solo el teléfono de **UGEL Cajamarca**, incluso para colegios de Jaén, Chota o San Ignacio. | En emergencia un director de San Ignacio o Cutervo llamaría a una UGEL fuera de su jurisdicción. | **Directorio Oficial de las 13 UGELs + Sello de Validación en Campo + Despliegue HTTPS en Vercel y CI protegido.** |

---

## 2. Regla de Oro Anti-Conflictos en Git (Cero archivos compartidos)

Cada integrante trabaja **únicamente en los archivos asignados a su rama**. Nadie edita `CommandCenterApp.tsx` ni `layout.tsx` en las ramas secundarias; el líder (Integrante 1) conecta los módulos en `master` al aprobar los Pull Requests.

### Flujo Git obligatorio para los 5 integrantes

```powershell
# 1. Actualizar master antes de empezar
git checkout master
git pull origin master

# 2. Crear su rama asignada (ejemplo Integrante 2)
git checkout -b feat/safe-corridor-routing

# 3. Antes de hacer push: TODOS estos comandos deben pasar en 0 errores
npm run lint
npm run typecheck
npm run test
npm run build

# 4. Subir su rama y abrir Pull Request hacia master (NUNCA push directo a master)
git push -u origin feat/safe-corridor-routing
```

---

## 3. Asignación Detallada de Tareas por Integrante y Rama

---

### INTEGRANTE 1 — Jak Steve (Tech Lead, DevOps/Vercel, Gobernanza Git y Directorio 13 UGELs)
* **Rama:** `feat/lead-vercel-ugel-directory`
* **Archivos exclusivos:**
  * `src/config/ugelDirectory.ts` *(nuevo)*
  * `src/components/print/EvacuationSheet.tsx`
  * `src/components/print/__tests__/EvacuationSheet.test.tsx`
  * `.github/workflows/ci.yml`
* **Tareas exactas:**
  1. **Repositorio GitHub y Protección de `master`:** crear el repositorio remoto, subir `master`, y activar *Branch Protection Rule* exigiendo Pull Request + workflow `CI` en verde antes de fusionar.
  2. **Directorio verificado de las 13 UGELs de Cajamarca (`ugelDirectory.ts`):** mapear por `adm2_pcode` (`Cajamarca`, `Cajabamba`, `Celendín`, `Chota`, `Contumazá`, `Cutervo`, `Hualgayoc-Bambamarca`, `Jaén`, `San Ignacio`, `San Marcos`, `San Miguel`, `San Pablo`, `Santa Cruz`) el teléfono/dirección verificada de su UGEL provincial correspondiente para que la **Ficha A4 (`EvacuationSheet.tsx`)** imprima automáticamente la UGEL exacta del colegio + aviso obligatorio: *"Esta ruta debe ser validada físicamente en simulacro por la Comisión de Gestión del Riesgo de Desastres (GRD) de la I.E. e INDECI municipal"*.
  3. **CI End-to-End y Despliegue en Vercel:** configurar el proyecto en **Vercel** (plan gratuito HTTPS), cargar variables de entorno (`ORS_API_KEY` opcional y variables de Supabase del Integrante 4), y realizar la integración final de las 4 ramas de los compañeros.
* **Criterio de terminado:** URL pública HTTPS activa en Vercel + ficha A4 mostrando la UGEL correcta según la provincia del colegio + tests de `EvacuationSheet` en verde.

---

### INTEGRANTE 2 — Jose Seguridad Física de Ruta (Corredor Ribereño y Bloqueo por Incidentes)
* **Rama:** `feat/safe-corridor-routing`
* **Archivos exclusivos:**
  * `src/services/routeSafetyValidator.ts` *(nuevo)*
  * `src/services/evacuationEngine.ts`
  * `src/services/__tests__/routeSafetyValidator.test.ts` *(nuevo)*
  * `src/services/__tests__/evacuationEngine.test.ts`
* **Tareas exactas:**
  1. **Muestreo de exposición intermedia de ruta (`routeSafetyValidator.ts`):** usando paquetes modulares de Turf (`@turf/along`, `@turf/length`, `@turf/distance`), muestrear puntos cada `50 m` a lo largo de la polilínea de evacuación:
     * Si algún tramo intermedio se acerca a `< 30 m` de un río principal (`waterway === 'river'`) cuando el colegio estaba más lejos, marcar `nearRiverBankWarning: true` y preferir otro candidato que ascienda alejándose del cauce desde el inicio.
  2. **Desvío automático ante reportes críticos en campo:** recibir `activeReports?: readonly CitizenReport[]` como parámetro opcional en `planEvacuation(...)`. Si una ruta pasa a `< 80 m` de un reporte con `type === 'puente_colapsado'` o `type === 'via_bloqueada'`, descartar esa ruta (o marcarla bloqueada si es la única) y elegir automáticamente la siguiente zona segura alternativa.
  3. **Pruebas unitarias exhaustivas:** cubrir en Vitest un caso de ruta paralela a la ribera y un caso de puente bloqueado por reporte ciudadano que redirige al candidato `#2`.
* **Criterio de terminado:** `npm run test` pasa al 100% sin romper la firma actual de `planEvacuation` (parámetro `activeReports` opcional por retrocompatibilidad).

---

### INTEGRANTE 3 — Nikoll Ciberseguridad, Cabeceras HTTP (CSP), Rate-Limiting y Geocerca de API
* **Rama:** `feat/security-hardening-ratelimit`
* **Archivos exclusivos:**
  * `next.config.ts`
  * `src/lib/rateLimiter.ts` *(nuevo)*
  * `src/lib/__tests__/rateLimiter.test.ts` *(nuevo)*
  * `src/app/api/route/route.ts`
* **Tareas exactas:**
  1. **Cabeceras de seguridad en `next.config.ts` (`headers()`):**
     * `X-Content-Type-Options: nosniff`
     * `X-Frame-Options: DENY`
     * `Referrer-Policy: strict-origin-when-cross-origin`
     * `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`
     * `Content-Security-Policy` permitiendo estrictamente `self`, `blob:` (workers de MapLibre GL), `data:`, y los dominios cartográficos reales (`*.cartocdn.com`, `services.arcgisonline.com`, `s3.amazonaws.com` para Terrarium DEM).
  2. **Rate-Limiter por IP (`src/lib/rateLimiter.ts`):** algoritmo *sliding window / token bucket* en memoria sin dependencias pagadas (`máx. 30 solicitudes / minuto` por IP en `/api/route`), devolviendo `HTTP 429 Too Many Requests` con cabecera `Retry-After` para proteger la cuota gratuita de FOSSGIS y HeiGIT ORS.
  3. ** Geocerca estricta a Cajamarca en `/api/route`:** restringir `QuerySchema` en `src/app/api/route/route.ts` exclusivamente al *bounding box* regional de Cajamarca (`fromLon, toLon ∈ [-79.7, -77.4]` y `fromLat, toLat ∈ [-7.9, -4.5]`) y distancia máxima origen-destino `≤ 10 km`, impidiendo que terceros usen la API como proxy abierto de ruteo para otros países.
* **Criterio de terminado:** tests unitarios de `rateLimiter`, `next build` limpio y Playwright E2E verificando que MapLibre y sus workers cargan sin bloqueos de CSP.

---

### INTEGRANTE 4 — Anderson Persistencia Multiusuario Segura (`Supabase`, Moderación y Expiración TTL)
* **Rama:** `feat/supabase-realtime-reports`
* **Archivos exclusivos:**
  * `supabase/migrations/001_citizen_reports.sql` *(nuevo)*
  * `src/repositories/supabaseReportRepository.ts` *(nuevo)*
  * `src/app/api/reports/route.ts` *(nuevo)*
  * `src/repositories/reportRepository.ts`
  * `src/repositories/__tests__/reportRepository.test.ts`
  * `.env.example`
* **Tareas exactas:**
  1. **Esquema SQL + Row-Level Security (`001_citizen_reports.sql`):** tabla gratuita en Supabase (`id uuid`, `type text`, `severity text`, `lat double precision`, `lon double precision`, `comment text`, `verified boolean default false`, `created_at timestamptz default now()`, `expires_at timestamptz default (now() + interval '24 hours')`) con `CHECK` de coordenadas en Cajamarca y política RLS de lectura pública solo de reportes vigentes (`expires_at > now()`).
  2. **Route Handler seguro `/api/reports` (`GET` y `POST`):** sanitización contra XSS/HTML en comentarios (rechazar etiquetas `<script>` o URLs de spam), límite de `5 reportes / hora` por IP y escritura hacia Supabase usando variables de servidor (`SUPABASE_URL`, `SUPABASE_ANON_KEY`), manteniendo **fallback automático a `LocalStorageReportRepository`** si las variables de entorno no están configuradas (para que el Plan B offline nunca falle).
  3. **Expiración TTL de 24 h también en `LocalStorageReportRepository`:** filtrar automáticamente reportes con más de `24 horas` de antigüedad para no mostrar alertas obsoletas en el mapa.
* **Criterio de terminado:** funciona en nube con Supabase free tier (\$0) y degrada limpiamente a `localStorage` en modo offline sin romper ningún test.

---

### INTEGRANTE 5 — Takeshi Calibración Hidrometeorológica Altitudinal (SENAMHI) y PWA Offline Rural
* **Rama:** `feat/pwa-offline-climate-calibration`
* **Archivos exclusivos:**
  * `src/config/thresholds.ts`
  * `src/services/weatherService.ts`
  * `src/services/__tests__/weatherService.test.ts`
  * `src/app/manifest.ts` *(nuevo)*
  * `public/sw.js` *(nuevo)*
  * `src/components/pwa/ServiceWorkerRegistrar.tsx` *(nuevo)*
* **Tareas exactas:**
  1. **Calibración de umbrales de lluvia por piso ecológico/altitudinal (`thresholds.ts` + `weatherService.ts`):**
     * En Cajamarca la susceptibilidad a crecidas súbitas varía según altitud (`cota_m` del colegio, parámetro opcional `cotaM?: number` en `classifyWeatherAlert`):
       * **Quebrada seca / Yunga occidental y valles medios (`< 2,400 m` en vertiente pacífica o laderas áridas / estándar andino `2,000–3,200 m`):** suelos de rápida escorrentía (`vigilancia: 10 mm`, `alerta: 22 mm`, `evacuar: 42 mm`).
       * **Selva alta húmeda (`Jaén / San Ignacio` con mayor tolerancia basal pluvial):** ajustar umbral de vigilancia para reducir falsos positivos en lloviznas tropicales normales sin bajar la guardia en tormentas intensas (`≥ 55 mm`).
       * Documentar en comentarios y constantes la referencia a niveles de aviso amarillo/naranja/rojo de **SENAMHI Perú**.
  2. **Modo PWA Instalable y Offline para Escuelas Rurales (`manifest.ts` + `public/sw.js`):**
     * Crear Web App Manifest oficial de Next.js (`src/app/manifest.ts`) para que los directores puedan instalar **"GeoAlerta Escolar"** en la pantalla de inicio de Android.
     * Implementar un Service Worker ligero (`public/sw.js`, sin librerías pesadas deprecadas) con estrategia:
       * **Cache-First** para `/data/*.geojson`, `/data/demo_routes.json` y `/maplibre-gl-worker.js` (para que los `7,134` colegios y `4,689` ríos abran en el celular aunque se caiga la antena 4G en plena tormenta).
       * **Network-First con timeout de 5 s** para `/api/weather` y `/api/route` (garantizando que nunca devuelva datos climáticos viejos haciéndolos pasar por actuales: si no hay red, responde estado `sin_datos` respetando la Regla de Oro #5).
* **Criterio de terminado:** tests unitarios de `weatherService` cubriendo pisos altitudinales + aplicación instalable como PWA y abriendo capas SIG en Chrome DevTools con modo *Offline* activado.

---

## 4. Orden Recomendado de Integración (Merge a `master`)

1. **Jak** sube `master` actual a GitHub y los 4 compañeros clonan y crean sus ramas.
2. **Merge 1:** `feat/security-hardening-ratelimit` (Integrante 3) → protege cabeceras y APIs.
3. **Merge 2:** `feat/safe-corridor-routing` (Integrante 2) → blindaje físico de rutas.
4. **Merge 3:** `feat/supabase-realtime-reports` (Integrante 4) → reportes compartidos con expiración 24 h.
5. **Merge 4:** `feat/pwa-offline-climate-calibration` (Integrante 5) → calibración altitudinal + PWA offline.
6. **Merge 5 (Cierre):** `feat/lead-vercel-ugel-directory` (Jak) → conecta `ServiceWorkerRegistrar`, `SupabaseReportRepository` y `activeReports` en `CommandCenterApp.tsx`, corre `npm run test && npm run test:e2e`, y publica en **Vercel (`--prod`)**.
