import { useData } from '../data/DataContext';
import { aspectOptions, defaultRole } from '../lib/config';
import type { RoleId } from '../types/data';
import { NO_ASPECT } from '../types/data';

export interface PickerValue { godId: string; aspectId: string; roleId: RoleId | null }

const sel = 'w-full rounded border border-rim bg-deep px-2 py-1.5 text-parchment disabled:opacity-50';

/** God / aspect / role selects. `requireRole` hides the "any role" option. */
export function ConfigPicker({
  value, onChange, label, requireRole = false, onlyFull = false, exclude = [],
}: {
  value: PickerValue;
  onChange: (v: PickerValue) => void;
  label: string;
  requireRole?: boolean;
  onlyFull?: boolean;
  exclude?: string[];
}) {
  const ds = useData();
  const gods = ds.dataset.gods.filter((g) => (!onlyFull || g.detailLevel === 'full') && (!exclude.includes(g.id) || g.id === value.godId));
  const opts = value.godId ? aspectOptions(ds, value.godId) : [];
  const id = label.replace(/\W+/g, '-').toLowerCase();
  return (
    <fieldset className="grid gap-2 sm:grid-cols-3">
      <legend className="sr-only">{label}</legend>
      <label className="block">
        <span className="label">God</span>
        <select
          id={`${id}-god`}
          className={sel}
          value={value.godId}
          onChange={(e) => {
            const godId = e.target.value;
            onChange({ godId, aspectId: NO_ASPECT, roleId: godId && requireRole ? defaultRole(ds, godId, NO_ASPECT) : value.roleId });
          }}
        >
          <option value="">Choose a god</option>
          {gods.map((g) => <option key={g.id} value={g.id}>{g.name}{g.detailLevel === 'full' ? '' : ' (roster only)'}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="label">Aspect</span>
        <select className={sel} disabled={!value.godId} value={value.aspectId} onChange={(e) => onChange({ ...value, aspectId: e.target.value })}>
          {opts.length ? opts.map((o) => <option key={o.id} value={o.id}>{o.name}</option>) : <option value={NO_ASPECT}>No Aspect</option>}
        </select>
      </label>
      <label className="block">
        <span className="label">Role</span>
        <select className={sel} value={value.roleId ?? ''} onChange={(e) => onChange({ ...value, roleId: (e.target.value || null) as RoleId | null })}>
          {!requireRole && <option value="">Unknown</option>}
          {ds.dataset.roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </label>
    </fieldset>
  );
}
