import fs from "node:fs/promises";
import path from "node:path";
import type { Octokit } from "@octokit/rest";
import type { RepoRef, StarHistoryRaw, StarWeekBucket } from "./types";

const API_VERSION = "2026-03-10";
const PER_PAGE = 30;
/** Enough for ~12 months with margin (30 weeks/page). */
const MAX_PAGES = 4;

export interface FetchStarHistoryOptions {
  months: number;
  /** Optional disk cache directory (e.g. data/cache). */
  diskCacheDir?: string;
  now?: Date;
}

function windowBounds(months: number, now: Date): { start: Date; end: Date } {
  const end = new Date(now);
  const start = new Date(now);
  start.setUTCMonth(start.getUTCMonth() - months);
  return { start, end };
}

function diskCachePath(
  dir: string,
  ref: RepoRef,
  months: number,
): string {
  const safe = `${ref.owner.toLowerCase()}__${ref.repo.toLowerCase()}__${months}m.json`;
  return path.join(dir, `star-history-${safe}`);
}

/**
 * Fetch weekly (+ daily) star increments via GitHub's privacy-safe
 * `GET /repos/{owner}/{repo}/stargazers/history` endpoint.
 *
 * Newest week first. Paginates backward until we cover `months` (or hit MAX_PAGES).
 * This avoids the old stargazers list 40k pagination cap.
 */
export async function fetchStarHistory(
  octokit: Octokit,
  ref: RepoRef,
  options: FetchStarHistoryOptions,
): Promise<StarHistoryRaw> {
  const now = options.now ?? new Date();
  const { start, end } = windowBounds(options.months, now);
  const windowStartMs = start.getTime();

  if (options.diskCacheDir) {
    try {
      const file = diskCachePath(options.diskCacheDir, ref, options.months);
      const raw = await fs.readFile(file, "utf8");
      const parsed = JSON.parse(raw) as StarHistoryRaw;
      if (parsed?.method === "github_history_api" && parsed.weeks?.length) {
        return parsed;
      }
    } catch {
      // miss — fetch fresh
    }
  }

  const weeks: StarWeekBucket[] = [];
  let truncated = false;
  let page = 1;

  while (page <= MAX_PAGES) {
    const { data, headers } = await octokit.request(
      "GET /repos/{owner}/{repo}/stargazers/history",
      {
        owner: ref.owner,
        repo: ref.repo,
        per_page: PER_PAGE,
        page,
        headers: {
          accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": API_VERSION,
        },
      },
    );

    const batch = (data as StarWeekBucket[]) ?? [];
    if (batch.length === 0) break;

    weeks.push(
      ...batch.map((w) => ({
        week: Number(w.week),
        total: Number(w.total),
        days: Array.isArray(w.days)
          ? w.days.map((d) => Number(d))
          : [0, 0, 0, 0, 0, 0, 0],
      })),
    );

    const oldest = batch[batch.length - 1];
    const oldestMs = Number(oldest.week) * 1000;
    if (oldestMs <= windowStartMs) break;

    const link = headers.link;
    const hasNext = Boolean(link && /rel="next"/.test(link));
    if (!hasNext) break;
    page += 1;
    if (page > MAX_PAGES) {
      truncated = true;
      break;
    }
  }

  const result: StarHistoryRaw = {
    method: "github_history_api",
    windowStart: start.toISOString(),
    windowEnd: end.toISOString(),
    months: options.months,
    weeks,
    truncated,
    notes: truncated
      ? `Stopped after ${MAX_PAGES} pages; window may be incomplete.`
      : undefined,
  };

  if (options.diskCacheDir) {
    try {
      await fs.mkdir(options.diskCacheDir, { recursive: true });
      await fs.writeFile(
        diskCachePath(options.diskCacheDir, ref, options.months),
        JSON.stringify(result),
      );
    } catch {
      // non-fatal
    }
  }

  return result;
}
