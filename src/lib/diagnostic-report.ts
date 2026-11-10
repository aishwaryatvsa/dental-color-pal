import { estimateReportText, type ShadeEstimate } from './shade-estimate';

export const diagnostic = { shade: '2M2', deltaE: 2.15, L: 78.42, a: 1.86, b: 18.73 };

export function diagnosticText(fileName: string, lab?: [number, number, number] | null) {
  const labLine = lab ? `Measured CIELAB (photo pixels, sRGB/D65, uncalibrated): L* ${lab[0].toFixed(2)}, a* ${lab[1].toFixed(2)}, b* ${lab[2].toFixed(2)}` : 'Measured CIELAB: not available for this image';
  return `AcuShade — SHADE CALCULATION REPORT\nImage: ${fileName}\nVITA 3D-MASTER shade (simulated): ${diagnostic.shade}\nDelta E (simulated): ${diagnostic.deltaE}\n${labLine}\nReference anchor: 15 mm\nShade and Delta E are simulated presets. CIELAB values are measured from photo pixels without calibration. Not for clinical decision-making.`;
}

export async function downloadReport(fileName: string, estimate?: ShadeEstimate, lab?: [number, number, number] | null) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF();
  pdf.setFontSize(26);
  pdf.text('AcuShade', 20, 25);
  pdf.setFontSize(11);
  pdf.text('Precision VITA 3D-MASTER Shade Matching', 20, 34);
  pdf.setLineWidth(0.3);
  pdf.line(20, 42, 190, 42);
  pdf.setFontSize(17);
  pdf.text(estimate ? 'AI shade estimate - not validated' : 'Shade calculation report', 20, 57);
  pdf.setFontSize(11);
  const text = estimate ? estimateReportText(fileName,estimate) : diagnosticText(fileName, lab).replace('AcuShade — SHADE CALCULATION REPORT\n', '');
  const lines = pdf.splitTextToSize(text, 168) as string[];
  let y = 72;
  for (const line of lines) { if (y > 275) { pdf.addPage(); y = 22; } pdf.text(line,20,y); y += 6; }
  if (y > 265) { pdf.addPage(); y = 22; }
  pdf.text(`Generated: ${new Date().toISOString()}`, 20, y+10);
  pdf.save(estimate ? 'AcuShade-AI-estimate.pdf' : 'AcuShade-simulated-report.pdf');
}