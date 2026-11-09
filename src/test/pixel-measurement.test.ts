import { describe, expect, it } from 'vitest';
import { deltaEab, medianLab, parseReference, rgbToLabD65 } from '@/lib/pixel-measurement';

describe('independent image pixel measurements', () => {
  it('converts sRGB white and black to D65 Lab', () => {
    expect(rgbToLabD65([255, 255, 255])[0]).toBeCloseTo(100, 3);
    expect(rgbToLabD65([0, 0, 0])).toEqual([0, 0, 0]);
  });
  it('converts sRGB red using D65 rather than D50', () => {
    const lab = rgbToLabD65([255, 0, 0]);
    expect(lab[0]).toBeCloseTo(53.237, 2);
    expect(lab[1]).toBeCloseTo(80.09, 1);
    expect(lab[2]).toBeCloseTo(67.203, 2);
  });
  it('computes Euclidean distance from independently supplied values', () => {
    expect(deltaEab([70, 2, 10], [73, 6, 10])).toBe(5);
    expect(deltaEab([70, 2, 10], [70, 2, 10])).toBe(0);
  });
  it('uses the median rather than a bright outlier', () => {
    const lab = medianLab(new Uint8ClampedArray([100, 100, 100, 255, 100, 100, 100, 255, 255, 255, 255, 255]));
    expect(lab[0]).toBeCloseTo(rgbToLabD65([100, 100, 100])[0], 5);
  });
  it('leaves comparison unavailable without a complete reference', () => {
    expect(parseReference(['', '', ''])).toBeNull();
    expect(parseReference(['101', '0', '0'])).toBeNull();
    expect(parseReference(['70', '2', '10'])).toEqual([70, 2, 10]);
  });
});