import { z } from 'zod';

export const shadeEstimateSchema = z.object({
  suitable: z.boolean(),
  shade: z.string().nullable(),
  confidence: z.number().nullable(),
  referenceCardVisible: z.boolean(),
  evidence: z.array(z.string()),
  limitations: z.array(z.string()),
  nextStep: z.string(),
});
export type ShadeEstimate = z.infer<typeof shadeEstimateSchema>;
export type EstimateResponse = { ok: true; estimate: ShadeEstimate; model: string; runId: string | undefined } | { ok: false; error: string; status: number };

export const vitaShades = ['1M1','1M2','2L1.5','2L2.5','2M1','2M2','2M3','2R1.5','2R2.5','3L1.5','3L2.5','3M1','3M2','3M3','3R1.5','3R2.5','4L1.5','4L2.5','4M1','4M2','4M3','4R1.5','4R2.5','5M1','5M2','5M3'];

export function normalizeEstimate(value: ShadeEstimate): ShadeEstimate {
  const shade = value.shade?.trim().toUpperCase() ?? null;
  const suitable = value.suitable && value.referenceCardVisible && shade !== null && vitaShades.includes(shade);
  return { ...value, suitable, shade: suitable ? shade : null,
    confidence: suitable && value.confidence !== null && Number.isFinite(value.confidence) ? Math.round(Math.max(0,Math.min(100,value.confidence))) : null,
    evidence: value.evidence.slice(0,4).map(s=>s.slice(0,500)),
    limitations: value.limitations.slice(0,4).map(s=>s.slice(0,500)), nextStep: value.nextStep.slice(0,600) };
}

export function estimateReportText(fileName: string, result: ShadeEstimate) {
  return `AcuShade - AI SHADE ESTIMATE (NOT VALIDATED)\nImage: ${fileName}\nEstimated VITA 3D-MASTER shade: ${result.shade ?? 'Unable to estimate'}\nModel-reported confidence: ${result.confidence === null ? 'Not available' : `${result.confidence}%`} (uncalibrated, not clinical accuracy)\nReference card visible: ${result.referenceCardVisible ? 'Yes' : 'No'}\n\nImage evidence:\n${result.evidence.map(s=>`- ${s}`).join('\n')}\n\nLimitations:\n${result.limitations.map(s=>`- ${s}`).join('\n')}\n\nNext step: ${result.nextStep}\n\nAI visual estimate only. No CIELAB or delta-E measurements were performed. Verify against a physical shade guide under standardized lighting before clinical use.`;
}