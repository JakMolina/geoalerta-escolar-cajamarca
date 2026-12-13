import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LimitationsModal } from '../modals/LimitationsModal';
import { SchoolInspector } from '../inspector/SchoolInspector';
import type { SchoolProperties } from '@/types/gis';

const sampleSchool: SchoolProperties = {
  id: 'iiee_501',
  name: 'I.E. 82019 La Florida',
  amenity: 'school',
  nivel: 'Primaria',
  addr: 'Av. Evitamiento Sur',
  source: 'MINEDU',
  adm2_pcode: 'PE0601',
  adm2_name: 'Cajamarca',
  adm3_pcode: 'PE060101',
  adm3_name: 'Cajamarca',
  dist_rio_m: 78,
  exposicion: 'muy_alto',
  cota_m: 2718,
  lon: -78.5081,
  lat: -7.1674,
};

describe('LimitationsModal & SchoolInspector (Rule #5, Rule #6, F2, F3)', () => {
  it('exposes technical honesty statements on heuristic weather, DEM resolution, and OSM rural gaps', () => {
    const onClose = vi.fn();
    render(<LimitationsModal open onClose={onClose} />);

    expect(screen.getByText(/No es un modelo hidráulico 1D\/2D/i)).toBeInTheDocument();
    expect(screen.getByText(/~30–90 m/i)).toBeInTheDocument();
    expect(screen.getByText(/Vacíos viales rurales en OSM/i)).toBeInTheDocument();
    expect(screen.getByText(/4,522 menores expuestos en RP100/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Entendido/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows "Sin datos meteorológicos" when weather is null (AC3) and triggers route calculation', () => {
    const onCalc = vi.fn();
    render(
      <SchoolInspector
        school={sampleSchool}
        featuredCriticalSchools={[]}
        rain={null}
        weatherLoading={false}
        evacuationPlan={null}
        routingLoading={false}
        onSelectSchool={vi.fn()}
        onCloseSchool={vi.fn()}
        onCalculateRoute={onCalc}
        onPrintSheet={vi.fn()}
      />,
    );

    expect(screen.getByText(/Sin datos meteorológicos/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Normal$/i)).toBeNull();

    fireEvent.click(screen.getByTestId('calculate-route-btn'));
    expect(onCalc).toHaveBeenCalledWith(sampleSchool);
  });
});
