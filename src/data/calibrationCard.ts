export type PatchId = 'white' | 'gray18' | 'black';
export interface CalibrationPatch {
  id: PatchId;
  label: string;
  xMm: number;
  yMm: number;
  targetLab: { L: number; a: number; b: number };
}

export const CALIBRATION_CARD = {
  name: 'AcuShade reference card',
  widthMm: 32,
  heightMm: 20,
  fiducial: { type: 'Micro-QR', version: 'M4', modules: 17 },
  /** Target scale after perspective homography. */
  mmPerPixel: 0.1,
  /** Card is read long side vertical (20 mm wide x 32 mm tall) with the Micro-QR at the top.
   *  The anchor is the white patch centre measured from the card's top-left corner. */
  layout: { rectWidthMm: 20, rectHeightMm: 32, anchorMm: { x: 10, y: 13 }, patchSizeMm: 5, sampleFraction: 0.5 },
  /** Patch offsets are in mm from the Micro-QR anchor. */
  patches: [
    { id: 'white', label: 'White', xMm: 0, yMm: 0, targetLab: { L: 100.0, a: 0.0, b: 0.0 } },
    { id: 'gray18', label: '18% gray', xMm: 0, yMm: 8, targetLab: { L: 53.4, a: 0.0, b: 0.0 } },
    { id: 'black', label: 'Black', xMm: 0, yMm: 16, targetLab: { L: 0.0, a: 0.0, b: 0.0 } },
  ] satisfies CalibrationPatch[],
} as const;

/** Expected sRGB (0-255) is always derived from the active L*a*b* target, so the two can never disagree. */
export { expectedSrgb } from '@/lib/pixel-measurement';

export function defaultPatchLab(): Record<PatchId, [number, number, number]> {
  return Object.fromEntries(CALIBRATION_CARD.patches.map(p => [p.id, [p.targetLab.L, p.targetLab.a, p.targetLab.b]])) as Record<PatchId, [number, number, number]>;
}
