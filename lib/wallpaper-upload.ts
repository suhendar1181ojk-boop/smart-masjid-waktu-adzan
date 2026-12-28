import { MAX_CUSTOM_WALLPAPERS } from './tv-themes';
import type { TvCustomWallpaper } from './types';

export const ALLOWED_WALLPAPER_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

export const MAX_WALLPAPER_INPUT_BYTES = 10 * 1024 * 1024;
export const MAX_WALLPAPER_TARGET_BYTES = 340 * 1024;

export function validateWallpaperFileMeta(file: {
  type: string;
  size: number;
  name: string;
}): { ok: boolean; error?: string } {
  const mime = (file.type || '').toLowerCase();
  if (!ALLOWED_WALLPAPER_MIME_TYPES.includes(mime as (typeof ALLOWED_WALLPAPER_MIME_TYPES)[number])) {
    return {
      ok: false,
      error: `Format "${file.name}" tidak didukung. Gunakan gambar JPG, PNG, atau WebP.`,
    };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return {
      ok: false,
      error: `Berkas "${file.name}" kosong atau tidak dapat dibaca.`,
    };
  }
  if (file.size > MAX_WALLPAPER_INPUT_BYTES) {
    return {
      ok: false,
      error: `Ukuran "${file.name}" melebihi batas 10 MB. Pilih gambar yang lebih kecil.`,
    };
  }
  return { ok: true };
}

export function deriveWallpaperName(filename: string): string {
  const base = (filename || 'Foto Masjid')
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return 'Foto Masjid';
  const titled = base.charAt(0).toUpperCase() + base.slice(1);
  return titled.length > 42 ? titled.slice(0, 42).trim() : titled;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const b64 = dataUrl.slice(commaIdx + 1).trim();
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

export function formatBytesShort(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function canAddMoreWallpapers(currentCount: number): boolean {
  return currentCount < MAX_CUSTOM_WALLPAPERS;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gambar tidak dapat dimuat atau berkas rusak.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca data gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

function renderCanvasJpeg(
  img: HTMLImageElement,
  maxWidth: number,
  maxHeight: number,
  quality: number
): string {
  const natW = img.naturalWidth || img.width || 1280;
  const natH = img.naturalHeight || img.height || 720;
  const ratio = Math.min(1, maxWidth / natW, maxHeight / natH);
  const w = Math.max(1, Math.round(natW * ratio));
  const h = Math.max(1, Math.round(natH * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia di browser ini.');
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressWallpaperFile(file: File): Promise<TvCustomWallpaper> {
  const validation = validateWallpaperFileMeta({
    type: file.type,
    size: file.size,
    name: file.name,
  });
  if (!validation.ok) {
    throw new Error(validation.error || 'Berkas gambar tidak valid.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  let compressed = renderCanvasJpeg(img, 1280, 720, 0.8);
  let byteSize = estimateDataUrlBytes(compressed);

  if (byteSize > MAX_WALLPAPER_TARGET_BYTES) {
    compressed = renderCanvasJpeg(img, 1080, 608, 0.65);
    byteSize = estimateDataUrlBytes(compressed);
  }
  if (byteSize > MAX_WALLPAPER_TARGET_BYTES) {
    compressed = renderCanvasJpeg(img, 960, 540, 0.56);
    byteSize = estimateDataUrlBytes(compressed);
  }

  const randomSuffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  return {
    id: `WP-${Date.now()}-${randomSuffix}`,
    name: deriveWallpaperName(file.name),
    imageUrl: compressed,
    sizeBytes: byteSize,
    uploadedAt: new Date().toISOString(),
  };
}
