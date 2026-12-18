# Data status

Dataset 0.1.0, checked against SMITE 2 **OB50 "Protector of the Dead"** (15 Dec 2026) on 18 Dec 2026.

## Verified (checked against a cited source)

| Data | Coverage | Source |
|---|---|---|
| Roster | 98 gods: name, pantheon, melee/ranged, physical/magical, wiki role, release date. Matches the wiki's "98 playable gods". | wiki.smite2.com/w/List_of_gods |
| Kits | All 98 gods: ability names, crowd-control types and own-words summaries | each god's wiki page |
| Aspects | 85 aspects with name, summary and changed abilities. 13 gods have no aspect on the wiki: Aladdin, Anubis, Awilix, Hades, Hua Mulan, Janus, Jing Wei, Medusa, Mercury, Odin, Princess Bari, Ullr, Zeus | god pages; Shattering from OB50 notes |
| Aspects, partial | The Last Call (Maman Brigitte, live 18 Dec 2026; the wiki still says "Coming soon"): name and headline change only | OB50 notes |
| Items, full | 40 items with cost, stats, passive and active: every item used in a build, plus core relics | individual wiki item pages |
| Items, partial | 137 further items with name, category, tier and cost only | wiki item list |
| Images | 98 god icons and 177 item icons: wiki file names stored, images loaded from the wiki at view time; all 275 URLs returned an image on 18 Dec 2026 | wiki Gods and Items pages |
| Patches | OB43–OB50 names, dates and links; OB46 and OB50 summarised | wiki patch list and patch pages |

Known discrepancy: the wiki item list showed Bloodforge at 2550 gold, its item page at 2650 (after the OB50 change). SmiteOracle uses 2650.

## Match data (smitebrain)

| Data | Coverage | Source |
|---|---|---|
| Ranked stats | Win rate, games and role share for all 98 gods; most-built starters, relics and items, aspect use and common-opponent results for every god-role combination with at least 15 games (328 on 18 Dec 2026). Ranked Conquest, Master and above, last 30 days | Public smitebrain API (api.smitebrain.com), refreshed daily by the Build site workflow. Credited as "Stats by smitebrain" wherever it appears |

Aggregates only; no individual players or matches are stored.

## Editorial (maintainer opinion, draft, not reviewed by a second person)

| Data | Coverage | Confidence |
|---|---|---|
| Role ratings | 915: all 98 gods × each aspect option × 5 roles | Mostly low; medium for a god's main wiki role at S/A |
| Profiles (1–5) | On every viable rating | Low |
| Builds | 281, one for every S, A or B configuration. The first 16 gods have hand-made builds; the other 82 use a shared core per archetype (burst mage, crit carry, tank support, healer, bruiser, assassin and so on) with their own ability order | Low |
| Matchups | 70, mostly between the first 16 gods | Low |
| Synergies | 6 | Low |

Ratings come from reading kits and aspect changes, not from match results. They are labelled "Editorial" with a confidence level everywhere in the UI.

## Missing (shown as "insufficient data")

- Win rates per aspect and per editorial build (smitebrain's numbers are per god and role).
- Matchups for most gods (only 70 exist).
- God-specific builds for 82 gods (they use archetype builds for now).
- Ymir with Aspect of Shattering in Jungle and Mid (released 15 Dec 2026, too new to assess).
- Stats of 137 items; summaries of OB43–OB45 and OB47–OB49.
- Game modes other than Conquest.
- A licence for the official artwork (images are hotlinked from the wiki, not licensed; see README).

## Demonstration data

None. Test fixtures are built inside the tests by cloning and breaking the real dataset; nothing fake ships in `src/data/`.
