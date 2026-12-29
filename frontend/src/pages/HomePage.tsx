import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { GradientWaves } from '../components/GradientWaves';

export function HomePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
    const onLeave = () => { pointer.active = false; };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    // Floating circuit nodes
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

      // Interactive oscilloscope signal wave reacting to pointer Y & X
      const amp = pointer.active ? 18 + (pointer.y / Math.max(h, 1)) * 42 : 26;
      const freq = pointer.active ? 0.008 + (pointer.x / Math.max(w, 1)) * 0.008 : 0.011;

      for (let line = 0; line < 3; line++) {
        ctx.beginPath();
        const baseY = h * (0.46 + line * 0.045);
        for (let x = 0; x <= w; x += 10) {
          const dist = pointer.active ? Math.abs(x - pointer.x) : 9999;
          const boost = Math.exp(-(dist * dist) / 22000) * 34;
          const y = baseY + Math.sin(x * freq + t * (1 + line * 0.28) + line) * (amp + boost * 0.55);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = line === 0
          ? 'rgba(34, 211, 238, 0.52)'
          : line === 1
          ? 'rgba(56, 189, 248, 0.28)'
          : 'rgba(125, 211, 252, 0.14)';
        ctx.lineWidth = line === 0 ? 1.8 : 1.1;
        ctx.stroke();
      }

      // Nodes + PCB trace connections
      nodes.forEach((n, idx) => {
        if (!reduced) {
          n.x = (n.x + n.vx + w) % w;
          n.y = (n.y + n.vy + h) % h;
        }
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.6)';
        ctx.fill();

        if (pointer.active) {
          const dx = n.x - pointer.x;
          const dy = n.y - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < 160) {
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(34, 211, 238, ${(1 - d / 160) * 0.35})`;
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

  return (
    <section className="relative min-h-[calc(100svh-4rem)] flex items-center justify-center overflow-hidden drafting-grid">
      <GradientWaves className="absolute inset-0 w-full h-full opacity-45" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" aria-hidden="true" />

      {/* Center drafting reticle */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="720" cy="450" r="260" fill="none" stroke="#22d3ee" strokeDasharray="6 6" strokeWidth="1" />
        <circle cx="720" cy="450" r="390" fill="none" stroke="#38bdf8" strokeDasharray="3 10" strokeWidth="0.75" />
        <line x1="720" y1="0" x2="720" y2="900" stroke="#22d3ee" strokeDasharray="4 10" strokeWidth="0.75" />
        <line x1="0" y1="450" x2="1440" y2="450" stroke="#22d3ee" strokeDasharray="4 10" strokeWidth="0.75" />
      </svg>

      <div className="relative z-10 max-w-4xl mx-auto px-6 py-20 text-center">
        <p className="text-[11px] sm:text-xs uppercase tracking-[0.34em] text-cyan-300/90">
          Interactive Hardware Laboratory · Debargha Pal
        </p>
        <h1 className="mt-4 text-5xl sm:text-8xl font-semibold tracking-[0.06em] text-white">
          DEV LABS
        </h1>
        <p className="mt-4 text-lg sm:text-2xl text-cyan-100/85 font-light">
          Exploring Electronics, Building Ideas
        </p>
        <p className="mt-6 max-w-xl mx-auto text-sm sm:text-base text-slate-300 leading-relaxed">
          Move your cursor or touch across the canvas to modulate the live signal wave.
          Open the 3D Hardware Casebook to inspect ESP32, Arduino, Robotics &amp; DIY build logs.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/projects"
            className="px-7 py-3.5 rounded-lg bg-cyan-400 text-slate-950 font-semibold tracking-wide hover:bg-cyan-300 transition shadow-lg shadow-cyan-500/20"
          >
            Open Projects Casebook →
          </Link>
          <Link
            to="/about"
            className="px-6 py-3.5 rounded-lg glass-panel text-white hover:border-cyan-400/50 transition"
          >
            About the Lab
          </Link>
          <Link
            to="/contact"
            className="px-6 py-3.5 rounded-lg border border-slate-700/80 text-slate-200 hover:border-cyan-400/40 hover:text-white transition"
          >
            Contact
          </Link>
        </div>

        <div className="mt-14 inline-flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[11px] uppercase tracking-[0.22em] text-slate-400">
          <span>ESP32 / ESP32-S3</span>
          <span>•</span>
          <span>Arduino</span>
          <span>•</span>
          <span>Voice Hardware</span>
          <span>•</span>
          <span>Relay Automation</span>
        </div>
      </div>
    </section>
  );
}
