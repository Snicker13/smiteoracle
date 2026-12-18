import { Menu, X } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { ErrorBoundary } from './ErrorBoundary';

export const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/gods', label: 'Gods' },
  { to: '/builds', label: 'Builds' },
  { to: '/tier-lists', label: 'Tier lists' },
  { to: '/counter-picks', label: 'Counter picks' },
  { to: '/compare', label: 'Compare' },
  { to: '/team-builder', label: 'Team builder' },
  { to: '/items', label: 'Items' },
  { to: '/patch-notes', label: 'Patch notes' },
];

function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="SmiteOracle home">
      <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 6 54 19v26L32 58 10 45V19z" fill="#0d1426" stroke="#d9b45a" strokeWidth="3" />
        <path d="M23 41l9-20 9 20M26.5 34h11" fill="none" stroke="#f0d28a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="font-display text-xl tracking-wide text-parchment">SmiteOracle</span>
    </Link>
  );
}

export function Layout() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const { dataset } = useData();
  useEffect(() => {
    setOpen(false);
    // Newer browsers return a Promise from scrollTo, so never return its result from the effect.
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded px-2.5 py-1.5 font-cond text-[1rem] transition-colors ${isActive ? 'text-gold-soft bg-gold/10' : 'text-mist hover:text-parchment'}`;

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-gold focus:px-3 focus:py-2 focus:text-abyss">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-rim/80 bg-abyss/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Wordmark />
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-0.5">
              {NAV.map((n) => (
                <li key={n.to}><NavLink to={n.to} end={n.end} className={linkClass}>{n.label}</NavLink></li>
              ))}
            </ul>
          </nav>
          <span className="hidden font-cond text-sm text-fog xl:inline">Patch {dataset.meta.currentPatch}</span>
          <button
            type="button"
            className="rounded p-2 text-mist lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Main" className="border-t border-rim bg-deep lg:hidden">
            <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-1 px-4 py-3 sm:grid-cols-3">
              {NAV.map((n) => (
                <li key={n.to}><NavLink to={n.to} end={n.end} className={linkClass}>{n.label}</NavLink></li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <ErrorBoundary resetKey={loc.pathname}>
          <Suspense fallback={<p role="status" className="label py-20 text-center">Loading…</p>}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <footer className="border-t border-rim/80 bg-deep/60">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-8 text-sm text-mist sm:px-6 md:grid-cols-[1fr_auto]">
          <p className="max-w-3xl leading-relaxed">
            SmiteForge is an unofficial fan project and is not affiliated with or endorsed by Hi-Rez Studios or Titan Forge Games.
            SMITE, god artwork and item icons are property of Hi-Rez Studios; images are shown directly from the{' '}
            <a className="link" href="https://wiki.smite2.com/" target="_blank" rel="noreferrer">SMITE 2 Wiki</a>, whose text is summarised here under CC BY-NC-SA 3.0.
            Tiers, builds and matchups are editorial opinions, not match statistics.
          </p>
          <nav aria-label="Project" className="flex gap-4 md:justify-end">
            <Link className="link" to="/about">Data and sources</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
