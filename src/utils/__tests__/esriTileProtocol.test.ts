import { describe, expect, it } from 'vitest';
import {
  computeParentTileCrop,
  isEsriBlankPlaceholder,
  parseEsriProtocolUrl,
} from '../esriTileProtocol';

describe('esriTileProtocol placeholder detection and parent quadrant crop', () => {
  it('detects Esri 2,521-byte "Map data not yet available" tiles and vvvvvvvv ETags', () => {
    const placeholderBuf = new ArrayBuffer(2521);
    const validTileBuf = new ArrayBuffer(18450);

    expect(isEsriBlankPlaceholder(placeholderBuf, null)).toBe(true);
    expect(isEsriBlankPlaceholder(validTileBuf, '"vvvvvvvvvvvvf"')).toBe(true);
    expect(isEsriBlankPlaceholder(validTileBuf, '"e2d49rvv9q3vf"')).toBe(false);
  });

  it('parses esri-sat:// URLs and computes exact sub-quadrant coordinates on parent tiles', () => {
    const parsed = parseEsriProtocolUrl('esri-sat://18/135211/74125');
    expect(parsed).toEqual({ z: 18, y: 135211, x: 74125 });

    // Odd x and odd y -> bottom-right 128x128 quadrant of z=17 parent tile
    const crop1 = computeParentTileCrop(18, 135211, 74125, 1);
    expect(crop1).toEqual({
      parentZ: 17,
      parentY: 67605,
      parentX: 37062,
      sx: 128,
      sy: 128,
      subSize: 128,
    });

    // Two levels up (z=19 -> z=17) -> 64x64 sub-quadrant
    const crop2 = computeParentTileCrop(19, 270423, 148250, 2);
    expect(crop2.parentZ).toBe(17);
    expect(crop2.subSize).toBe(64);
    expect(crop2.sx).toBe((148250 % 4) * 64);
    expect(crop2.sy).toBe((270423 % 4) * 64);
  });
});
