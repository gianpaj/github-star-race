/**
 * Main deliverable: 4-repo star bar-chart race over the last 6 months.
 *
 * Renders:
 *  - data/examples/star-race-total.mp4   (classic cumulative totals)
 *  - data/examples/star-race-gained.mp4  (stars gained since window start)
 *
 * Usage: npm run render:star-race
 */
import fs from "node:fs/promises";
import path from "node:path";
import {
  buildStarRaceAnalysis,
  type StarRaceMetric,
} from "../src/lib/analyzer/star-race";
import { DataFetcher } from "../src/lib/github/fetcher";
import type { RepoData, RepoRef } from "../src/lib/github/types";
import { StoryboardBuilder } from "../src/lib/storyboard/builder";
import { VideoRenderer, resetBundleCache } from "../src/lib/video/renderer";

const REFS: RepoRef[] = [
  { owner: "sveltejs", repo: "svelte" },
  { owner: "vercel", repo: "next.js" },
  { owner: "cloudflare", repo: "vinext" },
  { owner: "vitejs", repo: "vite" },
];

const MONTHS = 6;
const OUT_DIR = path.join(process.cwd(), "data", "examples");
const CACHE_PATH = path.join(OUT_DIR, "star-race-repos.json");

async function loadOrFetch(): Promise<RepoData[]> {
  try {
    const raw = await fs.readFile(CACHE_PATH, "utf8");
    const parsed = JSON.parse(raw) as RepoData[];
    if (
      Array.isArray(parsed) &&
      parsed.length >= 2 &&
      parsed.every((r) => r.starHistory?.weeks?.length)
    ) {
      console.log(`Using cached star history (${parsed.length} repos)`);
      return parsed;
    }
  } catch {
    // fetch
  }

  console.log("Fetching repos + star history from GitHub…");
  const fetcher = new DataFetcher();
  const outcomes = await fetcher.fetchMany(REFS, { historyMonths: MONTHS });
  for (const o of outcomes) {
    if (o.ok) {
      console.log(
        `  ✓ ${o.data.fullName} — ${o.data.stars}★, ${o.data.starHistory?.weeks.length ?? 0} weeks`,
      );
    } else {
      console.warn(`  ✗ ${o.ref.owner}/${o.ref.repo}: ${o.message}`);
    }
  }
  const repos = outcomes.filter((o) => o.ok).map((o) => o.data);
  if (repos.length < 2) throw new Error("Need at least 2 successful fetches");
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(CACHE_PATH, JSON.stringify(repos, null, 2));
  return repos;
}

async function renderMetric(
  repos: RepoData[],
  metric: StarRaceMetric,
): Promise<string> {
  const analysis = buildStarRaceAnalysis(repos, {
    months: MONTHS,
    scaleMode: "fixed-final-max",
    metric,
  });
  const storyboard = new StoryboardBuilder().buildStarRace(analysis, {
    width: 1920,
    height: 1080,
    fps: 30,
    durationSeconds: 22,
  });

  const outName = `star-race-${metric}.mp4`;
  const outputPath = path.join(OUT_DIR, outName);
  await fs.writeFile(
    path.join(OUT_DIR, `star-race-${metric}-storyboard.json`),
    JSON.stringify(storyboard, null, 2),
  );

  console.log(
    `\nRendering ${metric} @ 1080p, ${(
      storyboard.meta.durationInFrames / storyboard.meta.fps
    ).toFixed(1)}s…`,
  );
  for (const s of analysis.series) {
    const start = s.values[0] ?? 0;
    const end = s.values[s.values.length - 1] ?? 0;
    console.log(`  ${s.fullName}: ${Math.round(start)} → ${Math.round(end)}`);
  }

  resetBundleCache();
  const renderer = new VideoRenderer();
  await renderer.render(storyboard, {
    outputPath,
    onProgress: ({ progress }) => {
      if (Math.round(progress * 100) % 10 === 0) {
        process.stdout.write(`\r  render ${Math.round(progress * 100)}%   `);
      }
    },
  });
  console.log(`\nWrote ${outputPath}`);

  const artifacts = "/opt/cursor/artifacts";
  try {
    await fs.mkdir(artifacts, { recursive: true });
    await fs.copyFile(outputPath, path.join(artifacts, outName));
  } catch (err) {
    console.warn("Could not copy to artifacts:", err);
  }
  return outputPath;
}

async function main() {
  const repos = await loadOrFetch();
  await renderMetric(repos, "total");
  await renderMetric(repos, "gained");

  // Extract a couple of frames from the total race
  const { execSync } = await import("node:child_process");
  for (const [ss, name] of [
    ["2", "star-race-frame-early"],
    ["12", "star-race-frame-mid"],
    ["20", "star-race-frame-late"],
  ] as const) {
    const out = path.join("/opt/cursor/artifacts", `${name}.png`);
    execSync(
      `ffmpeg -y -ss ${ss} -i ${path.join(OUT_DIR, "star-race-total.mp4")} -frames:v 1 -update 1 ${out}`,
      { stdio: "ignore" },
    );
    await fs.copyFile(out, path.join(OUT_DIR, `${name}.png`));
  }
  console.log("Frames saved to artifacts + data/examples");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
