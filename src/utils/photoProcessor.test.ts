import { describe, expect, it } from 'vitest';
import { clampCropOffsets } from './photoProcessor';

describe('clampCropOffsets', () => {
  it('centers and clamps offsets so the image always covers the crop frame', () => {
    // Wide landscape photo (1600x900) in a 220x264 frame at zoom=1:
    // coverScale = max(220/1600, 264/900) = 0.29333... -> scaledWidth = 469.33, scaledHeight = 264
    const wide = clampCropOffsets(1600, 900, 1, 9999, 9999, 220, 264);
    expect(wide.scaledHeight).toBeCloseTo(264, 4);
    expect(wide.scaledWidth).toBeGreaterThan(220);
    // Vertically no slack at zoom=1 -> offsetY clamped to 0
    expect(wide.offsetY).toBe(0);
    // Horizontally clamped to (scaledWidth - 220) / 2
    expect(wide.offsetX).toBeCloseTo((wide.scaledWidth - 220) / 2, 4);
  });

  it('expands pan range proportionally when zoomed in', () => {
    const z1 = clampCropOffsets(1000, 1200, 1, 500, 500, 220, 264);
    expect(z1.offsetX).toBe(0);
    expect(z1.offsetY).toBe(0);

    const z2 = clampCropOffsets(1000, 1200, 2, 500, -500, 220, 264);
    expect(z2.scaledWidth).toBeCloseTo(440, 4);
    expect(z2.scaledHeight).toBeCloseTo(528, 4);
    expect(z2.offsetX).toBeCloseTo(110, 4);
    expect(z2.offsetY).toBeCloseTo(-132, 4);
  });
});
