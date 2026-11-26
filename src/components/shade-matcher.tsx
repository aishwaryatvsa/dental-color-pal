import { useEffect, useRef, useState } from 'react';
import { Crosshair } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VITA_3D_MASTER_29 } from '@/data/vita3dMaster';
import { CALIBRATION_CARD, defaultPatchLab, type PatchId } from '@/data/calibrationCard';
import { applyPatchCorrection, patchCorrection, parseReference, parseShadeLibrary, rankShades, sampleAt, type Lab } from '@/lib/pixel-measurement';

const LIB_KEY = 'acushade.shadeLibrary';
const CARD_KEY = 'acushade.cardPatches';
type Target = 'tooth' | PatchId;
const toText = () => Object.fromEntries(Object.entries(defaultPatchLab()).map(([k, v]) => [k, v.map(String)])) as Record<PatchId, string[]>;
const COLORS: Record<Target, string> = { tooth: '--tooth', white: '--qr', gray18: '--qr', black: '--qr' };

export function ShadeMatcher({ photo }: { photo: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const base = useRef<ImageData | null>(null);
  const [mode, setMode] = useState<Target>('tooth');
  const [points, setPoints] = useState<Partial<Record<Target, { x: number; y: number; lab: Lab }>>>({});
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
    setPoints({}); setError(''); setMode('tooth');
    const image = new Image();
    image.onload = () => {
      const c = canvas.current, ctx = c?.getContext('2d', { willReadFrequently: true });
      if (!c || !ctx) return setError('Photo measurement is unavailable in this browser.');
      c.width = image.naturalWidth; c.height = image.naturalHeight; ctx.drawImage(image, 0, 0);
      base.current = ctx.getImageData(0, 0, c.width, c.height);
    };
    image.onerror = () => setError('The photo could not be opened.');
    image.src = photo;
  }, [photo]);

  const radius = () => Math.max(4, Math.round((canvas.current?.width ?? 1000) * 0.012));
  useEffect(() => {
    const c = canvas.current, ctx = c?.getContext('2d');
    if (!c || !ctx || !base.current) return;
    ctx.putImageData(base.current, 0, 0);
    const styles = getComputedStyle(c);
    for (const [key, p] of Object.entries(points)) {
      if (!p) continue;
      ctx.strokeStyle = styles.getPropertyValue(COLORS[key as Target]).trim();
      ctx.lineWidth = Math.max(2, c.width / 300);
      const r = radius(); ctx.strokeRect(p.x - r, p.y - r, r * 2, r * 2);
    }
  }, [points]);

  function pick(e: React.MouseEvent<HTMLCanvasElement>) {
    const c = canvas.current, ctx = c?.getContext('2d', { willReadFrequently: true });
    if (!c || !ctx || !base.current) return;
    ctx.putImageData(base.current, 0, 0);
    const rect = c.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (c.width / rect.width), y = (e.clientY - rect.top) * (c.height / rect.height);
    try { const lab = sampleAt(ctx, x, y, radius()); setPoints(p => ({ ...p, [mode]: { x, y, lab } })); setError(''); if (mode === 'tooth') setMode('gray18'); }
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
  const missing = [!points.tooth && 'tap the tooth', !sampled.length && 'tap at least one card patch (gray recommended)', invalidRef && `fix the ${invalidRef.label} values`, !library && 'add the shade table'].filter(Boolean);

  return <section className="panel mb-6" aria-labelledby="match-heading">
    <div className="panel-heading"><h2 id="match-heading" className="section-title"><Crosshair size={17}/>Measured shade match</h2><span className="status-badge">ΔE00</span></div>
    <div className="panel-body">
      <div className="flex flex-wrap gap-2">{(['tooth', ...CALIBRATION_CARD.patches.map(p => p.id)] as Target[]).map(t => <Button key={t} size="sm" variant={mode === t ? 'default' : 'outline'} onClick={() => setMode(t)}>{t === 'tooth' ? 'Tap tooth' : `Tap ${CALIBRATION_CARD.patches.find(p => p.id === t)!.label}`}{points[t] ? ' ✓' : ''}</Button>)}</div>
      <canvas ref={canvas} onClick={pick} className="mt-3 w-full cursor-crosshair rounded-md" aria-label="Clinical photo; click to choose the sample spot"/>
      <p className="mt-2 text-[11px] text-muted-foreground">Tap the middle third of the incisor, avoiding glare, then one or more card patches. Sampling all three gives the best correction.</p>
      {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
      <fieldset className="mt-4"><legend className="text-xs font-bold">Calibration settings · {CALIBRATION_CARD.widthMm}×{CALIBRATION_CARD.heightMm} mm card, {CALIBRATION_CARD.fiducial.type} {CALIBRATION_CARD.fiducial.version}</legend>
        {CALIBRATION_CARD.patches.map(p => <div key={p.id} className="mt-3"><div className="text-[11px] font-semibold">{p.label}{points[p.id] ? ` · sampled L* ${points[p.id]!.lab[0].toFixed(1)}, a* ${points[p.id]!.lab[1].toFixed(1)}, b* ${points[p.id]!.lab[2].toFixed(1)}` : ''}</div><div className="mt-1 grid grid-cols-3 gap-3">{['L*', 'a*', 'b*'].map((l, i) => <label key={l} className="text-[11px] text-muted-foreground">{l}<input aria-label={`${p.label} ${l}`} type="number" step="any" value={card[p.id][i]} onChange={e => setCard(c => ({ ...c, [p.id]: c[p.id].map((v, j) => j === i ? e.target.value : v) }))} className="mt-1 h-9 w-full min-w-0 rounded-md border bg-background px-2 text-foreground"/></label>)}</div></div>)}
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
