import { describe, expect, it } from 'vitest';
import { estimateReportText, normalizeEstimate, type ShadeEstimate } from '@/lib/shade-estimate';

const valid: ShadeEstimate = { suitable: true, shade: '2M2', confidence: 64, referenceCardVisible: true, evidence: ['Ivory enamel'], limitations: ['Uncalibrated camera'], nextStep: 'Verify physically.' };
describe('AI shade estimate safeguards', () => {
  it('suppresses shade and confidence without a reference', () => {
    expect(normalizeEstimate({ ...valid, referenceCardVisible: false })).toMatchObject({ suitable: false, shade: null, confidence: null });
  });
  it('rejects unsupported shades', () => {
    expect(normalizeEstimate({ ...valid, shade: 'AcuScore 100' }).shade).toBeNull();
  });
  it('caps subjective confidence below 85%', () => {
    expect(normalizeEstimate({ ...valid, confidence: 99 }).confidence).toBe(84);
  });
  it('exports evidence and clearly separates estimates from measurements', () => {
    const text = estimateReportText('photo.jpg',valid);
    expect(text).toContain('2M2'); expect(text).toContain('64%'); expect(text).toContain('Ivory enamel');
    expect(text).toContain('No CIELAB or delta-E measurements were performed');
  });
});