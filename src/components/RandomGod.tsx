import { Dices } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { usePlayed } from '../data/played';
import { thumbUrl } from '../lib/assets';
import { resolveConfig } from '../lib/config';
import { isViable } from '../lib/format';
import { rankRole } from '../lib/rankedTiers';
import { cardArtFile, ROLE_COLOR } from '../lib/roleStyle';
import { godUrl } from '../lib/url';
import { NO_ASPECT, type RoleId, type Tier } from '../types/data';
import { GodPortrait } from './GodPortrait';
import { RoleIcon } from './RoleIcon';
import { TrendBadge } from './Trend';
import { tierTextClass } from './ui';

const ROLES: { id: RoleId; name: string }[] = [
  { id: 'solo', name: 'Solo' }, { id: 'jungle', name: 'Jungle' }, { id: 'mid', name: 'Mid' }, { id: 'carry', name: 'Carry' }, { id: 'support', name: 'Support' },
];
const STRONG: Tier[] = ['S', 'A', 'B'];
const ROLL_MS = 650;

interface Candidate { godId: string; tier: Tier; winRate?: number; games?: number }

function Art({ name }: { name: string }) {
  const [failed, setFailed] = useState(false);
  const src = failed ? null : thumbUrl(cardArtFile(name), 400);
  return src ? <img src={src} alt="" onError={() => setFailed(true)} className="god-tile-art" /> : null;
}

/** Press a role, get a random god that is actually played there. */
export function RandomGod() {
  const ds = useData();
  const played = usePlayed();
  const [role, setRole] = useState<RoleId | null>(null);
  const [strongOnly, setStrongOnly] = useState(false);
  const [pick, setPick] = useState<Candidate | null>(null);
  const [rolling, setRolling] = useState<string | null>(null); // god shown while the dice roll
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);

  /** Gods with 50+ ranked games in the role (not niche); editorial ratings if ranked data is unavailable. */
  const pool = (r: RoleId): Candidate[] => {
    let list: Candidate[];
    if (played.status === 'ready') {
      list = rankRole(played.data, r).entries.filter((e) => !e.niche).map((e) => ({ godId: e.godId, tier: e.tier, winRate: e.winRate, games: e.games }));
    } else {
      list = ds.dataset.gods
        .map((g) => ({ godId: g.id, tier: ds.viability(g.id, resolveConfig(ds, g.id, { role: r }).aspectId, r)?.tier ?? 'insufficient-data' }))
        .filter((c) => isViable(c.tier));
    }
    return strongOnly ? list.filter((c) => STRONG.includes(c.tier)) : list;
  };

  const roll = (r: RoleId) => {
    setRole(r);
    const list = pool(r);
    if (!list.length) { setPick(null); return; }
    const choices = list.length > 1 && pick && role === r ? list.filter((c) => c.godId !== pick.godId) : list;
    const chosen = choices[Math.floor(Math.random() * choices.length)];
    if (timer.current) window.clearInterval(timer.current);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setRolling(null); setPick(chosen); return; }
    setPick(null);
    const started = Date.now();
    timer.current = window.setInterval(() => {
      if (Date.now() - started >= ROLL_MS) {
        window.clearInterval(timer.current!);
        timer.current = null;
        setRolling(null);
        setPick(chosen);
      } else {
        setRolling(list[Math.floor(Math.random() * list.length)].godId);
      }
    }, 70);
  };

  const god = pick ? ds.god(pick.godId) : undefined;
  const cfg = god && role ? resolveConfig(ds, god.id, { role }) : null;
  const aspect = cfg && cfg.aspectId !== NO_ASPECT ? ds.aspect(god!.id, cfg.aspectId) : undefined;
  const trend = god && role && played.status === 'ready' ? played.data.gods[god.id]?.roles[role]?.trend : undefined;
  const rollingGod = rolling ? ds.god(rolling) : undefined;
  const poolSize = role ? pool(role).length : 0;

  return (
    <section aria-labelledby="random-god" className="panel p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="random-god" className="font-display text-2xl font-bold">Random god</h2>
          <span className="ornament mt-2" aria-hidden="true" />
          <p className="mt-2 text-mist">Pick your role and get a random god that is played there in ranked.</p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 font-cond text-[1rem] text-mist">
          <input type="checkbox" checked={strongOnly} onChange={(e) => setStrongOnly(e.target.checked)} className="h-4 w-4 accent-[#d4af6a]" />
          Only strong picks (S to B)
        </label>
      </div>

      <div role="group" aria-label="Your role" className="mt-4 grid grid-cols-5 gap-2">
        {ROLES.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => roll(r.id)}
            aria-pressed={role === r.id}
            className={`flex flex-col items-center gap-1.5 rounded-[3px] border px-1 py-3 font-cond text-[0.95rem] font-semibold transition-colors sm:flex-row sm:justify-center sm:gap-2 sm:text-[1.05rem] ${role === r.id ? 'bg-slate text-parchment' : 'border-rim text-mist hover:border-rim-strong hover:text-parchment'}`}
            style={role === r.id ? { borderColor: ROLE_COLOR[r.id], boxShadow: `0 0 14px color-mix(in srgb, ${ROLE_COLOR[r.id]} 35%, transparent)` } : undefined}
          >
            <RoleIcon role={r.id} size={26} />
            {r.name}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-5">
        {rollingGod && (
          <div className="flex items-center gap-3 text-mist" aria-hidden="true">
            <Dices size={22} className="text-gold" />
            <GodPortrait god={rollingGod} size={44} />
            <span className="font-display text-xl text-parchment">{rollingGod.name}</span>
          </div>
        )}
        {!rollingGod && role && !god && (
          <p className="text-mist">No god matches in {ROLES.find((r) => r.id === role)!.name}{strongOnly ? ' with only strong picks on' : ''}.</p>
        )}
        {!rollingGod && god && role && pick && (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-stretch" style={{ ['--role' as string]: ROLE_COLOR[role] }}>
            <Link to={godUrl(god.id, { role, aspect: cfg?.aspectId })} className="god-tile block w-36 shrink-0 self-center sm:w-40 sm:self-auto" aria-label={`${god.name}: open build`}>
              <div className="god-tile-frame"><Art name={god.name} /></div>
            </Link>
            <div className="flex min-w-0 flex-1 flex-col justify-center">
              <p className="flex items-center gap-2 font-cond text-mist"><RoleIcon role={role} size={18} />Your {ROLES.find((r) => r.id === role)!.name} pick</p>
              <h3 className="mt-1 font-display text-3xl font-bold leading-tight">{god.name}</h3>
              <p className="mt-0.5 text-mist">{god.title}</p>
              <p className="num mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[1.05rem]">
                <span className={`font-display text-2xl font-bold ${tierTextClass(pick.tier)}`}>{pick.tier.length === 1 ? pick.tier : ''}</span>
                {pick.winRate != null && <span><span className={pick.winRate >= 0.5 ? 'text-good' : 'text-bad'}>{(pick.winRate * 100).toFixed(1)}%</span> win rate</span>}
                {pick.games != null && <span className="text-mist">{pick.games.toLocaleString('en-US')} games</span>}
                <TrendBadge trend={trend} />
              </p>
              {aspect && <p className="mt-1 font-cond text-ichor">Best with {aspect.name}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to={godUrl(god.id, { role, aspect: cfg?.aspectId })} className="inline-flex items-center gap-1.5 rounded-[3px] border border-gold bg-gold/15 px-4 py-2 font-cond text-[1.05rem] font-semibold text-gold-soft hover:bg-gold/25">
                  Open build
                </Link>
                <button type="button" onClick={() => roll(role)} className="inline-flex items-center gap-1.5 rounded-[3px] border border-rim px-4 py-2 font-cond text-[1.05rem] text-parchment hover:border-rim-strong">
                  <Dices size={18} aria-hidden="true" />Roll again
                </button>
              </div>
              <p className="mt-2 text-xs text-fog">Picked from {poolSize} gods.</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
