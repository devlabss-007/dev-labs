import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api';

interface Asset {
  id: string;
  url: string;
  kind: 'image' | 'video' | 'document' | 'diagram';
}

interface ProjectSections {
  code?: string;
  youtubeUrl?: string;
}

export function ProjectDetailPage() {
  const { slug } = useParams();
  const [project, setProject] = useState<Record<string, string> | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    apiFetch<{ project: Record<string, string>; assets: Asset[] }>(`/api/projects/${slug}`)
      .then((d) => {
        if (!active) return;
        setProject(d.project);
        setAssets(d.assets ?? []);
      })
      .catch(() => {
        if (!active) return;
        setProject(null);
        setAssets([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const sections = useMemo<ProjectSections>(() => {
    if (!project?.sections_json) return {};
    try {
      return JSON.parse(project.sections_json) as ProjectSections;
    } catch {
      return {};
    }
  }, [project?.sections_json]);

  if (loading) {
    return (
      <section className="relative min-h-[calc(100svh-4rem)] drafting-grid">
        <div className="max-w-4xl mx-auto px-5 sm:px-6 py-20">
          <div className="glass-panel rounded-2xl p-12 text-center text-[var(--text-muted)] border border-cyan-400/20">
            Loading build log...
          </div>
        </div>
      </section>
    );
  }

  if (!project) {
    return (
      <section className="relative min-h-[calc(100svh-4rem)] drafting-grid">
        <div className="max-w-4xl mx-auto px-5 sm:px-6 py-20 text-center space-y-5">
          <div className="glass-panel rounded-2xl p-12 border border-cyan-400/20">
            <p className="text-[var(--text-muted)]">Project not found.</p>
            <Link
              to="/projects"
              className="mt-5 inline-flex px-5 py-2.5 rounded-lg bg-cyan-400 text-slate-950 font-semibold text-sm hover:bg-cyan-300 transition"
            >
              ← Back to Projects Log
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const videos = assets.filter((a) => a.kind === 'video');
  const diagrams = assets.filter((a) => a.kind === 'diagram');
  const photos = assets.filter((a) => a.kind === 'image');
  const documents = assets.filter((a) => a.kind === 'document');

  return (
    <section className="relative min-h-[calc(100svh-4rem)] overflow-hidden drafting-grid">
      <article className="relative z-10 max-w-4xl mx-auto px-5 sm:px-6 py-12 sm:py-16 space-y-10">
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-cyan-300 hover:text-cyan-200 transition"
        >
          ← Back to Projects Log
        </Link>

        <header className="glass-panel rounded-2xl p-6 sm:p-8 border border-cyan-400/20 backdrop-blur-xl">
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-cyan-300">
            <span className="h-2 w-2 rounded-full bg-cyan-400" aria-hidden="true" />
            <span>{project.category || 'Hardware Build'}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[var(--text-main)] mt-3">
            {project.title}
          </h1>
          <p className="text-[var(--text-muted)] mt-3 text-base sm:text-lg leading-relaxed">
            {project.short_description}
          </p>
        </header>

        {project.cover_image_url && (
          <div className="rounded-2xl overflow-hidden border border-cyan-400/25 glass-panel shadow-xl shadow-cyan-950/30">
            <img
              src={project.cover_image_url}
              alt={project.title}
              className="w-full max-h-[520px] object-cover"
            />
          </div>
        )}

        {project.full_content && (
          <section className="glass-panel rounded-2xl p-6 sm:p-8 border border-cyan-400/20 whitespace-pre-wrap text-[var(--text-main)]/90 leading-8 text-sm sm:text-base">
            {project.full_content}
          </section>
        )}

        {sections.code && (
          <section className="space-y-3">
            <h2 className="text-xs uppercase tracking-[0.26em] text-cyan-300">Firmware / Code</h2>
            <pre className="glass-panel rounded-2xl p-5 sm:p-6 overflow-x-auto text-xs sm:text-sm text-cyan-100 border border-cyan-400/25 bg-slate-950/85">
              <code>{sections.code}</code>
            </pre>
          </section>
        )}

        {diagrams.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xs uppercase tracking-[0.26em] text-cyan-300">Circuit Diagrams</h2>
            <div className="space-y-4">
              {diagrams.map((d) => (
                <img
                  key={d.id}
                  src={d.url}
                  alt="Circuit diagram"
                  loading="lazy"
                  className="w-full rounded-2xl border border-cyan-400/20 glass-panel"
                />
              ))}
            </div>
          </section>
        )}

        {videos.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xs uppercase tracking-[0.26em] text-cyan-300">Demonstration Clips</h2>
            <div className="space-y-4">
              {videos.map((v) => (
                <video
                  key={v.id}
                  src={v.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full rounded-2xl border border-cyan-400/20 glass-panel"
                />
              ))}
            </div>
          </section>
        )}

        {photos.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xs uppercase tracking-[0.26em] text-cyan-300">Build Gallery</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {photos.map((p) => (
                <img
                  key={p.id}
                  src={p.url}
                  alt={project.title}
                  loading="lazy"
                  className="rounded-2xl border border-cyan-400/20 glass-panel object-cover w-full h-full"
                />
              ))}
            </div>
          </section>
        )}

        {documents.length > 0 && (
          <section className="glass-panel rounded-2xl p-6 border border-cyan-400/20 space-y-3">
            <h2 className="text-xs uppercase tracking-[0.26em] text-cyan-300">Documents &amp; Notes</h2>
            <ul className="space-y-2 text-sm">
              {documents.map((doc, idx) => (
                <li key={doc.id}>
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-300 hover:text-cyan-200 underline underline-offset-4"
                  >
                    Attachment {idx + 1} →
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {sections.youtubeUrl && (
          <section className="space-y-3">
            <h2 className="text-xs uppercase tracking-[0.26em] text-cyan-300">Video Walkthrough</h2>
            <div className="aspect-video rounded-2xl overflow-hidden border border-cyan-400/25 glass-panel">
              <iframe
                src={sections.youtubeUrl}
                title={project.title}
                className="w-full h-full"
                loading="lazy"
                allowFullScreen
              />
            </div>
          </section>
        )}
      </article>
    </section>
  );
}
