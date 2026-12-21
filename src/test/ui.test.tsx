import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { currentLocation, goBack, renderAt } from './render';
import { setRank } from '../hooks/useRank';
import { editorialDataset, withUnratedGod } from './fixtures';
import { playedFixture } from './playedFixture';
import { setPlayedForTests } from '../data/played';

const pillar = (name: RegExp) => screen.getByRole('button', { name });

describe('god detail page', () => {
  it('restores god, aspect, role and tab from a shared URL', async () => {
    renderAt('/gods/neith?aspect=wind&role=carry&tab=builds');
    expect(screen.getByRole('radio', { name: 'Aspect of Wind' })).toHaveAttribute('aria-checked', 'true');
    expect(pillar(/^Carry:/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('tab', { name: 'Builds' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Attack speed' })).toBeInTheDocument();
  });

  it('changes builds when the role changes', async () => {
    const user = userEvent.setup();
    renderAt('/gods/thor?role=jungle&tab=builds', editorialDataset());
    expect(screen.getByRole('heading', { name: 'Burst ganker' })).toBeInTheDocument();
    await user.click(pillar(/^Solo:/));
    expect(screen.queryByRole('heading', { name: 'Burst ganker' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Bruiser' })).toBeInTheDocument();
    expect(currentLocation).toContain('role=solo');
  });

  it('changes matchups when the role changes', async () => {
    const user = userEvent.setup();
    renderAt('/gods/thor?role=jungle&tab=matchups');
    const counters = screen.getByRole('region', { name: 'Strong against' });
    expect(within(counters).getByText('Loki')).toBeInTheDocument();
    await user.click(pillar(/^Solo:/));
    expect(within(screen.getByRole('region', { name: 'Strong against' })).getByText('Loki')).toBeInTheDocument();
    expect(screen.getByText(/Two stuns and more mobility let Thor control trades/)).toBeInTheDocument();
  });

  it('keeps the role when the aspect changes, even if the role is weaker with that aspect', async () => {
    const user = userEvent.setup();
    renderAt('/gods/ra?role=mid&tab=builds', editorialDataset());
    expect(pillar(/^Support: Situational/)).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Aspect of Thermotherapy' }));
    expect(pillar(/^Support: Strong/)).toBeInTheDocument();
    expect(pillar(/^Mid: Off-meta/)).toHaveAttribute('aria-pressed', 'true');
    expect(currentLocation).toContain('aspect=thermotherapy');
    expect(currentLocation).toContain('role=mid');
    expect(screen.getByText(/No editorial build: rated off-meta/)).toBeInTheDocument();
  });

  it('keeps the aspect when the role changes', async () => {
    const user = userEvent.setup();
    renderAt('/gods/thor?aspect=thunderstruck&role=jungle', editorialDataset());
    await user.click(pillar(/^Solo:/));
    expect(currentLocation).toContain('aspect=thunderstruck');
    expect(currentLocation).toContain('role=solo');
  });

  it('keeps the role when it is viable with the new aspect', async () => {
    const user = userEvent.setup();
    renderAt('/gods/thor?role=jungle', editorialDataset());
    await user.click(screen.getByRole('radio', { name: 'Aspect of Thunderstruck' }));
    expect(pillar(/^Jungle:/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText(/is shown instead/)).not.toBeInTheDocument();
  });

  it('warns on unsupported configurations instead of inventing builds', () => {
    renderAt('/gods/ra?role=jungle&tab=builds');
    expect(screen.getAllByText(/Not recommended/).length).toBeGreaterThan(0);
    expect(screen.getByText(/No competitive build is offered/)).toBeInTheDocument();
    expect(screen.getByText(/No editorial build: rated not recommended/)).toBeInTheDocument();
  });

  it('shows insufficient data for gods without a reviewed guide and never shows percentages', () => {
    const { container } = renderAt('/gods/agni?tab=overview', withUnratedGod('agni'));
    expect(screen.getAllByRole('button', { name: /Insufficient data/ })).toHaveLength(5);
    expect(screen.getByText(/No editorial assessment exists/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /SmiteSource/ })).toHaveAttribute('href', 'https://smitesource.com/god/agni');
    expect(container.textContent).not.toMatch(/win rate \d/i);
  });

  it('shows a not-found page for unknown gods', () => {
    renderAt('/gods/not-a-god');
    expect(screen.getByRole('heading', { name: 'Nothing here' })).toBeInTheDocument();
  });
});

describe('roster', () => {
  it('filters by role including aspect-only configurations', async () => {
    const user = userEvent.setup();
    renderAt('/gods');
    await user.click(screen.getByRole('button', { name: 'Support' }));
    expect(screen.getByText('with Aspect of Agony')).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Count aspect-only roles' }));
    expect(screen.queryByText('with Aspect of Agony')).not.toBeInTheDocument();
  });

  it('searches instantly', async () => {
    const user = userEvent.setup();
    renderAt('/gods');
    await user.type(screen.getByRole('searchbox', { name: 'Search gods' }), 'ymir');
    expect(screen.getByText(/1 of 98 gods/)).toBeInTheDocument();
  });

  it('stores favorites in localStorage', async () => {
    const user = userEvent.setup();
    localStorage.clear();
    renderAt('/gods?q=loki');
    await user.click(screen.getByRole('button', { name: 'Add Loki to favorites' }));
    expect(JSON.parse(localStorage.getItem('smiteforge:favorites')!)).toEqual(['loki']);
  });
});

describe('secondary pages', () => {
  it('renders tier lists per role with aspect configurations as separate entries', async () => {
    renderAt('/tier-lists?role=support&aspect=with&source=editorial');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Tier lists' })).toBeInTheDocument());
    expect(screen.getByText('Aspect of Thermotherapy')).toBeInTheDocument();
    expect(screen.queryByText('No Aspect')).not.toBeInTheDocument();
  });

  it('renders the item database and patch notes', async () => {
    renderAt('/items');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Items' })).toBeInTheDocument());
    expect(screen.getAllByText('Book of Thoth').length).toBeGreaterThan(0);
    await act(async () => {});
  });

  it('restores a team from the URL', async () => {
    renderAt('/team-builder?solo=bellona:none&support=ymir:none');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Analysis' })).toBeInTheDocument());
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
  });
});

describe('navigation', () => {
  it('shows Home, Tier lists, Weekly meta, My builds and Patch notes in the main menu', () => {
    renderAt('/');
    const nav = screen.getAllByRole('navigation', { name: 'Main' })[0];
    expect(within(nav).getAllByRole('link').map((l) => l.textContent)).toEqual(['Home', 'Tier lists', 'Weekly meta', 'My builds', 'Patch notes']);
  });

  it('moves between pages from a god page without crashing', async () => {
    const user = userEvent.setup();
    renderAt('/gods/ra?role=mid');
    await user.click(screen.getByRole('radio', { name: 'Aspect of Thermotherapy' }));
    const nav = screen.getAllByRole('navigation', { name: 'Main' })[0];
    for (const name of ['Tier lists', 'Weekly meta', 'My builds', 'Patch notes', 'Home']) {
      await user.click(within(nav).getByRole('link', { name }));
      await waitFor(() => expect(screen.queryByText('This page failed to load')).not.toBeInTheDocument());
    }
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/SmiteOracle/);
  });

  it('opens the other tools from a god page, pre-filled with that god', async () => {
    const user = userEvent.setup();
    renderAt('/gods/thor?role=jungle');
    const tools = screen.getByRole('navigation', { name: 'Tools for Thor' });
    expect(within(tools).getByRole('link', { name: /Compare Thor/ })).toHaveAttribute('href', '/compare?a=thor:none:jungle');
    expect(within(tools).getByRole('link', { name: /Team with Thor/ })).toHaveAttribute('href', '/team-builder?jungle=thor:none');
    await user.click(within(tools).getByRole('link', { name: /Counter picks vs Thor/ }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Counter picks' })).toBeInTheDocument());
    expect(screen.getAllByRole('combobox', { name: 'God' })[0]).toHaveValue('thor');
    expect(screen.getByRole('radio', { name: 'Jungle' })).toHaveAttribute('aria-checked', 'true');
  });
});

describe('counter picks (live smitebrain data, mocked)', () => {
  const answer = {
    data: [
      { god: 'god_5', games: 1661, wins: 928, winRate: 0.559, winRateLowerBound: 0.53, winRateUpperBound: 0.58,
        against: { games: 205, wins: 113, winRate: 0.551, winRateLowerBound: 0.48, winRateUpperBound: 0.62, delta: -0.008 },
        matchups: [{ opponent: 'god_1', games: 205, wins: 113, winRate: 0.551, winRateLowerBound: 0.48, winRateUpperBound: 0.62, delta: -0.008 }] },
      { god: 'god_2', games: 1144, wins: 598, winRate: 0.523, winRateLowerBound: 0.49, winRateUpperBound: 0.55,
        against: { games: 24, wins: 17, winRate: 0.708, winRateLowerBound: 0.5, winRateUpperBound: 0.86, delta: 0.185 },
        matchups: [{ opponent: 'god_1', games: 24, wins: 17, winRate: 0.708, winRateLowerBound: 0.5, winRateUpperBound: 0.86, delta: 0.185 }] },
    ],
    meta: { names: { god_1: 'Thor', god_2: 'Hun Batz', god_5: 'Bastet' }, scope: { window: { startsAt: '2026-11-18T00:00:00Z', endsAt: '2026-12-18T00:00:00Z' } } },
  };
  let calls: string[] = [];
  beforeEach(() => {
    calls = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      calls.push(url);
      if (!url.includes('/v1/stats/matchups?')) throw new Error('not mocked');
      return new Response(JSON.stringify(answer), { status: 200 });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('opens from a god page pre-filled and lists real counters with per-enemy win rates', async () => {
    const user = userEvent.setup();
    renderAt('/gods/thor?role=jungle');
    await user.click(within(screen.getByRole('navigation', { name: 'Tools for Thor' })).getByRole('link', { name: /Counter picks vs Thor/ }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Counter picks' })).toBeInTheDocument());
    expect(screen.getAllByRole('combobox', { name: 'God' })[0]).toHaveValue('thor');
    expect(screen.getByRole('radio', { name: 'Jungle' })).toHaveAttribute('aria-checked', 'true');
    expect(await screen.findByRole('link', { name: 'Hun Batz' })).toBeInTheDocument();
    expect(screen.getByText(/vs Thor: 70.8%/)).toBeInTheDocument();
    expect(screen.getByText('Small sample')).toBeInTheDocument(); // Hun Batz: 24 games
    expect(calls.some((u) => /stats\/matchups\?.*role=jungle.*opponent=Thor/.test(u))).toBe(true);
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'smitebrain' })).toBeInTheDocument();
  });

  it('shows live best and worst matchups on the god page', async () => {
    const matchupAnswer = (order: string) => ({
      data: { baseline: { games: 2216, wins: 1232, winRate: 0.556 }, matchups: order === 'best'
        ? [{ opponent: 'god_5', opponentRole: 'jungle', games: 205, wins: 137, winRate: 0.668, delta: 0.112 }]
        : [{ opponent: 'god_2', opponentRole: 'jungle', games: 90, wins: 38, winRate: 0.42, delta: -0.136 }] },
      meta: { names: { god_2: 'Hun Batz', god_5: 'Bastet' } },
    });
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (!url.includes('/matchups?')) throw new Error('not mocked');
      return new Response(JSON.stringify(matchupAnswer(url.includes('order=best') ? 'best' : 'worst')), { status: 200 });
    }));
    renderAt('/gods/thor?role=jungle&tab=matchups');
    const panel = await screen.findByRole('region', { name: 'Ranked matchups' });
    expect(await within(panel).findByRole('link', { name: /Bastet/ })).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: /Hun Batz/ })).toBeInTheDocument();
    expect(within(panel).getByText('-13.6')).toBeInTheDocument();
    expect(within(panel).getByText(/Usual win rate as Jungle: 55.6%/)).toBeInTheDocument();
  });

  it('falls back to editorial suggestions when smitebrain cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('down', { status: 503 })));
    renderAt('/counter-picks?enemy=thor:none:jungle');
    expect(await screen.findByText(/Ranked results could not be loaded/)).toBeInTheDocument();
  });
});

describe('unreleased aspects', () => {
  it("hides Ymir's Shattering from the aspect switch and says it is not out yet", () => {
    renderAt('/gods/ymir?role=solo');
    const asp = screen.getByRole('radiogroup', { name: 'Aspect' });
    expect(within(asp).queryByRole('radio', { name: /Shattering/ })).toBeNull();
    expect(within(asp).getByText(/Aspect of Shattering: not in the game yet/)).toBeInTheDocument();
  });
  it('explains an old link to the unreleased aspect', () => {
    renderAt('/gods/ymir?role=solo&aspect=shattering');
    expect(screen.getByText(/Aspect of Shattering is not in the game yet, so No Aspect is shown/)).toBeInTheDocument();
  });
});

describe('official images', () => {
  it('shows wiki god and item icons, falling back to generated art when one fails', async () => {
    const { fireEvent } = await import('@testing-library/react');
    renderAt('/gods/neith?role=carry&tab=builds');
    const portrait = screen.getByRole('img', { name: 'Neith' });
    expect(portrait).toHaveAttribute('src', expect.stringMatching(/^https:\/\/wiki\.smite2\.com\/images\/T_Neith/));
    const qin = screen.getAllByRole('button', { name: "Qin's Blade" })[0].querySelector('img')!;
    expect(qin.getAttribute('src')).toContain('wiki.smite2.com/images/');
    fireEvent.error(portrait);
    expect(screen.getByRole('img', { name: 'Neith emblem' })).toBeInTheDocument();
    fireEvent.error(qin);
    expect(screen.getAllByRole('button', { name: "Qin's Blade" })[0].querySelector('svg')).not.toBeNull();
  });
});

describe('played builds (smitebrain)', () => {
  beforeEach(() => setPlayedForTests(playedFixture));
  afterEach(() => setPlayedForTests(undefined));

  it('shows what ranked players build, with the smitebrain credit, even for roles without an editorial build', async () => {
    renderAt('/gods/yemoja?aspect=none&role=support&tab=builds');
    expect(await screen.findByRole('region', { name: 'Played build' })).toBeInTheDocument();
    const panel = screen.getByRole('region', { name: 'Played build' });
    expect(within(panel).getByText('What ranked players build')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'smitebrain' })).toHaveAttribute('href', 'https://smitebrain.com');
    expect(within(panel).getByText(/Popularity is not purchase order/)).toBeInTheDocument();
  });

  it('lets you pick a starter and shows the build players made with that starter', async () => {
    const user = userEvent.setup();
    renderAt('/gods/achilles?aspect=none&role=solo&tab=builds');
    const group = await screen.findByRole('radiogroup', { name: 'Choose your starter' });
    const radios = within(group).getAllByRole('radio');
    expect(radios.length).toBeGreaterThan(1);
    expect(radios[0]).toHaveAttribute('aria-checked', 'true');
    const second = radios[1];
    const name = second.querySelector('span')!.textContent!;
    await user.click(second);
    expect(second).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText(new RegExp(`started with ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Played build' })).getAllByText(/^Item 1$/).length).toBe(1);
  });

  it('follows the site-wide rank for builds and folds the editorial builds away', async () => {
    const user = userEvent.setup();
    renderAt('/gods/achilles?aspect=none&role=solo&tab=builds');
    const ranks = await screen.findByRole('radiogroup', { name: 'Players' });
    expect(within(ranks).getByRole('radio', { name: /Master and above/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText(/recent Master and above builds started with/)).toBeInTheDocument();
    await user.click(within(ranks).getByRole('radio', { name: /Demigod only/ }));
    expect(screen.getByText(/recent Demigod builds started with/)).toBeInTheDocument();
    expect(localStorage.getItem('smiteoracle:rank')).toBe('demigod');
    const editorial = screen.getByText(/own editorial builds/).closest('details')!;
    expect(editorial).not.toHaveAttribute('open');
  });

  it('recommends 2-3 items per slot and says when to take which', async () => {
    const user = userEvent.setup();
    renderAt('/gods/achilles?aspect=none&role=solo&tab=builds');
    const ranks = await screen.findByRole('radiogroup', { name: 'Players' });
    await user.click(within(ranks).getByRole('radio', { name: /Master and above/ }));
    await user.click(within(screen.getByRole('radiogroup', { name: 'Choose your starter' })).getByRole('radio', { name: /Warrior's Axe/ }));
    const slot2 = screen.getByRole('listitem', { name: 'Item 2' });
    expect(within(slot2).getByText("Against magical damage take Genji's Guard, against physical damage take Gladiator's Shield.")).toBeInTheDocument();
    expect(within(slot2).getByText(/Magical protection\. Take it against mages/)).toBeInTheDocument();
    expect(within(slot2).getByText(/took it more against magical teams/)).toBeInTheDocument();
    expect(within(slot2).queryByText("Freya's Tears")).toBeNull(); // bought only once: not offered
  });

  it('hides builds under 50% win rate unless the filter is switched off', async () => {
    const user = userEvent.setup();
    setRank('demigod');
    renderAt('/gods/achilles?aspect=none&role=solo&tab=builds');
    const starters = await screen.findByRole('radiogroup', { name: 'Choose your starter' });
    expect(within(starters).queryByRole('radio', { name: /Leather Cowl/ })).toBeNull();
    await user.click(screen.getByRole('checkbox', { name: /50%\+ win rate/ }));
    expect(within(screen.getByRole('radiogroup', { name: 'Choose your starter' })).getByRole('radio', { name: /Leather Cowl/ })).toBeInTheDocument();
  });

  it('shows the start of the game (starter, relic, potions) and a skill order', async () => {
    setRank('demigod');
    renderAt('/gods/achilles?aspect=none&role=solo&tab=builds');
    const start = await screen.findByRole('region', { name: 'Start of the game' });
    // Solo, physical, Bluestone (600): Chalice (400) + 2 Multi (100) = 1100 of 1250
    const buy = within(start).getByRole('list', { name: 'Starting purchase' });
    expect(within(buy).getByText('Bluestone Pendant')).toBeInTheDocument();
    expect(within(buy).getByText('Health Chalice')).toBeInTheDocument();
    expect(within(buy).getByText('2× Multi Potion')).toBeInTheDocument();
    expect(within(start).getByText(/Total 1100 of 1250 gold \(150 left/)).toBeInTheDocument();
    expect(within(start).queryByText(/Option/)).toBeNull();
    const skills = screen.getByRole('region', { name: 'Skill order' });
    expect(within(skills).getByText(/Levels 1–3:/)).toBeInTheDocument();
    expect(within(skills).getByText(/Fatal Strike/)).toBeInTheDocument();
  });

  it('shows the ranked win rate on the overview instead of "insufficient data"', async () => {
    renderAt('/gods/yemoja?aspect=none&role=support&tab=overview');
    expect(await screen.findByText(/win rate as Support over/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'smitebrain' }).length).toBeGreaterThan(0);
  });
});

describe('god page layout', () => {
  it('opens on the Builds tab by default', () => {
    renderAt('/gods/thor?role=jungle');
    expect(screen.getByRole('tab', { name: 'Builds' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('quick search', () => {
  it('finds a god from the top bar and opens the god page', async () => {
    const user = userEvent.setup();
    renderAt('/tier-lists');
    const box = screen.getAllByRole('combobox', { name: 'Find a god' })[0];
    await user.type(box, 'thor');
    await user.click(await screen.findByRole('option', { name: /Thor/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Thor' })).toBeInTheDocument();
  });
});

describe('history on the god page', () => {
  it('goes back to the previous page, not the previous role, aspect or tab', async () => {
    const user = userEvent.setup();
    renderAt(['/', '/gods/thor?role=jungle'], editorialDataset());
    await user.click(pillar(/^Solo:/));
    await user.click(screen.getByRole('radio', { name: 'Aspect of Thunderstruck' }));
    await user.click(screen.getByRole('tab', { name: 'Matchups' }));
    expect(currentLocation).toContain('role=solo');
    act(() => goBack());
    await waitFor(() => expect(currentLocation).toBe('/'));
  });
});

describe('random god picker', () => {
  it('rolls a god that is played in the chosen role and links to its build', async () => {
    const user = userEvent.setup();
    renderAt('/', editorialDataset());
    const panel = screen.getByRole('region', { name: 'Random god' });
    await user.click(within(panel).getByRole('button', { name: 'Support' }));
    const open = await within(panel).findByRole('link', { name: 'Open build' }, { timeout: 2000 });
    expect(open.getAttribute('href')).toContain('role=support');
    expect(within(panel).getByText('Your Support pick')).toBeInTheDocument();
  });
});

describe('home page roles', () => {
  it('selects the role in Find a god from the role cards at the top', async () => {
    const user = userEvent.setup();
    renderAt('/', editorialDataset());
    await user.click(screen.getByRole('button', { name: 'Jungle: all Jungle gods' }));
    expect(currentLocation).toBe('/?role=jungle');
    const roster = screen.getAllByRole('region', { name: 'Find a god' })[0];
    expect(within(roster).getByRole('button', { name: /Jungle/, pressed: true })).toBeInTheDocument();
  });

  it('has a Weekly meta page with the strongest gods and movers', async () => {
    renderAt('/weekly');
    expect(await screen.findByRole('heading', { level: 1, name: 'Weekly meta' })).toBeInTheDocument();
  });
});

describe('patch impact', () => {
  afterEach(() => setPlayedForTests(undefined));
  it('shows win rate before and after the current patch for changed gods', async () => {
    const data = structuredClone(playedFixture);
    data.source.patchWindow = { current: 'OB50', previous: 'OB49' };
    data.gods.hel = { games: 900, winRate: 0.55, lo: 0.5, hi: 0.6, pickRate: 0.1, roles: {}, patch: { current: { games: 300, winRate: 0.52, roles: {} }, previous: { games: 900, winRate: 0.57, roles: {} } } };
    setPlayedForTests(data);
    renderAt('/patch-notes');
    const impact = await screen.findByRole('region', { name: 'Patch impact of OB50' });
    const hel = within(impact).getByRole('link', { name: /Hel/ }).closest('tr')!;
    expect(within(hel).getByText('57.0%')).toBeInTheDocument();
    expect(within(hel).getByText('52.0%')).toBeInTheDocument();
    expect(within(hel).getByText('▼ −5.0')).toBeInTheDocument();
  });
});

describe('my builds', () => {
  it('creates, saves, edits and deletes a build on the god page', async () => {
    const user = userEvent.setup();
    renderAt('/gods/achilles?aspect=none&role=solo', editorialDataset());
    await user.click(screen.getByRole('button', { name: 'New Achilles build' }));
    const editor = screen.getByRole('region', { name: 'Build editor' });
    // Starter slot is active first; pick one, then the first item slot is active.
    await user.click(within(editor).getByRole('button', { name: /^Bluestone Pendant,/ }));
    await user.type(within(editor).getByRole('searchbox'), 'Runeforged');
    await user.click(within(editor).getByRole('button', { name: /^Runeforged Hammer,/ }));
    const name = within(editor).getByRole('textbox', { name: 'Build name' });
    await user.clear(name);
    await user.type(name, 'Bluestone bruiser');
    await user.click(within(editor).getByRole('button', { name: 'Save build' }));

    const card = await screen.findByRole('article', { name: 'Bluestone bruiser' });
    expect(within(card).getByText('Runeforged Hammer')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('smiteoracle:my-builds')!)[0].items[0]).toBe('runeforged-hammer');

    await user.click(within(card).getByRole('button', { name: 'Edit' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(within(screen.getByRole('article', { name: 'Bluestone bruiser' })).getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.queryByRole('article', { name: 'Bluestone bruiser' })).toBeNull();
    expect(JSON.parse(localStorage.getItem('smiteoracle:my-builds')!)).toEqual([]);
  });

  it('opens a shared build link and saves it', async () => {
    const user = userEvent.setup();
    const { encodeBuild, newBuild } = await import('../lib/myBuilds');
    const b = { ...newBuild('thor', 'jungle', 'none', 'Thor'), name: 'Gank Thor', starter: 'leather-cowl', items: ['hydras-lament', null, null, null, null], relic: 'blink-rune' };
    renderAt(`/my-builds?build=${encodeBuild(b)}`, editorialDataset());
    const shared = screen.getByRole('region', { name: 'Shared build' });
    expect(within(shared).getByText('Gank Thor')).toBeInTheDocument();
    await user.click(within(shared).getByRole('button', { name: 'Save to my builds' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Saved “Gank Thor”');
    expect(screen.getByRole('article', { name: 'Gank Thor' })).toBeInTheDocument();
    expect(currentLocation).toBe('/my-builds');
  });

  it('rejects a broken share link', () => {
    renderAt('/my-builds?build=not-a-build', editorialDataset());
    expect(screen.getByText('This build link does not work')).toBeInTheDocument();
  });
});
