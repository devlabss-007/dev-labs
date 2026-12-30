import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-cyan-400/15 bg-[var(--bg-primary)]/90 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.26em] text-cyan-300/90">DEV&apos;S LAB</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Exploring Electronics, Building Ideas · Debargha Pal
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-5 text-sm text-[var(--text-muted)]">
          <Link to="/" className="hover:text-cyan-300 transition">
            Home
          </Link>
          <Link to="/projects" className="hover:text-cyan-300 transition">
            Projects
          </Link>
          <Link to="/about" className="hover:text-cyan-300 transition">
            About
          </Link>
          <Link to="/contact" className="hover:text-cyan-300 transition">
            Contact
          </Link>
          <a
            href="https://www.instagram.com/lab.of_devv_/"
            target="_blank"
            rel="noreferrer"
            className="hover:text-cyan-300 transition"
          >
            @lab.of_devv_
          </a>
          <Link
            to="/admin/login"
            className="text-xs text-[var(--text-muted)]/70 hover:text-cyan-300 transition"
          >
            Admin
          </Link>
        </nav>
      </div>
    </footer>
  );
}
