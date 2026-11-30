/**
 * End-to-end example: fetch popular public repos → analyze → storyboard → MP4.
 *
 * Usage: npm run render:example
 * Optional: GITHUB_TOKEN=... npm run render:example
 */
import fs from "node:fs/promises";
import path from "node:path";
import { RepoAnalyzer } from "../src/lib/analyzer/analyze";
import { DataFetcher } from "../src/lib/github/fetcher";
import type { RepoData, RepoRef } from "../src/lib/github/types";
import { StoryboardBuilder } from "../src/lib/storyboard/builder";
import { VideoRenderer } from "../src/lib/video/renderer";

const REFS: RepoRef[] = [
  { owner: "facebook", repo: "react" },
  { owner: "vercel", repo: "next.js" },
  { owner: "vuejs", repo: "core" },
  { owner: "sveltejs", repo: "svelte" },
  { owner: "angular", repo: "angular" },
];

const OUT_DIR = path.join(process.cwd(), "data", "examples");
const CACHE_PATH = path.join(OUT_DIR, "example-repos.json");
const VIDEO_PATH = path.join(OUT_DIR, "example-showcase.mp4");
const STORYBOARD_PATH = path.join(OUT_DIR, "example-storyboard.json");

async function loadOrFetch(): Promise<RepoData[]> {
  try {
    const raw = await fs.readFile(CACHE_PATH, "utf8");
    const parsed = JSON.parse(raw) as RepoData[];
    if (Array.isArray(parsed) && parsed.length >= 2) {
      console.log(`Using cached repo data (${parsed.length} repos) from ${CACHE_PATH}`);
      return parsed;
    }
  } catch {
    // fetch fresh
  }

  console.log("Fetching from GitHub API…");
  const fetcher = new DataFetcher();
  const outcomes = await fetcher.fetchMany(REFS);
  for (const o of outcomes) {
    if (o.ok) {
      console.log(`  ✓ ${o.data.fullName} — ${o.data.stars}★`);
    } else {
      console.warn(`  ✗ ${o.ref.owner}/${o.ref.repo}: ${o.message}`);
    }
  }
  const repos = outcomes.filter((o) => o.ok).map((o) => o.data);
  if (repos.length < 2) {
    throw new Error("Need at least 2 successful fetches");
  }
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(CACHE_PATH, JSON.stringify(repos, null, 2));
  return repos;
}

async function main() {
  const repos = await loadOrFetch();
  const analysis = new RepoAnalyzer().analyze(repos);
  const storyboard = new StoryboardBuilder().build(analysis, {
    width: 1280,
    height: 720,
    fps: 30,
  });

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(STORYBOARD_PATH, JSON.stringify(storyboard, null, 2));

  const durationSec = storyboard.meta.durationInFrames / storyboard.meta.fps;
  console.log(
    `Storyboard: ${storyboard.scenes.length} scenes, ${durationSec.toFixed(1)}s @ ${storyboard.meta.width}x${storyboard.meta.height}`,
  );

  console.log("Rendering MP4 (this may take a few minutes)…");
  const renderer = new VideoRenderer();
  await renderer.render(storyboard, {
    outputPath: VIDEO_PATH,
    onProgress: ({ progress }) => {
      if (Math.round(progress * 100) % 10 === 0) {
        process.stdout.write(`\r  render ${Math.round(progress * 100)}%   `);
      }
    },
  });
  console.log(`\nWrote ${VIDEO_PATH}`);

  // Also copy into Cursor artifacts folder when available
  const artifacts = "/opt/cursor/artifacts";
  try {
    await fs.mkdir(artifacts, { recursive: true });
    await fs.copyFile(VIDEO_PATH, path.join(artifacts, "example-showcase.mp4"));
    console.log(`Copied to ${artifacts}/example-showcase.mp4`);
  } catch (err) {
    console.warn("Could not copy to artifacts:", err);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
