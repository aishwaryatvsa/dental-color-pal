import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowRight, Check, CheckCheck, ChevronRight, CircleHelp, Copy, Crosshair, Download, FileImage, Focus, ImagePlus, Layers, LoaderCircle, LockKeyhole, RotateCcw, ScanLine, ShieldCheck, Sparkles, Upload, Workflow } from 'lucide-react';
import { Button } from '@/components/ui/button';
import samplePhoto from '@/assets/clinical-demo-2m2.png';
import { diagnostic, diagnosticText, downloadReport } from '@/lib/diagnostic-report';
import { AIShadeEstimate } from '@/components/ai-shade-estimate';
import { SamplePixelMeasurement } from '@/components/sample-pixel-measurement';
import { ShadeMatcher } from '@/components/shade-matcher';
import { measurePhotoLab, type Lab } from '@/lib/pixel-measurement';

export const Route = createFileRoute('/')({
 head: () => ({ meta: [
  { title: 'AcuShade — Precision Dental Shade Matching' },
  { name: 'description', content: 'A clinical workspace for AI-assisted VITA 3D-MASTER visual shade estimates with confidence, image evidence, and clearly labeled simulated diagnostics.' },
  { property: 'og:title', content: 'AcuShade — Precision Dental Shade Matching' },
  { property: 'og:description', content: 'AI-assisted dental shade estimates with confidence, image evidence, and clinical verification guidance.' },
  { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
 ] }), component: AcuShade,
});
const steps = [
 { icon: ScanLine, title: 'QR Code Spatial Scale Registration', detail: '15 mm reference anchor · spatial calibration' },
 { icon: Sparkles, title: 'Exposure & Lighting Normalization', detail: 'Neutral gray patch · illumination correction' },
 { icon: Focus, title: 'Tooth Region of Interest Isolation', detail: 'Automated tooth ROI · background exclusion' },
 { icon: Layers, title: 'CIELAB Conversion & ΔE Matching', detail: 'Euclidean distance · VITA 3D-MASTER library' },
];
function ToothMark() { return <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 7c-4-3-10-2-10 4 0 4 2 6 3 11 1 6 4 7 5 1l2-6 2 6c1 6 4 5 5-1 1-5 3-7 3-11 0-6-6-7-10-4Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/><path d="M12 7c2 2 4 3 7 3M22 3v5m-2.5-2.5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>; }
function AcuShade() {
 const [photo,setPhoto] = useState('');
 const [fileName,setFileName] = useState('');
 const [fileSize,setFileSize] = useState('');
 const [stage,setStage] = useState(-1);
 const [dragging,setDragging] = useState(false);
 const [error,setError] = useState('');
 const [copied,setCopied] = useState(false);
 const [exporting,setExporting] = useState(false);
 const input = useRef<HTMLInputElement>(null);
 const version = useRef(0);
 const [lab,setLab] = useState<Lab | null>(null);
 useEffect(() => { let off=false; setLab(null); if (photo!==samplePhoto) return; measurePhotoLab(photo).then(v=>{ if(!off) setLab(v); }).catch(()=>{}); return ()=>{off=true;}; },[photo]);
 const done = stage === 4;
 const processing = stage >= 0 && stage < 4;
 useEffect(() => { if (!processing) return; const timer=setTimeout(()=>setStage(s=>s+1),1100); return ()=>clearTimeout(timer); },[stage,processing]);
 function start(url:string,name:string,size:string) { setPhoto(url); setFileName(name); setFileSize(size); setError(''); setCopied(false); setStage(0); }
 function loadFile(file?:File) {
  if (!file || processing) return;
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) { setError('Please select a JPG, PNG, or WebP image.'); return; }
  if (file.size>20*1024*1024) { setError('The image exceeds 20 MB. Please choose a smaller file.'); return; }
  const current=++version.current;
  const reader=new FileReader();
  reader.onload=()=>{ if(current!==version.current || typeof reader.result!=='string') return; const url=reader.result; const image=new Image(); image.onload=()=>{ if(current===version.current) start(url,file.name,`${(file.size/1024/1024).toFixed(2)} MB`); }; image.onerror=()=>setError('This image could not be opened. Please choose another photo.'); image.src=url; };
  reader.onerror=()=>setError('The file could not be read. Please try again.'); reader.readAsDataURL(file);
 }
 function reset() { version.current++; setPhoto(''); setStage(-1); setFileName(''); setCopied(false); setError(''); if(input.current) input.current.value=''; }
 async function copy() { try { await navigator.clipboard.writeText(diagnosticText(fileName, lab)); setCopied(true); } catch { setError('Clipboard access is unavailable in this browser. Please download the PDF instead.'); } }
 async function exportPdf() { setExporting(true); try { await downloadReport(fileName, undefined, lab); } catch { setError('The report could not be downloaded. Please try again.'); } finally { setExporting(false); } }
 return <>
  <header className="app-header"><div className="header-inner">
   <div className="flex items-center gap-3"><div className="brand-icon"><ToothMark /></div><div><div className="brand-name">Acu<span>Shade</span></div><div className="brand-tagline">Precision VITA 3D-MASTER Shade Matching</div></div></div>
   <div className="flex items-center gap-5"><span className="header-status-text text-xs text-muted-foreground">Clinical workspace</span><span className="header-divider h-6 border-l"/><span className="status-badge"><span className="status-dot"/>System Online</span></div>
  </div></header>
  <main className="workspace">
   <div className="workspace-top"><div><div className="eyebrow">AI-powered dental colorimetry</div><h1 className="page-title">Shade matching workspace</h1><p className="subtitle">From clinical photograph to a precise, objective shade assessment.</p></div><div className="session-label"><ShieldCheck size={14}/>VITA 3D-MASTER<ChevronRight size={12}/>Simulation</div></div>
   <div className="dashboard-grid">
    <div>
     <section className="panel" aria-labelledby="upload-heading"><div className="panel-heading"><h2 id="upload-heading" className="section-title"><span className="section-number">01</span>Clinical image upload</h2><FileImage size={17} className="text-muted-foreground"/></div><div className="panel-body">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload clinical photo" className="hidden" onChange={e=>loadFile(e.target.files?.[0])}/>
      {!photo ? <div className={`drop-zone ${dragging?'dragging':''}`} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);loadFile(e.dataTransfer.files[0]);}}>
       <div className="upload-symbol"><Upload size={26} strokeWidth={1.6}/></div><div className="drop-title">Drag & drop your clinical photo</div><div className="drop-caption">JPG, PNG, or WebP · up to 20 MB</div><div className="drop-or">or</div><Button onClick={()=>input.current?.click()} className="h-10 px-6 text-xs"><ImagePlus/>Browse files</Button>
      </div> : <><div className="file-selected"><FileImage size={22} className="text-teal"/><div className="min-w-0 flex-1"><p>{fileName}</p><small>{fileSize} · {done?'Analysis complete':'Ready for analysis'}</small></div>{done?<CheckCheck size={18} className="text-teal"/>:<LoaderCircle size={18} className="spin text-teal"/>}</div><img className="selected-photo" src={photo} alt="Uploaded clinical photograph" width={1200} height={800}/></>}
       <div className="privacy-line"><LockKeyhole size={11}/>Simulation stays local. AI analysis requires separate consent.</div>
      {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
      <div className="reference-example"><div className="sample-thumb-frame"><img src={samplePhoto} alt="Synthetic 2M2 model with the QR reference card and three separate calibration patches" className="sample-thumb" width={1200} height={800}/></div><div className="reference-text"><h3>Achromatic reference card required</h3><p>Include the tooth, QR code, and gray, white & black patches.</p><p>Synthetic 2M2 model · generated demo</p></div><Button variant="ghost" size="sm" disabled={processing} onClick={()=>start(samplePhoto,'synthetic-2m2-model.png','Synthetic 2M2 model · generated demo')} className="text-teal text-[11px]">Try sample<ArrowRight size={13}/></Button></div>
     </div></section>
     <section className="panel pipeline" aria-labelledby="pipeline-heading"><div className="panel-heading"><h2 id="pipeline-heading" className="section-title"><span className="section-number">02</span>Analysis pipeline</h2><span className={done?'status-badge':'text-[10px] text-muted-foreground'}>{done?'Complete':processing?'Processing':'Awaiting image'}</span></div><div className="pipeline-list" aria-live="polite">{steps.map((step,i)=>{const Icon=step.icon; const complete=stage>i; const active=stage===i; return <div className="pipeline-step" key={step.title}><div className={`step-icon ${complete?'complete':active?'active':''}`}>{complete?<Check size={14}/>:active?<LoaderCircle size={14} className="spin"/>:<Icon size={14}/>}</div><div className="step-content"><h3>{step.title}</h3><p>{step.detail}</p></div><span className={`step-state ${complete?'text-teal':''}`}>{complete?'Completed':active?'In progress':'Pending'}</span></div>;})}</div></section>
    </div>
     <div>{photo && <ShadeMatcher photo={photo}/>}{photo === samplePhoto && <SamplePixelMeasurement photo={photo}/>}<AIShadeEstimate key={photo || 'empty'} photo={photo} fileName={fileName}/>
     <section className="panel mt-6" aria-labelledby="results-heading"><div className="panel-heading"><h2 id="results-heading" className="section-title"><span className="section-number">03</span>Shade calculation</h2>{done?<span className="status-badge">Simulated</span>:<Crosshair size={17} className="text-muted-foreground"/>}</div>
     {!done ? <div className="results-empty"><div className="empty-target">{processing?<LoaderCircle size={30} className="spin text-teal"/>:<Crosshair size={33} strokeWidth={1.2}/>}</div><h3>{processing?'Analyzing your clinical image':'Your shade analysis starts here'}</h3><p>{processing?'Calibrating the reference and preparing your simulated colorimetric report.':'Awaiting a clinical image to generate your shade match and colorimetric report.'}</p><div className="results-note"><Workflow size={13}/>{processing?`Step ${stage+1} of 4 in progress`:'Calibrated reference. Objective results.'}</div></div>
     : <div className="panel-body"><div className="shade-result"><div><div className="eyebrow">Optimal shade match</div><div className="shade-badge">{diagnostic.shade}</div><div className="text-[10px] text-muted-foreground">VITA 3D-MASTER · simulated preset</div></div><div className="shade-swatch" aria-label="Illustrative ivory shade swatch"/></div><div className="delta-row"><div><div className="metric-label">Colorimetric distance</div><div className="mt-1 text-[10px] text-muted-foreground">ΔE*ab · simulated preset</div></div><strong>{diagnostic.deltaE.toFixed(2)}</strong></div><div className="metric-grid">{['L*','a*','b*'].map((label,i)=><div className="metric" key={label}><div className="metric-label">{label} · measured</div><div className="metric-value">{lab?.[i]?.toFixed(2) ?? '—'}</div></div>)}</div><p className="mt-2 text-[10px] text-muted-foreground">{lab?'Measured from photo pixels (sRGB → CIELAB, D65, uncalibrated).':'Pixel measurement is available for the sample photo only.'}</p><div className="my-4 text-[11px] font-bold">Image comparison</div><div className="preview-grid"><div><div className="photo-frame"><img src={photo} alt="Original clinical photo" width={1200} height={800}/></div><p className="preview-caption">Original photo</p></div><div><div className="photo-frame"><img src={photo} alt="Simulated processed output with reference and tooth ROI annotations" width={1200} height={800}/><div className="annotation qr"><div className="annotation-label"><span>QR · 15 mm</span></div></div><div className="annotation roi"><div className="annotation-label"><span>Tooth ROI</span></div></div></div><p className="preview-caption">Processed output · simulated</p></div></div><div className="legend"><span><i/>QR reference</span><span><i/>Tooth ROI</span></div><div className="actions"><Button onClick={exportPdf} disabled={exporting}>{exporting?<LoaderCircle className="spin"/>:<Download/>}Download Clinical Report (PDF)</Button><Button variant="outline" onClick={copy}>{copied?<CheckCheck/>:<Copy/>}{copied?'Diagnostic data copied':'Copy Diagnostic Data'}</Button><Button variant="ghost" onClick={reset}><RotateCcw/>Analyze Another Image</Button></div><p className="simulation-note">Shade, ΔE, and bounding boxes are simulated presets. L*, a*, b* are measured from photo pixels without calibration and do not verify the shade.</p></div>}
    </section></div>
   </div>
   <div className="protocol-bar"><span><ScanLine size={14}/>15 mm spatial reference</span><span><Layers size={14}/>CIELAB color space</span><span><Activity size={14}/>ΔE*ab Euclidean matching</span><span><ShieldCheck size={14}/>Privacy-first processing</span></div>
   <footer className="footer"><p><strong>Clinical disclaimer:</strong> AcuShade is a demonstration of AI-assisted shade matching, not a validated medical device. Simulated results must not be used for diagnosis or treatment. Always verify shade selection clinically.</p><span className="footer-copyright">© 2026 AcuShade AI. All rights reserved.</span></footer>
  </main>
 </>;
}
