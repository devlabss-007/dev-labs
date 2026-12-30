import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const INTERESTS = [
  'Embedded Systems',
  'ESP32 / ESP32-S3',
  'Arduino',
  'Voice-enabled Hardware',
  'Robotics',
  'Circuit Design',
  'Sensor and Display Integration',
  'Automation',
];

const CORE_PILLARS = [
  {
    label: '01 · HARDWARE',
    title: 'Microcontroller Prototyping',
    description:
      'Hands-on builds with ESP32, ESP32-S3, ESP32-S3 SuperMini, and BW16—focused on reliable power rails, clean wiring, and compact enclosures.',
  },
  {
    label: '02 · INTERFACES',
    title: 'Displays, Sensors & Audio',
    description:
      'Integrating SPI TFTs, OLED panels, microphones, gesture sensors, and multi-channel relays into responsive standalone devices.',
  },
  {
    label: '03 · DOCUMENTATION',
    title: 'Build Logs & Notes',
    description:
      'Every project is documented with pinouts, wiring choices, and lessons learned inside the dedicated Projects casebook.',
  },
];

function ScrollRevealBlock({
  children,
  className = '',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setProgress(1);
      return;
    }

    let raf = 0;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // 0 when far below/above viewport, 1 when comfortably inside the active band
      const enter = 1 - Math.max(0, (rect.top - vh * 0.88) / (vh * 0.35));
      const exit = Math.min(1, Math.max(0, rect.bottom / (vh * 0.22)));
      const next = Math.max(0, Math.min(1, Math.min(enter, exit)));
      setProgress((prev) => (Math.abs(prev - next) > 0.015 ? next : prev));
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const scale = 0.94 + progress * 0.06;
  const translateY = (1 - progress) * 28;

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: progress,
        transform: `translate3d(0, ${translateY}px, 0) scale(${scale})`,
        transition: `opacity 220ms ease-out ${delayMs}ms, transform 240ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
        willChange: 'transform, opacity',
      }}
    >
      {children}
    </div>
  );
}

export function AboutPage() {
  return (
    <section className="relative min-h-[calc(100svh-4rem)] overflow-hidden drafting-grid">
      <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-6 py-14 sm:py-16">
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-panel border border-cyan-400/25">
          <span className="h-2 w-2 rounded-full bg-cyan-400" aria-hidden="true" />
          <span className="text-[11px] uppercase tracking-[0.26em] text-cyan-300/90">
            About · DEV&apos;S LAB
          </span>
        </div>

        <ScrollRevealBlock className="mt-6">
          <div className="glass-panel rounded-2xl p-6 sm:p-10 border border-cyan-400/20 backdrop-blur-xl">
            <h1 className="text-[clamp(1.65rem,6.6vw,3.1rem)] font-semibold tracking-tight text-[var(--text-main)] whitespace-nowrap leading-tight">
              About Debargha Pal
            </h1>
            <p className="mt-2 text-xs sm:text-sm uppercase tracking-[0.22em] text-cyan-300/85">
              Exploring Electronics, Building Ideas
            </p>

            <p className="mt-6 text-base sm:text-lg text-[var(--text-muted)] leading-8 max-w-3xl">
              I&apos;m Debargha Pal, the builder behind Lab of Dev—an electronics and embedded-systems
              showcase focused on practical prototypes, voice-enabled hardware, and clean circuit
              design. My work spans ESP32 and ESP32-S3 builds (including Jarvis, F.R.I.D.A.Y DeskHub,
              and the wearable Repulser X glove prop), BW16 portable units, display/sensor integration,
              and multi-channel relay automation. Alongside hardware prototyping, I balance science
              studies and document build logs for creators and fellow tinkerers.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/projects"
                className="px-6 py-3 rounded-lg bg-cyan-400 text-slate-950 font-semibold tracking-wide hover:bg-cyan-300 transition shadow-lg shadow-cyan-500/20"
              >
                Explore Projects →
              </Link>
              <Link
                to="/contact"
                className="px-6 py-3 rounded-lg glass-panel text-[var(--text-main)] border border-cyan-400/25 hover:border-cyan-300/60 transition"
              >
                Get in Touch
              </Link>
            </div>
          </div>
        </ScrollRevealBlock>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          {CORE_PILLARS.map((pillar, index) => (
            <ScrollRevealBlock key={pillar.label} delayMs={index * 60}>
              <article className="h-full glass-panel rounded-xl p-6 border border-cyan-400/20 hover:border-cyan-300/50 transition">
                <p className="text-[10px] uppercase tracking-[0.24em] text-cyan-300/85">
                  {pillar.label}
                </p>
                <h2 className="mt-3 text-lg font-semibold text-[var(--text-main)]">
                  {pillar.title}
                </h2>
                <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
                  {pillar.description}
                </p>
              </article>
            </ScrollRevealBlock>
          ))}
        </div>

        <ScrollRevealBlock className="mt-10" delayMs={80}>
          <div className="glass-panel rounded-2xl p-6 sm:p-7 border border-cyan-400/20">
            <h2 className="text-xs uppercase tracking-[0.26em] text-cyan-300/90">
              Areas of Interest
            </h2>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {INTERESTS.map((tag) => (
                <span
                  key={tag}
                  className="px-4 py-1.5 rounded-full text-sm text-[var(--text-main)] bg-cyan-400/10 border border-cyan-400/25 hover:border-cyan-300/60 transition"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </ScrollRevealBlock>
      </div>
    </section>
  );
}
