import { createFileRoute, Link } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { ArrowLeft, Download, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import demoVideo from '@/assets/videos/acushade-try-sample-demo.mp4.asset.json';

export const Route = createFileRoute('/demo')({
  head: () => ({ meta: [
    { title: 'AcuShade — Try Sample Prototype Video' },
    { name: 'description', content: 'Watch the AcuShade synthetic 2M2 sample prototype demonstration.' },
    { property: 'og:title', content: 'AcuShade — Try Sample Prototype Video' },
    { property: 'og:description', content: 'A 16-second walkthrough of the synthetic 2M2 sample and simulated shade result.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: DemoVideo,
});

function DemoVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  async function play() {
    try {
      await video.current?.play();
      setError('');
    } catch {
      setError('Playback could not start. Open the video below to watch it in your phone’s video player.');
    }
  }
  return <main className="mx-auto max-w-5xl px-5 py-8 sm:px-10 sm:py-12">
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl font-extrabold">Acu<span className="text-teal">Shade</span></h1>
      <Button asChild variant="outline"><Link to="/"><ArrowLeft />Workspace</Link></Button>
    </div>
    <h2 className="mb-2 text-xl font-bold">Try sample · prototype video</h2>
    <p className="mb-6 text-sm text-muted-foreground">Synthetic 2M2 model · generated demo</p>
    <video ref={video} controls playsInline preload="auto" className="aspect-video w-full rounded-md bg-primary" aria-label="AcuShade Try sample prototype video" onError={() => setError('The video could not load. Please try opening it below.')}>
      <source src={demoVideo.url} type="video/mp4" />
    </video>
    <div className="mt-5 flex flex-wrap gap-3">
      <Button onClick={play}><Play />Play video</Button>
      <Button asChild variant="outline"><a href={demoVideo.url} target="_blank" rel="noopener noreferrer"><Download />Open video</a></Button>
    </div>
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
    <p className="mt-6 text-xs text-muted-foreground">Prototype demonstration only. The 2M2 shade and ΔE result shown in the video are simulated, not clinically validated measurements.</p>
  </main>;
}