import { useEffect, useRef, useState } from 'react';
import { Crosshair } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VITA_3D_MASTER_29 } from '@/data/vita3dMaster';
import { CALIBRATION_CARD, defaultPatchLab, type PatchId } from '@/data/calibrationCard';
import { detectCard, patchesLookValid, project, rectToImage, RECT_H, RECT_W, samplePatches, type Quad } from '@/lib/card-detection';
import { decodeMarker, type MarkerDecode } from '@/lib/marker-decode';
import { expectedSrgb, applyPatchCorrection, patchCorrection, parseReference, parseShadeLibrary, rankShades, sampleAt, type Lab } from '@/lib/pixel-measurement';

const LIB_KEY = 'acushade.shadeLibrary';
const CARD_KEY = 'acushade.cardPatches';
type Target = 'tooth' | PatchId | 'corners';
type Status = 'detecting' | 'found' | 'failed' | 'manual';
const toText = () => Object.fromEntries(Object.entries(defaultPatchLab()).map(([k, v]) => [k, v.map(String)])) as Record<PatchId, string[]>;
const COLORS: Record<string, string> = { tooth: '--tooth', white: '--qr', gray18: '--qr', black: '--qr' };

export function ShadeMatcher({ photo }: { photo: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const base = useRef<ImageData | null>(null);
  const [mode, setMode] = useState<Target>('tooth');
  const [points, setPoints] = useState<Partial<Record<'tooth' | PatchId, { x: number; y: number; lab: Lab; r?: number }>>>({});
  const [quad, setQuad] = useState<Quad | null>(null);
  const [status, setStatus] = useState<Status>('detecting');
  const [warn, setWarn] = useState('');
  const drag = useRef<number | null>(null);
  const [marker, setMarker] = useState<MarkerDecode | null>(null);
  const [libraryText, setLibraryText] = useState('');
  const [card, setCard] = useState<Record<PatchId, string[]>>(toText);
  const [error, setError] = useState('');

  useEffect(() => {
    setLibraryText(localStorage.getItem(LIB_KEY) ?? '');
    try { const g = JSON.parse(localStorage.getItem(CARD_KEY) ?? 'null'); if (g && ['white', 'gray18', 'black'].every(k => Array.isArray(g[k]) && g[k].length === 3)) setCard(g); } catch { /* ignore */ }
  }, []);
  useEffect(() => { localStorage.setItem(LIB_KEY, libraryText); }, [libraryText]);
  useEffect(() => { localStorage.setItem(CARD_KEY, JSON.stringify(card)); }, [card]);

  useEffect(() => {
    setPoints({}); setError(''); setMode('tooth'); setQuad(null); setWarn(''); setMarker(null);
    const image = new Image();
    image.onload = () => {
      const c = canvas.current, ctx = c?.getContext('2d', { willReadFrequently: true });
      if (!c || !ctx) return setError('Photo measurement is unavailable in this browser.');
      c.width = image.naturalWidth; c.height = image.naturalHeight; ctx.drawImage(image, 0, 0);
      base.current = ctx.getImageData(0, 0, c.width, c.height);
      setStatus('detecting');
      setTimeout(() => {
        const img = base.current; if (!img) return;
        const t0 = performance.now();
        let d = null; try { d = detectCard(img); } catch { d = null; }
        if (!d || performance.now() - t0 > 2500) { setStatus('failed'); setQuad(null); return; }
        setQuad(d.quad); setStatus('found');
        void decodeMarker(img, d.quad).then(m => { setMarker(m); if (m.status === 'decoded') console.info('QR payload decoded', m.format, m.text); });
        setPoints(p => ({ ...p, ...Object.fromEntries(d.samples.map(x => [x.id, { x: x.center.x, y: x.center.y, lab: x.lab, r: x.radius }])) }));
      }, 30);
    };
    image.onerror = () => setError('The photo could not be opened.');
    image.src = photo;
  }, [photo]);

  const radius = () => Math.max(4, Math.round((canvas.current?.width ?? 1000) * 0.012));
  useEffect(() => {
    const c = canvas.current, ctx = c?.getContext('2d');
    if (!c || !ctx || !base.current) return;
    ctx.putImageData(base.current, 0, 0);
    const styles = getComputedStyle(c), qr = styles.getPropertyValue('--qr').trim(), lw = Math.max(2, c.width / 400);
    if (quad) {
      const h = rectToImage(quad);
      ctx.strokeStyle = qr; ctx.globalAlpha = 0.45; ctx.lineWidth = lw / 2;
      for (let u = 20; u < RECT_W; u += 20) { const a = project(h, { x: u, y: 0 }), b = project(h, { x: u, y: RECT_H }); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      for (let v = 20; v < RECT_H; v += 20) { const a = project(h, { x: 0, y: v }), b = project(h, { x: RECT_W, y: v }); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.lineWidth = lw; ctx.beginPath(); quad.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = qr; quad.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, lw * (mode === 'corners' ? 5 : 3), 0, Math.PI * 2); ctx.fill(); });
    }
    for (const [key, p] of Object.entries(points)) {
      if (!p) continue;
      ctx.strokeStyle = styles.getPropertyValue(COLORS[key]!).trim(); ctx.lineWidth = lw;
      if (p.r) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke(); }
      else { const r = radius(); ctx.strokeRect(p.x - r, p.y - r, r * 2, r * 2); }
    }
  }, [points, quad, mode]);

  function toCanvas(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = canvas.current!, rect = c.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (c.width / rect.width), y: (e.clientY - rect.top) * (c.height / rect.height) };
  }
  function resample(q: Quad) {
    if (!base.current) return;
    try {
      const samples = samplePatches(base.current, q);
      setWarn(patchesLookValid(samples) ? '' : 'Patches don’t read as white › gray › black. Check the corners or tap patches manually.');
      setPoints(p => ({ ...p, ...Object.fromEntries(samples.map(x => [x.id, { x: x.center.x, y: x.center.y, lab: x.lab, r: x.radius }])) }));
    } catch { setWarn('Corners place a patch outside the photo.'); }
  }
  function startManualCorners() {
    const c = canvas.current; if (!c) return;
    if (!quad) { const w = c.width, h = c.height, cw = w * 0.12, ch = cw * RECT_H / RECT_W, x = w * 0.75, y = h * 0.2; setQuad([{ x, y }, { x: x + cw, y }, { x: x + cw, y: y + ch }, { x, y: y + ch }]); }
    setMode('corners'); setStatus('manual');
  }
  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    if (mode !== 'corners' || !quad) return;
    const p = toCanvas(e), c = canvas.current!;
    let best = -1, dist = c.width * 0.05;
    quad.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < dist) { dist = d; best = i; } });
    if (best >= 0) { drag.current = best; c.setPointerCapture(e.pointerId); }
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (drag.current === null || !quad) return;
    const p = toCanvas(e), i = drag.current;
    setQuad(q => q && (q.map((v, j) => j === i ? p : v) as Quad));
  }
  function up() { if (drag.current !== null && quad) { drag.current = null; resample(quad); } }

  function pick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (mode === 'corners') return;
    const c = canvas.current, ctx = c?.getContext('2d', { willReadFrequently: true });
    if (!c || !ctx || !base.current) return;
    ctx.putImageData(base.current, 0, 0);
    const rect = c.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (c.width / rect.width), y = (e.clientY - rect.top) * (c.height / rect.height);
    try { const lab = sampleAt(ctx, x, y, radius()); setPoints(p => ({ ...p, [mode]: { x, y, lab } })); if (mode !== 'tooth') setStatus('manual'); setError('');  }
    catch { setError('Could not read pixels at that spot.'); }
  }

  const library = parseShadeLibrary(libraryText);
  const refs = Object.fromEntries(CALIBRATION_CARD.patches.map(p => [p.id, parseReference(card[p.id])])) as Record<PatchId, Lab | null>;
  const invalidRef = CALIBRATION_CARD.patches.find(p => !refs[p.id]);
  const sampled = CALIBRATION_CARD.patches.filter(p => points[p.id] && refs[p.id]);
  let corrected: Lab | null = null, calibError = '';
  if (points.tooth && sampled.length && !invalidRef) {
    try { corrected = applyPatchCorrection(points.tooth.lab, patchCorrection(sampled.map(p => ({ seen: points[p.id]!.lab, target: refs[p.id]! })))); } catch (e) { calibError = (e as Error).message; }
  }
  const ranking = corrected && library ? rankShades(corrected, library).slice(0, 3) : null;
  const best = ranking?.[0];
  const verdict = !best ? '' : best.deltaE00 < 1.8 ? 'Close match' : best.deltaE00 < 2.7 ? 'Acceptable match' : 'Poor match · verify physically';
  const missing = [!points.tooth && 'tap the tooth', !sampled.length && (status === 'detecting' ? 'wait for card detection' : 'adjust the card corners or tap at least one patch'), invalidRef && `fix the ${invalidRef.label} values`, !library && 'add the shade table'].filter(Boolean);

  return <section className="panel mb-6" aria-labelledby="match-heading">
    <div className="panel-heading"><h2 id="match-heading" className="section-title"><Crosshair size={17}/>Measured shade match</h2><span className="status-badge">ΔE00</span></div>
    <div className="panel-body">
      <div role="status" className="mb-3 rounded-md border px-3 py-2 text-[11px]">
        {status === 'detecting' && 'Looking for the calibration card…'}
        {status === 'found' && '✓ Card detected · white, 18% gray and black sampled automatically. Check the outline and circles line up.'}
        {status === 'failed' && <span className="text-destructive">Card not detected automatically. Use Adjust Corners or tap the patches manually below.</span>}
        {marker && <span className="ml-1">{marker.status === 'decoded' ? <span className="status-badge ml-1">QR payload decoded · {marker.text.slice(0, 40)}</span> : <span className="text-muted-foreground"> · Payload not read ({marker.reason}); using geometric marker anchor.</span>}</span>}
        {status === 'manual' && 'Manual calibration · drag the corner dots onto the card corners, or tap each patch.'}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={mode === 'tooth' ? 'default' : 'outline'} onClick={() => setMode('tooth')}>Tap tooth{points.tooth ? ' ✓' : ''}</Button>
        {status !== 'detecting' && <Button size="sm" variant={mode === 'corners' ? 'default' : 'outline'} onClick={startManualCorners}>Adjust Corners</Button>}
        {status !== 'detecting' && status !== 'found' && CALIBRATION_CARD.patches.map(p => <Button key={p.id} size="sm" variant={mode === p.id ? 'default' : 'outline'} onClick={() => setMode(p.id)}>Tap {p.label}{points[p.id] ? ' ✓' : ''}</Button>)}
        {status === 'found' && <Button size="sm" variant="ghost" onClick={() => setStatus('manual')}>Tap Patches Manually</Button>}
      </div>
      <canvas ref={canvas} onClick={pick} onPointerDown={down} onPointerMove={move} onPointerUp={up} className={`mt-3 w-full rounded-md ${mode === 'corners' ? 'cursor-move touch-none' : 'cursor-crosshair'}`} aria-label="Clinical photo; click to choose the sample spot"/>
      <p className="mt-2 text-[11px] text-muted-foreground">{mode === 'corners' ? 'Drag each dot to a card corner (marker at the top). Patches resample when you let go.' : 'Tap the middle third of the incisor, avoiding glare.'}</p>
      {warn && <p role="alert" className="mt-2 text-[11px] text-destructive">{warn}</p>}
      {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
      <fieldset className="mt-4"><legend className="text-xs font-bold">Calibration settings · {CALIBRATION_CARD.widthMm}×{CALIBRATION_CARD.heightMm} mm card, {CALIBRATION_CARD.fiducial.type} {CALIBRATION_CARD.fiducial.version}</legend>
        {CALIBRATION_CARD.patches.map(p => <div key={p.id} className="mt-3"><div className="text-[11px] font-semibold">{p.label}{refs[p.id] ? ` · expected sRGB ${expectedSrgb(refs[p.id]!).rgb.join(', ')}` : ''}{points[p.id] ? ` · ${points[p.id]!.r ? 'auto-' : ''}sampled L* ${points[p.id]!.lab[0].toFixed(1)}, a* ${points[p.id]!.lab[1].toFixed(1)}, b* ${points[p.id]!.lab[2].toFixed(1)}` : ''}</div><div className="mt-1 grid grid-cols-3 gap-3">{['L*', 'a*', 'b*'].map((l, i) => <label key={l} className="text-[11px] text-muted-foreground">{l}<input aria-label={`${p.label} ${l}`} type="number" step="any" value={card[p.id][i]} onChange={e => setCard(c => ({ ...c, [p.id]: c[p.id].map((v, j) => j === i ? e.target.value : v) }))} className="mt-1 h-9 w-full min-w-0 rounded-md border bg-background px-2 text-foreground"/></label>)}</div></div>)}
        <Button size="sm" variant="outline" className="mt-3" onClick={() => setCard(toText())}>Reset to Card Spec Defaults</Button>
      </fieldset>
      <label className="mt-4 block text-xs font-bold">Shade table · one line per tab: shade, L*, a*, b*
        <textarea aria-label="Shade table" rows={5} value={libraryText} onChange={e => setLibraryText(e.target.value)} placeholder={'1M1, 0, 0, 0\n2M2, 0, 0, 0'} className="mt-2 w-full rounded-md border bg-background p-2 font-mono text-[11px] font-normal text-foreground"/>
      </label>
      <Button size="sm" variant="outline" className="mt-1" onClick={() => setLibraryText(VITA_3D_MASTER_29.map(v => `${v.code}, ${v.L}, ${v.a}, ${v.b}`).join('\n'))}>Load published values (Budde et al. 2024, 29 shades)</Button>
      <p className="mt-2 text-[10px] text-muted-foreground">{library ? `${library.length} shades loaded · saved in this browser` : libraryText.trim() ? 'A line is invalid — check the format.' : 'No values preloaded. Use your own spectrophotometer readings.'}</p>
      <div aria-live="polite">
        {calibError && <p role="alert" className="mt-3 text-xs text-destructive">{calibError}</p>}
        {best ? <>
          <div className="shade-result mt-5"><div><div className="eyebrow">Closest VITA 3D-MASTER</div><div className="shade-badge" data-testid="measured-shade">{best.shade}</div><div className="text-[10px] text-muted-foreground">{verdict}</div></div></div>
          <div className="metric-grid">{['L*', 'a*', 'b*'].map((l, i) => <div className="metric" key={l}><div className="metric-label">{l} · corrected</div><div className="metric-value">{corrected?.[i]?.toFixed(2)}</div></div>)}</div>
          <ul className="mt-4 space-y-1 text-xs">{ranking!.map(r => <li key={r.shade} className="flex justify-between"><span>{r.shade}</span><strong>ΔE00 {r.deltaE00.toFixed(2)}</strong></li>)}</ul>
        </> : <p className="mt-4 text-xs text-muted-foreground">To get a shade: {missing.join(', ') || 'check the values'}.</p>}
      </div>
      <p className="simulation-note">Accuracy depends on your reference values, consistent lighting and camera settings. Uses card spec values unless you edit them; validate against a spectrophotometer before clinical use.</p>
    </div>
  </section>;
}
