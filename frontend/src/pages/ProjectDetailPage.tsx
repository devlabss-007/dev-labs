import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api';

interface Asset {
  id: string;
  url: string;
  kind: 'image' | 'video' | 'document' | 'diagram';
}

interface ProjectLinkItem {
  label: string;
  url: string;
}

interface ProjectSections {
  requirements?: string | string[];
  challenges?: string | string[];
  solutions?: string | string[];
  footerNote?: string;
  codeRequestNote?: string;
  contactEmail?: string;
  whatsappNumber?: string;
  donateUpiId?: string;
  donateQrUrl?: string;
  diagramUrl?: string;
  links?: ProjectLinkItem[];
  autoBadges?: string[];
  youtubeUrl?: string;
}

const DEFAULT_CONTACT_EMAIL = 'lab.of_devv@yahoo.com';
const DEFAULT_WHATSAPP_NUMBER = '917044061965';
const DEFAULT_CODE_REQUEST_NOTE =
  'Mail me for code — full firmware is kept private to prevent direct copying. Ping on Email or WhatsApp for architecture walkthroughs or collaboration.';
const DEFAULT_FOOTER_NOTE =
  'Built at DEV’S LAB · Hardware notes may vary by board revision and power rail tuning.';
const DEFAULT_DONATE_UPI = 'debargha0765@ibl';

function buildQrCandidates(customUrl?: string): string[] {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const list = [
    customUrl?.trim(),
    `${normalizedBase}donate-qr.png`,
    './donate-qr.png',
    '/dev-labs/donate-qr.png',
    '/donate-qr.png',
  ].filter((u): u is string => Boolean(u));
  return Array.from(new Set(list));
}

function toLines(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((v) => String(v ?? '').trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|•|·/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function pickSectionValue(raw: Record<string, unknown>, keys: string[]): unknown {
  for (const k of keys) {
    if (raw[k] !== undefined && raw[k] !== null && String(raw[k]).trim() !== '') {
      return raw[k];
    }
  }
  return undefined;
}

function AnimatedSection({
  children,
  className = '',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setVisible(true);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)',
        transition: `opacity 380ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms, transform 420ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
      }}
    >
      {children}
    </div>
  );
}

export function ProjectDetailPage() {
  const { slug } = useParams();
  const [project, setProject] = useState<Record<string, unknown> | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [qrIdx, setQrIdx] = useState(0);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setQrIdx(0);
    apiFetch<{ project: Record<string, unknown>; assets: Asset[] }>(`/api/projects/${slug}`)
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
    const rawJson = project?.sections_json;
    let parsed: Record<string, unknown> = {};
    if (typeof rawJson === 'string' && rawJson.trim()) {
      try {
        const obj = JSON.parse(rawJson);
        if (obj && typeof obj === 'object') {
          parsed = obj as Record<string, unknown>;
        }
      } catch {
        parsed = {};
      }
    } else if (rawJson && typeof rawJson === 'object') {
      parsed = rawJson as Record<string, unknown>;
    }

    const nested =
      parsed.sections && typeof parsed.sections === 'object'
        ? (parsed.sections as Record<string, unknown>)
        : parsed;

    return {
      requirements: pickSectionValue(nested, ['requirements', '3_requirements', 'hardware']) as
        | string
        | string[]
        | undefined,
      challenges: pickSectionValue(nested, ['challenges', '5_challenges', 'blockers']) as
        | string
        | string[]
        | undefined,
      solutions: pickSectionValue(nested, ['solutions', '6_solutions', 'fixes']) as
        | string
        | string[]
        | undefined,
      footerNote: pickSectionValue(nested, ['footerNote', 'labNote', '7_lab_note']) as
        | string
        | undefined,
      codeRequestNote: pickSectionValue(nested, ['codeRequestNote', 'codeNote']) as
        | string
        | undefined,
      contactEmail: pickSectionValue(nested, ['contactEmail', 'email']) as string | undefined,
      whatsappNumber: pickSectionValue(nested, ['whatsappNumber', 'whatsapp']) as
        | string
        | undefined,
      donateUpiId: pickSectionValue(nested, ['donateUpiId', 'upiId']) as string | undefined,
      donateQrUrl: pickSectionValue(nested, ['donateQrUrl', 'qrUrl']) as string | undefined,
      diagramUrl: pickSectionValue(nested, ['diagramUrl', 'circuitUrl']) as string | undefined,
      links: Array.isArray(nested.links) ? (nested.links as ProjectLinkItem[]) : undefined,
      autoBadges: Array.isArray(nested.autoBadges) ? (nested.autoBadges as string[]) : undefined,
      youtubeUrl: pickSectionValue(nested, ['youtubeUrl']) as string | undefined,
    };
  }, [project?.sections_json]);

  if (loading) {
    return (
      <section className="relative min-h-[calc(100svh-4rem)] drafting-grid">
        <div className="max-w-4xl mx-auto px-5 sm:px-6 py-20">
          <div className="glass-panel rounded-2xl p-12 text-center text-[var(--text-muted)] border border-sky-400/20">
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
          <div className="glass-panel rounded-2xl p-12 border border-sky-400/20">
            <p className="text-[var(--text-muted)]">Project not found.</p>
            <Link
              to="/projects"
              className="mt-5 inline-flex px-5 py-2.5 rounded-lg bg-sky-400 text-slate-950 font-semibold text-sm hover:bg-sky-300 transition"
            >
              ← Back to Projects Log
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const title = String(project.title || 'Untitled Build');
  const category = String(project.category || 'Hardware Build');
  const shortDescription = String(project.short_description || '');
  const coverImageUrl = project.cover_image_url ? String(project.cover_image_url) : '';
  const fullContent = project.full_content ? String(project.full_content) : '';

  const videos = assets.filter((a) => a.kind === 'video');
  const diagrams = assets.filter((a) => a.kind === 'diagram');
  const photos = assets.filter((a) => a.kind === 'image');
  const documents = assets.filter((a) => a.kind === 'document');

  const reqLines = toLines(sections.requirements);
  const challengeLines = toLines(sections.challenges);
  const solutionLines = toLines(sections.solutions);
  const links = Array.isArray(sections.links) ? sections.links : [];
  const badges = Array.isArray(sections.autoBadges) ? sections.autoBadges : [];

  const email = sections.contactEmail || DEFAULT_CONTACT_EMAIL;
  const whatsappDigits = (sections.whatsappNumber || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, '');
  const upiId = sections.donateUpiId || DEFAULT_DONATE_UPI;
  const qrCandidates = buildQrCandidates(sections.donateQrUrl);
  const activeQrUrl = qrCandidates[qrIdx];
  const footerNote = sections.footerNote || DEFAULT_FOOTER_NOTE;
  const codeNote = sections.codeRequestNote || DEFAULT_CODE_REQUEST_NOTE;

  const mailHref = `mailto:${email}?subject=${encodeURIComponent(`Code Request: ${title}`)}&body=${encodeURIComponent(
    `Hi Debargha,\n\nI saw "${title}" on DEV'S LAB and would like to ask about the firmware / build details.`,
  )}`;

  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    `Hi Debargha, I saw "${title}" on DEV'S LAB and want to discuss the build.`,
  )}`;

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const shareBuild = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <section className="relative min-h-[calc(100svh-4rem)] overflow-hidden drafting-grid">
      <article className="relative z-10 max-w-4xl mx-auto px-5 sm:px-6 py-10 sm:py-14 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/projects"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-sky-300 hover:text-sky-200 transition"
          >
            ← Back to Projects Log
          </Link>
          <button
            type="button"
            onClick={shareBuild}
            className="px-3.5 py-1.5 rounded-lg glass-panel border border-sky-400/25 text-xs text-sky-200 hover:border-sky-300/70 transition lab-toggle-btn"
          >
            {copiedLink ? 'Link Copied ✓' : 'Share Build'}
          </button>
        </div>

        {/* 1) Project Name + 2) Description */}
        <AnimatedSection>
          <header className="glass-panel rounded-2xl p-6 sm:p-8 border border-sky-400/25 backdrop-blur-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-sky-300">
                <span className="h-2 w-2 rounded-full bg-sky-400" aria-hidden="true" />
                <span>{category}</span>
              </div>
              {badges.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {badges.map((b) => (
                    <span
                      key={b}
                      className="px-2.5 py-0.5 rounded-full text-[11px] bg-sky-400/15 text-sky-200 border border-sky-400/30"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[var(--text-main)]">
              {title}
            </h1>
            {shortDescription && (
              <p className="text-[var(--text-muted)] text-base sm:text-lg leading-relaxed">
                {shortDescription}
              </p>
            )}
            {coverImageUrl && (
              <button
                type="button"
                onClick={() => setLightboxSrc(coverImageUrl)}
                className="group relative block w-full rounded-xl overflow-hidden border border-sky-400/25 mt-4 shadow-xl shadow-slate-950/40"
              >
                <img
                  src={coverImageUrl}
                  alt={title}
                  className="w-full max-h-[520px] object-cover transition duration-500 group-hover:scale-[1.03]"
                />
              </button>
            )}
          </header>
        </AnimatedSection>

        {fullContent && (
          <AnimatedSection delayMs={40}>
            <section className="glass-panel rounded-2xl p-6 sm:p-8 border border-sky-400/20 whitespace-pre-wrap text-[var(--text-main)]/90 leading-8 text-sm sm:text-base">
              {fullContent}
            </section>
          </AnimatedSection>
        )}

        {/* 3) Requirements */}
        <AnimatedSection delayMs={50}>
          <section className="glass-panel rounded-2xl p-6 border border-sky-400/20 space-y-3">
            <h2 className="text-xs uppercase tracking-[0.26em] text-sky-300">3) Requirements</h2>
            {reqLines.length > 0 ? (
              <ul className="space-y-2 text-sm sm:text-base text-[var(--text-main)]">
                {reqLines.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-sky-400 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">Listed in build notes.</p>
            )}
          </section>
        </AnimatedSection>

        {/* 4) Source Code + Circuit Diagram */}
        <AnimatedSection delayMs={80}>
          <section className="relative overflow-hidden rounded-2xl p-6 sm:p-8 border border-sky-400/45 bg-slate-950/60 backdrop-blur-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs uppercase tracking-[0.24em] text-sky-200 font-semibold">
                4) Source Code + Circuit Diagram
              </h2>
              <span className="px-3 py-1 rounded-full text-[11px] font-mono bg-sky-400/20 text-sky-200 border border-sky-300/40">
                MAIL ME FOR CODE
              </span>
            </div>

            <p className="text-sm sm:text-base text-sky-50/90 leading-relaxed">{codeNote}</p>

            <div className="flex flex-wrap gap-3">
              <a
                href={mailHref}
                className="px-5 py-2.5 rounded-lg bg-sky-400 text-slate-950 font-semibold text-sm hover:bg-sky-300 transition lab-toggle-btn"
              >
                Mail me for code ({email})
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2.5 rounded-lg glass-panel border border-sky-400/35 text-sky-200 font-semibold text-sm hover:border-sky-300 transition lab-toggle-btn"
              >
                WhatsApp me ↗
              </a>
            </div>

            {sections.diagramUrl && (
              <button
                type="button"
                onClick={() => setLightboxSrc(sections.diagramUrl || null)}
                className="block w-full overflow-hidden rounded-xl border border-sky-400/25"
              >
                <img src={sections.diagramUrl} alt="Circuit diagram" className="w-full" />
              </button>
            )}

            {diagrams.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setLightboxSrc(d.url)}
                className="block w-full overflow-hidden rounded-xl border border-sky-400/25"
              >
                <img src={d.url} alt="Circuit diagram" loading="lazy" className="w-full" />
              </button>
            ))}
          </section>
        </AnimatedSection>

        {/* 5) Challenges & 6) Solutions */}
        <AnimatedSection delayMs={100}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="glass-panel rounded-2xl p-6 border border-sky-400/20 space-y-2.5">
              <h2 className="text-xs uppercase tracking-[0.24em] text-sky-300">5) Challenges</h2>
              {challengeLines.length > 0 ? (
                <ul className="list-disc list-inside space-y-1.5 text-sm text-[var(--text-main)]">
                  {challengeLines.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">No major blockers logged.</p>
              )}
            </section>

            <section className="glass-panel rounded-2xl p-6 border border-sky-400/20 space-y-2.5">
              <h2 className="text-xs uppercase tracking-[0.24em] text-sky-300">6) Solutions</h2>
              {solutionLines.length > 0 ? (
                <ul className="list-disc list-inside space-y-1.5 text-sm text-[var(--text-main)]">
                  {solutionLines.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">Verified on bench.</p>
              )}
            </section>
          </div>
        </AnimatedSection>

        {links.length > 0 && (
          <AnimatedSection delayMs={110}>
            <section className="glass-panel rounded-2xl p-6 border border-sky-400/20 space-y-3">
              <h2 className="text-xs uppercase tracking-[0.24em] text-sky-300">Attached Links</h2>
              <div className="flex flex-wrap gap-3">
                {links.map((item) => (
                  <a
                    key={`${item.label}-${item.url}`}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-lg bg-sky-400/12 text-sky-200 border border-sky-400/30 text-sm hover:border-sky-300 hover:bg-sky-400/20 transition"
                  >
                    {item.label} ↗
                  </a>
                ))}
              </div>
            </section>
          </AnimatedSection>
        )}

        {videos.length > 0 && (
          <AnimatedSection>
            <section className="space-y-4">
              <h2 className="text-xs uppercase tracking-[0.26em] text-sky-300">Demonstration Clips</h2>
              <div className="space-y-4">
                {videos.map((v) => (
                  <video
                    key={v.id}
                    src={v.url}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full rounded-2xl border border-sky-400/20 glass-panel"
                  />
                ))}
              </div>
            </section>
          </AnimatedSection>
        )}

        {photos.length > 0 && (
          <AnimatedSection>
            <section className="space-y-4">
              <h2 className="text-xs uppercase tracking-[0.26em] text-sky-300">Build Gallery</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {photos.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setLightboxSrc(p.url)}
                    className="overflow-hidden rounded-2xl border border-sky-400/20 glass-panel group"
                  >
                    <img
                      src={p.url}
                      alt={title}
                      loading="lazy"
                      className="object-cover w-full h-full transition duration-500 group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            </section>
          </AnimatedSection>
        )}

        {documents.length > 0 && (
          <AnimatedSection>
            <section className="glass-panel rounded-2xl p-6 border border-sky-400/20 space-y-3">
              <h2 className="text-xs uppercase tracking-[0.26em] text-sky-300">Documents &amp; Notes</h2>
              <ul className="space-y-2 text-sm">
                {documents.map((doc, idx) => (
                  <li key={doc.id}>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sky-300 hover:text-sky-200 underline underline-offset-4"
                    >
                      Attachment {idx + 1} →
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </AnimatedSection>
        )}

        {sections.youtubeUrl && (
          <AnimatedSection>
            <section className="space-y-3">
              <h2 className="text-xs uppercase tracking-[0.26em] text-sky-300">Video Walkthrough</h2>
              <div className="aspect-video rounded-2xl overflow-hidden border border-sky-400/25 glass-panel">
                <iframe
                  src={sections.youtubeUrl}
                  title={title}
                  className="w-full h-full"
                  loading="lazy"
                  allowFullScreen
                />
              </div>
            </section>
          </AnimatedSection>
        )}

        {/* 7) Default Lab Line */}
        <AnimatedSection delayMs={120}>
          <section className="glass-panel rounded-xl px-5 py-4 border border-sky-400/15 text-xs sm:text-sm text-[var(--text-muted)]">
            <span className="uppercase tracking-[0.2em] text-sky-300 mr-2">7) Lab Note:</span>
            {footerNote}
          </section>
        </AnimatedSection>

        {/* 8) Donate me if you like my project */}
        <AnimatedSection delayMs={140}>
          <section className="glass-panel rounded-2xl p-6 sm:p-8 border border-sky-400/25 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2.5 text-center sm:text-left">
              <h2 className="text-xs uppercase tracking-[0.24em] text-sky-300">
                8) Donate me if you like my project
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Support future ESP32, sensor, and enclosure builds directly via UPI.
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
                <code className="px-3.5 py-2 rounded-lg bg-slate-950/80 border border-sky-400/25 text-sky-200 text-sm">
                  {upiId}
                </code>
                <button
                  type="button"
                  onClick={copyUpi}
                  className="px-4 py-2 rounded-lg bg-sky-400 text-slate-950 font-semibold text-xs hover:bg-sky-300 lab-toggle-btn transition"
                >
                  {copiedUpi ? 'UPI Copied ✓' : 'Copy UPI ID'}
                </button>
              </div>
            </div>

            <div className="relative w-36 h-36 rounded-xl border border-sky-400/35 bg-white p-1.5 overflow-hidden shrink-0">
              {activeQrUrl ? (
                <button
                  type="button"
                  onClick={() => setLightboxSrc(activeQrUrl)}
                  className="w-full h-full block"
                >
                  <img
                    src={activeQrUrl}
                    alt="Donate UPI QR Code"
                    onError={() =>
                      setQrIdx((prev) => (prev + 1 < qrCandidates.length ? prev + 1 : qrCandidates.length))
                    }
                    className="w-full h-full object-contain"
                  />
                </button>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[11px] font-medium text-slate-700 text-center px-2">
                  QR unavailable — copy UPI ID
                </div>
              )}
              <div className="qr-scan-line" aria-hidden="true" />
            </div>
          </section>
        </AnimatedSection>
      </article>

      {lightboxSrc && (
        <div
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <img
            src={lightboxSrc}
            alt="Zoomed preview"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl border border-sky-400/40 shadow-2xl"
          />
        </div>
      )}
    </section>
  );
}
