import { project, rectToImage, RECT_W, type Quad } from '@/lib/card-detection';

export type MarkerDecode = { status: 'decoded'; text: string; format: string } | { status: 'skipped'; reason: string };

/** Best-effort Micro-QR / QR payload read on the cropped marker region. Never throws; calibration continues on geometry either way. */
export async function decodeMarker(source: ImageData, quad: Quad, timeoutMs = 3000): Promise<MarkerDecode> {
  try {
    const h = rectToImage(quad);
    // Marker band: top 35% of the rectified card, with a small margin.
    const pts = [{ x: -10, y: -10 }, { x: RECT_W + 10, y: -10 }, { x: RECT_W + 10, y: 120 }, { x: -10, y: 120 }].map(p => project(h, p));
    const x0 = Math.max(0, Math.floor(Math.min(...pts.map(p => p.x)))), y0 = Math.max(0, Math.floor(Math.min(...pts.map(p => p.y))));
    const x1 = Math.min(source.width, Math.ceil(Math.max(...pts.map(p => p.x)))), y1 = Math.min(source.height, Math.ceil(Math.max(...pts.map(p => p.y))));
    if (x1 - x0 < 20 || y1 - y0 < 20) return { status: 'skipped', reason: 'Marker region too small to read' };
    const c = document.createElement('canvas'); c.width = source.width; c.height = source.height;
    const ctx = c.getContext('2d'); if (!ctx) return { status: 'skipped', reason: 'Canvas unavailable' };
    ctx.putImageData(source, 0, 0);
    const crop = ctx.getImageData(x0, y0, x1 - x0, y1 - y0);
    const [{ readBarcodes, prepareZXingModule }, { default: wasmUrl }] = await Promise.all([import('zxing-wasm/reader'), import('zxing-wasm/reader/zxing_reader.wasm?url')]);
    prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => path.endsWith('.wasm') ? wasmUrl : prefix + path } });
    const read = readBarcodes(crop, { formats: ['MicroQRCode', 'QRCode'], tryHarder: true, maxNumberOfSymbols: 1 });
    const timeout = new Promise<null>(r => setTimeout(() => r(null), timeoutMs));
    const results = await Promise.race([read, timeout]);
    if (!results) return { status: 'skipped', reason: 'Decoder timed out' };
    const hit = results.find(r => r.isValid && r.text);
    return hit ? { status: 'decoded', text: hit.text, format: hit.format } : { status: 'skipped', reason: 'No payload read (small, angled or unsupported marker)' };
  } catch { return { status: 'skipped', reason: 'Decoder unavailable' }; }
}
