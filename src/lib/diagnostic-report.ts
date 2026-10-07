export const diagnostic = { shade: '2M2', deltaE: 2.15, L: 78.42, a: 1.86, b: 18.73 };

export function diagnosticText(fileName: string) {
  return `AcuShade — SIMULATED DIAGNOSTIC REPORT\nImage: ${fileName}\nVITA 3D-MASTER shade: ${diagnostic.shade}\nDelta E: ${diagnostic.deltaE}\nCIELAB: L* ${diagnostic.L}, a* ${diagnostic.a}, b* ${diagnostic.b}\nReference anchor: 15 mm\nDemonstration only. Values and ROI annotations are simulated, not derived from the image. Not for clinical decision-making.`;
}

export async function downloadReport(fileName: string) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF();
  pdf.setFontSize(26);
  pdf.text('AcuShade', 20, 25);
  pdf.setFontSize(11);
  pdf.text('Precision VITA 3D-MASTER Shade Matching', 20, 34);
  pdf.setLineWidth(0.3);
  pdf.line(20, 42, 190, 42);
  pdf.setFontSize(17);
  pdf.text('Simulated clinical report', 20, 57);
  pdf.setFontSize(11);
  const text = diagnosticText(fileName).replace('AcuShade — SIMULATED DIAGNOSTIC REPORT\n', '');
  pdf.text(pdf.splitTextToSize(text, 168), 20, 72, { lineHeightFactor: 1.8 });
  pdf.text(`Generated: ${new Date().toISOString()}`, 20, 170);
  pdf.save('AcuShade-simulated-report.pdf');
}