const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '');

export const FALLBACK_IMAGE = '/images/sample-necklace-1.webp';

/** Widths must match "images.sizes" in vercel.json. */
export type ImageWidth = 160 | 480 | 828 | 1200;

/**
 * Product photos are uploaded at full size. On the published site, ask Vercel for a
 * small WebP copy instead. Locally (no Vercel) the original is used.
 */
export const resizedImage = (url: string, width: ImageWidth): string => {
  if (!import.meta.env.PROD || !SUPABASE_URL || !url.startsWith(`${SUPABASE_URL}/storage/`)) return url;
  if (typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname)) return url;
  return `/_vercel/image?url=${encodeURIComponent(url)}&w=${width}&q=75`;
};

const MAX_SIDE = 1400;

/** Shrink a photo in the browser before upload. Returns the original if that would not help. */
export const compressImage = async (file: File): Promise<File> => {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    // Safari may fall back to JPEG/PNG output, so keep a white base for transparent images.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const toBlob = (type: string) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82));
    let blob = await toBlob('image/webp');
    if (blob?.type !== 'image/webp') blob = await toBlob('image/jpeg');
    if (!blob || blob.size >= file.size) return file;

    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.${ext}`, { type: blob.type });
  } catch {
    return file;
  }
};
