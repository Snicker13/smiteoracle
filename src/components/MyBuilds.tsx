import { localMyBuilds } from '../data/index';
import { useData } from '../data/DataContext';
import type { RoleId } from '../types/data';
import type { MyBuild } from '../types/mybuild';
import { ItemIcon } from './ItemIcon';
import { Chip } from './ui';

export function myBuildsFor(godId: string, aspectId: string, roleId: RoleId, list: MyBuild[] = localMyBuilds) {
  return list.filter((b) => b.godId === godId && b.roleId === roleId && (!b.aspectId || b.aspectId === aspectId));
}

function Icons({ ids, numbered = false, size = 44 }: { ids: string[]; numbered?: boolean; size?: number }) {
  const ds = useData();
  return (
    <ol className="flex flex-wrap gap-4">
      {ids.map((id, i) => {
        const it = ds.item(id);
        if (!it) return null;
        return (
          <li key={id} className="flex flex-col items-center gap-1">
            {numbered && <span className="num text-xs text-gold-soft">Item {i + 1}</span>}
            <ItemIcon item={it} size={size} showName />
          </li>
        );
      })}
    </ol>
  );
}

export function MyBuildCard({ b }: { b: MyBuild }) {
  const ds = useData();
  const aspect = b.aspectId ? ds.aspect(b.godId, b.aspectId)?.name : null;
  return (
    <section className="panel space-y-4 border-gold/60 p-5" aria-label="Sama's build">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-display text-xl text-gold-soft">Sama&apos;s build</h3>
        <Chip tone="gold">Your pick</Chip>
        {aspect && <Chip tone="ichor">{aspect}</Chip>}
      </div>
      {b.note && <p className="max-w-prose text-parchment">{b.note}</p>}
      <div className="flex flex-wrap gap-8">
        <div><h4 className="label mb-2">Starter</h4><Icons ids={[b.starter]} /></div>
        {b.relics.length > 0 && <div><h4 className="label mb-2">Relics</h4><Icons ids={b.relics} /></div>}
      </div>
      <div><h4 className="label mb-2">Build order</h4><Icons ids={b.items} numbered /></div>
      {b.skillOrder && (
        <div>
          <h4 className="label mb-1">Skill order</h4>
          <p className="num text-parchment">Levels 1–3: {b.skillOrder.firstLevels.join(' › ')}; then max {b.skillOrder.priority.join(' › ')}</p>
        </div>
      )}
      <p className="text-xs text-fog">Added {new Date(b.addedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.</p>
    </section>
  );
}

export function MyBuildSummary({ b, onOpen }: { b: MyBuild; onOpen: () => void }) {
  const ds = useData();
  return (
    <div>
      <p className="label">Sama&apos;s build</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {[b.starter, ...b.items].map((id) => { const it = ds.item(id); return it ? <ItemIcon key={id} item={it} size={40} /> : null; })}
      </div>
      <button type="button" onClick={onOpen} className="link mt-3 font-cond">Full build</button>
    </div>
  );
}
