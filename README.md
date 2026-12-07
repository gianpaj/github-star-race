# GitHub Star Race

Paste **2–10 GitHub repository URLs** and get an **MP4 bar chart race** of their stars over the last **N months** — in the style of [Reochart’s bar chart race](https://www.reochart.com/bar-chart-race-generator).

Horizontal bars grow left to right as a playhead sweeps from (by default) six months ago to today. Bars stay sorted longest → shortest, so when one repo catches another the rows glide past each other. Export a downloadable video; no manual editing, no AI video generation.

<p align="center">
  <img src="docs/demo/star-race-total.gif" alt="Star race demo: Next.js, Svelte, Vite, and vinext over six months" width="720" />
</p>

<p align="center">
  <a href="docs/demo/star-race-total.mp4"><strong>Download MP4 (total stars)</strong></a>
  ·
  <a href="docs/demo/star-race-gained.mp4"><strong>Download MP4 (stars gained)</strong></a>
</p>

## Demo

Four front-end projects over the last six months (ending Dec 2026):

| Repo | Approx. totals |
|---|---|
| [vercel/next.js](https://github.com/vercel/next.js) | ~144k ★ |
| [sveltejs/svelte](https://github.com/sveltejs/svelte) | ~90k ★ |
| [vitejs/vite](https://github.com/vitejs/vite) | ~84.5k ★ |
| [cloudflare/vinext](https://github.com/cloudflare/vinext) | ~9.5k ★ (created 2026-02-24) |

**Total stars** (classic cumulative race) — 1080p, 22s:

[![Star race — total stars](docs/demo/poster-total.png)](docs/demo/star-race-total.mp4)

**Stars gained in the window** (better for overtakes when baselines differ) — 1080p, 22s:

[![Star race — stars gained](docs/demo/poster-gained.png)](docs/demo/star-race-gained.mp4)

UI:

![Repo form UI](docs/demo/ui-form.png)

Regenerate locally:

```bash
npm run render:star-race
```

## Features

- **Bar chart race** — sorted bars, smooth overtakes, ticking month label, avatars, live counts
- **2–10 repos** — `owner/repo` or full `github.com` URLs
- **Lookback window** — default 6 months, configurable in the form and storyboard
- **Metrics** — `total` (cumulative stars) or `gained` (stars added since window start)
- **Scale modes** — `fixed-final-max` (default) or `dynamic-max` on the storyboard
- **Full showcase mode** — optional multi-scene comparison video (intro / cards / charts / outro)
- **Job pipeline** — queued → fetching → analyzing → rendering → done, with download link

## How it works

```
DataFetcher → RepoAnalyzer → StoryboardBuilder → VideoRenderer
```

1. **DataFetcher** (`src/lib/github/`) — Octokit + GitHub’s privacy-safe [`/repos/{owner}/{repo}/stargazers/history`](https://docs.github.com/en/rest/activity/starring) API (weekly buckets with daily increments). Avoids the old stargazer-list **40k pagination cap**.
2. **RepoAnalyzer** (`src/lib/analyzer/star-race.ts`) — buckets history onto a shared daily timeline; anchors the end to live `stargazers_count`; builds `total` or `gained` series.
3. **StoryboardBuilder** (`src/lib/storyboard/`) — emits a versioned JSON storyboard (single `star-race` scene, or the full showcase). Theme, metric, and scale live here so design can change without rewriting fetch/render.
4. **VideoRenderer** (`src/lib/video/` + Remotion) — renders the storyboard to H.264 MP4.

## Quick start

```bash
git clone https://github.com/gianpaj/github-star-race.git
cd github-star-race
npm install
cp .env.example .env.local
```

Edit `.env.local`:

```bash
# Recommended — raises GitHub API rate limits (~5,000/hr vs 60/hr)
GITHUB_TOKEN=ghp_your_token_here
```

```bash
npm run dev                 # http://127.0.0.1:3847
npm run render:star-race    # write docs/demo-style MP4s under data/examples/
npm test
```

| Script | Purpose |
|---|---|
| `npm run dev` | Next.js UI on port **3847** |
| `npm run render:star-race` | Fetch history + render total & gained 1080p races |
| `npm run render:example` | Legacy multi-scene showcase example |
| `npm test` | Unit tests |
| `npm run remotion:studio` | Remotion Studio |

## API

```http
POST /api/jobs
Content-Type: application/json

{
  "repos": ["sveltejs/svelte", "vercel/next.js", "cloudflare/vinext", "vitejs/vite"],
  "mode": "star-race",
  "months": 6,
  "metric": "total",
  "resolution": "1080p"
}
```

- `mode`: `star-race` (default) \| `showcase`
- `metric`: `total` \| `gained`
- Poll `GET /api/jobs/:id` · download `GET /api/videos/:id`

## Project structure

```
src/
  app/                  # Next.js UI + API routes
  components/           # Form, status, video player
  lib/
    github/             # URL parse, Octokit fetch, star history, cache
    analyzer/           # Showcase metrics + star-race bucketing
    storyboard/         # Versioned storyboard types + builders
    jobs/               # Background job store + runner
    video/              # Remotion bundler/renderer
  remotion/             # Composition + scene views (StarRace, …)
docs/demo/              # Demo GIF, posters, MP4s, UI screenshot
scripts/render-star-race.ts
tests/
```

## Limitations

- **Public repos only** (v1).
- Star history accuracy follows GitHub’s weekly/daily history API; the final frame is anchored to the live star count. Young repos (e.g. vinext) have zeros before their creation date.
- Unauthenticated GitHub REST is easy to rate-limit — set `GITHUB_TOKEN`.
- Jobs and rendered files are local / in-memory (fine for single-process dev).
- **[Remotion](https://www.remotion.dev/docs/license)** may require a company license for some commercial uses.

## License

[MIT](./LICENSE) © Gianfranco Palumbo
