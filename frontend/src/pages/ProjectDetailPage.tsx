import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api';

interface Asset { id: string; url: string; kind: 'image' | 'video' | 'document' | 'diagram'; }

export function ProjectDetailPage() {
  const { slug } = useParams();
  const [project, setProject] = useState<Record<string, string> | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);

  useEffect(() => {
    if (!slug) return;
    apiFetch<{ project: Record<string, string>; assets: Asset[] }>(`/api/projects/${slug}`)
      .then((d) => { setProject(d.project); setAssets(d.assets); })
      .catch(() => setProject(null));
  }, [slug]);

  if (!project) return <div className="max-w-4xl mx-auto px-6 py-20 text-slate-400">Project not found.</div>;

  const sections = (() => { try { return JSON.parse(project.sections_json || '{}'); } catch { return {}; } })();
  const videos = assets.filter((a) => a.kind === 'video');
  const diagrams = assets.filter((a) => a.kind === 'diagram');
  const photos = assets.filter((a) => a.kind === 'image');

  return (
    <article className="max-w-4xl mx-auto px-6 py-16 space-y-10">
      <header>
        <div className="text-xs uppercase tracking-widest text-cyan-400">{project.category}</div>
        <h1 className="text-4xl font-semibold text-white mt-2">{project.title}</h1>
        <p className="text-slate-300 mt-3 text-lg">{project.short_description}</p>
      </header>
      {project.cover_image_url && <img src={project.cover_image_url} alt={project.title} className="w-full rounded-xl glass-panel" />}
      {project.full_content && <section className="glass-panel rounded-xl p-6 whitespace-pre-wrap text-slate-200 leading-7">{project.full_content}</section>}
      {sections.code && <section><h2 className="text-xl font-medium text-cyan-300 mb-3">Firmware / Code</h2><pre className="glass-panel rounded-xl p-5 overflow-x-auto text-sm text-cyan-100"><code>{sections.code}</code></pre></section>}
      {diagrams.length > 0 && <section className="space-y-4"><h2 className="text-xl font-medium text-cyan-300">Circuit Diagrams</h2>{diagrams.map((d) => <img key={d.id} src={d.url} alt="Circuit diagram" loading="lazy" className="w-full rounded-xl glass-panel" />)}</section>}
      {videos.length > 0 && <section className="space-y-4"><h2 className="text-xl font-medium text-cyan-300">Demonstration Clips</h2>{videos.map((v) => <video key={v.id} src={v.url} controls playsInline preload="metadata" className="w-full rounded-xl glass-panel" />)}</section>}
      {photos.length > 0 && <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">{photos.map((p) => <img key={p.id} src={p.url} alt={project.title} loading="lazy" className="rounded-xl glass-panel" />)}</section>}
      {sections.youtubeUrl && <div className="aspect-video rounded-xl overflow-hidden glass-panel"><iframe src={sections.youtubeUrl} title={project.title} className="w-full h-full" loading="lazy" allowFullScreen /></div>}
    </article>
  );
}
