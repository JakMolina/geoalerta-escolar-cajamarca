import {
  addProtocol,
  type AddProtocolResponseData,
  type GetResourceResponse,
  type RequestParameters,
} from 'maplibre-gl';

export const ESRI_SATELLITE_PROTOCOL = 'esri-sat';
const ESRI_WORLD_IMAGERY_BASE =
  'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile';

/**
 * Esri World_Imagery returns HTTP 200 with a fixed 2,521-byte grey JPEG ("Map data not yet available",
 * ETag "vvvvvvvvvvvvf") at zoom >= 18 across most Andean districts of Cajamarca.
 */
export function isEsriBlankPlaceholder(buffer: ArrayBuffer, etagHeader: string | null): boolean {
  if (buffer.byteLength === 2521) {
    return true;
  }
  if (etagHeader && etagHeader.includes('vvvvvvvv')) {
    return true;
  }
  return false;
}

export function parseEsriProtocolUrl(url: string): { z: number; y: number; x: number } | null {
  const match = /^esri-sat:\/\/(\d+)\/(\d+)\/(\d+)$/.exec(url);
  if (!match) return null;
  return {
    z: Number(match[1]),
    y: Number(match[2]),
    x: Number(match[3]),
  };
}

export function computeParentTileCrop(
  z: number,
  y: number,
  x: number,
  step: number,
): { parentZ: number; parentY: number; parentX: number; sx: number; sy: number; subSize: number } {
  const scale = 1 << step;
  const subSize = 256 / scale;
  return {
    parentZ: z - step,
    parentY: y >> step,
    parentX: x >> step,
    sx: (x % scale) * subSize,
    sy: (y % scale) * subSize,
    subSize,
  };
}

async function cropParentTileToBuffer(
  jpegBuffer: ArrayBuffer,
  sx: number,
  sy: number,
  subSize: number,
): Promise<ArrayBuffer> {
  const parentBitmap = await createImageBitmap(new Blob([jpegBuffer], { type: 'image/jpeg' }));
  try {
    if (typeof OffscreenCanvas !== 'undefined') {
      const canvas = new OffscreenCanvas(256, 256);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('OffscreenCanvas 2D unavailable');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(parentBitmap, sx, sy, subSize, subSize, 0, 0, 256, 256);
      const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
      return await blob.arrayBuffer();
    }

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('HTMLCanvasElement 2D unavailable');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(parentBitmap, sx, sy, subSize, subSize, 0, 0, 256, 256);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('canvas.toBlob failed'))),
        'image/jpeg',
        0.92,
      );
    });
    return await blob.arrayBuffer();
  } finally {
    parentBitmap.close();
  }
}

const parentTileCache = new Map<string, Promise<ArrayBuffer | null>>();

async function fetchValidEsriTile(
  url: string,
  signal: AbortSignal,
  cacheable: boolean,
): Promise<ArrayBuffer | null> {
  if (cacheable) {
    const hit = parentTileCache.get(url);
    if (hit) return hit;
  }

  const job = (async () => {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    if (isEsriBlankPlaceholder(buf, res.headers.get('etag'))) {
      return null;
    }
    return buf;
  })();

  if (cacheable) {
    if (parentTileCache.size >= 64) {
      const oldestKey = parentTileCache.keys().next().value;
      if (oldestKey) parentTileCache.delete(oldestKey);
    }
    parentTileCache.set(url, job);
  }
  return job;
}

let registered = false;

export function registerEsriSatelliteProtocol(): void {
  if (registered || typeof window === 'undefined') {
    return;
  }
  registered = true;

  addProtocol(
    ESRI_SATELLITE_PROTOCOL,
    async (
      params: RequestParameters,
      abortController: AbortController,
    ): Promise<GetResourceResponse<AddProtocolResponseData>> => {
      const coords = parseEsriProtocolUrl(params.url);
      if (!coords) {
        throw new Error(`Invalid esri-sat tile URL: ${params.url}`);
      }

      const maxSteps = Math.min(4, coords.z);
      for (let step = 0; step <= maxSteps; step += 1) {
        const { parentZ, parentY, parentX, sx, sy, subSize } = computeParentTileCrop(
          coords.z,
          coords.y,
          coords.x,
          step,
        );
        const tileUrl = `${ESRI_WORLD_IMAGERY_BASE}/${parentZ}/${parentY}/${parentX}`;
        const buf = await fetchValidEsriTile(tileUrl, abortController.signal, step > 0);
        if (!buf) {
          continue;
        }

        if (step === 0) {
          return { data: buf };
        }

        const upscaledBuffer = await cropParentTileToBuffer(buf, sx, sy, subSize);
        return { data: upscaledBuffer };
      }

      throw new Error(`No valid Esri imagery found for ${params.url}`);
    },
  );
}
