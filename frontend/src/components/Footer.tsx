import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';

export function Footer() {
  return (
    <footer className="border-t border-cyan-500/15 bg-[#03060d] py-12">
      <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <BrandMark />
          <p className="text-xs text-slate-400 mt-2">© {new Date().getFullYear()} Debargha Pal — DEV LABS. All rights reserved.</p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-300">
          <Link to="/about" className="hover:text-cyan-300">About</Link>
          <Link to="/projects" className="hover:text-cyan-300">Projects</Link>
          <Link to="/contact" className="hover:text-cyan-300">Contact</Link>
          <a href="https://www.instagram.com/lab.of_devv_/" target="_blank" rel="noreferrer" className="hover:text-cyan-300">Instagram</a>
          <Link to="/admin/login" className="text-[11px] text-slate-600 hover:text-slate-400">Admin</Link>
        </div>
      </div>
    </footer>
  );
}
