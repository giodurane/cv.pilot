const ALLOWED_PHOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_PHOTO_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB
export const PHOTO_TARGET_WIDTH = 300;
export const PHOTO_TARGET_HEIGHT = 360; // 5:6 passport portrait ratio
const JPEG_QUALITY = 0.86;

export class PhotoProcessError extends Error {
  readonly code: 'invalid_format' | 'too_large' | 'decode_failed';

  constructor(code: 'invalid_format' | 'too_large' | 'decode_failed', message: string) {
    super(message);
    this.name = 'PhotoProcessError';
    this.code = code;
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new PhotoProcessError('decode_failed', 'Could not read image file.'));
      }
    };
    reader.onerror = () => {
      reject(new PhotoProcessError('decode_failed', 'Could not read image file.'));
    };
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new PhotoProcessError('decode_failed', 'Could not decode image.'));
    img.src = src;
  });
}

/**
 * Validates file MIME type and size, then decodes it into an HTMLImageElement.
 */
export async function validateAndReadPhoto(file: File): Promise<HTMLImageElement> {
  if (!ALLOWED_PHOTO_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new PhotoProcessError(
      'invalid_format',
      'Unsupported image format. Please use JPG, PNG, or WebP.'
    );
  }

  if (file.size > MAX_PHOTO_INPUT_BYTES) {
    throw new PhotoProcessError('too_large', 'Image exceeds the 10 MB size limit.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  if (srcWidth <= 0 || srcHeight <= 0) {
    throw new PhotoProcessError('decode_failed', 'Invalid image dimensions.');
  }

  return img;
}

export interface CropLayout {
  scaledWidth: number;
  scaledHeight: number;
  offsetX: number;
  offsetY: number;
}

/**
 * Computes scaled image dimensions and clamps pan offsets so the image
 * always covers the entire crop frame with zero empty margins.
 */
export function clampCropOffsets(
  srcWidth: number,
  srcHeight: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
  frameWidth: number = PHOTO_TARGET_WIDTH,
  frameHeight: number = PHOTO_TARGET_HEIGHT
): CropLayout {
  const safeZoom = Math.min(3, Math.max(1, Number.isFinite(zoom) ? zoom : 1));
  const coverScale = Math.max(frameWidth / srcWidth, frameHeight / srcHeight) * safeZoom;
  const scaledWidth = srcWidth * coverScale;
  const scaledHeight = srcHeight * coverScale;

  const maxOffsetX = Math.max(0, (scaledWidth - frameWidth) / 2);
  const maxOffsetY = Math.max(0, (scaledHeight - frameHeight) / 2);

  return {
    scaledWidth,
    scaledHeight,
    offsetX: Math.min(maxOffsetX, Math.max(-maxOffsetX, offsetX)),
    offsetY: Math.min(maxOffsetY, Math.max(-maxOffsetY, offsetY)),
  };
}

export interface CropOptions {
  zoom: number;
  offsetX: number;
  offsetY: number;
  frameWidth?: number;
  frameHeight?: number;
}

/**
 * Renders a decoded HTMLImageElement into a 300x360 passport-ratio JPEG data URL
 * using the provided zoom and pan offsets (in preview frame pixels).
 */
export function renderCroppedPhoto(img: HTMLImageElement, options: CropOptions): string {
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  const frameWidth = options.frameWidth ?? PHOTO_TARGET_WIDTH;
  const frameHeight = options.frameHeight ?? PHOTO_TARGET_HEIGHT;

  const clamped = clampCropOffsets(
    srcWidth,
    srcHeight,
    options.zoom,
    options.offsetX,
    options.offsetY,
    frameWidth,
    frameHeight
  );

  const scaleToTarget = PHOTO_TARGET_WIDTH / frameWidth;
  const drawW = clamped.scaledWidth * scaleToTarget;
  const drawH = clamped.scaledHeight * scaleToTarget;
  const drawX = (PHOTO_TARGET_WIDTH - drawW) / 2 + clamped.offsetX * scaleToTarget;
  const drawY = (PHOTO_TARGET_HEIGHT - drawH) / 2 + clamped.offsetY * scaleToTarget;

  const canvas = document.createElement('canvas');
  canvas.width = PHOTO_TARGET_WIDTH;
  canvas.height = PHOTO_TARGET_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new PhotoProcessError('decode_failed', 'Canvas 2D context is unavailable.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, PHOTO_TARGET_WIDTH, PHOTO_TARGET_HEIGHT);
  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}

/**
 * Validates, auto-centers to a 5:6 passport portrait ratio (300x360),
 * and compresses a candidate photo client-side as a lightweight JPEG data URL.
 */
export async function processCandidatePhoto(file: File): Promise<string> {
  const img = await validateAndReadPhoto(file);
  return renderCroppedPhoto(img, { zoom: 1, offsetX: 0, offsetY: 0 });
}
