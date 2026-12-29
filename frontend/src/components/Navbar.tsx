import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { BrandMark } from './BrandMark';

export function Navbar() {
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('devlabs_theme');
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('devlabs_theme', dark ? 'dark' : 'light');
  }, [dark]);

  return (
    <header className="sticky top-3 z-40 px-4">
      <div className="max-w-6xl mx-auto h-14 px-4 sm:px-6 rounded-2xl ios-glass flex items-center justify-between">
        <Link to="/" aria-label="DEV LABS Home">
          <BrandMark />
        </Link>
        <nav className="flex items-center gap-4 sm:gap-6 text-sm" style={{ color: 'var(--text-muted)' }}>
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'text-cyan-500 dark:text-cyan-300 font-medium' : 'hover:opacity-80')}>
            Home
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => (isActive ? 'text-cyan-500 dark:text-cyan-300 font-medium' : 'hover:opacity-80')}>
            About
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) => (isActive ? 'text-cyan-500 dark:text-cyan-300 font-medium' : 'hover:opacity-80')}>
            Projects
          </NavLink>
          <NavLink to="/contact" className={({ isActive }) => (isActive ? 'text-cyan-500 dark:text-cyan-300 font-medium' : 'hover:opacity-80')}>
            Contact
          </NavLink>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            aria-label="Toggle Light/Dark theme"
            className="p-2 rounded-xl border border-slate-400/25 hover:border-cyan-400/60 transition"
            style={{ color: 'var(--text)' }}
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </nav>
      </div>
    </header>
  );
}
