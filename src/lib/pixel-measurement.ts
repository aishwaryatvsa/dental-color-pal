import Color from 'colorjs.io';

export type Lab = [number, number, number];
export const sampleRegion = { x: 0.25, y: 0.40, width: 0.06, height: 0.10 };

export function rgbToLabD65(rgb: [number, number, number]): Lab {
  const [L, a, b] = new Color('srgb', [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255]).to('lab-d65').coords;
  if (L === null || a === null || b === null) throw new Error('Invalid color coordinates.');
  return [L, a, b];
}

export function medianLab(pixels: Uint8ClampedArray): Lab {
  const channels: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] === 0) continue;
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    if (r === undefined || g === undefined || b === undefined) continue;
    const lab = rgbToLabD65([r, g, b]);
    channels[0].push(lab[0]); channels[1].push(lab[1]); channels[2].push(lab[2]);
  }
  if (!channels[0].length) throw new Error('No photo pixels available.');
  function median(values: number[]) {
    values.sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    const upper = values[middle], lower = values[middle - 1];
    if (upper === undefined) throw new Error('No photo pixels available.');
    return values.length % 2 || lower === undefined ? upper : (lower + upper) / 2;
  }
  return [median(channels[0]), median(channels[1]), median(channels[2])];
}

export function measurePhotoLab(src: string): Promise<Lab> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const c = document.createElement('canvas');
      c.width = image.naturalWidth; c.height = image.naturalHeight;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return reject(new Error('Canvas unavailable'));
      ctx.drawImage(image, 0, 0);
      try {
        resolve(medianLab(ctx.getImageData(Math.round(sampleRegion.x * c.width), Math.round(sampleRegion.y * c.height), Math.round(sampleRegion.width * c.width), Math.round(sampleRegion.height * c.height)).data));
      } catch (e) { reject(e); }
    };
    image.onerror = () => reject(new Error('Image failed'));
    image.src = src;
  });
}

export function deltaEab(measured: Lab, reference: Lab): number {
  return Math.hypot(measured[0] - reference[0], measured[1] - reference[1], measured[2] - reference[2]);
}

export function parseReference(values: string[]): Lab | null {
  if (values.length !== 3 || values.some(value => !value.trim())) return null;
  const [L, a, b] = values.map(Number);
  if (L === undefined || a === undefined || b === undefined) return null;
  if (![L, a, b].every(Number.isFinite) || L < 0 || L > 100 || Math.abs(a) > 128 || Math.abs(b) > 128) return null;
  return [L, a, b];
}