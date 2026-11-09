import Color from 'colorjs.io';

export type Lab = [number, number, number];
export const sampleRegion = { x: 0.25, y: 0.40, width: 0.06, height: 0.10 };

export function rgbToLabD65(rgb: [number, number, number]): Lab {
  const values = new Color('srgb', rgb.map(value => value / 255)).to('lab-d65').coords;
  return [values[0], values[1], values[2]];
}

export function medianLab(pixels: Uint8ClampedArray): Lab {
  const channels: number[][] = [[], [], []];
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] === 0) continue;
    const lab = rgbToLabD65([pixels[i], pixels[i + 1], pixels[i + 2]]);
    lab.forEach((value, channel) => channels[channel].push(value));
  }
  if (!channels[0].length) throw new Error('No photo pixels available.');
  const medians = channels.map(values => {
    values.sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
  });
  return [medians[0], medians[1], medians[2]];
}

export function deltaEab(measured: Lab, reference: Lab): number {
  return Math.hypot(...measured.map((value, index) => value - reference[index]));
}

export function parseReference(values: string[]): Lab | null {
  if (values.length !== 3 || values.some(value => !value.trim())) return null;
  const [L, a, b] = values.map(Number);
  if (![L, a, b].every(Number.isFinite) || L < 0 || L > 100 || Math.abs(a) > 128 || Math.abs(b) > 128) return null;
  return [L, a, b];
}