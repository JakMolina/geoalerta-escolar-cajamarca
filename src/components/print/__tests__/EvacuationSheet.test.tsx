import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EvacuationSheet } from '../EvacuationSheet';
import { buildGoogleMapsWalkingUrl } from '@/utils/googleMapsUrl';
import type { EvacuationPlanResult, SchoolProperties } from '@/types/gis';

const mockSchool: SchoolProperties = {
  id: 'iiee_101',
  name: 'I.E.I. 042 Los Sauces',
  amenity: 'kindergarten',
  nivel: 'Inicial',
  addr: 'Jr. Río Grande s/n',
  source: 'MINEDU',
  adm2_pcode: 'PE0601',
  adm2_name: 'Cajamarca',
  adm3_pcode: 'PE060106',
  adm3_name: 'Llacanora',
  dist_rio_m: 62,
  exposicion: 'muy_alto',
  cota_m: 2605,
  lon: -78.4251,
  lat: -7.1932,
};

const mockPlanStraightCrossing: EvacuationPlanResult = {
  status: 'only_with_river_crossing',
  walkMinutes: 14,
  elevationGainM: 28,
  best: {
    straightM: 580,
    crossesRiver: true,
    zone: {
      id: 'osm_node_99',
      name: 'Plaza Principal de Llacanora',
      category: 'square',
      dist_rio_m: 340,
      cota_m: 2633,
      lon: -78.4215,
      lat: -7.1895,
    },
    route: {
      geometry: {
        type: 'LineString',
        coordinates: [
          [-78.4251, -7.1932],
          [-78.4215, -7.1895],
        ],
      },
      distanceM: 580,
      durationS: 0,
      provider: 'straight',
    },
  },
  evaluated: [],
};

describe('EvacuationSheet printable A4 component (F5 & AC4)', () => {
  it('builds a valid Google Maps walking directions URL', () => {
    const url = buildGoogleMapsWalkingUrl(
      { lat: mockSchool.lat, lon: mockSchool.lon },
      { lat: -7.1895, lon: -78.4215 },
    );
    expect(url).toContain('https://www.google.com/maps/dir/?');
    expect(url).toContain('travelmode=walking');
    expect(url).toContain('-7.19320%2C-78.42510');
  });

  it('renders school exposure, QR SVG, verified Cajamarca phone numbers, and safety warnings', () => {
    const { container } = render(
      <EvacuationSheet
        school={mockSchool}
        plan={mockPlanStraightCrossing}
        alertLevel="sin_datos"
        generatedDateLabel="16/12/2026"
      />,
    );

    expect(screen.getByText(/I\.E\.I\. 042 Los Sauces/i)).toBeInTheDocument();
    expect(screen.getByText(/Plaza Principal de Llacanora/i)).toBeInTheDocument();
    expect(screen.getByText(/Sin datos meteorológicos/i)).toBeInTheDocument();
    expect(screen.getAllByText(/RUTA REFERENCIAL EN LÍNEA RECTA/i).length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.getByText(/ALERTA CRÍTICA DE CRUCE DE CAUCE/i)).toBeInTheDocument();
    expect(screen.getByText(/\(076\) 600040/)).toBeInTheDocument();
    expect(screen.getByText(/115/)).toBeInTheDocument();

    const svgQr = container.querySelector('svg');
    expect(svgQr).not.toBeNull();
  });
});
