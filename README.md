# Repo Showcase Video

Generate an MP4 from 2–10 public GitHub repositories. **Default mode** is a classic **star-growth bar chart race** (horizontal bars, sorted longest→shortest, smooth overtakes, ticking date). A multi-scene “full showcase” mode is still available.

## Quick start

```bash
npm install
cp .env.example .env.local   # optional but recommended
npm run dev                  # http://127.0.0.1:3847
```

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `GITHUB_TOKEN` | No (recommended) | Raises GitHub REST rate limits (≈5,000/hr vs 60/hr). Public repos only. |
| `REMOTION_BROWSER_EXECUTABLE` | No | Chrome/Chromium path if auto-detect fails. Defaults to `/usr/bin/google-chrome` on Linux. |

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Next.js app on port **3847** |
| `npm test` | Unit tests (URL parse, analyzer, storyboard, star-race bucketing) |
| `npm run render:star-race` | **Main deliverable** — 4-repo race, total + gained MP4s @ 1080p |
| `npm run render:example` | Legacy multi-scene showcase example |
| `npm run remotion:studio` | Remotion Studio |

## Star growth race (main feature)

One scene: a Reochart-style bar chart race over a configurable lookback (default **6 months** → today).

- Horizontal bars, one per repo, **always sorted longest → shortest**; rows glide when one overtakes another.
- Playhead sweeps the window; bar lengths and counts **interpolate** between daily samples.
- Large period label (e.g. `Jun 2026`) ticks like a clock.
- Repo name + GitHub avatar, live count at the bar tip, stable color per repo.
- Missing gaps **carry the last value forward**; repos created mid-window start at 0 until creation.

### Metrics

| Metric | Storyboard / API | Behavior |
|---|---|---|
| `total` (default) | `metric: "total"` | Classic cumulative star totals |
| `gained` | `metric: "gained"` | Stars added since window start (better for overtakes when baselines differ a lot) |

Scale mode is also on the storyboard (`fixed-final-max` default vs `dynamic-max`) so the axis strategy can be swapped later without touching fetch/analyze.

### Main example render

```bash
npm run render:star-race
```

Repos: `sveltejs/svelte`, `vercel/next.js`, `cloudflare/vinext`, `vitejs/vite`  
Window: last **6 months** · Duration: **~22 s** · Resolution: **1920×1080**

Outputs:

- `data/examples/star-race-total.mp4`
- `data/examples/star-race-gained.mp4`

`cloudflare/vinext` was created **2026-02-24**, so it only contributes stars after that date (pre-creation samples stay at 0). Absolute totals are dominated by next.js; the **gained** render is where ranking changes are easier to see.

## Architecture

```
DataFetcher → RepoAnalyzer / star-race bucketing → StoryboardBuilder → VideoRenderer
```

| Layer | Location | Role |
|---|---|---|
| **DataFetcher** | `src/lib/github/` | Repo metadata + **star history** via `GET /repos/{owner}/{repo}/stargazers/history` (weekly + daily increments). Disk cache under `data/cache/`. |
| **Star-race analyzer** | `src/lib/analyzer/star-race.ts` | Daily buckets, window anchoring, `total` / `gained` series |
| **StoryboardBuilder** | `src/lib/storyboard/` | Versioned JSON; `buildStarRace()` emits a single `star-race` scene |
| **VideoRenderer** | `src/lib/video/` + `src/remotion/scenes/StarRace.tsx` | Consumes storyboard only |

Full showcase still uses `intro` → `repo-card` → `comparison` → `outro`.

### Jobs API

```http
POST /api/jobs
{
  "repos": ["sveltejs/svelte", "vercel/next.js", "cloudflare/vinext", "vitejs/vite"],
  "mode": "star-race",
  "months": 6,
  "metric": "total",
  "resolution": "1080p"
}
```

`mode`: `star-race` (default) | `showcase`  
Poll `GET /api/jobs/:id` · download `GET /api/videos/:id`

## Star history accuracy & limits

GitHub’s privacy-safe history endpoint returns **weekly** buckets (with a **daily** breakdown), newest first. We paginate backward until the lookback window is covered (a 6-month window is typically **one page** of 30 weeks).

| Topic | Detail |
|---|---|
| **Why not list stargazers?** | `GET …/stargazers` with `starred_at` caps at ~**40k** stars (page 400) and returns oldest-first—useless for recent windows on large repos. |
| **Accuracy** | Daily increments from the history API, anchored so the final sample equals live `stargazers_count`. Window start ≈ `current − sum(gains in window)`. |
| **Large repos** | Cost scales with **repo age / weeks fetched**, not star count—next.js and svelte are fine. |
| **Young repos** | History only exists after creation (e.g. vinext). |
| **Caching** | In-memory (`CacheStore`) + optional JSON under `data/cache/` and `data/examples/`. |
| **Rate limits** | Unauthenticated REST is 60/hr—set `GITHUB_TOKEN` for heavier use. |

## Remotion license note

**Remotion requires a company license for some commercial uses.** See [remotion.dev/license](https://www.remotion.dev/docs/license).

## Folder map

```
src/
  app/                 # Next.js UI + API
  components/          # Form / status / player
  lib/
    github/            # parse, fetch, star-history, cache
    analyzer/          # showcase analyzer + star-race bucketing
    storyboard/        # versioned scenes including star-race
    jobs/              # queue + runner
    video/             # Remotion renderer
  remotion/scenes/     # StarRace + showcase scenes
scripts/render-star-race.ts
tests/
data/examples/         # example MP4s + frames
```

## Known limitations

- Public repos only; in-memory jobs; local video files.
- Visual design is intentionally simple; swap via storyboard `theme` + Remotion scenes.
- Rendering is CPU-heavy in-process.
