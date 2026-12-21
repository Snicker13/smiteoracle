import { Check, Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { gold, titleCase } from '../lib/format';
import { buildCost, deleteBuild, newBuild, saveBuild, shareUrl, useMyBuilds, type UserBuild } from '../lib/myBuilds';
import { godUrl } from '../lib/url';
import type { RoleId } from '../types/data';
import { BuildEditor } from './BuildEditor';
import { GodPortrait } from './GodPortrait';
import { ItemIcon } from './ItemIcon';
import { RoleIcon } from './RoleIcon';
import { Chip } from './ui';

/** Read-only view of a saved (or shared) build, with optional actions. */
export function UserBuildCard({ b, showGod = false, onEdit, actions = true }: { b: UserBuild; showGod?: boolean; onEdit?: () => void; actions?: boolean }) {
  const ds = useData();
  const god = ds.god(b.godId);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const aspect = b.aspectId !== 'none' ? ds.aspect(b.godId, b.aspectId)?.name : null;
  const abilities = ds.abilities(b.godId)?.abilities ?? [];
  const abilityName = (n: string) => abilities.find((a) => a.slot === n)?.name ?? n;
  const slots: { label: string; id: string | null }[] = [{ label: 'Starter', id: b.starter }, ...b.items.map((id, i) => ({ label: `Item ${i + 1}`, id }))];

  const copy = async () => {
    const url = shareUrl(b);
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt('Copy this link', url); }
  };

  return (
    <article className="panel space-y-4 p-4 sm:p-5" aria-label={b.name}>
      <div className="flex flex-wrap items-center gap-3">
        {showGod && god && (
          <Link to={godUrl(god.id, { role: b.roleId, aspect: b.aspectId })} className="flex items-center gap-2 hover:text-gold-soft">
            <GodPortrait god={god} size={36} /><span className="font-display text-lg">{god.name}</span>
          </Link>
        )}
        <h3 className="font-display text-xl text-gold-soft">{b.name}</h3>
        <span className="flex items-center gap-1 font-cond text-mist"><RoleIcon role={b.roleId} size={16} />{titleCase(b.roleId)}</span>
        {aspect && <Chip tone="ichor">{aspect}</Chip>}
        <span className="num ml-auto text-sm text-mist">{gold(buildCost(b, ds))}</span>
      </div>

      <ol className="flex flex-wrap items-start gap-3" aria-label="Build order">
        {slots.map((s) => {
          const it = s.id ? ds.item(s.id) : undefined;
          return (
            <li key={s.label} className="flex w-16 flex-col items-center gap-1">
              <span className="num text-xs text-gold-soft">{s.label}</span>
              {it ? <ItemIcon item={it} size={48} /> : <span className="grid h-12 w-12 place-items-center rounded-[3px] border border-dashed border-rim text-fog">–</span>}
              <span className="w-full truncate text-center text-[0.7rem] text-mist">{it?.name ?? 'Empty'}</span>
            </li>
          );
        })}
        {b.relic && ds.item(b.relic) && (
          <li className="flex w-16 flex-col items-center gap-1 sm:ml-3">
            <span className="num text-xs text-gold-soft">Relic</span>
            <ItemIcon item={ds.item(b.relic)!} size={48} />
            <span className="w-full truncate text-center text-[0.7rem] text-mist">{ds.item(b.relic)!.name}</span>
          </li>
        )}
      </ol>

      {b.skills && (b.skills.firstLevels.length > 0 || b.skills.priority.length > 0) && (
        <p className="text-[0.95rem]">
          <span className="label mr-2">Skill order</span>
          {b.skills.firstLevels.length > 0 && <span className="num text-parchment">Levels 1–3: {b.skills.firstLevels.join(' › ')}</span>}
          {b.skills.priority.length > 0 && <span className="text-mist">{b.skills.firstLevels.length ? '; then max ' : 'Max '}{b.skills.priority.map((n) => `${n} (${abilityName(n)})`).join(' › ')}</span>}
        </p>
      )}
      {b.notes && <p className="max-w-prose whitespace-pre-line text-parchment">{b.notes}</p>}

      {actions && (
        <div className="flex flex-wrap items-center gap-2 border-t border-rim pt-3">
          {onEdit && <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-[3px] border border-rim px-3 py-1.5 font-cond text-parchment hover:border-gold"><Pencil size={15} aria-hidden="true" />Edit</button>}
          <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-[3px] border border-rim px-3 py-1.5 font-cond text-parchment hover:border-gold">
            {copied ? <Check size={15} aria-hidden="true" className="text-good" /> : <Copy size={15} aria-hidden="true" />}{copied ? 'Link copied' : 'Copy share link'}
          </button>
          {confirm ? (
            <span className="flex items-center gap-2 font-cond">
              <span className="text-mist">Delete this build?</span>
              <button type="button" onClick={() => deleteBuild(b.id)} className="rounded-[3px] border border-bad px-3 py-1.5 text-bad hover:bg-bad/10">Delete</button>
              <button type="button" onClick={() => setConfirm(false)} className="rounded-[3px] border border-rim px-3 py-1.5 text-parchment">Keep</button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirm(true)} className="inline-flex items-center gap-1.5 rounded-[3px] border border-rim px-3 py-1.5 font-cond text-mist hover:border-bad hover:text-bad"><Trash2 size={15} aria-hidden="true" />Delete</button>
          )}
          <span className="ml-auto text-xs text-fog">Saved {new Date(b.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </div>
      )}
    </article>
  );
}

/** God page, Builds tab: the visitor's own builds for this god and role, and the button to make one. */
export function MyBuildsSection({ godId, roleId, aspectId, start }: { godId: string; roleId: RoleId; aspectId: string; start?: { build: UserBuild | null; clear: () => void } }) {
  const ds = useData();
  const all = useMyBuilds().filter((b) => b.godId === godId);
  const mine = all.filter((b) => b.roleId === roleId);
  const others = all.length - mine.length;
  const [editing, setEditing] = useState<UserBuild | null>(null);
  const god = ds.god(godId)!;
  const current = editing ?? start?.build ?? null;
  const close = () => { setEditing(null); start?.clear(); };

  return (
    <section aria-labelledby="my-builds" className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="my-builds" className="font-display text-2xl font-bold">My builds</h2>
        {!current && (
          <button type="button" onClick={() => setEditing(newBuild(godId, roleId, aspectId, god.name))}
            className="inline-flex items-center gap-1.5 rounded-[3px] border border-gold bg-gold/15 px-3 py-1.5 font-cond text-[1rem] font-semibold text-gold-soft hover:bg-gold/25">
            <Plus size={16} aria-hidden="true" />New {god.name} build
          </button>
        )}
        {others > 0 && <Link to="/my-builds" className="link font-cond text-sm">{others} more for other roles</Link>}
      </div>
      {current ? (
        <BuildEditor key={current.id} initial={current} onCancel={close} onSave={(b) => { saveBuild(b); close(); }} />
      ) : mine.length ? (
        <div className="space-y-3">{mine.map((b) => <UserBuildCard key={b.id} b={b} onEdit={() => setEditing(b)} />)}</div>
      ) : (
        <p className="text-mist">You have no {titleCase(roleId)} build for {god.name} yet. Make a new one, or press Copy to my builds on a ranked build below and change it.</p>
      )}
    </section>
  );
}
