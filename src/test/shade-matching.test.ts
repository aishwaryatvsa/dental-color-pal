import { describe, expect, it } from 'vitest';
import { applyCorrection, grayCorrection, parseShadeLibrary, rankShades } from '@/lib/pixel-measurement';

describe('measured shade matching', () => {
  it('picks the library shade with the smallest ΔE00', () => {
    const lib = parseShadeLibrary('1M1, 85, 0, 10\n2M2, 78.4, 1.9, 18.7\n3M3, 70, 4, 28')!;
    expect(rankShades([78, 2, 18.5], lib)[0]?.shade).toBe('2M2');
  });
  it('rejects a library with an invalid row', () => {
    expect(parseShadeLibrary('2M2, 78.4, 1.9\n')).toBeNull();
  });
  it('gray correction maps the photographed gray onto its reference', () => {
    const gain = grayCorrection([45, 3, 6], [50, 0, 0]);
    const fixed = applyCorrection([45, 3, 6], gain);
    expect(fixed[0]).toBeCloseTo(50, 0); expect(Math.abs(fixed[1])).toBeLessThan(0.6); expect(Math.abs(fixed[2])).toBeLessThan(0.6);
  });
});

import { findClosestVita3DShades, VITA_3D_MASTER_29 } from '@/data/vita3dMaster';
describe('published VITA 3D-MASTER table', () => {
  it('contains all 29 shades', () => { expect(VITA_3D_MASTER_29).toHaveLength(29); });
  it('matches the published 2M2 coordinates to 2M2 within the 2.15 target', () => {
    const [best] = findClosestVita3DShades({ L: 78.3, a: 0.8, b: 19.0 });
    expect(best?.code).toBe('2M2'); expect(best?.withinAcuShadeTarget).toBe(true);
  });
  it('can exclude bleached shades', () => {
    expect(findClosestVita3DShades({ L: 89.6, a: -0.1, b: 7.1 }, { includeBleached: false })[0]?.isBleached).toBe(false);
  });
});
