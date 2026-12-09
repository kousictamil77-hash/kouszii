const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

export function validateFoodImageFile(file: File): string | null {
  if (!file) return 'No file selected.';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
    return 'Unsupported image format. Please upload a JPEG, PNG, or WebP food photo.';
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'Image file is larger than 15 MB. Please choose a smaller photo.';
  }
  return null;
}

function drawResizedToCanvas(
  sourceWidth: number,
  sourceHeight: number,
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxDim: number,
  quality: number
): string {
  const scale = Math.min(1, maxDim / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image canvas context.');
  }
  drawFn(ctx, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function optimizeImageFileToDataUrl(
  file: File,
  maxDim = 1280,
  quality = 0.85
): Promise<{ dataUrl: string; mimeType: string }> {
  const validationErr = validateFoodImageFile(file);
  if (validationErr) {
    throw new Error(validationErr);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load the selected image file.'));
      el.src = objectUrl;
    });

    const dataUrl = drawResizedToCanvas(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      maxDim,
      quality
    );
    return { dataUrl, mimeType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function captureVideoFrameToDataUrl(
  video: HTMLVideoElement,
  maxDim = 1280,
  quality = 0.85
): { dataUrl: string; mimeType: string } {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) {
    throw new Error('Camera video stream is not ready yet.');
  }

  const dataUrl = drawResizedToCanvas(
    width,
    height,
    (ctx, w, h) => ctx.drawImage(video, 0, 0, w, h),
    maxDim,
    quality
  );
  return { dataUrl, mimeType: 'image/jpeg' };
}

export async function createThumbnailDataUrl(
  sourceDataUrl: string,
  maxDim = 240
): Promise<string | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Thumbnail generation failed'));
      el.src = sourceDataUrl;
    });

    return drawResizedToCanvas(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      maxDim,
      0.65
    );
  } catch {
    return null;
  }
}
