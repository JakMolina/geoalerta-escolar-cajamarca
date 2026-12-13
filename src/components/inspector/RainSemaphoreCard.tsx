'use client';

import { CloudRain } from 'lucide-react';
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

const ALERT_STYLES: Record<
  WeatherAlertLevel,
  { label: string; dotClass: string; badgeClass: string; desc: string }
> = {
  normal: {
    label: 'Normal',
    dotClass: 'bg-emerald-400',
    badgeClass: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200',
    desc: 'Precipitación baja prevista y sin saturación reciente.',
  },
  vigilancia: {
    label: 'Vigilancia',
    dotClass: 'bg-amber-300',
    badgeClass: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
    desc: 'Lluvias moderadas o suelo húmedo: revisar rutas y brigada escolar.',
  },
  alerta: {
    label: 'Alerta Preventiva',
    dotClass: 'bg-orange-400',
    badgeClass: 'border-orange-400/35 bg-orange-400/12 text-orange-200',
    desc: 'Lluvia significativa sobre zona expuesta: alistar protocolo de evacuación.',
  },
  evacuar: {
    label: 'Evacuar / Suspender',
    dotClass: 'bg-rose-500',
    badgeClass: 'border-rose-500/35 bg-rose-500/12 text-rose-200',
    desc: 'Precipitación intensa / saturación alta: priorizar suspensión o evacuación a cota segura.',
  },
  sin_datos: {
    label: 'Sin datos meteorológicos',
    dotClass: 'bg-zinc-400',
    badgeClass: 'border-dashed border-white/20 bg-white/[0.04] text-zinc-300',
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
      className="glass-subcard rounded-xl p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
          <CloudRain className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          Clima · {districtName}
        </span>

        {loading ? (
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-zinc-400">
            Consultando...
          </span>
        ) : (
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${style.badgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${style.dotClass}`} aria-hidden="true" />
            {style.label}
          </span>
        )}
      </div>

      <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">{style.desc}</p>

      {rain && (
        <>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-lg border border-white/[0.05] bg-black/25 px-2 py-1.5">
              <p className="text-[10px] text-zinc-400">Acum. 72 h</p>
              <p className="font-mono-num mt-0.5 text-xs font-semibold text-zinc-100">
                {rain.acum72hMm.toFixed(1)} mm
              </p>
            </div>
            <div className="rounded-lg border border-white/[0.05] bg-black/25 px-2 py-1.5">
              <p className="text-[10px] text-zinc-400">Próx. 24 h</p>
              <p className="font-mono-num mt-0.5 text-xs font-semibold text-sky-300">
                {rain.prox24hMm.toFixed(1)} mm
              </p>
            </div>
            <div className="rounded-lg border border-white/[0.05] bg-black/25 px-2 py-1.5">
              <p className="text-[10px] text-zinc-400">Próx. 48 h</p>
              <p className="font-mono-num mt-0.5 text-xs font-semibold text-zinc-100">
                {rain.prox48hMm.toFixed(1)} mm
              </p>
            </div>
          </div>

          {chartData.length > 0 && (
            <div
              className="mt-2.5 h-20 w-full"
              aria-label="Pronóstico horario de lluvia próximas 48 horas"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 2, bottom: 0, left: -26 }}>
                  <XAxis dataKey="label" tick={{ fill: '#a1a1aa', fontSize: 9 }} interval={3} />
                  <YAxis tick={{ fill: '#a1a1aa', fontSize: 9 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0e1117',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '8px',
                      fontSize: '11px',
                    }}
                    formatter={(val) => [`${String(val)} mm`, 'Precipitación']}
                  />
                  <Bar dataKey="mm" fill="#38bdf8" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}

      <p className="mt-2 text-[10px] leading-snug text-zinc-500">
        Índice heurístico local (Open-Meteo); no sustituye modelos hidráulicos ni avisos SENAMHI.
      </p>
    </section>
  );
}
