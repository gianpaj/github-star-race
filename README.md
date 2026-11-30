# Repo Showcase Video

Generate a short comparison/showcase **MP4** from 2–10 public GitHub repositories. Paste `owner/repo` links (or full URLs), wait for the job to finish, then play or download the video.

## Quick start

```bash
npm install
cp .env.example .env.local   # optional but recommended
npm run dev                  # http://127.0.0.1:3847
```

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `GITHUB_TOKEN` | No (recommended) | Personal access token for higher GitHub API rate limits (≈5,000/hr vs 60/hr unauthenticated). Public repos only for v1. |
| `REMOTION_BROWSER_EXECUTABLE` | No | Path to Chrome/Chromium if auto-detection fails. Defaults to `/usr/bin/google-chrome` on Linux. |

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Next.js app on port **3847** |
| `npm test` | Unit tests (URL parse, analyzer, storyboard) |
| `npm run render:example` | Fetch 5 popular repos and render `data/examples/example-showcase.mp4` |
| `npm run remotion:studio` | Remotion Studio for composition preview |

## Architecture

Pipeline layers are intentionally separated so **design / motion / branding** can change without rewriting data or render plumbing:

```
DataFetcher → RepoAnalyzer → StoryboardBuilder → VideoRenderer
```

| Layer | Location | Role |
|---|---|---|
| **DataFetcher** | `src/lib/github/` | Octokit fetch + normalize → `RepoData`. In-memory cache (`CacheStore` interface is Redis-swappable). |
| **RepoAnalyzer** | `src/lib/analyzer/` | Relative metrics, rankings, one-line descriptions. |
| **StoryboardBuilder** | `src/lib/storyboard/` | Pure, **versioned** JSON timeline (`Storyboard` v1): scenes, durations, theme tokens, chart props. |
| **VideoRenderer** | `src/lib/video/` + `src/remotion/` | Remotion composition that **only** consumes the storyboard. |

### Storyboard design (swap visuals later)

`Storyboard` (`src/lib/storyboard/types.ts`) is the contract:

- `version` — bump when schema evolves
- `meta` — fps, width, height, duration
- `theme` — colors, fonts (change branding here)
- `scenes[]` — typed scenes (`intro`, `repo-card`, `comparison`, `outro`) with `durationInFrames` + props

To redesign: keep the same scene types/props (or extend them), update Remotion scene components under `src/remotion/scenes/`, and/or ship a new `theme`. You should **not** need to touch the fetcher or analyzer.

### Jobs

`POST /api/jobs` with `{ "repos": ["facebook/react", …], "resolution": "720p" | "1080p" }` enqueues a background job. Poll `GET /api/jobs/:id` for `queued → fetching → analyzing → rendering → done|failed`. Download via `GET /api/videos/:id`.

Jobs and videos are stored in-process / under `data/videos/` (temporary for v1).

## Remotion license note

This project uses [Remotion](https://www.remotion.dev/) for programmatic video. **Remotion requires a company license for some commercial uses.** Review [remotion.dev/license](https://www.remotion.dev/docs/license) before deploying commercially. Individuals and evaluation use are typically fine under Remotion’s free terms—confirm for your situation.

## Example render

```bash
GITHUB_TOKEN=ghp_… npm run render:example
```

Default repos: `facebook/react`, `vercel/next.js`, `vuejs/core`, `sveltejs/svelte`, `angular/angular` → 720p MP4 (~30–40s depending on scene timings).

## Folder map

```
src/
  app/                 # Next.js UI + API routes
  components/          # Thin form / status / player UI
  lib/
    github/            # parse URLs, fetch, cache, types
    analyzer/          # RepoAnalyzer
    storyboard/        # types + StoryboardBuilder
    jobs/              # queue, store, runner
    video/             # VideoRenderer (Remotion bundle + renderMedia)
  remotion/            # Composition + scene views
tests/                 # Vitest unit tests
scripts/render-example.ts
data/                  # generated videos / example cache (gitignored except examples you choose to commit)
```

## Known limitations (v1)

- Public repositories only; private repos fail gracefully.
- In-memory job store (lost on server restart); videos are local files.
- Unauthenticated GitHub API is easy to rate-limit—set `GITHUB_TOKEN`.
- Visual polish is intentionally minimal; theme/scenes are the extension point.
- Rendering is CPU-heavy and runs in the Next.js Node process (fine for local/dev).

## Next steps

- Persist jobs (SQLite/Redis) and TTL cleanup for videos
- Remotion Player live preview from storyboard JSON
- Additional scenes (language pie, contributor sparkline) without changing fetch shape
- Theme packs / brand logos via storyboard `theme`
