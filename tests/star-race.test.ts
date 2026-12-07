import { describe, expect, it } from "vitest";
import {
  buildStarRaceAnalysis,
  cumulativeSeries,
  dailyGainsFromWeeks,
  ranksAtIndex,
  sumGainsInWindow,
} from "@/lib/analyzer/star-race";
import type { RepoData, StarWeekBucket } from "@/lib/github/types";
import { StoryboardBuilder } from "@/lib/storyboard/builder";

function week(unix: number, days: number[]): StarWeekBucket {
  return { week: unix, total: days.reduce((a, b) => a + b, 0), days };
}

function stubRepo(
  partial: Partial<RepoData> &
    Pick<RepoData, "name" | "owner" | "stars" | "starHistory">,
): RepoData {
  return {
    fullName: `${partial.owner}/${partial.name}`,
    url: `https://github.com/${partial.owner}/${partial.name}`,
    description: null,
    topics: [],
    forks: 0,
    openIssues: 0,
    watchers: 0,
    primaryLanguage: "TypeScript",
    languages: [],
    createdAt: "2020-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    pushedAt: "2026-01-01T00:00:00Z",
    recentCommitCount: 0,
    contributorCount: 1,
    license: "MIT",
    fetchedAt: "2026-12-07T00:00:00Z",
    ...partial,
  };
}

describe("dailyGainsFromWeeks / sumGainsInWindow", () => {
  it("expands Sun→Sat days into UTC day keys and sums a window", () => {
    // 2026-06-07 is a Sunday → week start
    const sunday = Date.UTC(2026, 5, 7) / 1000;
    const weeks = [week(sunday, [1, 2, 3, 4, 5, 6, 7])];
    const gains = dailyGainsFromWeeks(weeks);
    expect(gains.get(Math.floor(Date.UTC(2026, 5, 7) / 86400000))).toBe(1);
    expect(gains.get(Math.floor(Date.UTC(2026, 5, 13) / 86400000))).toBe(7);

    const sum = sumGainsInWindow(
      gains,
      new Date(Date.UTC(2026, 5, 7)),
      new Date(Date.UTC(2026, 5, 10)),
    );
    expect(sum).toBe(1 + 2 + 3);
  });
});

describe("cumulativeSeries", () => {
  it("starts at baseline and accumulates daily gains", () => {
    const start = new Date(Date.UTC(2026, 0, 1));
    const end = new Date(Date.UTC(2026, 0, 4));
    const gains = new Map<number, number>();
    const d0 = Math.floor(start.getTime() / 86400000);
    gains.set(d0, 10);
    gains.set(d0 + 1, 5);
    gains.set(d0 + 2, 1);

    const { values } = cumulativeSeries(gains, 100, start, end);
    expect(values[0]).toBe(100);
    expect(values[1]).toBe(110);
    expect(values[2]).toBe(115);
    expect(values[3]).toBe(116);
  });
});

describe("ranksAtIndex", () => {
  it("orders longest to shortest with stable id ties", () => {
    const ranks = ranksAtIndex(
      [
        { id: "a", values: [10, 30] },
        { id: "b", values: [20, 30] },
        { id: "c", values: [5, 40] },
      ],
      1,
    );
    expect(ranks.get("c")).toBe(0);
    expect(ranks.get("a")).toBe(1); // tie on 30 → id order a before b
    expect(ranks.get("b")).toBe(2);
  });
});

describe("buildStarRaceAnalysis", () => {
  const now = new Date("2026-12-07T12:00:00Z");

  function historyForGains(
    monthsBackStart: Date,
    dailyGain: number,
  ): StarWeekBucket[] {
    // Build ~28 weeks of uniform daily gains ending at `now`.
    const weeks: StarWeekBucket[] = [];
    // Find a Sunday on/before monthsBackStart
    const cursor = new Date(monthsBackStart);
    while (cursor.getUTCDay() !== 0) cursor.setUTCDate(cursor.getUTCDate() - 1);
    while (cursor.getTime() < now.getTime()) {
      weeks.push({
        week: Math.floor(cursor.getTime() / 1000),
        total: dailyGain * 7,
        days: Array(7).fill(dailyGain),
      });
      cursor.setUTCDate(cursor.getUTCDate() + 7);
    }
    return weeks.reverse(); // newest first like the API
  }

  it("builds aligned total series and gained metric", () => {
    const windowStart = new Date(now);
    windowStart.setUTCMonth(windowStart.getUTCMonth() - 6);

    const next = stubRepo({
      owner: "vercel",
      name: "next.js",
      stars: 144000,
      starHistory: {
        method: "github_history_api",
        windowStart: windowStart.toISOString(),
        windowEnd: now.toISOString(),
        months: 6,
        weeks: historyForGains(windowStart, 20),
        truncated: false,
      },
    });
    // Force starsAtStart via gained math: rebuild with known gain
    const gains = dailyGainsFromWeeks(next.starHistory!.weeks);
    const gained = sumGainsInWindow(gains, windowStart, now);
    next.stars = 100000 + gained;

    const svelte = stubRepo({
      owner: "sveltejs",
      name: "svelte",
      stars: 50000 + Math.floor(gained / 2),
      starHistory: {
        method: "github_history_api",
        windowStart: windowStart.toISOString(),
        windowEnd: now.toISOString(),
        months: 6,
        weeks: historyForGains(windowStart, 10),
        truncated: false,
      },
    });

    const totals = buildStarRaceAnalysis([next, svelte], {
      months: 6,
      now,
      metric: "total",
    });
    expect(totals.timeline.length).toBeGreaterThan(100);
    expect(totals.series).toHaveLength(2);
    expect(totals.series[0].values.length).toBe(totals.timeline.length);
    expect(totals.series[0].values[0]).toBeLessThan(
      totals.series[0].values[totals.series[0].values.length - 1]!,
    );

    const gainedRace = buildStarRaceAnalysis([next, svelte], {
      months: 6,
      now,
      metric: "gained",
    });
    expect(gainedRace.series[0].values[0]).toBe(0);
    expect(
      gainedRace.series[0].values[gainedRace.series[0].values.length - 1],
    ).toBeGreaterThan(0);
    expect(gainedRace.scaleMax).toBeGreaterThan(0);

    const board = new StoryboardBuilder().buildStarRace(gainedRace, {
      width: 1920,
      height: 1080,
      durationSeconds: 22,
    });
    expect(board.scenes).toHaveLength(1);
    expect(board.scenes[0].type).toBe("star-race");
    expect(board.meta.width).toBe(1920);
    if (board.scenes[0].type === "star-race") {
      expect(board.scenes[0].props.metric).toBe("gained");
      expect(board.scenes[0].props.series[0].avatarUrl).toContain("github.com");
    }
  });

  it("zeros pre-creation totals for mid-window repos", () => {
    const midNow = new Date("2026-08-01T00:00:00Z");
    const created = new Date("2026-02-24T00:00:00Z");
    const windowStart = new Date(midNow);
    windowStart.setUTCMonth(windowStart.getUTCMonth() - 6); // ~2026-02-01

    const vinext = stubRepo({
      owner: "cloudflare",
      name: "vinext",
      stars: 9500,
      createdAt: created.toISOString(),
      starHistory: {
        method: "github_history_api",
        windowStart: windowStart.toISOString(),
        windowEnd: midNow.toISOString(),
        months: 6,
        weeks: historyForGains(created, 5),
        truncated: false,
      },
    });
    // Companion repo so analysis accepts 2 series of same shape
    const other = stubRepo({
      owner: "vitejs",
      name: "vite",
      stars: 80000,
      starHistory: {
        method: "github_history_api",
        windowStart: windowStart.toISOString(),
        windowEnd: midNow.toISOString(),
        months: 6,
        weeks: historyForGains(windowStart, 8),
        truncated: false,
      },
    });

    const analysis = buildStarRaceAnalysis([vinext, other], {
      months: 6,
      now: midNow,
      metric: "total",
    });
    const vinextSeries = analysis.series.find((s) => s.name === "vinext")!;
    expect(vinextSeries.values[0]).toBe(0);
    expect(vinextSeries.values[vinextSeries.values.length - 1]).toBe(9500);
  });
});
