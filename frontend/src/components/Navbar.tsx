import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import type { ThemeMode } from '../App';

interface NavbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About Me', end: false },
  { to: '/projects', label: 'Projects', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

export function Navbar({ theme, onToggleTheme }: NavbarProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-3 z-50 px-3 sm:px-4">
      <div className="max-w-6xl mx-auto rounded-2xl liquid-glass px-4 sm:px-6">
        <div className="h-14 sm:h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            onClick={() => setOpen(false)}
            aria-label="DEV'S LAB Home"
            className="flex items-center gap-2.5 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C8FF] rounded-lg"
          >
            <img
              src={`${import.meta.env.BASE_URL}logo-dl.svg`}
              alt="DEV'S LAB Logo"
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain"
            />
            <span className="font-semibold tracking-wider text-sm sm:text-base text-[var(--text-main)]">
              DEV’S LAB
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm" aria-label="Primary">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `font-medium transition-colors ${
                    isActive
                      ? 'text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--accent-primary)] transition"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </nav>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-main)]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={open}
              className="p-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-main)]"
            >
              {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {open && (
          <nav
            className="md:hidden border-t border-[var(--border-subtle)] py-3 flex flex-col gap-1.5"
            aria-label="Mobile"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#142B4A]/70 text-[#75E5FF]'
                      : 'text-[var(--text-secondary)] hover:bg-[#142B4A]/35 hover:text-[var(--text-main)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
