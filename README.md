# GeoAlerta Escolar Cajamarca

**Sistema WebGIS Operativo de Alerta Temprana Hidrometeorológica, Simulación de Crecida Fluvial y Evacuación Segura para Locales Educativos de la Región Cajamarca (Perú).**

Proyecto integrador de **Sistemas de Información Geográfica (SIG)** y **Gestión de Proyectos II** — Escuela Académico Profesional de Ingeniería de Sistemas, Universidad Nacional de Cajamarca (UNC).

---

## Cifras Base Reconciliadas (100% verificadas con el diagnóstico SIG)

| Indicador territorial / educativo | Valor exacto | Fuente auditada |
| :--- | :---: | :--- |
| Locales educativos monitoreados (MINEDU / OSM) | **7,134** | `02_UTM17S/caj_iiee_utm17s.shp` |
| Red hidrográfica regional (`471` ríos + `4,218` quebradas) | **4,689** | `02_UTM17S/caj_rios_proj.shp` |
| Colegios críticos en faja fluvial (`≤ 250 m` del cauce) | **1,426** | `03_Resultados/caj_iiee_crit250.shp` |
| Colegios en riesgo **Muy Alto** (`≤ 100 m` del cauce) | **470** | `dist_rio_m ≤ 100` (`sjoin_nearest` UTM 17S) |
| Colegios de **Nivel Inicial** en riesgo Muy Alto (`≤ 100 m`) | **158** | `amenity == 'kindergarten'` y `≤ 100 m` |
| Distritos evaluados (13 provincias) | **127** | `03_Resultados/caj_dist_riesgo.shp` |
| Menores (`< 15 años`) expuestos en periodo de retorno RP100 | **4,522** | `01_Raw/caj_flood_adm2.csv` (`HeiGIT RP100_U15`) |

---

## Capturas de la Aplicación

| Vista regional (simulador de crecida y KPIs reconciliados) | Ruta de evacuación hacia zona segura |
| :---: | :---: |
| ![Mapa regional con simulador de crecida](docs/img/01-mapa-regional.png) | ![Ruta de evacuación peatonal y ficha del colegio](docs/img/02-mapa-ruta-evacuacion.png) |

| Vista 3D satelital (Esri + AWS Terrarium DEM) | Ficha A4 imprimible con QR y teléfonos verificados |
| :---: | :---: |
| ![Vista 3D satelital](docs/img/03-mapa-3d-satelite.png) | ![Ficha A4 imprimible de evacuación](docs/img/04-ficha-a4.png) |

<p align="center">
  <img src="docs/img/05-movil-360.png" alt="Vista móvil 360 px con ficha operativa del colegio" width="260" />
</p>

---

## Instalación y Arranque Rápido (5 comandos)

Requisitos previos: **Node.js ≥ 24** y **npm ≥ 11** (las capas GeoJSON optimizadas ya vienen precalculadas en `public/data/`).

```powershell
git clone <URL_DEL_REPOSITORIO> geoalerta-escolar-cajamarca
cd geoalerta-escolar-cajamarca
npm install
Copy-Item .env.example .env.local
npm run build; npm run start
```

Abre `http://localhost:3000` en el navegador. *(En desarrollo interactivo puedes usar `npm run dev` en el paso 5).*

---

## Scripts Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Levanta el servidor de desarrollo Next.js 16 (Turbopack) en `http://localhost:3000`. |
| `npm run build` | Genera el build optimizado de producción. |
| `npm run start` | Sirve el build de producción localmente (ideal para Plan B sin internet). |
| `npm run lint` | Ejecuta ESLint 10 sobre `src/` y `e2e/`. |
| `npm run typecheck` | Verifica tipado estricto TypeScript 6 (`strict: true`, cero `any`). |
| `npm run test` | Ejecuta las 10 suites / 27 pruebas unitarias en Vitest. |
| `npm run test:e2e` | Ejecuta los 6 escenarios E2E de Playwright en 2 proyectos (`desktop-chromium` + `mobile-360`, 12 ejecuciones; la integración en vivo se omite en móvil por rate-limit de FOSSGIS). |
| `npm run format:check` | Verifica formato con Prettier en `src/`, `e2e/` y `playwright.config.ts`. |
| `.\iniciar-demo-local.ps1` | Lanzador de respaldo (Plan B de aula) en un clic sobre `http://localhost:3000`. |

### Re-ejecución opcional del Pipeline SIG Offline (Python 3.11+)

Solo necesario si se actualizan los shapefiles fuente en `C:\SIG_Cajamarca_Riesgo` (leídos en modo estrictamente solo lectura):

```powershell
python -m venv .venv
.\.venv\Scripts\pip install -r scripts\requirements.txt
.\.venv\Scripts\python scripts\prepare_geojson.py
.\.venv\Scripts\pytest -v
```

---

## Variables de Entorno (`.env.local`)

Ninguna clave viaja jamás al navegador; todas las integraciones externas pasan por Route Handlers de servidor (`/api/route`, `/api/weather`).

| Variable | Obligatoria | Descripción |
| :--- | :---: | :--- |
| `ORS_API_KEY` | **No** (Opcional, \$0) | Clave gratuita de HeiGIT OpenRouteService (`api.heigit.org`). Si se omite, el sistema usa automáticamente **FOSSGIS OpenStreetMap (`routed-foot`)** sin clave + caché pre-verificada + fallback transparente a ruta referencial. |

---

## Estructura del Proyecto

```text
geoalerta-escolar-cajamarca/
├── .github/workflows/ci.yml       # Integración continua (install, lint, typecheck, test, build)
├── docs/                          # Documentación de ingeniería y defensa académica
│   ├── adr/                       # Architecture Decision Records (ADR 001 a 004)
│   ├── AUDITORIA.md               # Fase 0: inventario SIG y pruebas reales de APIs
│   ├── DICCIONARIO_DATOS.md       # Esquema, CRS y nulos de todas las capas fuente
│   ├── REQUISITOS.md              # Fase 1: historias de usuario y criterios AC1–AC6
│   ├── ARQUITECTURA.md            # Fase 2: diagrama Mermaid, flujo offline/online y UI
│   ├── PLAN.md                    # Plan consolidado Fases 1–2 y matriz de riesgos
│   ├── SUPUESTOS.md               # Supuestos explícitos (SUP-01..SUP-07) y cómo revertirlos
│   ├── INFORME_PRUEBAS.md         # Fase 5: resultados reales Vitest, pytest, Playwright y Lighthouse
│   ├── GUION_DEMO.md              # Fase 6: guion cronometrado de 5 min + 6 colegios + Plan B
│   └── PREGUNTAS_PROFESOR.md      # Fase 6: 20 preguntas técnicas de jurado con respuestas honestas
├── e2e/geoalerta.spec.ts          # Suite E2E Playwright (escritorio, móvil 360 px y fallos)
├── public/data/                   # Capas GeoJSON WGS 84 optimizadas (12.67 MB <= 15 MB) + demo_routes.json
├── scripts/                       # Pipeline SIG Python offline + suite pytest
└── src/
    ├── app/                       # Next.js App Router + Route Handlers (/api/route, /api/weather)
    ├── components/                # HUD, MapCanvas 2D/3D, ControlSidebar, SchoolInspector, EvacuationSheet A4, Modales
    ├── config/                    # Constantes verificadas, umbrales heurísticos y estilos MapLibre
    ├── repositories/              # Interfaz ReportRepository + adaptador localStorage (listo para Supabase)
    ├── services/                  # Motores puros con inyección de dependencias (evacuación, ruteo, clima, simulador)
    ├── types/                     # Contratos TypeScript estrictos
    └── utils/                     # Generador de enlaces Google Maps peatonal para QR
```

---

## Despliegue en Vercel (\$0 — Plan Hobby)

El proyecto compila de forma nativa para Vercel sin configuración adicional:

```powershell
npx vercel login
npx vercel --prod
```

Si falla el internet del aula el día de la exposición, ejecuta `.\iniciar-demo-local.ps1`: las 5 capas vectoriales SIG y las rutas peatonales FOSSGIS de los colegios emblemáticos (`public/data/demo_routes.json`) funcionan **100% en local**.

---

## Licencia

Distribuido bajo licencia [MIT](LICENSE) © 2026 JakMolina.
