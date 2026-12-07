import type { RepoData, StarWeekBucket } from "../github/types";

export type StarRaceScaleMode = "fixed-final-max" | "dynamic-max";
/** Classic cumulative totals, or stars gained since the window start. */
export type StarRaceMetric = "total" | "gained";

export interface StarRaceTimelinePoint {
  /** ISO timestamp at the end of this bucket. */
  t: string;
  /** Short label for the date indicator, e.g. "Jun 2026". */
  label: string;
}

export interface StarRaceSeries {
  fullName: string;
  name: string;
  owner: string;
  /** Values aligned with timeline (totals or gained, per metric). */
  values: number[];
}

export interface StarRaceAnalysis {
  months: number;
  windowStart: string;
  windowEnd: string;
  bucket: "day";
  metric: StarRaceMetric;
  timeline: StarRaceTimelinePoint[];
  series: StarRaceSeries[];
  scaleMode: StarRaceScaleMode;
  /** Max of final values — used when scaleMode is fixed-final-max. */
  scaleMax: number;
  starsAtWindowStart: Record<string, number>;
}

export interface BuildStarRaceOptions {
  months?: number;
  scaleMode?: StarRaceScaleMode;
  metric?: StarRaceMetric;
  /** Injected clock for tests. */
  now?: Date;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function monthLabel(d: Date): string {
  return d.toLocaleString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Expand GitHub weekly history into a daily gain map (UTC day → stars gained).
 * Days array is Sun→Sat relative to `week` (Unix seconds).
 */
export function dailyGainsFromWeeks(
  weeks: StarWeekBucket[],
): Map<number, number> {
  const gains = new Map<number, number>();
  for (const w of weeks) {
    const weekStartMs = w.week * 1000;
    for (let i = 0; i < 7; i++) {
      const dayStart = weekStartMs + i * DAY_MS;
      const dayKey = Math.floor(dayStart / DAY_MS);
      const add = w.days[i] ?? 0;
      gains.set(dayKey, (gains.get(dayKey) ?? 0) + add);
    }
  }
  return gains;
}

/**
 * Sum of stars gained with day-start in [windowStart, windowEnd).
 */
export function sumGainsInWindow(
  gains: Map<number, number>,
  windowStart: Date,
  windowEnd: Date,
): number {
  const startKey = Math.floor(windowStart.getTime() / DAY_MS);
  const endKey = Math.floor(windowEnd.getTime() / DAY_MS);
  let sum = 0;
  for (const [key, value] of gains) {
    if (key >= startKey && key < endKey) sum += value;
  }
  return sum;
}

/**
 * Cumulative stars for each day end in [windowStart, windowEnd].
 * Index 0 = stars at window start (before gains that day).
 */
export function cumulativeSeries(
  gains: Map<number, number>,
  starsAtStart: number,
  windowStart: Date,
  windowEnd: Date,
): { times: Date[]; values: number[] } {
  const startKey = Math.floor(windowStart.getTime() / DAY_MS);
  const endKey = Math.floor(windowEnd.getTime() / DAY_MS);
  const times: Date[] = [];
  const values: number[] = [];

  let running = starsAtStart;
  times.push(new Date(startKey * DAY_MS));
  values.push(running);

  for (let key = startKey; key < endKey; key++) {
    running += gains.get(key) ?? 0;
    times.push(new Date((key + 1) * DAY_MS));
    values.push(running);
  }

  return { times, values };
}

/**
 * Rank indices longest→shortest at a timeline sample (stable by id on ties).
 */
export function ranksAtIndex(
  series: Array<{ id: string; values: number[] }>,
  index: number,
): Map<string, number> {
  const rows = series.map((s) => ({
    id: s.id,
    value: s.values[Math.min(index, s.values.length - 1)] ?? 0,
  }));
  rows.sort((a, b) => b.value - a.value || a.id.localeCompare(b.id));
  const ranks = new Map<string, number>();
  rows.forEach((r, i) => ranks.set(r.id, i));
  return ranks;
}

/**
 * Build a shared daily timeline and per-repo series for the bar chart race.
 *
 * Anchors: `starsAtWindowStart = currentStars - gainsInWindow`, then walk forward
 * day-by-day. Final total is clamped to live `stargazers_count`.
 *
 * `metric: "gained"` subtracts the window-start baseline so bars race on growth.
 */
export function buildStarRaceAnalysis(
  repos: RepoData[],
  options: BuildStarRaceOptions = {},
): StarRaceAnalysis {
  const months = options.months ?? 6;
  const scaleMode = options.scaleMode ?? "fixed-final-max";
  const metric = options.metric ?? "total";
  const now = options.now ?? new Date();
  const windowEnd = now;
  const windowStart = new Date(now);
  windowStart.setUTCMonth(windowStart.getUTCMonth() - months);

  const perRepo: {
    fullName: string;
    name: string;
    owner: string;
    totals: number[];
    starsAtStart: number;
  }[] = [];

  let sharedTimes: Date[] | null = null;

  for (const repo of repos) {
    const history = repo.starHistory;
    if (!history || history.weeks.length === 0) {
      const times: Date[] = [];
      const totals: number[] = [];
      const startKey = Math.floor(windowStart.getTime() / DAY_MS);
      const endKey = Math.floor(windowEnd.getTime() / DAY_MS);
      for (let key = startKey; key <= endKey; key++) {
        times.push(new Date(key * DAY_MS));
        totals.push(repo.stars);
      }
      if (!sharedTimes) sharedTimes = times;
      perRepo.push({
        fullName: repo.fullName,
        name: repo.name,
        owner: repo.owner,
        totals,
        starsAtStart: repo.stars,
      });
      continue;
    }

    const gains = dailyGainsFromWeeks(history.weeks);
    const gained = sumGainsInWindow(gains, windowStart, windowEnd);
    // Repos created mid-window (e.g. vinext) naturally start near 0.
    const createdAt = new Date(repo.createdAt);
    const effectiveStart = createdAt > windowStart ? createdAt : windowStart;
    const starsAtStart =
      createdAt > windowStart ? 0 : Math.max(0, repo.stars - gained);

    const { times, values } = cumulativeSeries(
      gains,
      starsAtStart,
      windowStart,
      windowEnd,
    );

    if (values.length > 0) {
      values[values.length - 1] = repo.stars;
    }

    // Before the repo existed, force zeros (don't invent pre-creation totals).
    if (createdAt > windowStart) {
      const createdKey = Math.floor(createdAt.getTime() / DAY_MS);
      for (let i = 0; i < times.length; i++) {
        const key = Math.floor(times[i].getTime() / DAY_MS);
        if (key < createdKey) {
          values[i] = 0;
        }
      }
    }

    void effectiveStart;
    if (!sharedTimes) sharedTimes = times;
    perRepo.push({
      fullName: repo.fullName,
      name: repo.name,
      owner: repo.owner,
      totals: values,
      starsAtStart,
    });
  }

  const timeline: StarRaceTimelinePoint[] = (sharedTimes ?? []).map((d) => ({
    t: d.toISOString(),
    label: monthLabel(d),
  }));

  const len = timeline.length;
  const series: StarRaceSeries[] = perRepo.map((r) => {
    let values = r.totals.slice(0, len);
    while (values.length < len) {
      values.push(values[values.length - 1] ?? 0);
    }
    if (metric === "gained") {
      values = values.map((v) => Math.max(0, v - r.starsAtStart));
      // After creation mid-window, baseline is 0 so gained === total.
      // Clamp final gained to window gain.
      if (values.length > 0) {
        const lastTotal = r.totals[r.totals.length - 1] ?? r.starsAtStart;
        values[values.length - 1] = Math.max(0, lastTotal - r.starsAtStart);
      }
    }
    return {
      fullName: r.fullName,
      name: r.name,
      owner: r.owner,
      values,
    };
  });

  const finalValues = series.map((s) => s.values[s.values.length - 1] ?? 0);
  const scaleMax = Math.max(...finalValues, 1);

  const starsAtWindowStart: Record<string, number> = {};
  for (const r of perRepo) {
    starsAtWindowStart[r.fullName] = r.starsAtStart;
  }

  return {
    months,
    windowStart: windowStart.toISOString(),
    windowEnd: windowEnd.toISOString(),
    bucket: "day",
    metric,
    timeline,
    series,
    scaleMode,
    scaleMax,
    starsAtWindowStart,
  };
}
