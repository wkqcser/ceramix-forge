const toHex = (value: number) => clampChannel(value).toString(16).padStart(2, '0');

const clampChannel = (value: number) => Math.max(0, Math.min(255, Math.round(value)));

const loadImage = (dataUrl: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unable to read image input.'));
    image.src = dataUrl;
  });

const getSaturation = (r: number, g: number, b: number) => {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === 0) return 0;
  return (max - min) / max;
};

const getLuminance = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

export async function analyzeImageDataUrl(dataUrl: string): Promise<string | null> {
  const image = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  const maxSize = 64;
  const ratio = Math.min(maxSize / image.width, maxSize / image.height, 1);
  const width = Math.max(1, Math.round(image.width * ratio));
  const height = Math.max(1, Math.round(image.height * ratio));

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;

  context.drawImage(image, 0, 0, width, height);

  const pixels = context.getImageData(0, 0, width, height).data;
  const buckets = new Map<string, { r: number; g: number; b: number; score: number; count: number }>();

  for (let index = 0; index < pixels.length; index += 16) {
    const r = pixels[index];
    const g = pixels[index + 1];
    const b = pixels[index + 2];
    const alpha = pixels[index + 3];

    if (alpha < 48) continue;

    const saturation = getSaturation(r, g, b);
    const luminance = getLuminance(r, g, b);
    const isFlatLightBackground = saturation < 0.08 && luminance > 0.9;
    if (isFlatLightBackground) continue;

    const qr = clampChannel(Math.round(r / 32) * 32);
    const qg = clampChannel(Math.round(g / 32) * 32);
    const qb = clampChannel(Math.round(b / 32) * 32);
    const key = `${qr}-${qg}-${qb}`;
    const weight = 1 + saturation * 2 + (1 - Math.abs(luminance - 0.55));
    const bucket = buckets.get(key) ?? { r: 0, g: 0, b: 0, score: 0, count: 0 };

    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    bucket.score += weight;
    bucket.count += 1;
    buckets.set(key, bucket);
  }

  const best = Array.from(buckets.values()).sort((a, b) => b.score - a.score)[0];
  if (!best || best.count === 0) return null;

  const r = best.r / best.count;
  const g = best.g / best.count;
  const b = best.b / best.count;

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
