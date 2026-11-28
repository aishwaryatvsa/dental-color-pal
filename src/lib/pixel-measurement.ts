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
export type ShadeReference = { shade: string; lab: Lab };
export type ShadeMatch = { shade: string; deltaE00: number };

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

export function labToSrgb(lab: Lab): [number, number, number] {
  const c = new Color('lab-d65', lab).to('srgb').coords;
  return [c[0] ?? 0, c[1] ?? 0, c[2] ?? 0];
}

/** Per-channel gain in linear RGB that maps the photographed gray patch onto its measured reference value. */
export function grayCorrection(photoGray: Lab, referenceGray: Lab): [number, number, number] {
  const seen = labToSrgb(photoGray).map(toLinear);
  const target = labToSrgb(referenceGray).map(toLinear);
  return [0, 1, 2].map(i => { const s = seen[i] ?? 0; if (s <= 0.001) throw new Error('Gray patch is too dark to calibrate.'); return (target[i] ?? 0) / s; }) as [number, number, number];
}

export function applyCorrection(lab: Lab, gain: [number, number, number]): Lab {
  const rgb = labToSrgb(lab).map((v, i) => Math.min(1, Math.max(0, toGamma(toLinear(Math.max(0, v)) * gain[i]!))));
  return rgbToLabD65([rgb[0]! * 255, rgb[1]! * 255, rgb[2]! * 255]);
}

export function deltaE00(a: Lab, b: Lab): number {
  return new Color('lab-d65', a).deltaE(new Color('lab-d65', b), '2000');
}

export function rankShades(measured: Lab, library: ShadeReference[]): ShadeMatch[] {
  return library.map(r => ({ shade: r.shade, deltaE00: deltaE00(measured, r.lab) })).sort((x, y) => x.deltaE00 - y.deltaE00);
}

/** Parses lines like "2M2, 78.4, 1.9, 18.7". Returns null on any invalid line. */
export function parseShadeLibrary(text: string): ShadeReference[] | null {
  const rows = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!rows.length) return null;
  const out: ShadeReference[] = [];
  for (const row of rows) {
    const [shade, ...rest] = row.split(/[,;\t]/).map(s => s.trim());
    const lab = parseReference(rest);
    if (!shade || !lab) return null;
    out.push({ shade: shade.toUpperCase(), lab });
  }
  return out;
}

export function sampleAt(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number): Lab {
  const x = Math.max(0, Math.round(cx - radius)), y = Math.max(0, Math.round(cy - radius));
  const size = Math.max(1, Math.round(radius * 2));
  return medianLab(ctx.getImageData(x, y, Math.min(size, ctx.canvas.width - x), Math.min(size, ctx.canvas.height - y)).data);
}

export type Gain = { gain: [number, number, number]; offset: [number, number, number] };

/** Per-channel linear-RGB fit from sampled card patches to their reference values. One patch: gain only; two or more: least-squares gain + offset. */
export function patchCorrection(pairs: { seen: Lab; target: Lab }[]): Gain {
  if (!pairs.length) throw new Error('Sample at least one calibration patch.');
  const seen = pairs.map(p => labToSrgb(p.seen).map(v => toLinear(Math.max(0, v))));
  const target = pairs.map(p => labToSrgb(p.target).map(v => toLinear(Math.max(0, v))));
  const gain = [0, 0, 0] as [number, number, number], offset = [0, 0, 0] as [number, number, number];
  for (let c = 0; c < 3; c++) {
    const xs = seen.map(s => s[c] ?? 0), ys = target.map(t => t[c] ?? 0);
    const n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    const vx = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
    if (n >= 2 && vx > 1e-6) {
      gain[c] = xs.reduce((a, x, i) => a + (x - mx) * ((ys[i] ?? 0) - my), 0) / vx; offset[c] = my - (gain[c] ?? 0) * mx;
    } else {
      if (mx <= 0.001) throw new Error('Sample a lighter patch (white or gray) to calibrate.');
      gain[c] = my / mx;
    }
  }
  return { gain, offset };
}

export function applyPatchCorrection(lab: Lab, { gain, offset }: Gain): Lab {
  const rgb = labToSrgb(lab).map((v, i) => Math.min(1, Math.max(0, toGamma(Math.max(0, toLinear(Math.max(0, v)) * gain[i]! + offset[i]!)))));
  return rgbToLabD65([rgb[0]! * 255, rgb[1]! * 255, rgb[2]! * 255]);
}

/** sRGB 0-255 (D65) expected for a target L*a*b*, plus linear-light reflectance per channel. */
export function expectedSrgb(lab: Lab): { rgb: [number, number, number]; linear: [number, number, number] } {
  const c = labToSrgb(lab).map(v => Math.min(1, Math.max(0, v)));
  return { rgb: c.map(v => Math.round(v * 255)) as [number, number, number], linear: c.map(toLinear) as [number, number, number] };
}
