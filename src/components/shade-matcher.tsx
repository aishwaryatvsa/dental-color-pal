import { useEffect, useRef, useState } from 'react';
import { Crosshair } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VITA_3D_MASTER_29 } from '@/data/vita3dMaster';
import { applyCorrection, grayCorrection, parseReference, parseShadeLibrary, rankShades, sampleAt, type Lab } from '@/lib/pixel-measurement';

const LIB_KEY = 'acushade.shadeLibrary';
const GRAY_KEY = 'acushade.grayReference';
type Target = 'tooth' | 'gray';

export function ShadeMatcher({ photo }: { photo: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const base = useRef<ImageData | null>(null);
  const [mode, setMode] = useState<Target>('tooth');
  const [points, setPoints] = useState<Partial<Record<Target, { x: number; y: number; lab: Lab }>>>({});
  const [libraryText, setLibraryText] = useState('');
  const [gray, setGray] = useState(['', '', '']);
  const [error, setError] = useState('');

  useEffect(() => {
    setLibraryText(localStorage.getItem(LIB_KEY) ?? '');
    try { const g = JSON.parse(localStorage.getItem(GRAY_KEY) ?? 'null'); if (Array.isArray(g) && g.length === 3) setGray(g.map(String)); } catch { /* ignore */ }
  }, []);
  useEffect(() => { localStorage.setItem(LIB_KEY, libraryText); }, [libraryText]);
  useEffect(() => { localStorage.setItem(GRAY_KEY, JSON.stringify(gray)); }, [gray]);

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
      ctx.strokeStyle = styles.getPropertyValue(key === 'tooth' ? '--tooth' : '--qr').trim();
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
    try { const lab = sampleAt(ctx, x, y, radius()); setPoints(p => ({ ...p, [mode]: { x, y, lab } })); setError(''); if (mode === 'tooth') setMode('gray'); }
    catch { setError('Could not read pixels at that spot.'); }
  }

  const library = parseShadeLibrary(libraryText);
  const grayRef = parseReference(gray);
  let corrected: Lab | null = null, calibError = '';
  if (points.tooth && points.gray && grayRef) {
    try { corrected = applyCorrection(points.tooth.lab, grayCorrection(points.gray.lab, grayRef)); } catch (e) { calibError = (e as Error).message; }
  }
  const ranking = corrected && library ? rankShades(corrected, library).slice(0, 3) : null;
  const best = ranking?.[0];
  const verdict = !best ? '' : best.deltaE00 < 1.8 ? 'Close match' : best.deltaE00 < 2.7 ? 'Acceptable match' : 'Poor match · verify physically';
  const missing = [!points.tooth && 'tap the tooth', !points.gray && 'tap the gray patch', !grayRef && 'enter the gray patch values', !library && 'add the shade table'].filter(Boolean);

  return <section className="panel mb-6" aria-labelledby="match-heading">
    <div className="panel-heading"><h2 id="match-heading" className="section-title"><Crosshair size={17}/>Measured shade match</h2><span className="status-badge">ΔE00</span></div>
    <div className="panel-body">
      <div className="flex gap-2"><Button size="sm" variant={mode === 'tooth' ? 'default' : 'outline'} onClick={() => setMode('tooth')}>1 · Tap tooth</Button><Button size="sm" variant={mode === 'gray' ? 'default' : 'outline'} onClick={() => setMode('gray')}>2 · Tap gray patch</Button></div>
      <canvas ref={canvas} onClick={pick} className="mt-3 w-full cursor-crosshair rounded-md" aria-label="Clinical photo; click to choose the sample spot"/>
      <p className="mt-2 text-[11px] text-muted-foreground">Tap the middle third of the incisor, avoiding glare, then the card's gray patch.</p>
      {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
      <fieldset className="mt-4"><legend className="text-xs font-bold">Gray patch · measured L*, a*, b*</legend><div className="mt-2 grid grid-cols-3 gap-3">{['L*', 'a*', 'b*'].map((l, i) => <label key={l} className="text-[11px] text-muted-foreground">{l}<input aria-label={`Gray patch ${l}`} type="number" step="any" value={gray[i]} onChange={e => setGray(g => g.map((v, j) => j === i ? e.target.value : v))} className="mt-1 h-9 w-full min-w-0 rounded-md border bg-background px-2 text-foreground"/></label>)}</div></fieldset>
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
      <p className="simulation-note">Accuracy depends on your reference values, consistent lighting and camera settings. Gray-patch correction only; validate against a spectrophotometer before clinical use.</p>
    </div>
  </section>;
}
