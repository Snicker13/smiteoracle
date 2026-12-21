import { Menu, Search, X } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { ErrorBoundary } from './ErrorBoundary';
import { GodSearch } from './GodSearch';

export const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/tier-lists', label: 'Tier lists' },
  { to: '/weekly', label: 'Weekly meta' },
  { to: '/my-builds', label: 'My builds' },
  { to: '/patch-notes', label: 'Patch notes' },
];

function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="SmiteOracle home">
      <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M8 4h40l12 12v44H20L8 48z" fill="#0b1e2b" stroke="#d4af6a" strokeWidth="3" strokeLinejoin="miter" />
        <path d="M23 43l11-24 11 24M27.5 35h13" fill="none" stroke="#f1d79c" strokeWidth="3.5" strokeLinecap="square" strokeLinejoin="miter" />
      </svg>
      <span className="font-display text-xl font-bold tracking-wide text-parchment">Smite<span className="text-gold-soft">Oracle</span></span>
    </Link>
  );
}

export function Layout() {
  const [open, setOpen] = useState(false);
  const [searchFirst, setSearchFirst] = useState(false);
  const loc = useLocation();
  const { dataset } = useData();
  useEffect(() => {
    setOpen(false);
    setSearchFirst(false);
    // Newer browsers return a Promise from scrollTo, so never return its result from the effect.
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `nav-link relative px-3 py-1.5 font-cond text-[1.05rem] font-medium transition-colors ${isActive ? 'is-active text-gold-soft' : 'text-mist hover:text-parchment'}`;

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-gold focus:px-3 focus:py-2 focus:text-abyss">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-trim bg-gradient-to-b from-[#0b2131] to-[#071722]/95 shadow-[0_1px_0_rgb(0_0_0/0.6),0_6px_24px_rgb(70_211_230/0.08)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Wordmark />
          <nav aria-label="Main" className="hidden sm:block">
            <ul className="flex items-center gap-0.5">
              {NAV.map((n) => (
                <li key={n.to}><NavLink to={n.to} end={n.end} className={linkClass}>{n.label}</NavLink></li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto hidden w-56 sm:block lg:w-64"><GodSearch /></div>
          <span className="hidden border border-gold-dim px-2 py-0.5 font-cond text-sm text-gold-soft xl:inline" style={{ clipPath: 'polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)' }}>Patch {dataset.meta.currentPatch}</span>
          <button
            type="button"
            className="ml-auto rounded p-2 text-mist sm:hidden"
            aria-label="Find a god"
            onClick={() => { setSearchFirst(true); setOpen(true); }}
          >
            <Search size={21} />
          </button>
          <button
            type="button"
            className="-ml-2 rounded p-2 text-mist sm:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => { setSearchFirst(false); setOpen((o) => !o); }}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Main" className="border-t border-rim bg-deep sm:hidden">
            <div className="px-4 pt-3"><GodSearch autoFocus={searchFirst} onDone={() => setOpen(false)} /></div>
            <ul className="mx-auto grid max-w-7xl grid-cols-3 gap-1 px-4 py-3">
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
            SmiteOracle is an unofficial fan project and is not affiliated with or endorsed by Hi-Rez Studios or Titan Forge Games.
            SMITE, god artwork and item icons are property of Hi-Rez Studios; images are shown directly from the{' '}
            <a className="link" href="https://wiki.smite2.com/" target="_blank" rel="noreferrer">SMITE 2 Wiki</a>, whose text is summarised here under CC BY-NC-SA 3.0.
            Win rates, ranked tiers, player builds and matchups come from ranked games via{' '}
            <a className="link" href="https://smitebrain.com" target="_blank" rel="noreferrer">smitebrain</a>; anything marked editorial is SmiteOracle&apos;s own opinion.
          </p>
          <nav aria-label="Project" className="flex gap-4 md:justify-end">
            <Link className="link" to="/about">Data and sources</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
