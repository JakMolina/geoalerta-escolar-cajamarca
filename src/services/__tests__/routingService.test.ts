import { describe, expect, it, vi } from 'vitest';
import { getWalkingRoute, ROUTING_USER_AGENT } from '@/services/routingService';

describe('routingService multi-provider fallback chain', () => {
  const from: [number, number] = [-78.5175, -7.15695];
  const to: [number, number] = [-78.51908, -7.16008];

  it('uses FOSSGIS routed-foot with explicit User-Agent when no ORS key is configured', async () => {
    const mockFetch = vi.fn(async (_url: string, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      expect(headers['User-Agent']).toBe(ROUTING_USER_AGENT);
      return new Response(
        JSON.stringify({
          code: 'Ok',
          routes: [
            {
              geometry: { type: 'LineString', coordinates: [from, to] },
              distance: 431,
              duration: 345,
            },
          ],
        }),
        { status: 200 },
      );
    });

    const route = await getWalkingRoute(from, to, { fetchFn: mockFetch });
    expect(route.provider).toBe('fossgis');
    expect(route.distanceM).toBe(431);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0]?.[0]).toContain('routing.openstreetmap.de/routed-foot');
  });

  it('queries new api.heigit.org endpoint when ORS key is supplied and falls back to FOSSGIS on error', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('Forbidden', { status: 403 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            routes: [
              {
                geometry: { type: 'LineString', coordinates: [from, to] },
                distance: 440,
                duration: 350,
              },
            ],
          }),
          { status: 200 },
        ),
      );

    const route = await getWalkingRoute(from, to, {
      orsKey: 'test-key',
      fetchFn: mockFetch,
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0]?.[0]).toContain('api.heigit.org/openrouteservice');
    expect(route.provider).toBe('fossgis');
  });

  it('rejects absurd detours (>3x straight distance) and degrades cleanly to straight-line reference route', async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          routes: [
            {
              geometry: { type: 'LineString', coordinates: [from, to] },
              distance: 9500,
              duration: 7000,
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const route = await getWalkingRoute(from, to, { fetchFn: mockFetch });
    expect(route.provider).toBe('straight');
    expect(route.distanceM).toBeGreaterThan(300);
    expect(route.distanceM).toBeLessThan(500);
    expect(route.durationS).toBe(0);
  });

  it('rejects physically impossible rural road-snapping stubs (<0.85x straight distance) in favor of straight reference route', async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          routes: [
            {
              geometry: { type: 'LineString', coordinates: [from, to] },
              distance: 16,
              duration: 12,
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const route = await getWalkingRoute(from, to, { fetchFn: mockFetch });
    expect(route.provider).toBe('straight');
    expect(route.distanceM).toBeGreaterThan(300);
  });
});
