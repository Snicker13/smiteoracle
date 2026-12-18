# SmiteOracle (live at https://smiteoracle.pages.dev)

An unofficial SMITE 2 companion built around one idea: **god × aspect × role**. Every god is rated separately in all five Conquest roles, with and without each aspect, and every viable setup gets its own build, ability order and matchups.

Static React app. No backend, no accounts, no ads, no paid services. Runs on Cloudflare Pages' free plan at €0/month.

> SmiteOracle is a fan project and is not affiliated with or endorsed by Hi-Rez Studios or Titan Forge Games. SMITE is a trademark of Hi-Rez Studios.

---

## What is in the box

| Area | Status |
|---|---|
| Home: roster search, role/damage/range filters, aspect-only roles, off-meta toggle, favorites, recently viewed, recent builds | Done |
| God page: aspect selector, five role pillars with tiers, Overview / Builds / Matchups / Abilities tabs, shareable URL, favorite, copy link | Done |
| Aspect switching: updates tiers, builds, matchups and kit; keeps the role if viable, otherwise moves to the best role and explains why (with "show anyway") | Done |
| Builds: starter, relics, ordered items, situational swaps, ability leveling, early/mid/late advice, power spikes, total gold, raw stat totals, item tooltips, copy build | Done |
| Matchups: counters / strong against / even, per role and aspect, with abilities to watch, counterplay, counter items | Done |
| Counter-pick finder (enemies with aspect + role, allies, your role) | Done |
| Team builder (coverage, damage mix, profile, strengths, weaknesses; saved in URL) | Done |
| Tier lists per role (All / No Aspect / With aspect) | Done |
| Compare two gods with independent aspect and role | Done |
| Item database (177 items, search, category and stat filters) | Done |
| Official god and item icons (loaded from the SMITE 2 Wiki, generated fallback) | Done |
| Patch notes with own-words summaries and links; outdated flags | Done |
| Data validation, source-check script, CI and weekly GitHub Action | Done |

See [DATA_STATUS.md](DATA_STATUS.md) for exactly what is verified, editorial, missing or demo.

---

## Local development

Requirements: Node.js 22.12 or newer (Vite and Vitest require it).

```bash
npm install
npm run dev            # http://localhost:5173
npm test               # 36 unit and UI tests (Vitest + Testing Library)
npm run validate       # checks every JSON data file
npm run build          # validate + type-check + production build into dist/
npm run preview        # serve dist/ locally
npm run check-sources  # compare the dataset patch with the wiki patch list
npm run sync-images    # refresh god/item image file names from the wiki list pages
```

`npm run build:preview-hash` builds into `dist-hash/` with hash URLs (`/#/gods/ra`) and relative asset paths, for hosts that cannot send unknown paths to `index.html`. Cloudflare Pages does not need it.

---

## Live site: smiteoracle.pages.dev (how this repository deploys)

Pushing to `main` is the whole deployment:

1. `.github/workflows/build-site.yml` runs the tests, builds the site and force-pushes the finished files to the `site` branch.
2. The Cloudflare Pages project **smiteoracle** runs `deploy/cloudflare-worker.js` as its `_worker.js`. It serves files from the `site` branch (via raw.githubusercontent.com), returns `index.html` for page routes so direct links work, and caches hashed assets at Cloudflare's edge for a year; `index.html` is never edge-cached.

New builds are live within a few minutes of the action finishing (GitHub's raw file cache can add up to about 5 minutes). No API tokens or secrets are stored anywhere.

To change the worker, upload `deploy/cloudflare-worker.js` again as a Pages deployment (`_worker.js` plus an empty manifest), for example with the Cloudflare connector or `wrangler pages deploy`.

Limits: every request runs the worker, which counts against the Workers free plan (100,000 requests per day, roughly 10,000 page views). If the site outgrows that, connect the repository to Cloudflare Pages with Git integration instead (below).

## Free deployment on GitHub Pages (alternative)

1. Create an empty **public** repository on GitHub, for example `smiteforge` (no README).
2. Push this project to its `main` branch.
3. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. The workflow `.github/workflows/deploy-pages.yml` tests, builds and deploys on every push. The site appears at `https://<your-user>.github.io/<repo>/`.

The workflow sets `VITE_BASE=/<repo>/` so links work under the sub-path, and copies `index.html` to `404.html` so direct links and refreshes work (GitHub Pages has no rewrite rules). GitHub Pages is free for public repositories.

## Free deployment on Cloudflare Pages (alternative)

Cloudflare Pages' Free plan (checked 18 Dec 2026): 500 builds per month, one build at a time, 20-minute build timeout, 20,000 files per site, 25 MiB per file, unlimited static requests and bandwidth. SmiteOracle builds in seconds and produces about 25 files. No credit card is needed.

1. **Create the repository**
   ```bash
   git init && git add . && git commit -m "SmiteOracle"
   git branch -M main
   git remote add origin https://github.com/<you>/smiteforge.git
   git push -u origin main
   ```
2. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**, pick the repository.
3. Build settings:

   | Setting | Value |
   |---|---|
   | Framework preset | None (or Vite) |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Environment variable | `NODE_VERSION` = `22` |

4. Deploy. The site is served at `https://<project-name>.pages.dev`, a free subdomain. A custom domain is optional.

**Direct links and refreshes.** The build contains no `404.html`, so Cloudflare Pages treats the site as a single-page app and serves `index.html` for unknown paths. `/gods/ra?aspect=thermotherapy&role=support` works on refresh with no `_redirects` file.

Every push to `main` redeploys; pull requests get free preview URLs.

---

## Data model

All game data lives in `src/data/*.json`. Components never contain god-specific content; they read through `DataSource` (`src/data/provider.ts`).

| File | Contents | Key |
|---|---|---|
| `gods.json` | Roster: name, title, pantheon, attack range/type, wiki role, release date, detail level, aspect coverage | `id` |
| `abilities.json` | Kit per god (passive, basic, 1–4) with CC and damage tags | `godId` |
| `aspects.json` | Aspects with per-ability changes | `godId` + `id` |
| `items.json` | Items: category, tier, cost, stats, passive, active, cooldown, upgrade | `id` |
| `role-viability.json` | Tier, explanation, playstyle, strengths, weaknesses, profile per configuration | `godId` + `aspectId` + `roleId` + `gameMode` |
| `builds.json` | Builds per configuration | `id`, configuration |
| `matchups.json` | Subject configuration vs opponent configuration, with context and rating | `id` |
| `synergies.json` | Pairs that work well together | `id` |
| `patches.json`, `meta.json` | Patch list, current patch, dataset notes | `id` |
| `sources.json`, `roles.json`, `game-modes.json` | Reference data | `id` |

Every rating, build and matchup carries `sourceUrl`, `lastUpdated`, `patch`, `verification` (`verified | partial | editorial | demo | needs-review`), `recommendationType` (`editorial | statistical`), `confidence` and `stats`. `stats` stays `null` unless a real, citable dataset exists; the validator rejects `statistical` entries without it.

Aspect id `none` means "No Aspect". In matchups, `*` means "applies to every aspect".

### Rules enforced by `npm run validate`

- Unique ids; every god, aspect and item reference exists.
- One rating per god × aspect × role × mode, and **all five roles** for every aspect of a full-detail god.
- Builds only for configurations rated S–C; starter must be a starter, relics must be relics, six unique tier 3 items at most, swaps must replace an item in the build; one recommended build per configuration.
- Statistical claims require stats with a source URL; win and pick rates must be between 0 and 1.
- Dates are ISO; patches referenced exist.

The production build runs the validator first and fails on errors.

### Swapping in a real data source later

Implement the `DataSource` interface (or produce a `Dataset` object) and pass it to `<DataProvider dataset={...}>` in `src/main.tsx`. Nothing in the UI changes.

---

## Editing data

### Add or change a rating
Add an object to `role-viability.json` for each of the five roles. Use `"tier": "insufficient-data"` rather than guessing. Set `recommendationType: "editorial"`, an honest `confidence`, and `reviewStatus: "draft"` until a second person checks it.

### Onboard a new god
1. Add the god to `gods.json` from the wiki (`detailLevel: "roster"` first). Bump `meta.playableGodCount`.
2. When you have the kit: add `abilities.json`, any `aspects.json` entries, switch to `detailLevel: "full"` and set `aspectCoverage`.
3. Add five ratings per aspect option (No Aspect plus each aspect). `npm run validate` lists anything missing.
4. Add builds for configurations rated C or better, then matchups where the kits support a clear judgement.

### Add a new aspect
Add it to `aspects.json` (set `availableFrom` if it is announced but not live), then add five ratings for it. Do not copy the No Aspect builds; write new ones or leave the setup without a build.

### After a balance patch
1. `npm run check-sources` (or wait for the weekly GitHub Action, which opens an issue).
2. Add the patch to `patches.json` (summary in your own words, link to the full notes) and set `meta.currentPatch`.
3. Every entry whose `patch` differs from the current patch now shows a "Checked on OBxx" badge. Review affected entries and bump `patch` and `lastUpdated` only after checking them.
4. Never auto-generate builds or counters from patch notes.

---

## Optional automation

- `.github/workflows/ci.yml` runs tests and the build on every push and pull request.
- `.github/workflows/source-check.yml` runs weekly: it fetches the SMITE 2 Wiki patch list, validates data, uploads `reports/source-check.md`, and opens a `patch-review` issue when a newer patch appears. It never edits data. If the wiki is unreachable the job reports it and the site keeps serving bundled data.

GitHub-hosted runners are free for public repositories; a private repository on the Free plan has a monthly minute allowance, and these jobs use about a minute a week. Check GitHub's current billing page if your plan differs.

Manual fallback: run `npm run check-sources` locally, read the report, edit JSON, run `npm test`, push.

---

## Sources, licensing and assets

- **SMITE 2 Wiki** (https://wiki.smite2.com), the official community wiki supported by Hi-Rez. Text is CC BY-NC-SA 3.0. SmiteOracle summarises kits, aspects and item effects in its own words and keeps the site non-commercial. Derived data in `src/data/` should be treated as CC BY-NC-SA 3.0. The wiki's robots.txt disallows `api.php` and raw page exports, so the source check reads only the normal patch-notes page.
- **Statistics:** SMITE 2 has no official public match-data API. Ranked numbers come from the free public **smitebrain API** (https://api.smitebrain.com; no key, robots.txt allows all crawlers). It asks for the credit "Stats by smitebrain" with a link to https://smitebrain.com, which SmiteOracle shows next to every number it takes from there. `npm run sync-played` refreshes `src/data/played-builds.json` (ranked Conquest, Master and above, last 30 days, about 350 polite requests); the Build site workflow runs it daily. SmiteSource is linked only: its terms forbid copying its data.
- **Artwork (read this before going public):** all 98 god icons and 177 item icons are shown, but they are Hi-Rez Studios property and SmiteOracle has **no licence** for them. The repository stores only their wiki file names (`image` in `gods.json` / `items.json`); each visitor's browser loads the picture directly from `https://wiki.smite2.com/images/`. Nothing is copied into the repo or the Cloudflare deployment. Risks to know: Hi-Rez could ask you to remove them, and the wiki could block outside sites from loading its images. If an image does not load, the generated emblem or tile appears automatically.
  - Turn images off: set `VITE_OFFICIAL_IMAGES=off` in Cloudflare's environment variables and redeploy.
  - Self-host (only with permission, for example through the Hi-Rez Artisans Program): put the files in `public/assets/` under the same names and set `VITE_ASSET_BASE=/assets/`.
  - New god or item, or the wiki renamed a file: run `npm run sync-images`, then `npm run validate`.
- **Fonts:** Marcellus, Barlow and Barlow Condensed (SIL Open Font License), self-hosted via Fontsource, so no requests go to Google.
- **Code:** add the licence you prefer (MIT is common for the code; the data licence above still applies to `src/data/`).

## Project structure

```
src/
  data/        JSON dataset, loader, DataSource provider and React context
  lib/         configuration logic, roster filters, build math, matchups, analysis, validation
  components/  layout, portraits, item tiles and tooltips, build card, pickers, badges
  pages/       one file per route
  test/        Vitest + Testing Library tests
scripts/       validate-data.ts, check-sources.ts
.github/       CI and weekly source check
```
