import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PhotoProcessError,
  clampCropOffsets,
  processCandidatePhoto,
  renderCroppedPhoto,
  validateAndReadPhoto,
} from './photoProcessor';

describe('clampCropOffsets', () => {
  it('centers and clamps offsets so the image always covers the crop frame', () => {
    const wide = clampCropOffsets(1600, 900, 1, 9999, 9999, 220, 264);
    expect(wide.scaledHeight).toBeCloseTo(264, 4);
    expect(wide.scaledWidth).toBeGreaterThan(220);
    expect(wide.offsetY).toBe(0);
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

describe('validateAndReadPhoto & renderCroppedPhoto', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('rejects unsupported MIME types such as SVG and oversized files', async () => {
    const svgFile = new File(['<svg></svg>'], 'evil.svg', { type: 'image/svg+xml' });
    await expect(validateAndReadPhoto(svgFile)).rejects.toMatchObject({
      name: 'PhotoProcessError',
      code: 'invalid_format',
    });

    const bigFile = new File(['x'], 'huge.jpg', { type: 'image/jpeg' });
    Object.defineProperty(bigFile, 'size', { value: 11 * 1024 * 1024 });
    await expect(validateAndReadPhoto(bigFile)).rejects.toMatchObject({
      name: 'PhotoProcessError',
      code: 'too_large',
    });
  });

  it('decodes valid raster files, renders cropped JPEG data URL, and handles processCandidatePhoto', async () => {
    class MockFileReader {
      result: string | ArrayBuffer | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      readAsDataURL() {
        this.result = 'data:image/jpeg;base64,/9j/mock';
        this.onload?.();
      }
    }

    class MockImage {
      naturalWidth = 800;
      naturalHeight = 600;
      width = 800;
      height = 600;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        this.onload?.();
      }
    }

    vi.stubGlobal('FileReader', MockFileReader);
    vi.stubGlobal('Image', MockImage);

    const fillRect = vi.fn();
    const drawImage = vi.fn();
    const toDataURL = vi.fn(() => 'data:image/jpeg;base64,cropped');
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: () => ({ fillStyle: '', fillRect, drawImage }),
          toDataURL,
        } as unknown as HTMLCanvasElement;
      }
      return origCreateElement(tag);
    });

    const jpgFile = new File(['abc'], 'pilot.jpg', { type: 'image/jpeg' });
    const img = await validateAndReadPhoto(jpgFile);
    expect(img.naturalWidth).toBe(800);

    const cropped = renderCroppedPhoto(img, {
      zoom: 1.5,
      offsetX: 10,
      offsetY: -5,
      frameWidth: 220,
      frameHeight: 264,
    });
    expect(cropped).toBe('data:image/jpeg;base64,cropped');
    expect(fillRect).toHaveBeenCalledWith(0, 0, 300, 360);
    expect(drawImage).toHaveBeenCalledTimes(1);

    const processed = await processCandidatePhoto(jpgFile);
    expect(processed).toBe('data:image/jpeg;base64,cropped');
  });

  it('throws PhotoProcessError when canvas 2D context is unavailable', () => {
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: () => null,
        } as unknown as HTMLCanvasElement;
      }
      return origCreateElement(tag);
    });

    const fakeImg = { naturalWidth: 600, naturalHeight: 600, width: 600, height: 600 } as HTMLImageElement;
    expect(() => renderCroppedPhoto(fakeImg, { zoom: 1, offsetX: 0, offsetY: 0 })).toThrow(
      PhotoProcessError
    );
  });
});
