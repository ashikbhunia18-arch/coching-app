const MAX_SOURCE_BYTES = 10 * 1024 * 1024;
const MAX_DATA_URL_LENGTH = 55000;

export function getUserInitials(name?: string, email?: string): string {
  const source = (name || '').trim() || (email || '').split('@')[0] || 'S';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image file.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not load the selected image.'));
    reader.readAsDataURL(file);
  });
}

function drawSquareAvatar(
  img: HTMLImageElement,
  size: number,
  quality: number,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not available in this browser.');
  }

  // White background behind transparent PNGs when exporting JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);

  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  const cropSide = Math.min(natW, natH);
  const sx = Math.max(0, (natW - cropSide) / 2);
  const sy = Math.max(0, (natH - cropSide) / 2);

  ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressImageToAvatarDataUrl(file: File): Promise<string> {
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.type === 'image/svg+xml') {
    throw new Error('SVG files are not supported for profile photos. Choose JPG, PNG, or WebP.');
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('Image is too large. Please choose a photo under 10 MB.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const attempts: Array<{ size: number; quality: number }> = [
    { size: 160, quality: 0.78 },
    { size: 144, quality: 0.68 },
    { size: 128, quality: 0.58 },
    { size: 112, quality: 0.5 },
  ];

  for (const { size, quality } of attempts) {
    const out = drawSquareAvatar(img, size, quality);
    if (out.length <= MAX_DATA_URL_LENGTH) {
      return out;
    }
  }

  throw new Error('Could not compress this image enough. Please try a simpler photo.');
}
