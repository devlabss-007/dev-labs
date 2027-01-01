import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { GradientWaves } from '../components/GradientWaves';

interface LabMilestone {
  tag: string;
  title: string;
  summary: string;
  status: string;
}

const LAB_MILESTONES: LabMilestone[] = [
  {
    tag: 'SYSTEM · 01',
    title: 'Pipeline & Build Stability',
    summary: 'Automated Vite + React builds and GitHub Pages deployments synced with zero TypeScript regressions.',
    status: 'Verified',
  },
  {
    tag: 'HARDWARE · 02',
    title: 'Bench Calibration & Power',
    summary: 'Regulated 3.3V/5V rails, Li-ion charging safety checks, and multimeter validation before enclosure work.',
    status: 'Active Bench',
  },
  {
    tag: 'EDGE · 03',
    title: 'Telemetry & Control Layer',
    summary: 'Low-latency serial diagnostics, relay switching isolation, and clean D1/Worker API contracts.',
    status: 'In Progress',
  },
  {
    tag: 'ARCHIVE · 04',
    title: 'Casebook Documentation',
    summary: 'Wiring notes, pinouts, and failure postmortems organized inside the dedicated Projects tab.',
    status: 'Ongoing',
  },
];

function QuickMenuButton({
  label = 'Quick Menu',
  items,
}: {
  label?: string;
  items: { label: string; href: string }[];
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl glass-panel border border-sky-400/30 text-xs sm:text-sm text-sky-100 hover:border-sky-300 lab-toggle-btn"
      >
        <span>{label}</span>
        <ChevronDown
          className={`w-4 h-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-2xl glass-panel border border-sky-400/35 p-1.5 shadow-2xl z-40 lab-menu-pop">
          {items.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className="block px-3.5 py-2 rounded-xl text-xs sm:text-sm text-sky-100 hover:bg-sky-400/15 transition"
            >
              {item.label} ↗
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function HomePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const onScroll = () => setScrollY(window.scrollY || 0);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    const pointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, active: false };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    const nodes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 197) % 1400,
      y: (i * 313) % 850,
      vx: ((i % 5) - 2) * 0.25,
      vy: (((i + 2) % 5) - 2) * 0.2,
      r: 2 + (i % 3),
    }));

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const amp = pointer.active ? 18 + (pointer.y / Math.max(h, 1)) * 42 : 26;
      const freq = pointer.active ? 0.008 + (pointer.x / Math.max(w, 1)) * 0.008 : 0.011;

      for (let line = 0; line < 3; line++) {
        ctx.beginPath();
        const baseY = h * (0.36 + line * 0.045);
        for (let x = 0; x <= w; x += 10) {
          const dist = pointer.active ? Math.abs(x - pointer.x) : 9999;
          const boost = Math.exp(-(dist * dist) / 22000) * 34;
          const y = baseY + Math.sin(x * freq + t * (1 + line * 0.28) + line) * (amp + boost * 0.55);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          line === 0
            ? 'rgba(56, 189, 248, 0.52)'
            : line === 1
            ? 'rgba(125, 211, 252, 0.26)'
            : 'rgba(186, 230, 253, 0.12)';
        ctx.lineWidth = line === 0 ? 1.8 : 1.1;
        ctx.stroke();
      }

      nodes.forEach((n, idx) => {
        if (!reduced) {
          n.x = (n.x + n.vx + w) % w;
          n.y = (n.y + n.vy + h) % h;
        }
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.fill();

        if (pointer.active) {
          const dx = n.x - pointer.x;
          const dy = n.y - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < 160) {
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - d / 160) * 0.35})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
        const next = nodes[(idx + 1) % nodes.length];
        const nd = Math.hypot(n.x - next.x, n.y - next.y);
        if (nd < 220) {
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(next.x, next.y);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      });

      if (!reduced) {
        t += 0.028;
        raf = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const heroOffset = Math.min(scrollY * 0.14, 48);
  const reticleOffset = Math.min(scrollY * 0.08, 28);

  return (
    <section className="relative min-h-[calc(100svh-4rem)] flex flex-col justify-center overflow-hidden drafting-grid">
      <GradientWaves className="absolute inset-0 w-full h-full opacity-40" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" aria-hidden="true" />

      {/* Center drafting reticle */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20 transition-transform duration-300 ease-out"
        style={{ transform: `translate3d(0, ${reticleOffset}px, 0)` }}
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="720" cy="400" r="260" fill="none" stroke="#38bdf8" strokeDasharray="6 6" strokeWidth="1" />
        <circle cx="720" cy="400" r="390" fill="none" stroke="#7dd3fc" strokeDasharray="3 10" strokeWidth="0.75" />
        <line x1="720" y1="0" x2="720" y2="900" stroke="#38bdf8" strokeDasharray="4 10" strokeWidth="0.75" />
        <line x1="0" y1="400" x2="1440" y2="400" stroke="#38bdf8" strokeDasharray="4 10" strokeWidth="0.75" />
      </svg>

      <div className="relative z-10 max-w-5xl mx-auto w-full px-6 py-16">
        <div className="flex justify-end mb-4">
          <QuickMenuButton
            label="Quick Menu"
            items={[
              { label: 'Mail Lab', href: 'mailto:lab.of_devv@yahoo.com' },
              { label: 'WhatsApp', href: 'https://wa.me/917044061965' },
              { label: 'Instagram @lab.of_devv_', href: 'https://instagram.com/lab.of_devv_' },
            ]}
          />
        </div>

        <div
          className="max-w-3xl mx-auto text-center transition-transform duration-300 ease-out"
          style={{ transform: `translate3d(0, ${-heroOffset * 0.35}px, 0)` }}
        >
          <div className="inline-flex items-center gap-3 px-3.5 py-1.5 rounded-full glass-panel border border-sky-400/25">
            <svg className="w-4 h-4 text-sky-300" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 4h6a7 7 0 0 1 0 14H5V4Zm4 4v6h2a3 3 0 0 0 0-6H9Z"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <circle cx="18" cy="11" r="1.6" fill="currentColor" />
            </svg>
            <span className="text-[11px] uppercase tracking-[0.28em] text-sky-200/90">
              DEV&apos;S LAB · Debargha Pal
            </span>
          </div>

          <h1 className="mt-5 text-5xl sm:text-8xl font-semibold tracking-[0.06em] text-[var(--text-main)] lab-handoff-in">
            DEV&apos;S LAB
          </h1>
          <p className="mt-4 text-lg sm:text-2xl text-sky-200/90 font-light">
            Embedded Systems, Prototyping &amp; Hardware Logs
          </p>
          <p className="mt-5 max-w-xl mx-auto text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
            Bench-tested microcontrollers, signal diagnostics, and structured case studies. Full build logs
            live inside the dedicated Projects tab.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/projects"
              className="px-7 py-3.5 rounded-lg bg-sky-400 text-slate-950 font-semibold tracking-wide hover:bg-sky-300 transition shadow-lg shadow-sky-500/20 lab-toggle-btn"
            >
              Open Projects Casebook →
            </Link>
            <Link
              to="/about"
              className="px-6 py-3.5 rounded-lg glass-panel text-[var(--text-main)] border border-sky-400/25 hover:border-sky-300/60 transition lab-toggle-btn"
            >
              About &amp; Contact
            </Link>
          </div>
        </div>

        {/* Lab Milestones (projects stay isolated in /projects) */}
        <div className="mt-14">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-xs uppercase tracking-[0.26em] text-sky-300/90">Lab Milestones</h2>
            <Link
              to="/contact"
              className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)] hover:text-sky-300 transition"
            >
              Collaborate →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {LAB_MILESTONES.map((item, idx) => {
              const dimmed = hoveredIdx !== null && hoveredIdx !== idx;
              return (
                <article
                  key={item.tag}
                  onPointerEnter={() => setHoveredIdx(idx)}
                  onPointerLeave={() => setHoveredIdx(null)}
                  className={`glass-panel rounded-xl p-5 border border-sky-400/20 backdrop-blur-xl transition-all duration-300 ${
                    dimmed
                      ? 'opacity-45 scale-[0.99]'
                      : 'opacity-100 hover:border-sky-300/60 hover:-translate-y-1'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-sky-300/80">
                    <span>{item.tag}</span>
                    <span className="px-2 py-0.5 rounded bg-sky-400/10 text-sky-200">{item.status}</span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-[var(--text-main)]">{item.title}</h3>
                  <p className="mt-2 text-xs text-[var(--text-muted)] leading-relaxed">{item.summary}</p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
