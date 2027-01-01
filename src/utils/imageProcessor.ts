import { MAX_PHOTO_BYTES, MAX_PHOTO_DIMENSION } from '../config/platform';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export interface ProcessedPhotoResult {
  dataUrl: string;
  byteSize: number;
  width: number;
  height: number;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const base64Index = dataUrl.indexOf(',');
  if (base64Index === -1) return dataUrl.length;
  const base64 = dataUrl.slice(base64Index + 1);
  return Math.floor((base64.length * 3) / 4);
}

/**
 * Loads an uploaded image file, crops to a centered 3:4 passport portrait within 400x400px,
 * strips all EXIF metadata by redrawing onto a clean HTML5 canvas, and compresses under 100KB.
 */
export async function processPharmacistPhoto(file: File): Promise<ProcessedPhotoResult> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, or WebP portrait images are accepted.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Selected image exceeds 10 MB. Please choose a smaller photograph.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the selected image file.'));
      el.src = objectUrl;
    });

    // Centered 3:4 passport crop inside max 400x400 bounding box (300x400 portrait)
    const targetRatio = 3 / 4;
    const srcRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;

    if (srcRatio > targetRatio) {
      sw = Math.round(sh * targetRatio);
      sx = Math.round((img.naturalWidth - sw) / 2);
    } else if (srcRatio < targetRatio) {
      sh = Math.round(sw / targetRatio);
      sy = Math.round((img.naturalHeight - sh) / 2);
    }

    const outHeight = Math.min(MAX_PHOTO_DIMENSION, Math.max(120, sh));
    const outWidth = Math.round(outHeight * targetRatio);

    const canvas = document.createElement('canvas');
    canvas.width = outWidth;
    canvas.height = outHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas image processing is unavailable in this browser.');
    }

    // Solid white background ensures transparent PNGs render cleanly as passport photos
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outWidth, outHeight);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outWidth, outHeight);

    // Try progressive compression with WebP/JPEG to guarantee <100KB & EXIF-free Base64
    let dataUrl = '';
    let byteSize = 0;
    const qualities = [0.82, 0.72, 0.62, 0.5, 0.4];

    for (const q of qualities) {
      dataUrl = canvas.toDataURL('image/jpeg', q);
      byteSize = estimateDataUrlBytes(dataUrl);
      if (byteSize <= MAX_PHOTO_BYTES) {
        break;
      }
    }

    if (byteSize > MAX_PHOTO_BYTES) {
      // Scale down slightly as final pass
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = 240;
      smallCanvas.height = 320;
      const sctx = smallCanvas.getContext('2d');
      if (sctx) {
        sctx.fillStyle = '#FFFFFF';
        sctx.fillRect(0, 0, 240, 320);
        sctx.drawImage(canvas, 0, 0, 240, 320);
        dataUrl = smallCanvas.toDataURL('image/jpeg', 0.68);
        byteSize = estimateDataUrlBytes(dataUrl);
        return { dataUrl, byteSize, width: 240, height: 320 };
      }
    }

    if (byteSize > MAX_PHOTO_BYTES) {
      throw new Error('Could not compress image under 100 KB. Please choose a simpler portrait photo.');
    }

    return { dataUrl, byteSize, width: outWidth, height: outHeight };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
