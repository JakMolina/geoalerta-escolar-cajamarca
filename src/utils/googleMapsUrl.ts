export interface CoordinatesLatLon {
  lat: number;
  lon: number;
}

/**
 * Builds a universal Google Maps walking directions URL for QR codes & external navigation.
 */
export function buildGoogleMapsWalkingUrl(
  origin: CoordinatesLatLon,
  destination: CoordinatesLatLon,
): string {
  const originParam = `${origin.lat.toFixed(5)},${origin.lon.toFixed(5)}`;
  const destParam = `${destination.lat.toFixed(5)},${destination.lon.toFixed(5)}`;
  const params = new URLSearchParams({
    api: '1',
    origin: originParam,
    destination: destParam,
    travelmode: 'walking',
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
