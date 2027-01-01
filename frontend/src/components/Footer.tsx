import { useState } from 'react';
import { Link } from 'react-router-dom';

const UPI_ID = 'debargha0765@ibl';
const QR_SRC = `${import.meta.env.BASE_URL || '/'}donate-qr.png`;

export function Footer() {
  const [showSupport, setShowSupport] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <footer className="border-t border-sky-400/15 bg-[var(--bg-primary)]/90 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.26em] text-sky-300/90">DEV&apos;S LAB</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Embedded Systems, Prototyping &amp; Hardware Logs · Debargha Pal
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-5 text-sm text-[var(--text-muted)]">
          <Link to="/" className="hover:text-sky-300 transition">
            Home
          </Link>
          <Link to="/projects" className="hover:text-sky-300 transition">
            Projects
          </Link>
          <Link to="/about" className="hover:text-sky-300 transition">
            About
          </Link>
          <Link to="/contact" className="hover:text-sky-300 transition">
            Contact
          </Link>
          <a
            href="mailto:lab.of_devv@yahoo.com"
            className="hover:text-sky-300 transition"
          >
            Mail
          </a>
          <a
            href="https://wa.me/917044061965"
            target="_blank"
            rel="noreferrer"
            className="hover:text-sky-300 transition"
          >
            WhatsApp
          </a>
          <a
            href="https://www.instagram.com/lab.of_devv_/"
            target="_blank"
            rel="noreferrer"
            className="hover:text-sky-300 transition"
          >
            @lab.of_devv_
          </a>
          <button
            type="button"
            onClick={() => setShowSupport((v) => !v)}
            className="text-sky-300 hover:text-sky-200 transition lab-toggle-btn"
          >
            Support / QR
          </button>
          <Link
            to="/admin/login"
            className="text-xs text-[var(--text-muted)]/70 hover:text-sky-300 transition"
          >
            Admin
          </Link>
        </nav>
      </div>

      {showSupport && (
        <div className="border-t border-sky-400/15 bg-slate-950/75 lab-menu-pop">
          <div className="max-w-6xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="space-y-2 text-center sm:text-left">
              <p className="text-xs uppercase tracking-[0.22em] text-sky-300">
                Support DEV&apos;S LAB (UPI / QR)
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <code className="px-3 py-1.5 rounded-lg bg-slate-900 border border-sky-400/25 text-xs text-sky-200">
                  {UPI_ID}
                </code>
                <button
                  type="button"
                  onClick={copyUpi}
                  className="px-3.5 py-1.5 rounded-lg bg-sky-400 text-slate-950 text-xs font-semibold hover:bg-sky-300 transition lab-toggle-btn"
                >
                  {copied ? 'Copied ✓' : 'Copy UPI'}
                </button>
              </div>
            </div>

            <div className="relative w-24 h-24 rounded-xl border border-sky-400/35 bg-white p-1 overflow-hidden shrink-0">
              {!qrFailed ? (
                <img
                  src={QR_SRC}
                  alt="DEV'S LAB UPI QR Code"
                  onError={() => setQrFailed(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-700 text-center px-1">
                  Use UPI ID
                </div>
              )}
              <div className="qr-scan-line" aria-hidden="true" />
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
