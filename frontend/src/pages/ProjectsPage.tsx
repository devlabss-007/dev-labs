import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [idx, setIdx] = useState(0);
  const [flipping, setFlipping] = useState<'next' | 'prev' | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const [tilt, setTilt] = useState({ rx: 14, ry: -8 });
  const [lens, setLens] = useState({ x: 50, y: 50, show: false });

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ category });
    apiFetch<{ projects: Project[] }>(`/api/projects?${params}`)
      .then((d) => {
        if (!active) return;
        setProjects(d.projects ?? []);
        setIdx(0);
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

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      if (flipping || projects.length < 2) return;
      const next = idx + dir;
      if (next < 0 || next >= projects.length) return;
      setFlipping(dir === 1 ? 'next' : 'prev');
      flipTimerRef.current = window.setTimeout(() => {
        setIdx(next);
        setFlipping(null);
      }, 420);
    },
    [flipping, idx, projects.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'e') step(1);
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'q') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({ rx: 16 - py * 12, ry: (px - 0.5) * 16 });
    setLens({ x: px * 100, y: py * 100, show: true });
  };

  const current = projects[idx];

  return (
    <section className="relative max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 min-h-[calc(100svh-4rem)] flex flex-col drafting-grid">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-cyan-400">
            3D Hardware Casebook · DEV&apos;S LAB
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold text-[var(--text-main)] mt-1">
            Projects Log
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(([slug, label]) => (
            <button
              key={slug}
              type="button"
              onClick={() => setCategory(slug)}
              className={`px-3.5 py-1.5 rounded-lg text-xs border transition ${
                category === slug
                  ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-semibold shadow-sm shadow-cyan-500/30'
                  : 'glass-panel text-[var(--text-muted)] border-cyan-400/20 hover:border-cyan-300/60 hover:text-[var(--text-main)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-16 text-center text-[var(--text-muted)] border border-cyan-400/20">
          Opening DEV&apos;S LAB Casebook...
        </div>
      ) : !current ? (
        <div className="glass-panel rounded-2xl p-16 text-center text-[var(--text-muted)] border border-cyan-400/20">
          No published projects found yet. Upload &amp; publish a build log from{' '}
          <code className="text-cyan-300">/admin/dashboard</code>.
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center">
          {/* 3D Book Stage */}
          <div
            ref={stageRef}
            onPointerMove={onMove}
            onPointerLeave={() => {
              setTilt({ rx: 14, ry: -8 });
              setLens((l) => ({ ...l, show: false }));
            }}
            className="relative w-full max-w-4xl"
            style={{ perspective: '1400px' }}
          >
            <div
              className="relative grid grid-cols-1 md:grid-cols-2 rounded-2xl overflow-hidden border border-cyan-400/30 shadow-2xl shadow-cyan-950/60 transition-transform duration-300 ease-out backdrop-blur-xl"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${tilt.rx}deg) rotateY(${
                  tilt.ry + (flipping === 'next' ? -14 : flipping === 'prev' ? 14 : 0)
                }deg)`,
                background: 'linear-gradient(135deg, rgba(11, 20, 38, 0.94) 0%, rgba(7, 14, 28, 0.96) 55%, rgba(11, 23, 44, 0.94) 100%)',
              }}
            >
              {/* Animated SVG Trace Line & Pins */}
              <svg
                className="pointer-events-none hidden md:block absolute inset-0 w-full h-full z-10 opacity-70"
                viewBox="0 0 800 460"
                aria-hidden="true"
              >
                <path
                  d="M110 90 L310 150 L500 120 L660 280"
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="1.6"
                  strokeDasharray="6 5"
                />
                <circle cx="110" cy="90" r="5" fill="#22d3ee" />
                <circle cx="310" cy="150" r="5" fill="#38bdf8" />
                <circle cx="500" cy="120" r="5" fill="#22d3ee" />
                <circle cx="660" cy="280" r="5" fill="#38bdf8" />
              </svg>

              {/* Left Page: Visual / Cover */}
              <div className="relative p-6 sm:p-8 border-b md:border-b-0 md:border-r border-cyan-500/20 flex flex-col justify-between min-h-[280px] sm:min-h-[420px]">
                <div>
                  <span className="text-[11px] uppercase tracking-[0.26em] text-cyan-400">
                    Case {String(idx + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-semibold text-white mt-2">{current.title}</h2>
                </div>
                <div className="my-5 rounded-xl overflow-hidden border border-cyan-500/25 bg-slate-950 aspect-[16/10] flex items-center justify-center">
                  {current.cover_image_url ? (
                    <img
                      src={current.cover_image_url}
                      alt={current.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs uppercase tracking-[0.25em] text-cyan-300/60">
                      Schematic &amp; Build Log
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-400 flex items-center justify-between">
                  <span>{current.category || 'Hardware'}</span>
                  <span>
                    {current.published_at ? new Date(current.published_at).toLocaleDateString() : ''}
                  </span>
                </div>
              </div>

              {/* Right Page: Notes & CTA */}
              <div className="relative p-6 sm:p-8 flex flex-col justify-between min-h-[240px] sm:min-h-[420px] drafting-grid">
                <div>
                  <p className="text-xs uppercase tracking-[0.22em] text-cyan-300/75 mb-3">Field Notes</p>
                  <p className="text-slate-200 leading-7 text-sm sm:text-base">
                    {current.short_description}
                  </p>
                  <p className="text-xs text-cyan-300/80 mt-6">
                    Move cursor across the book to inspect with the schematic lens. Use ← / → or Q / E to flip.
                  </p>
                </div>
                <div className="mt-8 flex items-center justify-between">
                  <Link
                    to={`/projects/${current.slug}`}
                    className="px-5 py-2.5 rounded-lg bg-cyan-400 text-slate-950 font-semibold text-sm hover:bg-cyan-300 transition shadow-lg shadow-cyan-500/20"
                  >
                    Open Full Build Log →
                  </Link>
                </div>
              </div>

              {/* Magnifier Lens Overlay (desktop) */}
              {lens.show && (
                <div
                  className="pointer-events-none hidden md:flex items-center justify-center absolute z-20 w-32 h-32 rounded-full border-2 border-cyan-300/80 shadow-lg shadow-cyan-500/20 backdrop-blur-[1px]"
                  style={{
                    left: `${lens.x}%`,
                    top: `${lens.y}%`,
                    transform: 'translate(-50%, -50%)',
                    background:
                      'radial-gradient(circle, rgba(34,211,238,0.16) 0%, rgba(3,6,13,0.45) 100%)',
                  }}
                >
                  <span className="text-[10px] font-mono tracking-widest text-cyan-200 uppercase text-center px-2">
                    SCAN · {current.slug.slice(0, 10)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* LB / RB Casebook Controls */}
          <div className="mt-8 flex items-center gap-6">
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={idx === 0}
              className="glass-panel px-5 py-2.5 rounded-lg text-sm font-medium text-[var(--text-main)] border border-cyan-400/20 disabled:opacity-35 hover:border-cyan-400/50 transition"
            >
              ← LB Prev
            </button>
            <span className="text-xs font-mono tracking-widest text-cyan-300">
              {String(idx + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={idx === projects.length - 1}
              className="glass-panel px-5 py-2.5 rounded-lg text-sm font-medium text-[var(--text-main)] border border-cyan-400/20 disabled:opacity-35 hover:border-cyan-400/50 transition"
            >
              RB Next →
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
