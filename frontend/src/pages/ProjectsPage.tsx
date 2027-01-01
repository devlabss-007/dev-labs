import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface Project {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  category?: string;
  category_slug?: string;
  cover_image_url?: string | null;
  published_at?: string;
}

const CATEGORIES = [
  ['all', 'All'],
  ['arduino', 'Arduino'],
  ['electronics', 'Electronics'],
  ['diy-projects', 'DIY'],
  ['robotics', 'Robotics'],
] as const;

function LiquidHeart({ projectKey }: { projectKey: string }) {
  const storageKey = `devslab_like_${projectKey}`;
  const [liked, setLiked] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);

  useEffect(() => {
    try {
      setLiked(localStorage.getItem(storageKey) === '1');
    } catch {
      // ignore storage restrictions
    }
  }, [storageKey]);

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next = !liked;
    setLiked(next);
    if (next) setRippleKey((k) => k + 1);
    try {
      localStorage.setItem(storageKey, next ? '1' : '0');
    } catch {
      // ignore storage restrictions
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      aria-label={liked ? 'Unlike project' : 'Like project'}
      className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-panel border text-xs font-medium lab-toggle-btn ${
        liked
          ? 'border-rose-400/70 text-rose-300 bg-rose-500/15 lab-heart-active'
          : 'border-sky-400/25 text-sky-200 hover:border-rose-400/50'
      }`}
    >
      {rippleKey > 0 && <span key={rippleKey} className="lab-heart-ripple" aria-hidden="true" />}
      <Heart
        className={`w-3.5 h-3.5 transition-colors ${
          liked ? 'fill-rose-500 text-rose-400' : 'text-rose-300/80'
        }`}
      />
      <span>{liked ? 'Liked' : 'Like'}</span>
    </button>
  );
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ category });
    apiFetch<{ projects: Project[] }>(`/api/projects?${params}`)
      .then((d) => {
        if (!active) return;
        const list = d.projects ?? [];
        setProjects(list);
        setSelectedId(list[0]?.id ?? null);
      })
      .catch(() => {
        if (!active) return;
        setProjects([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category]);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) =>
      `${p.title} ${p.short_description} ${p.slug} ${p.category || ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [projects, query]);

  return (
    <section className="relative max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 min-h-[calc(100svh-4rem)] drafting-grid">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-sky-400">
            Hardware Casebook · DEV&apos;S LAB
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold text-[var(--text-main)] mt-1">
            Projects Log
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative inline-flex items-center">
            <Search className="w-4 h-4 text-sky-300/80 absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search builds..."
              className="lab-search-unroll pl-9 pr-4 py-1.5 rounded-lg glass-panel border border-sky-400/25 text-xs text-sky-100 placeholder:text-sky-200/45 outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 p-1 rounded-xl glass-panel border border-sky-400/20">
            {CATEGORIES.map(([slug, label]) => (
              <button
                key={slug}
                type="button"
                onClick={() => setCategory(slug)}
                className={`px-3.5 py-1.5 rounded-lg text-xs lab-tab-glide lab-toggle-btn ${
                  category === slug
                    ? 'bg-sky-400 text-slate-950 font-semibold shadow-sm shadow-sky-500/30'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((n) => (
            <div key={n} className="h-[340px] rounded-2xl lab-skeleton border border-sky-400/15" />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="glass-panel rounded-2xl p-14 text-center text-[var(--text-muted)] border border-sky-400/20 lab-handoff-in">
          No matching published projects found. Publish a build from{' '}
          <code className="text-sky-300">/admin/dashboard</code>.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lab-handoff-in">
          {filteredProjects.map((project, index) => {
            const isSelected = selectedId === project.id;
            return (
              <article
                key={project.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedId(project.id)}
                onDoubleClick={() => navigate(`/projects/${project.slug}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(project.id);
                    navigate(`/projects/${project.slug}`);
                  }
                }}
                className={`group cursor-pointer rounded-2xl glass-panel border p-5 flex flex-col justify-between transition-all duration-300 outline-none ${
                  isSelected
                    ? 'border-sky-300 ring-2 ring-sky-400/70 shadow-[0_0_32px_rgba(56,189,248,0.28)] -translate-y-1'
                    : 'border-sky-400/20 hover:border-sky-300/60 hover:-translate-y-1 hover:shadow-[0_0_24px_rgba(56,189,248,0.18)]'
                }`}
              >
                <div>
                  <div className="aspect-[16/10] rounded-xl overflow-hidden border border-sky-400/20 bg-slate-950/90 flex items-center justify-center">
                    {project.cover_image_url ? (
                      <img
                        src={project.cover_image_url}
                        alt={project.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-sky-300/55">
                        {project.category || 'Hardware Build'}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-sky-300/80">
                    <span>{project.category || 'Hardware'}</span>
                    <span>#{String(index + 1).padStart(2, '0')}</span>
                  </div>

                  <h2 className="mt-1.5 text-xl font-semibold text-[var(--text-main)] group-hover:text-sky-200 transition-colors">
                    {project.title}
                  </h2>

                  <p className="mt-2 text-sm text-[var(--text-muted)] line-clamp-3 leading-relaxed">
                    {project.short_description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-sky-400/15 flex items-center justify-between gap-3">
                  <LiquidHeart projectKey={project.slug || project.id} />
                  <Link
                    to={`/projects/${project.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    className="px-4 py-2 rounded-lg bg-sky-400 text-slate-950 font-semibold text-xs hover:bg-sky-300 transition lab-toggle-btn"
                  >
                    Open Log →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
