import { IMAGE_MAX_BYTES, IMAGE_MAX_SIDE, fitSize } from './schema';

export class ImageError extends Error {
  readonly code: 'not_image' | 'unreadable' | 'too_heavy';
  constructor(code: 'not_image' | 'unreadable' | 'too_heavy') {
    super(code);
    this.code = code;
  }
}

const toBase64 = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
};

/**
 * Réduit une image collée ou choisie, la convertit en WebP et la renvoie en base64 (sans préfixe).
 * Le serveur n'accepte que ce format. Une image animée n'en garde que la première image.
 */
export async function fileToWebpBase64(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new ImageError('not_image');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageError('unreadable');
  }
  const { width, height } = fitSize(bitmap.width, bitmap.height, IMAGE_MAX_SIDE);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  for (const quality of [0.85, 0.72, 0.6, 0.5]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality),
    );
    if (!blob || blob.type !== 'image/webp') throw new ImageError('unreadable');
    if (blob.size <= IMAGE_MAX_BYTES) return toBase64(blob);
  }
  throw new ImageError('too_heavy');
}
