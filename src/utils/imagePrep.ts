export interface PreparedLeafImage {
  previewUrl: string;
  base64: string;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
  byteSize: number;
  thumbnailDataUrl: string;
}

const ACCEPTED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const ACCEPTED_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'heic',
  'heif',
]);

const MAX_RAW_FILE_BYTES = 20 * 1024 * 1024; // 20 MB raw file cap before resize
const MAX_DIMENSION = 1280;
const THUMB_SIZE = 160;

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length > 0) {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Unable to decode this image format in your browser.'));
    img.src = src;
  });
}

function extractBase64FromDataUrl(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx !== -1 ? dataUrl.slice(idx + 1).replace(/\s+/g, '') : dataUrl.replace(/\s+/g, '');
}

function estimateBase64Bytes(base64: string): number {
  if (!base64) return 0;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function createThumbnail(img: HTMLImageElement): string {
  const w = img.naturalWidth || 160;
  const h = img.naturalHeight || 160;
  const canvas = document.createElement('canvas');
  const scale = Math.min(THUMB_SIZE / w, THUMB_SIZE / h, 1);
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.72);
}

export async function prepareLeafFile(file: File): Promise<PreparedLeafImage> {
  const lowerType = (file.type || '').toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const hasSupportedExt = ACCEPTED_EXTENSIONS.has(ext);
  const looksLikeHeic =
    lowerType === 'image/heic' ||
    lowerType === 'image/heif' ||
    ext === 'heic' ||
    ext === 'heif';

  if (!ACCEPTED_TYPES.has(lowerType) && !hasSupportedExt) {
    throw new Error(
      'Please choose a JPG, PNG, WebP, or HEIC photograph of a plant leaf.'
    );
  }

  if (file.size === 0) {
    throw new Error('The selected file is empty. Please choose another photograph.');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error(
      'This file is larger than 20 MB. Please select a smaller leaf photograph.'
    );
  }

  const rawDataUrl = await readBlobAsDataUrl(file);

  if (looksLikeHeic) {
    try {
      const img = await loadImageElement(rawDataUrl);
      return await compressDecodedImage(img, file.name);
    } catch {
      const base64 = extractBase64FromDataUrl(rawDataUrl);
      const byteSize = estimateBase64Bytes(base64);
      if (!base64 || byteSize === 0) {
        throw new Error('Could not encode this HEIC photo. Please try a JPG or PNG.');
      }
      if (byteSize > 9.5 * 1024 * 1024) {
        throw new Error(
          'HEIC photo exceeds 9.5 MB. Please convert it to JPG or take a new photo.'
        );
      }
      return {
        previewUrl: rawDataUrl,
        base64,
        mimeType: lowerType || 'image/heic',
        fileName: file.name,
        width: 0,
        height: 0,
        byteSize,
        thumbnailDataUrl: '',
      };
    }
  }

  const img = await loadImageElement(rawDataUrl);
  return await compressDecodedImage(img, file.name);
}

async function compressDecodedImage(
  img: HTMLImageElement,
  fileName: string
): Promise<PreparedLeafImage> {
  const origW = img.naturalWidth || 1000;
  const origH = img.naturalHeight || 1000;
  const scale = Math.min(MAX_DIMENSION / origW, MAX_DIMENSION / origH, 1);
  const targetW = Math.max(1, Math.round(origW * scale));
  const targetH = Math.max(1, Math.round(origH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable to prepare the photograph.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const outputMime = 'image/jpeg';
  const optimizedDataUrl = canvas.toDataURL(outputMime, 0.85);
  const base64 = extractBase64FromDataUrl(optimizedDataUrl);
  const byteSize = estimateBase64Bytes(base64);

  if (!base64 || byteSize === 0) {
    throw new Error('Failed to encode the uploaded leaf image. Please try another photo.');
  }

  const thumbnailDataUrl = createThumbnail(img);

  return {
    previewUrl: optimizedDataUrl,
    base64,
    mimeType: outputMime,
    fileName,
    width: targetW,
    height: targetH,
    byteSize,
    thumbnailDataUrl,
  };
}

export async function prepareSampleImageFromUrl(
  url: string,
  fileName: string
): Promise<PreparedLeafImage> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not load the sample leaf photograph.');
  }
  const blob = await response.blob();
  const dataUrl = await readBlobAsDataUrl(blob);
  const img = await loadImageElement(dataUrl);
  return await compressDecodedImage(img, fileName);
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return 'Unknown size';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
