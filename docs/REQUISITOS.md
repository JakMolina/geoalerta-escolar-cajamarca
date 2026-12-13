# Especificación de Requisitos (Fase 1) — GeoAlerta Escolar Cajamarca

> Nota: Este documento desglosa formalmente la sección de requisitos consolidada en [PLAN.md](file:///C:/Proyectos/geoalerta-escolar-cajamarca/docs/PLAN.md) para trazabilidad completa de entregables.

---

## 1. Historias de Usuario

| ID | Rol | Historia de usuario | Valor operativo |
| :--- | :--- | :--- | :--- |
| **HU-01** | Director(a) de I.E. | Como director de un local cercano a un río o quebrada, quiero identificar la zona segura elevada más cercana que no me obligue a cruzar el cauce, para evacuar a mis alumnos sin exponerlos a la corriente. | Evacuación física segura en misma margen. |
| **HU-02** | Docente de Nivel Inicial | Como docente de jardín (`Inicial`), quiero conocer el tiempo real de caminata considerando el paso asistido de niños pequeños (`2.5 km/h`) y descargar una ficha A4 con QR y teléfonos de emergencia, para pegarla en el aula y ejecutar simulacros. | Tiempos realistas para primera infancia y respaldo impreso sin red. |
| **HU-03** | Especialista UGEL / COER Cajamarca | Como analista de gestión del riesgo, quiero simular umbrales de faja fluvial (`100`, `250`, `500 m`) y consultar el semáforo de lluvia distrital junto al ranking de distritos críticos, para priorizar alertas preventivas y brigadas. | Priorización territorial instantánea (`< 300 ms`). |
| **HU-04** | Ciudadano / Brigada Escolar | Como miembro de la comunidad educativa, quiero reportar en el mapa puentes dañados, vías bloqueadas o ríos en crecida con GPS o clic cartográfico, para advertir peligros locales en tiempo real. | Inteligencia comunitaria georreferenciada. |
| **HU-05** | Docente Evaluador (SIG / GP II) | Como evaluador académico, quiero auditar que las cifras del sistema coincidan al 100% con el diagnóstico SIG validado y revisar explícitamente las limitaciones físicas del modelo, para verificar rigor cartográfico y honestidad técnica. | Transparencia científica sin datos inventados. |

---

## 2. Requisitos Funcionales (MVP)

- **RF-01 (Visor WebGIS 2D/3D):** Mapa interactivo MapLibre GL JS a pantalla completa con relieve 3D AWS Terrarium, 3 mapas base (*CARTO Dark Matter*, *Esri World Imagery*, *CARTO Positron + sombreado*), capas de distritos (coroplético `% expuesto`), red hidrográfica (`4,689`), fajas (`100/250/500 m`), colegios con clúster (`7,134`), zonas seguras (`4,990`), escala métrica, norte, leyenda, coordenadas del cursor y atribuciones.
- **RF-02 (Motor de Evacuación Segura):** Selección de zona segura dentro de `≤ 3 km` que cumpla las 3 reglas: retiro del cauce `≥ 250 m`, ganancia altimétrica `Δcota ≥ +5 m` e infraestructura real (parque, plaza, estadio, losa, coliseo, centro comunal o colegio seguro `> 500 m`). Penaliza/descarta cruces de cauce (`@turf/line-intersect`) y calcula tiempo por nivel (`Inicial 2.5`, `Primaria 3.5`, `Secundaria 4.5 km/h`).
- **RF-03 (Semáforo Hidrometeorológico):** Integración con Open-Meteo (`past_days=3`, `forecast_days=3`) en lotes de 32 distritos cacheados 30 min en servidor. Niveles: `Normal`, `Vigilancia`, `Alerta Preventiva`, `Evacuar / Suspender` y `Sin datos meteorológicos`.
- **RF-04 (Simulador de Crecida):** Control interactivo `100 / 250 / 500 m` sobre `dist_rio_m` precalculado, actualizando en `< 300 ms` locales afectados, nivel Inicial expuesto y ranking distrital.
- **RF-05 (Ficha Imprimible A4 con QR):** Hoja A4 mediante `@media print` (sin librerías PDF) con diagnóstico, ruta, contactos oficiales verificados de Cajamarca, protocolo de 5 pasos y código QR SVG hacia Google Maps peatonal.
- **RF-06 (Reporte Ciudadano):** Formulario validado con Zod (tipo, gravedad, coordenadas GPS/mapa en Cajamarca, observación) persistido en `localStorage` tras interfaz `ReportRepository`.
- **RF-07 (Honestidad Técnica Visible):** Modal accesible desde el HUD declarando el carácter heurístico del semáforo, resolución del DEM (`~30–90 m`), vacíos viales rurales en OSM y alcance provincial de `RP100_U15 = 4,522`.

---

## 3. Requisitos No Funcionales

- **RNF-01 (Seguridad de vida):** Ante error de red o ausencia de datos, nunca se muestra *"Normal"* ni se inventan calles; se exhibe *"Sin datos meteorológicos"* o *"Ruta referencial"*.
- **RNF-02 (Rendimiento y peso):** Cada GeoJSON `≤ 5 MB`, suma total `≤ 15 MB` (`12.67 MB` logrado); recálculo del simulador `< 300 ms`; Lighthouse móvil Performance `≥ 80` (`83` logrado).
- **RNF-03 (Accesibilidad y Responsividad):** Contraste WCAG AA, navegación por teclado, roles ARIA, Lighthouse móvil Accesibilidad `≥ 90` (`96` logrado) y cero scroll horizontal en `360 px`.
- **RNF-04 (Calidad de código y seguridad):** TypeScript `strict: true` sin `any`, funciones puras con inyección de dependencias, secretos solo en servidor (`.env.local`), presupuesto **\$0**.

---

## 4. Criterios de Aceptación (Formato Dado / Cuando / Entonces)

- **AC1 (Evacuación segura):** **Dado** un colegio crítico seleccionado, **cuando** el usuario pulsa *"Calcular ruta de evacuación"*, **entonces** en `≤ 5 s` se muestra una zona segura con retiro `≥ 250 m` y `Δcota ≥ +5 m`, ruta trazada, tiempo según nivel educativo y alerta crítica si existe cruce de cauce.
- **AC2 (Simulador `< 300 ms`):** **Dado** el catálogo de `7,134` colegios cargado, **cuando** se cambia el umbral entre `100`, `250` y `500 m`, **entonces** los KPIs y el ranking distrital se actualizan en `< 300 ms`.
- **AC3 (Falla climática segura):** **Dado** un fallo o indisponibilidad de Open-Meteo, **cuando** se inspecciona cualquier colegio, **entonces** la UI muestra *"Sin datos meteorológicos"* y nunca *"Normal"*.
- **AC4 (Ficha A4 + QR):** **Dado** un colegio inspeccionado, **cuando** se activa la impresión (`@media print`), **entonces** se formatea en una sola página A4 con código QR funcional hacia la ruta a pie en Google Maps y teléfonos verificados.
- **AC5 (Reconciliación exacta de KPIs):** **Dado** el arranque del HUD, **cuando** se visualizan los indicadores regionales, **entonces** coinciden exactamente con `7,134` colegios, `4,689` cauces, `1,426` críticos (`≤250 m`), `470` Muy Alto (`≤100 m`), `158` Inicial (`≤100 m`), `127` distritos y `4,522` menores RP100.
- **AC6 (Móvil `360 px`):** **Dado** un viewport móvil de `360 × 780 px`, **cuando** el usuario navega por el mapa, simulador, inspector y modales, **entonces** todos los controles son operables sin scroll horizontal.
