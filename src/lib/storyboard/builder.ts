import type { AnalysisResult } from "../analyzer/analyze";
import type { StarRaceAnalysis } from "../analyzer/star-race";
import {
  DEFAULT_THEME,
  STORYBOARD_VERSION,
  type Storyboard,
  type StoryboardScene,
  type StoryboardTheme,
} from "./types";

export interface StoryboardOptions {
  theme?: StoryboardTheme;
  fps?: number;
  width?: number;
  height?: number;
  /** Seconds per repo card (default 4). */
  repoCardSeconds?: number;
  introSeconds?: number;
  comparisonSeconds?: number;
  outroSeconds?: number;
}

export interface StarRaceStoryboardOptions {
  theme?: StoryboardTheme;
  fps?: number;
  width?: number;
  height?: number;
  /** Total length of the race scene in seconds (default 24). */
  durationSeconds?: number;
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export class StoryboardBuilder {
  build(analysis: AnalysisResult, options: StoryboardOptions = {}): Storyboard {
    const fps = options.fps ?? 30;
    const width = options.width ?? 1280;
    const height = options.height ?? 720;
    const theme = options.theme ?? DEFAULT_THEME;
    const introFrames = Math.round((options.introSeconds ?? 4) * fps);
    const cardFrames = Math.round((options.repoCardSeconds ?? 4) * fps);
    const comparisonFrames = Math.round(
      (options.comparisonSeconds ?? 5) * fps,
    );
    const outroFrames = Math.round((options.outroSeconds ?? 4) * fps);

    const scenes: StoryboardScene[] = [];

    scenes.push({
      type: "intro",
      id: "intro",
      durationInFrames: introFrames,
      props: {
        title: "Repository Showcase",
        subtitle: `Comparing ${analysis.repos.length} open-source projects`,
        repoNames: analysis.repos.map((r) => r.repo.fullName),
      },
    });

    analysis.repos.forEach((item, index) => {
      scenes.push({
        type: "repo-card",
        id: `repo-${index}`,
        durationInFrames: cardFrames,
        props: {
          index,
          total: analysis.repos.length,
          fullName: item.repo.fullName,
          description: item.oneLineDescription,
          stars: item.repo.stars,
          forks: item.repo.forks,
          openIssues: item.repo.openIssues,
          topLanguage: item.topLanguage,
          recentCommits: item.repo.recentCommitCount,
          contributorCount: item.repo.contributorCount,
          topics: item.repo.topics.slice(0, 5),
        },
      });
    });

    scenes.push({
      type: "comparison",
      id: "compare-stars",
      durationInFrames: comparisonFrames,
      props: {
        title: "Stars",
        metric: "stars",
        bars: analysis.repos.map((item) => ({
          label: item.repo.name,
          value: item.repo.stars,
          displayValue: formatCount(item.repo.stars),
          normalized: item.starsNormalized,
        })),
      },
    });

    scenes.push({
      type: "comparison",
      id: "compare-activity",
      durationInFrames: comparisonFrames,
      props: {
        title: "Recent commits (≈3 months)",
        metric: "activity",
        bars: analysis.repos.map((item) => ({
          label: item.repo.name,
          value: item.repo.recentCommitCount,
          displayValue: formatCount(item.repo.recentCommitCount),
          normalized: item.activityNormalized,
        })),
      },
    });

    const topStar = analysis.ranking.byStars[0] ?? "—";
    const topActivity = analysis.ranking.byActivity[0] ?? "—";

    scenes.push({
      type: "outro",
      id: "outro",
      durationInFrames: outroFrames,
      props: {
        title: "Thanks for watching",
        summaryLines: [
          `Most stars: ${topStar}`,
          `Most active: ${topActivity}`,
          `Combined stars: ${formatCount(analysis.totals.stars)}`,
        ],
        repoCount: analysis.repos.length,
      },
    });

    const durationInFrames = scenes.reduce(
      (sum, s) => sum + s.durationInFrames,
      0,
    );

    return {
      version: STORYBOARD_VERSION,
      meta: {
        title: "Repository Showcase",
        fps,
        width,
        height,
        durationInFrames,
        createdAt: new Date().toISOString(),
      },
      theme,
      scenes,
    };
  }

  /** Single-scene storyboard: star-growth race only. */
  buildStarRace(
    race: StarRaceAnalysis,
    options: StarRaceStoryboardOptions = {},
  ): Storyboard {
    const fps = options.fps ?? 30;
    const width = options.width ?? 1920;
    const height = options.height ?? 1080;
    const theme = options.theme ?? DEFAULT_THEME;
    const durationInFrames = Math.round((options.durationSeconds ?? 24) * fps);

    const startLabel = new Date(race.windowStart).toLocaleString("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
    const endLabel = new Date(race.windowEnd).toLocaleString("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });

    const isGained = race.metric === "gained";
    const scene: StoryboardScene = {
      type: "star-race",
      id: "star-race",
      durationInFrames,
      props: {
        title: isGained
          ? "Stars gained over the window"
          : "Front-end frameworks by GitHub stars",
        subtitle: `${startLabel} → ${endLabel}`,
        months: race.months,
        windowStart: race.windowStart,
        windowEnd: race.windowEnd,
        metric: race.metric,
        scaleMode: race.scaleMode,
        scaleMax: race.scaleMax,
        timeline: race.timeline,
        series: race.series.map((s, i) => ({
          id: s.fullName,
          label: s.name,
          owner: s.owner,
          avatarUrl: `https://github.com/${s.owner}.png?size=128`,
          colorIndex: i,
          values: s.values,
        })),
      },
    };

    return {
      version: STORYBOARD_VERSION,
      meta: {
        title: isGained ? "Star Gains Race" : "Star Growth Race",
        fps,
        width,
        height,
        durationInFrames,
        createdAt: new Date().toISOString(),
      },
      theme,
      scenes: [scene],
    };
  }
}
