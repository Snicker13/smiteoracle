import { Search } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { godUrl } from '../lib/url';
import { GodPortrait } from './GodPortrait';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

/** Jump to any god from the top bar. Press "/" anywhere to focus it. */
export function GodSearch({ onDone, autoFocus = false }: { onDone?: () => void; autoFocus?: boolean }) {
  const ds = useData();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = useMemo(() => {
    const n = norm(q);
    if (!n) return [];
    const gods = ds.dataset.gods;
    const starts = gods.filter((g) => norm(g.name).startsWith(n));
    const rest = gods.filter((g) => !starts.includes(g) && (norm(g.name).includes(n) || norm(g.pantheon).startsWith(n) || norm(g.title ?? '').includes(n)));
    return [...starts, ...rest].slice(0, 7);
  }, [q, ds]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && t && !['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (id: string) => {
    navigate(godUrl(id));
    setQ('');
    setOpen(false);
    input.current?.blur();
    onDone?.();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(results.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter' && results[active]) { e.preventDefault(); go(results[active].id); }
    else if (e.key === 'Escape') { setOpen(false); setQ(''); input.current?.blur(); }
  };

  const show = open && results.length > 0;
  return (
    <div className="relative w-full">
      <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fog" />
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={show ? `${listId}-${active}` : undefined}
        aria-label="Find a god"
        placeholder="Find a god"
        autoFocus={autoFocus}
        value={q}
        onChange={(e) => { setQ(e.target.value); setActive(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
        className="h-9 w-full rounded-[3px] border border-rim bg-abyss/70 pl-8 pr-8 text-[0.95rem] text-parchment placeholder:text-fog focus:border-gold focus:outline-none"
      />
      <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-rim px-1.5 font-cond text-xs text-fog lg:block" aria-hidden="true">/</kbd>
      {show && (
        <ul id={listId} role="listbox" aria-label="Gods" className="absolute left-0 right-0 top-full z-40 mt-1 overflow-hidden rounded-[3px] border border-trim bg-deep shadow-[0_12px_30px_rgb(0_0_0/0.55)]">
          {results.map((g, i) => (
            <li
              key={g.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); go(g.id); }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-2.5 px-2.5 py-1.5 ${i === active ? 'bg-slate text-gold-soft' : 'text-parchment'}`}
            >
              <GodPortrait god={g} size={28} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{g.name}</span>
                <span className="block truncate font-cond text-xs text-fog">{g.title}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
