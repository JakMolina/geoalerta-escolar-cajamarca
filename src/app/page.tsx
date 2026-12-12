import { BASELINE_KPIS } from '@/config/constants';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-slate-100">
      <h1 className="text-2xl font-bold tracking-tight">GeoAlerta Escolar Cajamarca</h1>
      <p className="mt-2 text-sm text-slate-300 tabular-nums">
        Sistema WebGIS inicializado — {BASELINE_KPIS.totalSchools.toLocaleString('es-PE')} colegios
        monitoreados en {BASELINE_KPIS.totalDistricts} distritos.
      </p>
    </main>
  );
}
