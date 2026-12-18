# Data status

Dataset 0.1.0, checked against SMITE 2 **OB50 "Protector of the Dead"** (15 Dec 2026) on 18 Dec 2026.

## Verified (checked against a cited source)

| Data | Coverage | Source |
|---|---|---|
| Roster | 98 gods: name, pantheon, melee/ranged, physical/magical, wiki role, release date. Matches the wiki's "98 playable gods". | wiki.smite2.com/w/List_of_gods |
| Kits | 16 gods: Ra, Ymir, Neith, Loki, Bellona, Thor, Anubis, Zeus, Hecate, Ares, Athena, Bacchus, Achilles, Mordred, Fenrir, Cupid (own-words summaries) | each god's wiki page |
| Aspects | Thermotherapy (Ra), Shattering (Ymir), Wind (Neith), Agony (Loki), Vindication (Bellona), Thunderstruck (Thor) | god pages; Shattering from OB50 notes |
| Aspects, partial | Spirits (Kuzenbo), the Last Call (Maman Brigitte, live 18 Dec 2026): name and headline change only | OB46 and OB50 notes |
| Items, full | 40 items with cost, stats, passive and active: every item used in a build, plus core relics | individual wiki item pages |
| Items, partial | 137 further items with name, category, tier and cost only | wiki item list |
| Images | 98 god icons and 177 item icons: wiki file names stored, images loaded from the wiki at view time; all 275 URLs returned an image on 18 Dec 2026 | wiki Gods and Items pages |
| Patches | OB43–OB50 names, dates and links; OB46 and OB50 summarised | wiki patch list and patch pages |

Known discrepancy: the wiki item list showed Bloodforge at 2550 gold, its item page at 2650 (after the OB50 change). SmiteForge uses 2650.

## Editorial (maintainer opinion, draft, not reviewed by a second person)

| Data | Coverage | Confidence |
|---|---|---|
| Role ratings | 150: the 16 full-detail gods × each aspect option × 5 roles | Mostly low, some medium |
| Profiles (1–5) | On every viable rating | Low |
| Builds | 52 builds | Low to medium |
| Matchups | 68, only between full-detail gods | Low |
| Synergies | 6 | Low |

Ratings come from reading kits and aspect changes, not from match results. They are labelled "Editorial" with a confidence level everywhere in the UI.

## Missing (shown as "insufficient data")

- Win rate, pick rate and sample size for everything. No permitted public SMITE 2 statistics source exists.
- Ratings, builds and matchups for the 82 roster-only gods (being added in batches of 10).
- Ymir with Aspect of Shattering in Jungle and Mid (released 15 Dec 2026, too new to assess).
- Aspect names for Chiron, Hachiman, Chronos, Ganesha, Ix Chel, Jormungandr, Sol and Gilgamesh (patch notes confirm each has one). All other roster gods: aspects not collected.
- Kits of roster-only gods; stats of 137 items; summaries of OB43–OB45 and OB47–OB49.
- Game modes other than Conquest.
- A licence for the official artwork (images are hotlinked from the wiki, not licensed; see README).

## Demonstration data

None. Test fixtures are built inside the tests by cloning and breaking the real dataset; nothing fake ships in `src/data/`.
