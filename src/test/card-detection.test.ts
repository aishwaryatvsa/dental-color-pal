import { describe, expect, it } from 'vitest';
import { detectCard, homography, project, RECT_H, RECT_W, rectCorners } from '@/lib/card-detection';
import { CALIBRATION_CARD } from '@/data/calibrationCard';

/** Synthetic 600x500 photo: dark-red background, upright spec card at 10 px/mm with QR texture and three patches. */
function syntheticPhoto(ox = 150, oy = 60, s = 10) {
  const width = 600, height = 500, data = new Uint8ClampedArray(width * height * 4);
  const set = (x: number, y: number, c: number[]) => { const i = (y * width + x) * 4; data[i] = c[0]!; data[i + 1] = c[1]!; data[i + 2] = c[2]!; data[i + 3] = 255; };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) set(x, y, [110, 40, 45]);
  const L = CALIBRATION_CARD.layout;
  for (let my = 0; my < L.rectHeightMm * s; my++) for (let mx = 0; mx < L.rectWidthMm * s; mx++) {
    const xm = mx / s, ym = my / s; let c = [242, 242, 242];
    if (ym > 1.5 && ym < 9 && xm > 6 && xm < 14 && (Math.floor(xm * 2) + Math.floor(ym * 2)) % 2) c = [15, 15, 15];
    const fills: Record<string, number[]> = { white: [250, 250, 250], gray18: [118, 118, 118], black: [10, 10, 10] };
    for (const p of CALIBRATION_CARD.patches) if (Math.abs(xm - (L.anchorMm.x + p.xMm)) < L.patchSizeMm / 2 && Math.abs(ym - (L.anchorMm.y + p.yMm)) < L.patchSizeMm / 2) c = fills[p.id]!;
    set(ox + mx, oy + my, c);
  }
  return { data, width, height };
}

describe('calibration card detection', () => {
  it('homography maps the rectified corners onto the image corners', () => {
    const q = [{ x: 10, y: 20 }, { x: 210, y: 30 }, { x: 220, y: 350 }, { x: 5, y: 340 }];
    const h = homography(rectCorners, q);
    rectCorners.forEach((c, i) => { const p = project(h, c); expect(p.x).toBeCloseTo(q[i]!.x, 6); expect(p.y).toBeCloseTo(q[i]!.y, 6); });
    expect(RECT_W).toBe(200); expect(RECT_H).toBe(320);
  });
  it('finds the card and samples white, 18% gray and black automatically', () => {
    const d = detectCard(syntheticPhoto());
    expect(d).not.toBeNull();
    const L = Object.fromEntries(d!.samples.map(s => [s.id, s.lab[0]]));
    expect(L['white']).toBeGreaterThan(95); expect(Math.abs(L['gray18']! - 49.7)).toBeLessThan(2); expect(L['black']).toBeLessThan(6);
  });
  it('returns null when there is no card so manual fallback is offered', () => {
    const blank = { data: new Uint8ClampedArray(300 * 200 * 4).fill(90), width: 300, height: 200 };
    expect(detectCard(blank)).toBeNull();
  });
});
