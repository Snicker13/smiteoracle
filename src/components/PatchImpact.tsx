import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { usePlayed } from '../data/played';
import { godUrl } from '../lib/url';
import type { PatchNote } from '../types/data';
import type { PlayedPatch } from '../types/played';
import { GodPortrait } from './GodPortrait';

const MIN_GAMES = 50;
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

/**
 * How the gods changed in a patch actually did: Master+ win rate on the previous patch against this one.
 * Only for the current patch, which is the one the ranked data covers.
 */
export function PatchImpact({ patch }: { patch: PatchNote }) {
  const ds = useData();
  const played = usePlayed();
  if (played.status !== 'ready' || !patch.godChanges) return null;
  const win = played.data.source.patchWindow;
  if (!win || win.current !== patch.id) return null;

  const groups: { title: string; ids: string[] }[] = [
    { title: 'Buffed', ids: patch.godChanges.buffs },
    { title: 'Nerfed', ids: patch.godChanges.nerfs },
    { title: 'Other changes', ids: patch.godChanges.other },
  ].filter((g) => g.ids.length);

  const row = (id: string) => {
    const g = ds.god(id);
    const p: PlayedPatch | undefined = played.data.gods[id]?.patch;
    if (!g) return null;
    const enough = p && p.current.games >= MIN_GAMES && p.previous.games >= MIN_GAMES;
    const d = enough ? (p.current.winRate - p.previous.winRate) * 100 : null;
    return (
      <tr key={id} className="border-b border-rim/60">
        <td className="py-1.5 pr-2">
          <Link to={godUrl(id)} className="flex items-center gap-2 font-semibold text-parchment hover:text-gold-soft">
            <GodPortrait god={g} size={28} />{g.name}
          </Link>
        </td>
        {enough && p ? (
          <>
            <td className="num py-1.5 pr-2 text-right text-mist" title={`${p.previous.games.toLocaleString('en-US')} games on ${win.previous}`}>{pct(p.previous.winRate)}</td>
            <td className="num py-1.5 pr-2 text-right text-parchment" title={`${p.current.games.toLocaleString('en-US')} games on ${win.current}`}>{pct(p.current.winRate)}</td>
            <td className={`num py-1.5 text-right font-semibold ${Math.abs(d!) < 0.5 ? 'text-mist' : d! > 0 ? 'text-good' : 'text-bad'}`}>
              {Math.abs(d!) < 0.5 ? 'steady' : `${d! > 0 ? '▲ +' : '▼ −'}${Math.abs(d!).toFixed(1)}`}
            </td>
          </>
        ) : (
          <td colSpan={3} className="py-1.5 text-right font-cond text-sm text-fog">
            {p ? `Too few games yet (${p.current.games} on ${win.current})` : 'No ranked data'}
          </td>
        )}
      </tr>
    );
  };

  return (
    <section className="mt-4 border-t border-rim pt-4" aria-label={`Patch impact of ${patch.id}`}>
      <h3 className="font-display text-xl">Patch impact</h3>
      <p className="mt-1 text-sm text-mist">
        Win rate of each changed god in ranked Conquest (Master and above) on {win.previous} and since {win.current}. Hover a number to see the number of games. Gods need {MIN_GAMES}+ games on both patches.
      </p>
      <div className="mt-3 grid gap-5 lg:grid-cols-3">
        {groups.map((gr) => (
          <div key={gr.title} className="min-w-0">
            <table className="w-full border-collapse text-left">
              <caption className={`mb-1 text-left font-cond font-semibold ${gr.title === 'Buffed' ? 'text-good' : gr.title === 'Nerfed' ? 'text-bad' : 'text-parchment'}`}>{gr.title}</caption>
              <thead>
                <tr className="border-b border-rim text-[0.8rem] text-fog">
                  <th className="py-1 font-medium">God</th>
                  <th className="py-1 pr-2 text-right font-medium">{win.previous}</th>
                  <th className="py-1 pr-2 text-right font-medium">{win.current}</th>
                  <th className="py-1 text-right font-medium">Change</th>
                </tr>
              </thead>
              <tbody>{gr.ids.map(row)}</tbody>
            </table>
          </div>
        ))}
      </div>
    </section>
  );
}
