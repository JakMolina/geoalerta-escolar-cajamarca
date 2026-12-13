'use client';

import { AlertTriangle, CloudRain, Info, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { classifyWeatherAlert } from '@/services/weatherService';
import type { ExposureLevel } from '@/types/gis';
import type { RainSummary, WeatherAlertLevel } from '@/types/weather';

interface RainSemaphoreCardProps {
  districtName: string;
  exposicion: ExposureLevel;
  rain: RainSummary | null;
  loading: boolean;
}

const ALERT_STYLES: Record<WeatherAlertLevel, { label: string; badgeClass: string; desc: string }> =
  {
    normal: {
      label: 'Normal',
      badgeClass: 'border-emerald-500/40 bg-emerald-950/70 text-emerald-200',
      desc: 'Precipitación baja prevista y sin saturación crítica reciente.',
    },
    vigilancia: {
      label: 'Vigilancia',
      badgeClass: 'border-yellow-500/50 bg-yellow-950/80 text-yellow-200',
      desc: 'Lluvias moderadas o suelo húmedo: revisar rutas y brigada escolar.',
    },
    alerta: {
      label: 'Alerta Preventiva',
      badgeClass: 'border-orange-500/50 bg-orange-950/80 text-orange-200',
      desc: 'Lluvia significativa sobre zona expuesta: alistar protocolo de evacuación.',
    },
    evacuar: {
      label: 'Evacuar / Suspender',
      badgeClass: 'border-red-500/60 bg-red-950/85 text-red-200',
      desc: 'Precipitación intensa / saturación alta: priorizar suspensión o evacuación a cota segura.',
    },
    sin_datos: {
      label: 'Sin datos meteorológicos',
      badgeClass: 'border-dashed border-slate-500 bg-slate-900/90 text-slate-200',
      desc: 'Servicio climático no disponible. Por seguridad no se asume condición normal; verifique avisos SENAMHI/COER.',
    },
  };

export function RainSemaphoreCard({
  districtName,
  exposicion,
  rain,
  loading,
}: RainSemaphoreCardProps) {
  const alertLevel = classifyWeatherAlert(rain, exposicion);
  const style = ALERT_STYLES[alertLevel];

  const chartData = (rain?.forecast48h ?? [])
    .filter((_, idx) => idx % 2 === 0)
    .map((pt) => {
      const d = new Date(pt.unixS * 1000);
      const hh = String(d.getHours()).padStart(2, '0');
      return { label: `${hh}h`, mm: pt.mm };
    });

  return (
    <section
      aria-label="Semáforo hidrometeorológico local"
      className="rounded-xl border border-slate-800 bg-slate-900/75 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
          <CloudRain className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          Clima · {districtName}
        </span>

        {loading ? (
          <span className="animate-pulse rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">
            Consultando...
          </span>
        ) : (
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badgeClass}`}
          >
            {alertLevel === 'sin_datos' ? (
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            ) : alertLevel === 'normal' ? (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5 text-current" aria-hidden="true" />
            )}
            {style.label}
          </span>
        )}
      </div>

      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">{style.desc}</p>

      {rain && (
        <>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center tabular-nums">
            <div className="rounded-lg bg-slate-950/75 px-2 py-1.5">
              <p className="text-[10px] text-slate-400">Acum. 72 h</p>
              <p className="text-xs font-bold text-slate-100">{rain.acum72hMm.toFixed(1)} mm</p>
            </div>
            <div className="rounded-lg bg-slate-950/75 px-2 py-1.5">
              <p className="text-[10px] text-slate-400">Próx. 24 h</p>
              <p className="text-xs font-bold text-cyan-300">{rain.prox24hMm.toFixed(1)} mm</p>
            </div>
            <div className="rounded-lg bg-slate-950/75 px-2 py-1.5">
              <p className="text-[10px] text-slate-400">Próx. 48 h</p>
              <p className="text-xs font-bold text-slate-100">{rain.prox48hMm.toFixed(1)} mm</p>
            </div>
          </div>

          {chartData.length > 0 && (
            <div
              className="mt-2.5 h-24 w-full"
              aria-label="Pronóstico horario de lluvia próximas 48 horas"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 2, bottom: 0, left: -24 }}>
                  <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 9 }} interval={3} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#020617',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      fontSize: '11px',
                    }}
                    formatter={(val) => [`${String(val)} mm`, 'Precipitación']}
                  />
                  <Bar dataKey="mm" fill="#06b6d4" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}

      <p className="mt-2 flex items-start gap-1 text-[10px] text-slate-400">
        <Info className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
        <span>
          Índice heurístico local (Open-Meteo); no reemplaza modelos hidráulicos ni avisos oficiales
          de SENAMHI.
        </span>
      </p>
    </section>
  );
}
