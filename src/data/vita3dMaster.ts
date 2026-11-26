export interface Vita3DShade {
  code: string;
  valueGroup: 0 | 1 | 2 | 3 | 4 | 5;
  hue: 'L' | 'M' | 'R';
  chroma: number;
  isBleached: boolean;
  L: number;
  a: number;
  b: number;
  source: string;
}

export const VITA_3D_MASTER_29: Vita3DShade[] = [
  { code: '0M1', valueGroup: 0, hue: 'M', chroma: 1, isBleached: true, L: 89.6, a: -0.1, b: 7.1, source: 'Budde et al. 2024 (Table 2)' },
  { code: '0M2', valueGroup: 0, hue: 'M', chroma: 2, isBleached: true, L: 84.3, a: 0.3, b: 8.5, source: 'Budde et al. 2024 (Table 2)' },
  { code: '0M3', valueGroup: 0, hue: 'M', chroma: 3, isBleached: true, L: 85.7, a: -0.2, b: 9.7, source: 'Budde et al. 2024 (Table 2)' },

  { code: '1M1', valueGroup: 1, hue: 'M', chroma: 1, isBleached: false, L: 81.7, a: -0.1, b: 11.7, source: 'Budde et al. 2024 (Table 2)' },
  { code: '1M2', valueGroup: 1, hue: 'M', chroma: 2, isBleached: false, L: 80.9, a: -0.6, b: 16.1, source: 'Budde et al. 2024 (Table 2)' },

  { code: '2L1.5', valueGroup: 2, hue: 'L', chroma: 1.5, isBleached: false, L: 77.4, a: -0.3, b: 15.5, source: 'Budde et al. 2024 (Table 2)' },
  { code: '2L2.5', valueGroup: 2, hue: 'L', chroma: 2.5, isBleached: false, L: 78.1, a: -0.1, b: 22.6, source: 'Budde et al. 2024 (Table 2)' },
  { code: '2M1', valueGroup: 2, hue: 'M', chroma: 1, isBleached: false, L: 79.1, a: 0.8, b: 13.9, source: 'Budde et al. 2024 (Table 2)' },
  { code: '2M2', valueGroup: 2, hue: 'M', chroma: 2, isBleached: false, L: 78.3, a: 0.8, b: 19.0, source: 'Budde et al. 2024 (Table 2)' },
  { code: '2M3', valueGroup: 2, hue: 'M', chroma: 3, isBleached: false, L: 78.7, a: 1.0, b: 25.4, source: 'Budde et al. 2024 (Table 2)' },
  { code: '2R1.5', valueGroup: 2, hue: 'R', chroma: 1.5, isBleached: false, L: 79.4, a: 1.1, b: 17.1, source: 'Budde et al. 2024 (Table 2)' },
  { code: '2R2.5', valueGroup: 2, hue: 'R', chroma: 2.5, isBleached: false, L: 76.0, a: 1.1, b: 20.1, source: 'Budde et al. 2024 (Table 2)' },

  { code: '3L1.5', valueGroup: 3, hue: 'L', chroma: 1.5, isBleached: false, L: 72.0, a: 1.3, b: 19.4, source: 'Budde et al. 2024 (Table 2)' },
  { code: '3L2.5', valueGroup: 3, hue: 'L', chroma: 2.5, isBleached: false, L: 73.2, a: 1.8, b: 25.4, source: 'Budde et al. 2024 (Table 2)' },
  { code: '3M1', valueGroup: 3, hue: 'M', chroma: 1, isBleached: false, L: 72.9, a: 1.8, b: 15.7, source: 'Budde et al. 2024 (Table 2)' },
  { code: '3M2', valueGroup: 3, hue: 'M', chroma: 2, isBleached: false, L: 74.5, a: 2.4, b: 22.3, source: 'Budde et al. 2024 (Table 2)' },
  { code: '3M3', valueGroup: 3, hue: 'M', chroma: 3, isBleached: false, L: 73.3, a: 2.5, b: 27.5, source: 'Budde et al. 2024 (Table 2)' },
  { code: '3R1.5', valueGroup: 3, hue: 'R', chroma: 1.5, isBleached: false, L: 69.7, a: 2.5, b: 16.9, source: 'Budde et al. 2024 (Table 2)' },
  { code: '3R2.5', valueGroup: 3, hue: 'R', chroma: 2.5, isBleached: false, L: 72.6, a: 3.5, b: 26.0, source: 'Budde et al. 2024 (Table 2)' },

  { code: '4L1.5', valueGroup: 4, hue: 'L', chroma: 1.5, isBleached: false, L: 68.6, a: 2.8, b: 21.3, source: 'Budde et al. 2024 (Table 2)' },
  { code: '4L2.5', valueGroup: 4, hue: 'L', chroma: 2.5, isBleached: false, L: 68.1, a: 3.3, b: 28.5, source: 'Budde et al. 2024 (Table 2)' },
  { code: '4M1', valueGroup: 4, hue: 'M', chroma: 1, isBleached: false, L: 68.0, a: 2.7, b: 16.2, source: 'Budde et al. 2024 (Table 2)' },
  { code: '4M2', valueGroup: 4, hue: 'M', chroma: 2, isBleached: false, L: 68.9, a: 3.7, b: 24.0, source: 'Budde et al. 2024 (Table 2)' },
  { code: '4M3', valueGroup: 4, hue: 'M', chroma: 3, isBleached: false, L: 68.9, a: 4.5, b: 31.2, source: 'Budde et al. 2024 (Table 2)' },
  { code: '4R1.5', valueGroup: 4, hue: 'R', chroma: 1.5, isBleached: false, L: 65.8, a: 4.1, b: 20.1, source: 'Budde et al. 2024 (Table 2)' },
  { code: '4R2.5', valueGroup: 4, hue: 'R', chroma: 2.5, isBleached: false, L: 68.4, a: 4.7, b: 26.6, source: 'Budde et al. 2024 (Table 2)' },

  { code: '5M1', valueGroup: 5, hue: 'M', chroma: 1, isBleached: false, L: 63.1, a: 4.1, b: 18.5, source: 'Budde et al. 2024 (Table 2)' },
  { code: '5M2', valueGroup: 5, hue: 'M', chroma: 2, isBleached: false, L: 63.9, a: 5.7, b: 27.1, source: 'Budde et al. 2024 (Table 2)' },
  { code: '5M3', valueGroup: 5, hue: 'M', chroma: 3, isBleached: false, L: 65.0, a: 7.1, b: 35.3, source: 'Budde et al. 2024 (Table 2)' },
];

export function computeDeltaE76(
  c1: { L: number; a: number; b: number },
  c2: { L: number; a: number; b: number }
): number {
  return Math.sqrt(
    Math.pow(c1.L - c2.L, 2) +
    Math.pow(c1.a - c2.a, 2) +
    Math.pow(c1.b - c2.b, 2)
  );
}

export function findClosestVita3DShades(
  measured: { L: number; a: number; b: number },
  options?: { topN?: number; includeBleached?: boolean }
) {
  const topN = options?.topN ?? 3;
  const includeBleached = options?.includeBleached ?? true;

  return VITA_3D_MASTER_29
    .filter((shade) => includeBleached || !shade.isBleached)
    .map((shade) => {
      const deltaE = computeDeltaE76(measured, shade);
      return {
        ...shade,
        deltaE,
        withinAcuShadeTarget: deltaE <= 2.15,
      };
    })
    .sort((a, b) => a.deltaE - b.deltaE)
    .slice(0, topN);
}