export type PatchId = 'white' | 'gray18' | 'black';
export interface CalibrationPatch {
  id: PatchId;
  label: string;
  xMm: number;
  yMm: number;
  targetLab: { L: number; a: number; b: number };
  targetRgb: { r: number; g: number; b: number };
}

export const CALIBRATION_CARD = {
  name: 'AcuShade reference card',
  widthMm: 32,
  heightMm: 20,
  fiducial: { type: 'Micro-QR', version: 'M4', modules: 17 },
  /** Target scale after perspective homography. */
  mmPerPixel: 0.1,
  /** Patch offsets are in mm from the Micro-QR anchor. */
  patches: [
    { id: 'white', label: 'White', xMm: 0, yMm: 0, targetLab: { L: 100.0, a: 0.0, b: 0.0 }, targetRgb: { r: 255, g: 255, b: 255 } },
    { id: 'gray18', label: '18% gray', xMm: 0, yMm: 8, targetLab: { L: 53.4, a: 0.0, b: 0.0 }, targetRgb: { r: 118, g: 118, b: 118 } },
    { id: 'black', label: 'Black', xMm: 0, yMm: 16, targetLab: { L: 0.0, a: 0.0, b: 0.0 }, targetRgb: { r: 0, g: 0, b: 0 } },
  ] satisfies CalibrationPatch[],
} as const;

export function defaultPatchLab(): Record<PatchId, [number, number, number]> {
  return Object.fromEntries(CALIBRATION_CARD.patches.map(p => [p.id, [p.targetLab.L, p.targetLab.a, p.targetLab.b]])) as Record<PatchId, [number, number, number]>;
}
