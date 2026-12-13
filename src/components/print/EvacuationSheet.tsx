'use client';

import { QRCodeSVG } from 'qrcode.react';
import { EMERGENCY_CONTACTS, EVACUATION_PROTOCOL_STEPS } from '@/config/constants';
import { SAFE_ZONE_LABELS, WALKING_SPEED_KMH } from '@/config/evacuation';
import type {
  EvacuationPlanResult,
  ExposureLevel,
  RouteProviderId,
  SchoolProperties,
} from '@/types/gis';
import type { WeatherAlertLevel } from '@/types/weather';
import { buildGoogleMapsWalkingUrl } from '@/utils/googleMapsUrl';

interface EvacuationSheetProps {
  school: SchoolProperties | null;
  plan: EvacuationPlanResult | null;
  alertLevel: WeatherAlertLevel;
  generatedDateLabel?: string;
}

const EXPOSURE_PRINT_LABEL: Record<ExposureLevel, string> = {
  muy_alto: 'MUY ALTO (≤ 100 m del cauce)',
  alto: 'ALTO (101 – 250 m del cauce)',
  medio: 'MEDIO (251 – 500 m del cauce)',
  bajo: 'BAJO (> 500 m del cauce)',
};

const ALERT_PRINT_LABEL: Record<WeatherAlertLevel, string> = {
  normal: 'Normal (precipitación baja)',
  vigilancia: 'Vigilancia hidrometeorológica',
  alerta: 'Alerta preventiva',
  evacuar: 'Evacuar / Suspender actividades',
  sin_datos: 'Sin datos meteorológicos (verificar SENAMHI/COER)',
};

const PROVIDER_PRINT_LABEL: Record<RouteProviderId, string> = {
  ors: 'Red peatonal OpenRouteService (HeiGIT / OSM)',
  fossgis: 'Red peatonal FOSSGIS (OpenStreetMap)',
  straight: 'Ruta referencial en línea recta (zona sin red vial mapeada en OSM)',
};

export function EvacuationSheet({
  school,
  plan,
  alertLevel,
  generatedDateLabel,
}: EvacuationSheetProps) {
  if (!school) {
    return null;
  }

  const dateText =
    generatedDateLabel ??
    new Date().toLocaleDateString('es-PE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

  const hasValidPlan = plan !== null && plan.status !== 'no_candidates';
  const qrUrl = hasValidPlan
    ? buildGoogleMapsWalkingUrl(
        { lat: school.lat, lon: school.lon },
        { lat: plan.best.zone.lat, lon: plan.best.zone.lon },
      )
    : null;

  const speedKmh = WALKING_SPEED_KMH[school.nivel] ?? WALKING_SPEED_KMH.Otro;

  return (
    <article
      aria-label="Ficha imprimible de evacuación escolar A4"
      className="print-only hidden w-full max-w-[186mm] bg-white font-sans text-[11px] leading-snug text-slate-900"
    >
      {/* Institutional Header */}
      <header className="flex items-start justify-between border-b-2 border-slate-900 pb-2">
        <div>
          <p className="text-[9px] font-bold tracking-widest text-slate-600 uppercase">
            Sistema WebGIS Operativo · Región Cajamarca
          </p>
          <h1 className="text-base font-extrabold tracking-tight text-slate-950">
            FICHA DE EVACUACIÓN ESCOLAR ANTE CRECIDA FLUVIAL
          </h1>
          <p className="text-[10px] text-slate-700">
            Distrito: <strong>{school.adm3_name}</strong> · Provincia:{' '}
            <strong>{school.adm2_name}</strong> · Código / ID: <strong>{school.id}</strong>
          </p>
        </div>
        <div className="text-right text-[10px] tabular-nums">
          <p className="font-bold text-slate-900">Emisión: {dateText}</p>
          <p className="text-slate-600">CRS: WGS 84 (EPSG:4326)</p>
        </div>
      </header>

      {/* Section 1: School Diagnostic */}
      <section className="mt-2.5 rounded border border-slate-400 p-2.5">
        <h2 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase">
          1. Diagnóstico de Exposición del Local Educativo
        </h2>
        <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 text-[10.5px]">
          <p>
            <span className="font-semibold text-slate-600">Institución:</span>{' '}
            <strong>{school.name || `Local Educativo #${school.id}`}</strong>
          </p>
          <p>
            <span className="font-semibold text-slate-600">Nivel y velocidad grupal:</span>{' '}
            <strong>
              {school.nivel} ({speedKmh} km/h)
            </strong>
          </p>
          <p>
            <span className="font-semibold text-slate-600">Nivel de exposición:</span>{' '}
            <strong>{EXPOSURE_PRINT_LABEL[school.exposicion]}</strong>
          </p>
          <p className="tabular-nums">
            <span className="font-semibold text-slate-600">Distancia al cauce / Cota:</span>{' '}
            <strong>
              {school.dist_rio_m} m · {school.cota_m} m s.n.m.
            </strong>
          </p>
          <p className="tabular-nums">
            <span className="font-semibold text-slate-600">Coordenadas:</span>{' '}
            {school.lat.toFixed(5)}°, {school.lon.toFixed(5)}°
          </p>
          <p>
            <span className="font-semibold text-slate-600">Semáforo climático:</span>{' '}
            <strong>{ALERT_PRINT_LABEL[alertLevel]}</strong>
          </p>
        </div>
      </section>

      {/* Section 2: Safe Evacuation Target + QR */}
      <section className="mt-2.5 rounded border border-slate-400 p-2.5">
        <h2 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase">
          2. Punto Seguro Asignado y Ruta Peatonal
        </h2>

        {hasValidPlan && qrUrl ? (
          <div className="mt-2 flex items-start justify-between gap-4">
            <div className="flex-1 space-y-1 text-[10.5px]">
              <p>
                <span className="font-semibold text-slate-600">Zona segura destino:</span>{' '}
                <strong>{plan.best.zone.name}</strong> ({SAFE_ZONE_LABELS[plan.best.zone.category]})
              </p>
              <p className="tabular-nums">
                <span className="font-semibold text-slate-600">Seguridad del destino:</span> Retiro
                del cauce <strong>{plan.best.zone.dist_rio_m} m</strong> (regla ≥250 m) · Cota{' '}
                <strong>{plan.best.zone.cota_m} m s.n.m.</strong> (ganancia{' '}
                <strong>+{plan.elevationGainM} m</strong>, regla ≥+5 m)
              </p>
              <p className="tabular-nums">
                <span className="font-semibold text-slate-600">Distancia y tiempo estimado:</span>{' '}
                <strong>{Math.round(plan.best.route.distanceM)} m</strong> ·{' '}
                <strong>{plan.walkMinutes} min</strong> a paso escolar ({school.nivel})
              </p>
              <p className="tabular-nums">
                <span className="font-semibold text-slate-600">Coordenadas destino:</span>{' '}
                {plan.best.zone.lat.toFixed(5)}°, {plan.best.zone.lon.toFixed(5)}°
              </p>
              <p>
                <span className="font-semibold text-slate-600">Fuente de trazado:</span>{' '}
                <strong>{PROVIDER_PRINT_LABEL[plan.best.route.provider]}</strong>
              </p>

              {plan.best.route.provider === 'straight' && (
                <div
                  role="alert"
                  className="mt-1.5 rounded border-2 border-slate-900 bg-slate-100 p-1.5 text-[10px] font-bold text-slate-950"
                >
                  RUTA REFERENCIAL EN LÍNEA RECTA: Zona rural sin red vial peatonal mapeada en
                  OpenStreetMap. Validar el sendero físico en campo con la brigada escolar.
                </div>
              )}

              {(plan.status === 'only_with_river_crossing' || plan.best.crossesRiver) && (
                <div
                  role="alert"
                  className="mt-1.5 rounded border-2 border-slate-900 bg-slate-100 p-1.5 text-[10px] font-bold text-slate-950"
                >
                  ALERTA CRÍTICA DE CRUCE DE CAUCE: La ruta intersecta un río o quebrada. Utilícela
                  únicamente si cuenta con puente peatonal seguro sin desborde; jamás cruce flujo de
                  agua.
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col items-center rounded border border-slate-300 p-2 text-center">
              <QRCodeSVG
                value={qrUrl}
                size={104}
                level="M"
                title="Código QR de ruta peatonal en Google Maps"
              />
              <span className="mt-1 max-w-[112px] text-[8.5px] font-semibold text-slate-700">
                Escanear ruta a pie en Google Maps
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-1.5 rounded border border-slate-800 bg-slate-50 p-2 text-[10px]">
            <strong>Ruta automatizada pendiente o sin candidato registrado ≤ 3 km:</strong> No se
            encontró infraestructura mapeada en un radio de 3 km que cumpla simultáneamente retiro
            ≥250 m del cauce y ganancia altimétrica ≥+5 m (o aún no se ejecutó el cálculo). Evacúe
            hacia la ladera alta estable más cercana en la misma margen del río sin cruzar cauces.
          </div>
        )}
      </section>

      {/* Section 3 & 4: Two-column Protocol + Verified Emergency Directory */}
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <section className="rounded border border-slate-400 p-2.5">
          <h2 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase">
            3. Protocolo Operativo (5 Pasos)
          </h2>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[10px]">
            {EVACUATION_PROTOCOL_STEPS.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="rounded border border-slate-400 p-2.5">
          <h2 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase">
            4. Teléfonos de Emergencia Verificados
          </h2>
          <ul className="mt-1.5 space-y-1 text-[10px]">
            {EMERGENCY_CONTACTS.map((contact) => (
              <li
                key={contact.institution}
                className="border-b border-slate-200 pb-1 last:border-0"
              >
                <div className="flex items-baseline justify-between gap-1">
                  <strong className="text-slate-900">{contact.institution}</strong>
                  <span className="shrink-0 font-extrabold text-slate-950 tabular-nums">
                    {contact.phone}
                  </span>
                </div>
                <p className="text-[9px] text-slate-600">{contact.scope}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Footer: Technical Honesty & Signature Box */}
      <footer className="mt-2.5 border-t border-slate-400 pt-2 text-[9px] text-slate-600">
        <div className="grid grid-cols-3 gap-4 pb-2 text-center text-[9.5px] text-slate-800">
          <div className="border-t border-slate-400 pt-1">Director(a) del Local Educativo</div>
          <div className="border-t border-slate-400 pt-1">Coordinador(a) Comisión GRD</div>
          <div className="border-t border-slate-400 pt-1">Validación en Campo (Fecha / Firma)</div>
        </div>
        <p>
          <strong>Alcance técnico:</strong> Diagnóstico basado en padrón MINEDU/HOT-OSM (7,134
          locales), red hidrográfica IGN/OSM (4,689 cauces) y DEM AWS Terrarium (~30–90 m). El
          semáforo meteorológico es un índice heurístico local (Open-Meteo) y no sustituye modelos
          hidráulicos ni avisos oficiales de SENAMHI / COER Cajamarca.
        </p>
      </footer>
    </article>
  );
}
