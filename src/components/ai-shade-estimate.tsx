import { useState } from 'react';
import { CheckCheck, Copy, Download, LoaderCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { analyzeShade } from '@/lib/shade-estimate.functions';
import { estimateReportText, type ShadeEstimate } from '@/lib/shade-estimate';
import { downloadReport } from '@/lib/diagnostic-report';

export function AIShadeEstimate({ photo, fileName }: { photo: string; fileName: string }) {
  const [consent,setConsent] = useState(false);
  const [loading,setLoading] = useState(false);
  const [result,setResult] = useState<ShadeEstimate | null>(null);
  const [error,setError] = useState('');
  const [copied,setCopied] = useState(false);
  const [exporting,setExporting] = useState(false);
  const [blocked,setBlocked] = useState(false);
  async function analyze() {
    if (!photo || !consent || loading || blocked) return;
    setLoading(true); setError(''); setResult(null); setCopied(false);
    try {
      let image = photo;
      if (!photo.startsWith('data:')) {
        const response = await fetch(photo);
        if (!response.ok) throw new Error('The selected photo could not be opened.');
        const blob = await response.blob();
        image = await new Promise<string>((resolve,reject) => { const reader = new FileReader(); reader.onload=()=>typeof reader.result==='string'?resolve(reader.result):reject(new Error('The photo could not be read.')); reader.onerror=()=>reject(new Error('The photo could not be read.')); reader.readAsDataURL(blob); });
      }
      const response = await analyzeShade({ data: { image, consent: true } });
      if (!response.ok) { setError(response.error); if ([401,402,403,404].includes(response.status)) setBlocked(true); return; }
      setResult(response.estimate);
    } catch { setError('AI analysis could not complete. Your photo is still available; no estimate was generated.'); }
    finally { setLoading(false); }
  }
  async function copy() { if (!result) return; try { await navigator.clipboard.writeText(estimateReportText(fileName,result)); setCopied(true); } catch { setError('Clipboard access is unavailable. Download the report instead.'); } }
  async function exportPdf() { if (!result) return; setExporting(true); try { await downloadReport(fileName,result); } catch { setError('The AI report could not be downloaded. Please try again.'); } finally { setExporting(false); } }
  return <section className="panel mt-6" aria-labelledby="ai-heading">
    <div className="panel-heading"><h2 id="ai-heading" className="section-title"><Sparkles size={17} className="text-teal"/>AI shade estimate</h2><span className="status-badge">AI-assisted</span></div>
    <div className="panel-body">
      <p className="text-xs leading-relaxed text-muted-foreground">Visual estimate only · Not validated colorimetry</p>
      {!result && <>
        <label className="mt-4 flex items-start gap-3 text-[11px] leading-relaxed text-muted-foreground">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-teal" checked={consent} disabled={loading} onChange={e=>setConsent(e.target.checked)}/>
          <span>I have permission to submit this photo for AI processing and have removed patient identifiers. The photo will be sent securely to Lovable AI, not saved by AcuShade. AI usage is billed per request.</span>
        </label>
        <Button className="mt-4 w-full text-xs" disabled={!photo || !consent || loading || blocked} onClick={analyze}>{loading?<LoaderCircle className="spin"/>:<Sparkles/>}{loading?'Reviewing tooth and reference card…':'Estimate Shade with AI'}</Button>
        {!photo && <p className="mt-3 text-[11px] text-muted-foreground">No clinical photo selected.</p>}
      </>}
      <div aria-live="polite">
        {error && <p role="alert" className="mt-4 text-xs leading-relaxed text-destructive">{error}</p>}
        {result && <>
          <div className="shade-result mt-5"><div><div className="eyebrow">Estimated VITA 3D-MASTER</div><div className={result.suitable?'shade-badge':'mt-2 text-lg font-bold'}>{result.shade ?? 'Unable to estimate'}</div></div><ShieldCheck size={28} className="shrink-0 text-teal"/></div>
          {result.confidence !== null && <div className="delta-row"><div><div className="metric-label">Model-reported confidence</div><p className="mt-1 text-[10px] text-muted-foreground">Uncalibrated · not clinical accuracy</p></div><strong>{result.confidence}%</strong></div>}
          <div className="mt-5"><h3 className="text-xs font-bold">Image evidence</h3><ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-muted-foreground">{result.evidence.map((text,i)=><li key={i} className="flex gap-2"><span className="text-teal">•</span>{text}</li>)}</ul></div>
          <div className="mt-5"><h3 className="text-xs font-bold">Limitations</h3><ul className="mt-3 list-disc space-y-2 pl-4 text-[11px] leading-relaxed text-muted-foreground">{result.limitations.map((text,i)=><li key={i}>{text}</li>)}</ul></div>
          <div className="mt-5 border-t pt-4"><h3 className="text-xs font-bold">Clinical verification</h3><p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{result.nextStep}</p></div>
          <p className="simulation-note">AI visual estimate only. No CIELAB values, ΔE measurements, or spatial calibration were performed. Verify with a physical shade guide before clinical use.</p>
          <div className="actions"><Button disabled={exporting} onClick={exportPdf}>{exporting?<LoaderCircle className="spin"/>:<Download/>}Download AI Estimate (PDF)</Button><Button variant="outline" onClick={copy}>{copied?<CheckCheck/>:<Copy/>}{copied?'AI estimate copied':'Copy AI Estimate'}</Button><Button variant="ghost" onClick={()=>{setResult(null);setError('');}}>New AI Estimate</Button></div>
        </>}
      </div>
    </div>
  </section>;
}