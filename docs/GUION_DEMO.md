# Guion de Demostración en Vivo (5 Minutos) — GeoAlerta Escolar Cajamarca

**Objetivo de la exposición (Miércoles 16-dic-2026):** Demostrar cómo el diagnóstico estático en PDF de exposición fluvial de locales educativos se transformó en una **plataforma WebGIS operativa de alerta temprana, simulación instantánea y evacuación peatonal segura** a presupuesto **\$0** y con rigor cartográfico.

---

## Preparación 5 Minutos Antes de Exponer

1. Tener abierta la URL pública en Vercel (o `http://localhost:3000` levantado con `.\iniciar-demo-local.ps1`).
2. Tener el celular de un integrante con lector de cámara listo para escanear en vivo el **código QR** de la ficha A4 en pantalla.
3. Verificar zoom del navegador al `100%` en pantalla completa (`F11`).

---

## Cronograma Minuto a Minuto (5:00 min totales)

### Bloque 1 (`0:00 – 0:45`) · Del Mapa PDF al Centro de Comando 3D
- **Acción en pantalla:**
  1. Señalar la barra superior (HUD) mostrando las **7 cifras exactas reconciliadas con el estudio SIG**: `7,134` colegios MINEDU, `4,689` ríos/quebradas, `1,426` críticos (`≤250 m`), `470` en riesgo Muy Alto (`≤100 m`), `158` de Nivel Inicial, `127` distritos y `4,522` menores expuestos en RP100.
  2. Cambiar mapa base de **Oscuro** → **Satélite** → **Topo** y activar el botón **`3D`** para inclinar el relieve andino con el DEM AWS Terrarium. Señalar escala métrica, norte, leyenda y coordenadas WGS 84 vivas del cursor.
- **Mensaje clave:** *"Ningún número está escrito a mano ni simulado: toda la cartografía proviene de nuestro geoprocesamiento en UTM Zona 17S reproyectado a WGS 84 en 12.67 MB."*

### Bloque 2 (`0:45 – 1:35`) · Simulador de Crecida Fluvial en Tiempo Real (`< 300 ms`)
- **Acción en pantalla:**
  1. En el panel izquierdo (**Simulador & Búsqueda SIG**), mover el control de faja de **`250 m`** (`1,426` colegios) → **`100 m`** (`470` colegios, `158` Inicial) → **`500 m`** (`2,807` colegios).
  2. Hacer clic en un distrito del **Ranking distrital dinámico** o en los chips rápidos (**Jaén**, **Chilete**, **Llacanora**).
- **Mensaje clave:** *"Precalculamos las distancias métricas al cauce en Python offline, por lo que el navegador recalcula el impacto sobre los 7,134 locales en ~15 milisegundos sin bloquear la interfaz."*

### Bloque 3 (`1:35 – 3:15`) · Núcleo Operativo: Motor de Evacuación Segura (3 Reglas + Cruce Fluvial)
Usar los **accesos rápidos del panel derecho** (o el buscador) para mostrar **3 de los 6 casos reales verificados**:

1. **Caso Urbano Óptimo — *I.E. Gral. de División Rafael Hoyos Rubio* (`node/5577370448`, Cajamarca):**
   - Está a solo **`11.66 m` del cauce** (`2,672.5 m s.n.m.`, Riesgo Muy Alto).
   - Pulsar **"Calcular ruta de evacuación"**: en `< 2 s` asigna `Parque (438333066)` en la **misma margen sin cruzar el río**, a `265.05 m` del cauce (`≥ 250 m`), ganando **`+10 m` de altura** (`≥ +5 m`), ruta peatonal real FOSSGIS de `1,191 m` (**`20 min`** a `3.5 km/h`).
2. **Caso Nivel Inicial con Alerta de Puente — *I.E. Inicial San Pedro* (`node/5577335745`, Cajamarca):**
   - Jardín de niños a **`12.99 m` del cauce**. El motor ajusta la velocidad grupal a **`2.5 km/h` (Inicial)** y detecta mediante intersección topológica (`@turf/line-intersect`) que todos los candidatos cercanos cruzan la quebrada: emite **Aviso Crítico de Cruce de Cauce** exigiendo validar puente peatonal seguro (`797 m`, `19 min`, `+21 m` hacia *I.E.I. Juguetones*).
3. **Caso de Honestidad Técnica Rural — *I.E. No. 82589* (`Contumazá`) o *Caserío Altoandino* (`node/12324153848`):**
   - En *Contumazá* (`79.61 m` del cauce), ante ausencia de senderos OSM mapeados, el motor rechaza artefactos de snapping y rotula honestamente **"Ruta referencial (zona sin red vial mapeada)"** (`2,320 m`, `+622 m`). En `node/12324153848` (`3,406 m s.n.m.`), informa **"Sin zona segura registrada en ≤ 3 km"** sin inventar puntos falsos.

### Bloque 4 (`3:15 – 4:15`) · Semáforo Hidrometeorológico y Ficha A4 con QR
- **Acción en pantalla:**
  1. Señalar la tarjeta **Clima · Cajamarca** (Open-Meteo: lluvia acumulada `72 h` de saturación de suelo + pronóstico `24 h` / `48 h` + exposición del colegio). Explicar que si falla internet muestra **"Sin datos meteorológicos"**, jamás *"Normal"*.
  2. Pulsar **"Imprimir ficha A4"**: se abre la vista previa A4 limpia (1 sola página) con diagnóstico, punto seguro, protocolo de 5 pasos, teléfonos verificados de Cajamarca (**INDECI `115`**, **COER `(076) 600040`**, **Bomberos `116 / (076) 363333`**, **UGEL `(076) 283294`**) y **escanear en vivo el código QR** con el celular para abrir la ruta peatonal en Google Maps.

### Bloque 5 (`4:15 – 5:00`) · Reporte Ciudadano y Honestidad Técnica
- **Acción en pantalla:**
  1. Pulsar **"Reportar"**, elegir *"Puente o pasarela colapsada"* → gravedad *"Crítica"* → clic en el mapa → guardar y mostrar el punto en la capa de reportes.
  2. Abrir **"Alcance y limitaciones"** para cerrar destacando la madurez de ingeniería del equipo (índice heurístico vs. HEC-RAS/SENAMHI, resolución DEM ~30–90 m y vacíos viales rurales OSM).

---

## Catálogo Completo de 6 Colegios Emblemáticos Pre-Verificados (Caché Offline Activo)

| Caso | Código / ID | Institución Educativa | Distrito (Provincia) | Nivel | Dist. río | Cota | Destino Seguro Asignado | Ganancia / Ruta / Tiempo | Estado motor |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: | :--- |
| **1** | `node/5577370448` | I.E. Gral. División Rafael Hoyos Rubio | Cajamarca (Cajamarca) | Primaria | `11.66 m` | `2,672.5 m` | Parque (`438333066`) (`265.1 m` río) | `+10 m` · `1,191 m` · `20 min` | `ok` (FOSSGIS) |
| **2** | `node/5577335745` | I.E. Inicial San Pedro | Cajamarca (Cajamarca) | Inicial | `12.99 m` | `2,765.4 m` | I.E.I. Juguetones (`541.5 m` río) | `+21 m` · `797 m` · `19 min` | `only_with_river_crossing` (FOSSGIS) |
| **3** | `node/5576708131` | I.E. No. 16558 | Jaén (Jaén) | Primaria | `14.42 m` | `1,804.3 m` | I.E. No. 16060 (`631.2 m` río) | `+208 m` · `4,464 m` · `77 min` | `ok` (FOSSGIS) |
| **4** | `node/5583052171` | I.E. No. 82589 | Contumazá (Contumazá) | Primaria | `79.61 m` | `2,135.8 m` | I.E. No. 821360 (`2,196.6 m` río) | `+622 m` · `2,320 m` · `40 min` | `ok` (Ruta referencial `straight`) |
| **5** | `node/5582786903` | I.E. No. 821435 | Los Baños del Inca (Cajamarca) | Primaria | `15.07 m` | `3,032.5 m` | I.E. 82135 Mariano Melgar (`649.2 m` río) | `+75 m` · `2,476 m` · `42 min` | `ok` (FOSSGIS) |
| **6** | `node/12324153848` | Local rural (`node/12324153848`) | Cajamarca altoandino | Primaria | `10.74 m` | `3,406.0 m` | *Ninguno en ≤ 3 km con +5 m y ≥250 m* | Protocolo de ladera en misma margen | `no_candidates` |

---

## Plan B si Falla el Internet del Aula el Miércoles

1. Ejecutar en PowerShell:
   ```powershell
   cd C:\Proyectos\geoalerta-escolar-cajamarca
   .\iniciar-demo-local.ps1
   ```
2. Qué sigue funcionando **100% sin conexión a internet**:
   - Las 5 capas vectoriales SIG completas (`distritos`, `fajas`, `rios`, `colegios`, `zonas_seguras`) desde `public/data/`.
   - Un aviso limpio en pantalla indica: *"Teselas base externas con conexión limitada — capas vectoriales SIG locales activas"*.
   - El simulador de crecida `100 / 250 / 500 m`, buscador, filtros y ranking distrital.
   - **Las rutas peatonales exactas de FOSSGIS de los colegios emblemáticos**, servidas instantáneamente desde `public/data/demo_routes.json` por `/api/route`.
   - El semáforo climático muestra correctamente **"Sin datos meteorológicos"** (demostrando en vivo el criterio `AC3` de seguridad de vida).
   - La impresión A4 (`Ctrl + P`) con su código QR vectorial SVG y el registro de reportes ciudadanos en `localStorage`.
