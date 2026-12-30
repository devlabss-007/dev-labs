import { FormEvent, useState } from 'react';
import { apiFetch } from '../lib/api';

type SubmitState = 'idle' | 'sending' | 'success' | 'error';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState('');
  const [submitState, setSubmitState] = useState<SubmitState>('idle');

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitState === 'sending') return;

    setSubmitState('sending');
    setStatus('Sending message...');
    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, message, website }),
      });
      setSubmitState('success');
      setStatus('Sent and verified by backend.');
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setSubmitState('error');
      setStatus(err instanceof Error ? err.message : 'Failed to send');
    }
  };

  return (
    <section className="relative min-h-[calc(100svh-4rem)] overflow-hidden drafting-grid">
      <div className="relative z-10 max-w-3xl mx-auto px-6 py-16">
        {/* Header Badge */}
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-panel border border-cyan-400/25">
          <span className="h-2 w-2 rounded-full bg-cyan-400" aria-hidden="true" />
          <span className="text-[11px] uppercase tracking-[0.26em] text-cyan-300/90">
            Contact · DEV&apos;S LAB
          </span>
        </div>

        <h1 className="mt-5 text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--text-main)]">
          Get in Touch
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[var(--text-muted)] leading-relaxed max-w-xl">
          Have a hardware idea, collaboration request, or question about a build log? Reach out
          directly via email, Instagram, or the verified lab form below.
        </p>

        {/* Direct Links */}
        <div className="mt-7 flex flex-wrap gap-3">
          <a
            href="mailto:lab.of_devv@yahoo.com"
            className="px-5 py-2.5 rounded-lg bg-cyan-400 text-slate-950 font-semibold text-sm hover:bg-cyan-300 transition shadow-lg shadow-cyan-500/20"
          >
            Email lab.of_devv@yahoo.com
          </a>
          <a
            href="https://www.instagram.com/lab.of_devv_/"
            target="_blank"
            rel="noreferrer"
            className="px-5 py-2.5 rounded-lg glass-panel text-[var(--text-main)] text-sm border border-cyan-400/25 hover:border-cyan-300/60 transition"
          >
            Instagram @lab.of_devv_
          </a>
        </div>

        {/* Contact Form */}
        <form
          onSubmit={onSubmit}
          className="mt-9 glass-panel rounded-2xl p-6 sm:p-8 border border-cyan-400/20 backdrop-blur-xl space-y-5"
        >
          <input
            type="text"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.2em] text-cyan-300/85">Name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg bg-[var(--bg-primary)]/70 border border-cyan-400/20 px-4 py-2.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:outline-none focus:border-cyan-300/70 transition"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.2em] text-cyan-300/85">Email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg bg-[var(--bg-primary)]/70 border border-cyan-400/20 px-4 py-2.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:outline-none focus:border-cyan-300/70 transition"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.2em] text-cyan-300/85">Message</span>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Project notes, collaboration, or question..."
              className="w-full rounded-lg bg-[var(--bg-primary)]/70 border border-cyan-400/20 px-4 py-2.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:outline-none focus:border-cyan-300/70 transition resize-y"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <button
              type="submit"
              disabled={submitState === 'sending'}
              className="px-6 py-2.5 rounded-lg bg-cyan-400 text-slate-950 font-semibold text-sm hover:bg-cyan-300 disabled:opacity-50 transition shadow-lg shadow-cyan-500/20"
            >
              {submitState === 'sending' ? 'Sending...' : 'Send Message →'}
            </button>

            {status && (
              <p
                className={`text-sm ${
                  submitState === 'error'
                    ? 'text-rose-400'
                    : submitState === 'success'
                    ? 'text-emerald-400'
                    : 'text-cyan-300'
                }`}
              >
                {status}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
