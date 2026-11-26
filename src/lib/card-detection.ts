import { CALIBRATION_CARD, type PatchId } from '@/data/calibrationCard';
import { rgbToLabD65, type Lab } from '@/lib/pixel-measurement';

export type Pt = { x: number; y: number };
export type Quad = [Pt, Pt, Pt, Pt]; // TL, TR, BR, BL in image pixels, card upright (marker on top)
export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
export type PatchSample = { id: PatchId; lab: Lab; center: Pt; radius: number; count: number };
export type H = number[]; // 3x3 row-major, maps rectified px -> image px

const L = CALIBRATION_CARD.layout;
export const RECT_W = L.rectWidthMm / CALIBRATION_CARD.mmPerPixel; // 200 px
export const RECT_H = L.rectHeightMm / CALIBRATION_CARD.mmPerPixel; // 320 px

/** Solves the 3x3 homography mapping four source points onto four destination points (DLT, h33 = 1). */
export function homography(src: Pt[], dst: Pt[]): H {
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i]!, { x: u, y: v } = dst[i]!;
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let piv = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r]![c]!) > Math.abs(A[piv]![c]!)) piv = r;
    if (Math.abs(A[piv]![c]!) < 1e-12) throw new Error('Degenerate corners.');
    [A[c], A[piv]] = [A[piv]!, A[c]!];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r]![c]! / A[c]![c]!; for (let k = c; k < 9; k++) A[r]![k]! -= f * A[c]![k]!; }
  }
  return [...A.map((row, i) => row[8]! / row[i]!), 1];
}

export function project(h: H, p: Pt): Pt {
  const w = h[6]! * p.x + h[7]! * p.y + h[8]!;
  return { x: (h[0]! * p.x + h[1]! * p.y + h[2]!) / w, y: (h[3]! * p.x + h[4]! * p.y + h[5]!) / w };
}

export const rectCorners: Quad = [{ x: 0, y: 0 }, { x: RECT_W, y: 0 }, { x: RECT_W, y: RECT_H }, { x: 0, y: RECT_H }];
export const rectToImage = (q: Quad) => homography(rectCorners, q);

function px(img: Pixels, p: Pt): [number, number, number] | null {
  const x = Math.round(p.x), y = Math.round(p.y);
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return null;
  const i = (y * img.width + x) * 4;
  return [img.data[i]!, img.data[i + 1]!, img.data[i + 2]!];
}

/** Finds the largest bright, neutral region (the card) and returns its four outer corners, or null. */
export function findCardQuad(img: Pixels): Quad | null {
  const s = Math.min(1, 400 / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * s)), h = Math.max(1, Math.round(img.height * s));
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = px(img, { x: x / s, y: y / s }); if (!c) continue;
    const mn = Math.min(...c), mx = Math.max(...c);
    if (mn > 165 && mx - mn < 22) mask[y * w + x] = 1;
  }
  // Close small gaps (QR modules, patch borders) with a 2 px dilation.
  const dil = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!mask[y * w + x]) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h) dil[Y * w + X] = 1; }
  }
  const label = new Int32Array(w * h); let best: number[] = [];
  const stack: number[] = [];
  for (let i = 0, n = 1; i < w * h; i++) {
    if (!dil[i] || label[i]) continue;
    const comp: number[] = []; stack.push(i); label[i] = n;
    while (stack.length) {
      const j = stack.pop()!; comp.push(j); const x = j % w, y = (j / w) | 0;
      for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, y > 0 ? j - w : -1, y < h - 1 ? j + w : -1]) if (k >= 0 && dil[k] && !label[k]) { label[k] = n; stack.push(k); }
    }
    if (comp.length > best.length) best = comp; n++;
  }
  if (best.length < w * h * 0.01) return null;
  let tl = Infinity, br = -Infinity, tr = -Infinity, bl = Infinity; const q: Pt[] = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }];
  for (const j of best) {
    const x = j % w, y = (j / w) | 0;
    if (x + y < tl) { tl = x + y; q[0] = { x, y }; }
    if (x - y > tr) { tr = x - y; q[1] = { x, y }; }
    if (x + y > br) { br = x + y; q[2] = { x, y }; }
    if (x - y < bl) { bl = x - y; q[3] = { x, y }; }
  }
  const quad = q.map(p => ({ x: p.x / s, y: p.y / s })) as Quad;
  const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
  const wide = (d(quad[0], quad[1]) + d(quad[3], quad[2])) / 2, tall = (d(quad[0], quad[3]) + d(quad[1], quad[2])) / 2;
  if (Math.min(wide, tall) < 20) return null;
  const ratio = Math.max(wide, tall) / Math.min(wide, tall), spec = L.rectHeightMm / L.rectWidthMm;
  if (ratio < spec * 0.75 || ratio > spec * 1.3) return null;
  // Read long side vertical: rotate a landscape quad 90°.
  return wide > tall ? [quad[3], quad[0], quad[1], quad[2]] : quad;
}

/** Counts light/dark transitions in a band of the rectified card; a QR marker produces many. */
function texture(img: Pixels, h: H, y0: number, y1: number): number {
  let t = 0;
  for (let v = y0; v < y1; v += 4) { let prev: boolean | null = null; for (let u = 10; u < RECT_W - 10; u += 2) { const c = px(img, project(h, { x: u, y: v })); if (!c) continue; const dark = c[0] + c[1] + c[2] < 300; if (prev !== null && dark !== prev) t++; prev = dark; } }
  return t;
}

/** Puts the marker at the top: flips the quad 180° if the lower band has more QR-like texture. */
export function orientQuad(img: Pixels, q: Quad): Quad {
  const h = rectToImage(q);
  return texture(img, h, 0, RECT_H * 0.3) >= texture(img, h, RECT_H * 0.7, RECT_H) ? q : [q[2], q[3], q[0], q[1]];
}

/** Samples a centred interior disc of each patch, trims the brightest/darkest 10% (glare, borders), averages RGB, converts to Lab. */
export function samplePatches(img: Pixels, q: Quad): PatchSample[] {
  const h = rectToImage(q), step = 1, scale = 1 / CALIBRATION_CARD.mmPerPixel;
  const r = (L.patchSizeMm * L.sampleFraction / 2) * scale;
  return CALIBRATION_CARD.patches.map(p => {
    const cx = (L.anchorMm.x + p.xMm) * scale, cy = (L.anchorMm.y + p.yMm) * scale;
    const vals: [number, number, number][] = [];
    for (let v = -r; v <= r; v += step) for (let u = -r; u <= r; u += step) { if (u * u + v * v > r * r) continue; const c = px(img, project(h, { x: cx + u, y: cy + v })); if (c) vals.push(c); }
    if (!vals.length) throw new Error('Patch lies outside the photo.');
    vals.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
    const cut = Math.floor(vals.length * 0.1), kept = vals.slice(cut, vals.length - cut || undefined);
    const mean = [0, 1, 2].map(i => kept.reduce((a, c) => a + c[i]!, 0) / kept.length) as [number, number, number];
    const center = project(h, { x: cx, y: cy }), edge = project(h, { x: cx + r, y: cy });
    return { id: p.id, lab: rgbToLabD65(mean), center, radius: Math.hypot(edge.x - center.x, edge.y - center.y), count: kept.length };
  });
}

/** Sanity check: white brighter than gray brighter than black, all near-neutral. */
export function patchesLookValid(s: PatchSample[]): boolean {
  const get = (id: PatchId) => s.find(p => p.id === id)?.lab;
  const w = get('white'), g = get('gray18'), b = get('black');
  if (!w || !g || !b) return false;
  return w[0] - g[0] > 15 && g[0] - b[0] > 15 && [w, g, b].every(l => Math.hypot(l[1], l[2]) < 15);
}

export type Detection = { quad: Quad; samples: PatchSample[]; valid: boolean };

export function detectCard(img: Pixels): Detection | null {
  const found = findCardQuad(img); if (!found) return null;
  const quad = orientQuad(img, found);
  const samples = samplePatches(img, quad), valid = patchesLookValid(samples);
  if (!valid) return null;
  return { quad, samples, valid };
}
