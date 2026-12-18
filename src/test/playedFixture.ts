import type { PlayedData, PlayedPick, PlayedSlot } from '../types/played';

const pick = (itemId: string, name: string, count: number): PlayedPick => ({ itemId, name, count });
const slots = (n: number, ...items: [string, string][]): PlayedSlot[] => items.map(([id, name], i) => ({ position: i + 1, of: n, picks: [pick(id, name, Math.max(1, n - i * 2))] }));
const rate = (games: number, winRate: number) => ({ games, winRate, lo: Math.max(0, winRate - 0.05), hi: Math.min(1, winRate + 0.05) });

const axe = { itemId: 'warriors-axe', name: "Warrior's Axe" };
const blue = { itemId: 'bluestone-pendant', name: 'Bluestone Pendant' };

/** Fixed, hand-made played data so UI tests don't depend on the daily refresh. */
export const playedFixture: PlayedData = {
  source: { name: 'smitebrain', url: 'https://smitebrain.com', api: 'https://api.smitebrain.com/v1', rank: 'master', rankLabel: 'Master and above', window: '30d', startsAt: '2026-11-18T00:00:00Z', endsAt: '2026-12-18T00:00:00Z', patches: ['ob49', 'ob50'], computedAt: '2026-12-18T00:00:00Z', fetchedAt: '2026-12-18T00:00:00Z', sample: { matches: 1000, games: 6000, winRate: 0.52 } },
  gods: {
    achilles: {
      ...rate(400, 0.5), pickRate: 0.05,
      roles: {
        solo: {
          ...rate(380, 0.503), share: 0.55,
          aspects: [{ aspectId: 'none', name: 'No Aspect', ...rate(370, 0.5), useRate: 0.97 }],
          starters: [{ ...blue, ...rate(160, 0.48), useRate: 0.44 }], relics: [{ itemId: 'blink-rune', name: 'Blink Rune', ...rate(100, 0.55), useRate: 0.3 }],
          core: [{ itemId: 'shifters-shield', name: "Shifter's Shield", ...rate(260, 0.53), useRate: 0.69 }],
          matchups: [], keptBuilds: 80, topBuilds: 40,
          starterBuildsTop: [
            { starter: blue, builds: 20, wins: 10, winRate: 0.5, demigodBuilds: 20, slots: slots(20, ['shifters-shield', "Shifter's Shield"], ['freyas-tears', "Freya's Tears"]), relics: [pick('blink-rune', 'Blink Rune', 9)] },
            { starter: axe, builds: 16, wins: 8, winRate: 0.5, demigodBuilds: 16, slots: slots(16, ['shifters-shield', "Shifter's Shield"]), relics: [] },
            { starter: { itemId: 'leather-cowl', name: 'Leather Cowl' }, builds: 10, wins: 4, winRate: 0.4, demigodBuilds: 10, slots: slots(10, ['bloodforge', 'Bloodforge']), relics: [] },
          ],
          starterBuilds: [
            {
              starter: axe, builds: 30, wins: 15, winRate: 0.5, demigodBuilds: 16, relics: [], magEnemies: 2.2,
              slots: [
                { position: 1, of: 30, picks: [{ itemId: 'runeforged-hammer', name: 'Runeforged Hammer', count: 12, tags: ['health', 'strength'], magEnemies: 2.2 }] },
                { position: 2, of: 30, picks: [
                  { itemId: 'gladiators-shield', name: "Gladiator's Shield", count: 9, tags: ['prot-physical', 'cooldown', 'health'], magEnemies: 1.5 },
                  { itemId: 'genjis-guard', name: "Genji's Guard", count: 7, tags: ['prot-magical', 'cooldown'], magEnemies: 3.1 },
                  { itemId: 'freyas-tears', name: "Freya's Tears", count: 1, tags: ['prot-both'], magEnemies: 2 },
                ] },
              ],
              paths: [
                { first: { itemId: 'shifters-shield', name: "Shifter's Shield" }, builds: 10, wins: 5, winRate: 0.5, slots: slots(10, ['shifters-shield', "Shifter's Shield"], ['freyas-tears', "Freya's Tears"]) },
                { first: { itemId: 'runeforged-hammer', name: 'Runeforged Hammer' }, builds: 6, wins: 4, winRate: 0.6667, slots: slots(6, ['runeforged-hammer', 'Runeforged Hammer'], ['gladiators-shield', "Gladiator's Shield"]) },
              ],
            },
            { starter: blue, builds: 38, wins: 20, winRate: 0.5263, demigodBuilds: 20, slots: slots(38, ['shifters-shield', "Shifter's Shield"]), relics: [] },
          ],
        },
      },
    },
    yemoja: {
      ...rate(900, 0.5), pickRate: 0.04,
      roles: { support: { ...rate(736, 0.489), share: 0.74, aspects: [], starters: [], relics: [], core: [], matchups: [] } },
    },
  },
};

// Recipe parts for the first item of the default (Demigod, Bluestone) view.
const firstPick = playedFixture.gods.achilles.roles.solo!.starterBuildsTop![0].slots[0].picks[0];
firstPick.parts = [{ itemId: 'shield', name: 'Shield' }, { itemId: 'rune', name: 'Rune' }];
