const ALLOWED_PHOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_PHOTO_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB
const TARGET_WIDTH = 300;
const TARGET_HEIGHT = 360; // 5:6 passport portrait ratio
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
 * Validates, center-crops to a 5:6 passport portrait ratio (300x360),
 * and compresses a candidate photo client-side as a lightweight JPEG data URL.
 */
export async function processCandidatePhoto(file: File): Promise<string> {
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

  const targetRatio = TARGET_WIDTH / TARGET_HEIGHT;
  const srcRatio = srcWidth / srcHeight;

  let cropWidth = srcWidth;
  let cropHeight = srcHeight;
  let cropX = 0;
  let cropY = 0;

  if (srcRatio > targetRatio) {
    cropWidth = Math.round(srcHeight * targetRatio);
    cropX = Math.round((srcWidth - cropWidth) / 2);
  } else if (srcRatio < targetRatio) {
    cropHeight = Math.round(srcWidth / targetRatio);
    // Bias slightly toward the top so heads/faces stay framed
    cropY = Math.round((srcHeight - cropHeight) * 0.25);
  }

  const canvas = document.createElement('canvas');
  canvas.width = TARGET_WIDTH;
  canvas.height = TARGET_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new PhotoProcessError('decode_failed', 'Canvas 2D context is unavailable.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);
  ctx.drawImage(
    img,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    0,
    0,
    TARGET_WIDTH,
    TARGET_HEIGHT
  );

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}
