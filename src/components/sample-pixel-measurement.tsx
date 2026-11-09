import { useEffect, useRef, useState } from 'react';
import { ScanLine } from 'lucide-react';
import { deltaEab, medianLab, parseReference, sampleRegion, type Lab } from '@/lib/pixel-measurement';

export function SamplePixelMeasurement({ photo }: { photo: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [lab, setLab] = useState<Lab | null>(null);
  const [error, setError] = useState('');
  const [reference, setReference] = useState(['', '', '']);
  useEffect(() => {
    let cancelled = false;
    setLab(null);
    setError('');
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      const target = canvas.current;
      const context = target?.getContext('2d', { willReadFrequently: true });
      if (!target || !context) { setError('Photo measurement is unavailable in this browser.'); return; }
      target.width = image.naturalWidth;
      target.height = image.naturalHeight;
      context.drawImage(image, 0, 0);
      const x = Math.round(sampleRegion.x * target.width);
      const y = Math.round(sampleRegion.y * target.height);
      const width = Math.round(sampleRegion.width * target.width);
      const height = Math.round(sampleRegion.height * target.height);
      try {
        setLab(medianLab(context.getImageData(x, y, width, height).data));
        context.strokeStyle = getComputedStyle(target).getPropertyValue('--tooth').trim();
        context.lineWidth = 4;
        context.strokeRect(x, y, width, height);
      } catch { setError('Could not read the sample photo pixels.'); }
    };
    image.onerror = () => { if (!cancelled) setError('The sample photo could not be opened.'); };
    image.src = photo;
    return () => { cancelled = true; };
  }, [photo]);
  const target = parseReference(reference);
  const distance = lab && target ? deltaEab(lab, target) : null;
  return <section className="panel mb-6" aria-labelledby="pixel-heading">
    <div className="panel-heading"><h2 id="pixel-heading" className="section-title"><ScanLine size={17}/>Sample pixel measurement</h2><span className="text-[10px] text-muted-foreground">Not clinical</span></div>
    <div className="panel-body">
      <canvas ref={canvas} className="w-full rounded-md" aria-label="Sample photograph with the measured enamel region outlined"/>
      <p className="mt-2 text-[11px] text-muted-foreground">Outlined enamel region · median pixel color · sRGB → CIELAB (D65)</p>
      {error ? <p role="alert" className="mt-3 text-xs text-destructive">{error}</p> : <div className="metric-grid" aria-live="polite">{['L*', 'a*', 'b*'].map((label, index) => <div className="metric" key={label}><div className="metric-label">{label}</div><div className="metric-value">{lab ? lab[index].toFixed(2) : '—'}</div></div>)}</div>}
      <fieldset className="mt-4"><legend className="text-xs font-bold">2M2 reference · measured Lab, D65</legend><div className="mt-3 grid grid-cols-3 gap-3">{['L*', 'a*', 'b*'].map((label, index) => <label key={label} className="text-[11px] text-muted-foreground">{label}<input aria-label={`2M2 reference ${label}`} type="number" step="any" min={index === 0 ? 0 : -128} max={index === 0 ? 100 : 128} value={reference[index]} onChange={event => setReference(previous => previous.map((value, i) => i === index ? event.target.value : value))} className="mt-1 h-9 w-full min-w-0 rounded-md border bg-background px-2 text-foreground"/></label>)}</div></fieldset>
      <div className="delta-row"><div><div className="metric-label">ΔE*ab vs supplied reference</div><p className="mt-1 text-[10px] text-muted-foreground">{target ? 'Photo-pixel comparison only' : 'Awaiting valid measured reference values'}</p></div><strong data-testid="pixel-delta">{distance === null ? '—' : distance.toFixed(2)}</strong></div>
      <p className="simulation-note">Calculated from this image, not the preset simulation or AI. Assumes sRGB/D65; no camera or reference-card calibration is performed. Generated tooth and card colors are not certified standards. No verified 2M2 reference values are preloaded; use documented measurements under matching conditions. This comparison cannot verify the tooth’s physical shade or clinical acceptability.</p>
    </div>
  </section>;
}